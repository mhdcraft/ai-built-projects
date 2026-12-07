import { timingSafeEqual } from 'node:crypto';
import { telegramRequestParams, telegramStartSchema, telegramVerifySchema } from '@inv/shared';
import { Router, type RequestHandler } from 'express';
import { webhookCallback } from 'grammy';
import { env } from '../../config/env.js';
import { AppError } from '../../errors/app-error.js';
import { sha256 } from '../../lib/crypto.js';
import { bot, logUpdateFailure } from '../../lib/telegram.js';
import { createRateLimiter } from '../../middleware/rate-limit.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './telegram.controller.js';

/** Mounted at /auth/telegram. */
export const telegramAuthRoutes: Router = Router();

const startLimiter = createRateLimiter({ limit: 20 });
const resendLimiter = createRateLimiter({ limit: 20 });
const verifyLimiter = createRateLimiter({ limit: 30 });
// The page polls every 2 s and a whole office shares one IP.
const statusLimiter = createRateLimiter({ limit: 1500 });

telegramAuthRoutes.post('/start', startLimiter, validate({ body: telegramStartSchema }), controller.start);
telegramAuthRoutes.post(
  '/verify',
  verifyLimiter,
  validate({ body: telegramVerifySchema }),
  controller.verify,
);
telegramAuthRoutes.get(
  '/:requestId',
  statusLimiter,
  validate({ params: telegramRequestParams }),
  controller.status,
);
telegramAuthRoutes.post(
  '/:requestId/resend',
  resendLimiter,
  validate({ params: telegramRequestParams }),
  controller.resend,
);

/** Mounted at /telegram. */
export const telegramWebhookRoutes: Router = Router();

const requireWebhookSecret: RequestHandler = (req, _res, next) => {
  // Hashing first gives timingSafeEqual the equal lengths it needs.
  const digest = (value: string) => Buffer.from(sha256(value));
  const received = req.get('X-Telegram-Bot-Api-Secret-Token') ?? '';
  if (!timingSafeEqual(digest(received), digest(env.TELEGRAM_WEBHOOK_SECRET ?? ''))) {
    throw new AppError('UNAUTHORIZED');
  }
  next();
};

// Only in webhook mode: creating the callback also stops the bot from being polled.
if (env.TELEGRAM_MODE === 'webhook') {
  const handleUpdate = webhookCallback(bot, 'express');
  // `bot.catch` covers polling only. Left to the error handler, the raw error would put the bot token
  // in the logs; like polling, a failed update is logged and dropped rather than redelivered.
  telegramWebhookRoutes.post('/webhook', requireWebhookSecret, async (req, res) => {
    try {
      await handleUpdate(req, res);
    } catch (err) {
      logUpdateFailure(err);
      if (!res.headersSent) res.status(200).end();
    }
  });
}
