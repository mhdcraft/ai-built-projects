import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { z } from 'zod';

type UrlValue = string | number | boolean | readonly (string | number)[] | null | undefined;

/** URLSearchParams → plain object; repeated keys become arrays. */
export function searchParamsToObject(params: URLSearchParams): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {};
  for (const key of new Set(params.keys())) {
    const all = params.getAll(key);
    out[key] = all.length > 1 ? all : (all[0] ?? '');
  }
  return out;
}

/** Writes `patch` over `current`. Empty values remove the key; any change except `page` resets page to 1. */
export function applyUrlPatch(current: URLSearchParams, patch: Record<string, UrlValue>): URLSearchParams {
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(patch)) {
    next.delete(key);
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) value.forEach((v) => next.append(key, String(v)));
    else next.set(key, String(value));
  }
  if (!('page' in patch)) next.delete('page');
  return next;
}

/**
 * Search, filters, sort and pagination mirrored in the query string. The URL is parsed with the
 * shared query schema (the same one the API validates with); an invalid URL falls back to defaults.
 */
export function useUrlState<S extends z.ZodType>(schema: S) {
  const [searchParams, setSearchParams] = useSearchParams();

  const state = useMemo((): z.infer<S> => {
    const raw = searchParamsToObject(searchParams);
    const parsed = schema.safeParse(raw);
    return parsed.success ? parsed.data : schema.parse({});
  }, [schema, searchParams]);

  const setState = useCallback(
    (patch: Record<string, UrlValue>) => {
      setSearchParams((current) => applyUrlPatch(current, patch), { replace: true });
    },
    [setSearchParams],
  );

  return [state, setState] as const;
}
