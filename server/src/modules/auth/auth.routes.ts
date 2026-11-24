import { loginSchema, signupSchema } from '@inv/shared';
import { Router } from 'express';
import { createRateLimiter } from '../../middleware/rate-limit.js';
import { requireAuth } from '../../middleware/require-auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './auth.controller.js';

export const authRoutes: Router = Router();

const credentialsLimiter = createRateLimiter({ limit: 10 });
const refreshLimiter = createRateLimiter({ limit: 60 });

authRoutes.post('/signup', credentialsLimiter, validate({ body: signupSchema }), controller.signup);
authRoutes.post('/login', credentialsLimiter, validate({ body: loginSchema }), controller.login);
authRoutes.post('/refresh', refreshLimiter, controller.refresh);
authRoutes.post('/logout', controller.logout);
authRoutes.get('/me', requireAuth, controller.me);
