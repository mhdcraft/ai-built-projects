import type { ProfileUpdateInput } from '@inv/shared';
import type { Request, Response } from 'express';
import { unlinkTelegram as unlinkTelegramService } from '../users/user.service.js';
import { serializeUser } from '../users/user.serializer.js';
import * as profileService from './profile.service.js';

export async function unlinkTelegram(req: Request, res: Response) {
  res.json(serializeUser(await unlinkTelegramService(req.user?._id ?? '')));
}

export async function update(req: Request, res: Response) {
  const user = await profileService.updateProfile(req.user?._id ?? '', req.body as ProfileUpdateInput);
  res.json(serializeUser(user));
}
