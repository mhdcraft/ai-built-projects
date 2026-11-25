import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { AppError } from '../errors/app-error.js';

export interface RateLimiterOptions {
  limit: number;
  windowMs?: number;
}

/** Per-IP limiter that answers with the shared RATE_LIMITED error shape. */
export function createRateLimiter({ limit, windowMs = 15 * 60 * 1000 }: RateLimiterOptions): RequestHandler {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new AppError('RATE_LIMITED'));
    },
  });
}
