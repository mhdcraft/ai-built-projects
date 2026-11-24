import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { AppError } from '../errors/app-error.js';

export interface RateLimiterOptions {
  limit: number;
  windowMs?: number;
  /** Off in tests so unrelated suites don't trip it; the rate-limit test turns it on. */
  enabled?: boolean;
}

/** Per-IP limiter that answers with the shared RATE_LIMITED error shape. */
export function createRateLimiter({
  limit,
  windowMs = 15 * 60 * 1000,
  enabled = env.NODE_ENV !== 'test',
}: RateLimiterOptions): RequestHandler {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => !enabled,
    handler: (_req, _res, next) => {
      next(new AppError('RATE_LIMITED'));
    },
  });
}
