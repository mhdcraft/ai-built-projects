import type { Request, RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { AppError } from '../errors/app-error.js';

export interface RateLimiterOptions {
  limit: number;
  windowMs?: number;
  /** Requests this returns true for are not counted. */
  skip?: (req: Request) => boolean;
}

/** Per-IP limiter that answers with the shared RATE_LIMITED error shape. */
export function createRateLimiter({
  limit,
  windowMs = 15 * 60 * 1000,
  skip,
}: RateLimiterOptions): RequestHandler {
  return rateLimit({
    ...(skip && { skip }),
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new AppError('RATE_LIMITED'));
    },
  });
}
