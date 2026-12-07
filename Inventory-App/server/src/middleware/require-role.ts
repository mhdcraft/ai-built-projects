import type { Role } from '@inv/shared';
import type { RequestHandler } from 'express';
import { AppError } from '../errors/app-error.js';

/** Use after `requireAuth`. The server enforces roles even when the UI hides the button. */
export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) throw new AppError('FORBIDDEN');
    next();
  };
}
