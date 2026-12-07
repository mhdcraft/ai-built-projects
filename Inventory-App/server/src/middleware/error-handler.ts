import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { ErrorCode, ErrorResponse } from '@inv/shared';
import { ZodError } from 'zod';
import { AppError } from '../errors/app-error.js';
import { logger } from '../lib/logger.js';

/** Unique index field → the duplicate code the client switches on. */
const DUPLICATE_CODES: Record<string, ErrorCode> = {
  title: 'DUPLICATE_TITLE',
  sku: 'DUPLICATE_SKU',
  name: 'DUPLICATE_NAME',
  email: 'DUPLICATE_EMAIL',
  telegramUserId: 'TELEGRAM_ALREADY_LINKED',
};

/** Zod issues → `{ field: message }`, first message per field. Path segments are joined with dots. */
export function zodFields(error: ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join('.') || '_';
    fields[key] ??= issue.message;
  }
  return fields;
}

interface MongoDuplicateKeyError {
  code: 11000;
  keyPattern?: Record<string, unknown>;
}

export function isDuplicateKeyError(err: unknown): err is MongoDuplicateKeyError {
  return typeof err === 'object' && err !== null && (err as { code?: unknown }).code === 11000;
}

function isJsonSyntaxError(err: unknown): boolean {
  return (
    typeof err === 'object' && err !== null && (err as { type?: unknown }).type === 'entity.parse.failed'
  );
}

/** HTTP status set by Express middleware errors (http-errors), e.g. 404 from express.static. */
function httpStatusOf(err: unknown): number | undefined {
  if (typeof err !== 'object' || err === null) return undefined;
  const { status, statusCode } = err as { status?: unknown; statusCode?: unknown };
  const value = typeof status === 'number' ? status : statusCode;
  return typeof value === 'number' ? value : undefined;
}

/** Maps any thrown value to an AppError; unknown errors become INTERNAL_ERROR. */
export function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  if (err instanceof ZodError) return new AppError('VALIDATION_ERROR', { fields: zodFields(err) });
  if (isJsonSyntaxError(err)) return new AppError('VALIDATION_ERROR');
  const httpStatus = httpStatusOf(err);
  if (httpStatus === 404) return new AppError('NOT_FOUND');
  // Other client errors from Express middleware (body too large, bad encoding, ...).
  if (httpStatus !== undefined && httpStatus >= 400 && httpStatus < 500)
    return new AppError('VALIDATION_ERROR');
  if (isDuplicateKeyError(err)) {
    const field = Object.keys(err.keyPattern ?? {}).find((k) => k in DUPLICATE_CODES);
    const code = field ? DUPLICATE_CODES[field] : undefined;
    if (field && code) {
      const duplicate = new AppError(code);
      return new AppError(code, { fields: { [field]: duplicate.message } });
    }
  }
  return new AppError('INTERNAL_ERROR');
}

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new AppError('NOT_FOUND'));
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const appError = toAppError(err);
  if (appError.status >= 500) {
    logger.error({ err, method: req.method, url: req.originalUrl }, 'Unhandled error');
  }
  const body: ErrorResponse = {
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.fields && { fields: appError.fields }),
    },
  };
  res.status(appError.status).json(body);
};
