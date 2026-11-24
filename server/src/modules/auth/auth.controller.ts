import type { LoginInput, SignupInput } from '@inv/shared';
import type { Request, Response } from 'express';
import { clearAuthCookies, REFRESH_COOKIE, setAuthCookies } from '../../lib/tokens.js';
import { serializeUser } from '../users/user.serializer.js';
import * as authService from './auth.service.js';

// Bodies carry only the user DTO; tokens travel in httpOnly cookies and never in a body.

export async function signup(req: Request, res: Response) {
  const user = await authService.signup(req.body as SignupInput);
  res.status(201).json(serializeUser(user));
}

export async function login(req: Request, res: Response) {
  const user = await authService.login(req.body as LoginInput);
  setAuthCookies(res, user._id.toString());
  res.json(serializeUser(user));
}

export async function refresh(req: Request, res: Response) {
  const user = await authService.refresh(
    (req.cookies as Record<string, unknown> | undefined)?.[REFRESH_COOKIE],
  );
  setAuthCookies(res, user._id.toString());
  res.status(204).end();
}

export function logout(_req: Request, res: Response) {
  clearAuthCookies(res);
  res.status(204).end();
}

export async function me(req: Request, res: Response) {
  const user = await authService.getMe(req.user?._id ?? '');
  res.json(serializeUser(user));
}
