import type { ProfileUpdateInput } from '@inv/shared';
import type { Request, Response } from 'express';
import { setAuthCookies } from '../../lib/tokens.js';
import { unlinkTelegram as unlinkTelegramService } from '../users/user.service.js';
import { serializeUser } from '../users/user.serializer.js';
import * as profileService from './profile.service.js';

export async function unlinkTelegram(req: Request, res: Response) {
  res.json(serializeUser(await unlinkTelegramService(req.user?._id ?? '')));
}

export async function update(req: Request, res: Response) {
  const input = req.body as ProfileUpdateInput;
  const user = await profileService.updateProfile(req.user?._id ?? '', input);
  // The password change ended every session; this device keeps its own.
  if (input.newPassword !== undefined) setAuthCookies(res, user);
  res.json(serializeUser(user));
}
