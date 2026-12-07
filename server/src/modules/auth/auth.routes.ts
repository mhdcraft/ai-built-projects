import {
  emailResendSchema,
  emailTokenSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from '@inv/shared';
import { Router } from 'express';
import { createRateLimiter } from '../../middleware/rate-limit.js';
import { requireAuth } from '../../middleware/require-auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './auth.controller.js';

export const authRoutes: Router = Router();

const credentialsLimiter = createRateLimiter({ limit: 10 });
const refreshLimiter = createRateLimiter({ limit: 60 });
const verifyLimiter = createRateLimiter({ limit: 10 });
const resendLimiter = createRateLimiter({ limit: 10 });
const forgotLimiter = createRateLimiter({ limit: 10 });
const resetLimiter = createRateLimiter({ limit: 10 });

authRoutes.post('/signup', credentialsLimiter, validate({ body: signupSchema }), controller.signup);
authRoutes.post('/login', credentialsLimiter, validate({ body: loginSchema }), controller.login);
authRoutes.post('/email/verify', verifyLimiter, validate({ body: emailTokenSchema }), controller.verifyEmail);
authRoutes.post(
  '/email/resend',
  resendLimiter,
  validate({ body: emailResendSchema }),
  controller.resendVerification,
);
authRoutes.post(
  '/password/forgot',
  forgotLimiter,
  validate({ body: forgotPasswordSchema }),
  controller.forgotPassword,
);
authRoutes.post(
  '/password/reset',
  resetLimiter,
  validate({ body: resetPasswordSchema }),
  controller.resetPassword,
);
authRoutes.post('/refresh', refreshLimiter, controller.refresh);
authRoutes.post('/logout', controller.logout);
authRoutes.get('/me', requireAuth, controller.me);
