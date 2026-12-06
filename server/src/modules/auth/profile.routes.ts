import { profileUpdateSchema, type ProfileUpdateInput } from '@inv/shared';
import { Router } from 'express';
import { createRateLimiter } from '../../middleware/rate-limit.js';
import { requireAuth } from '../../middleware/require-auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './profile.controller.js';

export const profileRoutes: Router = Router();

// Only password changes count: they let a borrowed session guess the current password.
const passwordLimiter = createRateLimiter({
  limit: 10,
  skip: (req) => (req.body as ProfileUpdateInput).newPassword === undefined,
});

profileRoutes.patch(
  '/',
  requireAuth,
  validate({ body: profileUpdateSchema }),
  passwordLimiter,
  controller.update,
);

profileRoutes.delete('/telegram', requireAuth, controller.unlinkTelegram);
