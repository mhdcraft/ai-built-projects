import { errorResponse, type ErrorCode } from '@inv/shared';
import axios, {
  isAxiosError,
  isCancel,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import type { z } from 'zod';
import { ERROR_MESSAGES_FA, NETWORK_ERROR_MESSAGE_FA } from './messages.fa';

/** An error the API (or the network) returned, in the shape of the shared error contract. */
export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly fields: Record<string, string> | undefined;

  constructor(code: ErrorCode, status: number, message?: string, fields?: Record<string, string>) {
    super(message ?? ERROR_MESSAGES_FA[code]);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}

export type QueryParams = Record<
  string,
  string | number | boolean | readonly (string | number)[] | null | undefined
>;

/** Query string the API expects: empty values dropped, arrays repeated (`type=a&type=b`). */
export function serializeQuery(query: QueryParams = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) value.forEach((v) => params.append(key, String(v)));
    else params.set(key, String(value));
  }
  return params.toString();
}

/**
 * The single axios instance. Same-origin `/api` (Vite proxy in dev, reverse proxy in production);
 * `withCredentials` sends the httpOnly auth cookies. The 401 → refresh → retry interceptor is below.
 */
export const http = axios.create({
  baseURL: '/api',
  withCredentials: true,
  paramsSerializer: { serialize: (params) => serializeQuery(params as QueryParams) },
});

/** Any axios failure → ApiError, so callers only ever handle the shared error contract. */
export function toApiError(error: unknown): unknown {
  if (isCancel(error) || !isAxiosError(error)) return error;
  if (!error.response) return new ApiError('INTERNAL_ERROR', 0, NETWORK_ERROR_MESSAGE_FA);

  const { status, data } = error.response;
  const parsed = errorResponse.safeParse(data);
  if (parsed.success) {
    const { code, message, fields } = parsed.data.error;
    return new ApiError(code, status, message, fields);
  }
  return new ApiError(status === 404 ? 'NOT_FOUND' : 'INTERNAL_ERROR', status);
}

// --- Session refresh -----------------------------------------------------------------------------

/** Auth form routes: a 401 here means "wrong credentials", not "session expired". */
const NO_REFRESH_URLS = new Set(['/auth/login', '/auth/signup', '/auth/refresh', '/auth/logout']);

/**
 * Routes whose account-state refusals are an answer about the attempt, not the end of the session.
 * Telegram verify is not in the set above: linking has a session, which a 401 should still refresh.
 */
const NO_EXPIRY_URLS = new Set([...NO_REFRESH_URLS, '/auth/telegram/verify']);

let onSessionExpired: () => void = () => {};

/** The app registers what "session is over" means (clear the cache, go to Login). */
export function setSessionExpiredHandler(handler: () => void): void {
  onSessionExpired = handler;
}

let refreshInFlight: Promise<void> | null = null;

/**
 * New session cookies, used after a 401 and after a password change. Parallel callers wait for one
 * refresh call.
 */
export function refreshSession(): Promise<void> {
  refreshInFlight ??= http
    .post('/auth/refresh')
    .then(() => undefined)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

http.interceptors.response.use(undefined, async (error: unknown) => {
  const config = isAxiosError(error) ? (error.config as RetriableConfig | undefined) : undefined;
  const url = config?.url ?? '';

  if (isAxiosError(error) && error.response?.status === 401 && config && !NO_REFRESH_URLS.has(url)) {
    if (!config._retried) {
      config._retried = true;
      try {
        await refreshSession();
      } catch {
        onSessionExpired();
        throw toApiError(error);
      }
      return http.request(config);
    }
    onSessionExpired();
  }

  const apiError = toApiError(error);
  // A blocked (or never approved) user is refused on the very next request: the session is over.
  if (
    apiError instanceof ApiError &&
    (apiError.code === 'ACCOUNT_REJECTED' || apiError.code === 'ACCOUNT_PENDING') &&
    !NO_EXPIRY_URLS.has(url)
  ) {
    onSessionExpired();
  }
  throw apiError;
});

export interface RequestOptions<S extends z.ZodType> {
  query?: QueryParams;
  /** Shared DTO schema; the response is parsed with it so contract drift fails loudly. */
  schema?: S;
  signal?: AbortSignal;
}

async function send<S extends z.ZodType>(
  config: AxiosRequestConfig,
  { query, schema, signal }: RequestOptions<S> = {},
): Promise<z.infer<S>> {
  // FormData (product create and edit) is sent as multipart automatically by axios.
  const res = await http.request<unknown>({ ...config, params: query, signal });
  return schema ? schema.parse(res.data) : (res.data as z.infer<S>);
}

export const apiClient = {
  get: <S extends z.ZodType>(url: string, options?: RequestOptions<S>) =>
    send({ method: 'GET', url }, options),
  post: <S extends z.ZodType>(url: string, data?: unknown, options?: RequestOptions<S>) =>
    send({ method: 'POST', url, data }, options),
  patch: <S extends z.ZodType>(url: string, data?: unknown, options?: RequestOptions<S>) =>
    send({ method: 'PATCH', url, data }, options),
  delete: <S extends z.ZodType>(url: string, options?: RequestOptions<S>) =>
    send({ method: 'DELETE', url }, options),
};
