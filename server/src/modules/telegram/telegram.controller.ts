import { telegramStartDto, type TelegramStartInput, type TelegramVerifyInput } from '@inv/shared';
import type { Request, Response } from 'express';
import { setAuthCookies } from '../../lib/tokens.js';
import { serializeUser } from '../users/user.serializer.js';
import * as otpService from './otp.service.js';
import { serializeOtpStatus } from './telegram.serializer.js';

export async function start(req: Request, res: Response) {
  const result = await otpService.startRequest(req.body as TelegramStartInput);
  res.status(201).json(telegramStartDto.parse(result));
}

export async function status(req: Request, res: Response) {
  const state = await otpService.getStatus(req.params['requestId'] as string);
  res.json(serializeOtpStatus(state));
}

export async function resend(req: Request, res: Response) {
  const state = await otpService.resendCode(req.params['requestId'] as string);
  res.json(serializeOtpStatus(state));
}

/** Login sets cookies; sign-up only creates the pending user. */
export async function verify(req: Request, res: Response) {
  const { purpose, user } = await otpService.verifyRequest(req.body as TelegramVerifyInput);
  if (purpose === 'login') setAuthCookies(res, user._id.toString());
  res.status(purpose === 'signup' ? 201 : 200).json(serializeUser(user));
}
