import type { SettingsUpdateInput } from '@inv/shared';
import type { Request, Response } from 'express';
import * as settingsService from './settings.service.js';

export async function get(_req: Request, res: Response) {
  res.json(await settingsService.get());
}

export async function update(req: Request, res: Response) {
  res.json(await settingsService.update(req.user?._id ?? '', req.body as SettingsUpdateInput));
}
