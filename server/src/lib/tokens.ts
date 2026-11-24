import type { CookieOptions, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../errors/app-error.js';

export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';
/** The refresh cookie is only sent to the refresh route, so ordinary requests never carry it. */
export const REFRESH_COOKIE_PATH = '/api/auth/refresh';

const ACCESS_TTL_SECONDS = 60 * 60;
const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;

type TokenType = 'access' | 'refresh';

interface TokenPayload {
  sub: string;
  typ: TokenType;
}

const SECRETS: Record<TokenType, string> = {
  access: env.JWT_ACCESS_SECRET,
  refresh: env.JWT_REFRESH_SECRET,
};

function sign(userId: string, typ: TokenType, expiresIn: number): string {
  // The role is deliberately not in the token: the user is loaded on every request, so a role
  // change or a block applies immediately.
  return jwt.sign({ typ } satisfies Pick<TokenPayload, 'typ'>, SECRETS[typ], {
    subject: userId,
    expiresIn,
    algorithm: 'HS256',
  });
}

/** Returns the user id of a valid token of the given type, or throws UNAUTHORIZED. */
export function verifyToken(token: unknown, typ: TokenType): string {
  if (typeof token !== 'string' || token === '') throw new AppError('UNAUTHORIZED');
  try {
    const payload = jwt.verify(token, SECRETS[typ], { algorithms: ['HS256'] });
    if (typeof payload === 'string' || payload['typ'] !== typ || typeof payload.sub !== 'string') {
      throw new AppError('UNAUTHORIZED');
    }
    return payload.sub;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError('UNAUTHORIZED');
  }
}

function baseCookie(maxAgeSeconds: number): CookieOptions {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: maxAgeSeconds * 1000,
  };
}

/** Sets both auth cookies. Tokens never go in a response body. */
export function setAuthCookies(res: Response, userId: string): void {
  res.cookie(ACCESS_COOKIE, sign(userId, 'access', ACCESS_TTL_SECONDS), {
    ...baseCookie(ACCESS_TTL_SECONDS),
    path: '/',
  });
  res.cookie(REFRESH_COOKIE, sign(userId, 'refresh', REFRESH_TTL_SECONDS), {
    ...baseCookie(REFRESH_TTL_SECONDS),
    path: REFRESH_COOKIE_PATH,
  });
}

/** Browsers only remove a cookie when the clear uses the same path it was set with. */
export function clearAuthCookies(res: Response): void {
  const { maxAge: _maxAge, ...options } = baseCookie(0);
  res.clearCookie(ACCESS_COOKIE, { ...options, path: '/' });
  res.clearCookie(REFRESH_COOKIE, { ...options, path: REFRESH_COOKIE_PATH });
}
