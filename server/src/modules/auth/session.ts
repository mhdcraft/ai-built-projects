import { AppError } from '../../errors/app-error.js';
import { verifyToken } from '../../lib/tokens.js';
import type { UserDoc } from '../users/user.model.js';
import { findUserById } from '../users/user.service.js';

/**
 * The user a token still speaks for: UNAUTHORIZED when it is invalid, or was signed before their
 * last password change. Account status is the caller's to check.
 */
export async function findSessionUser(token: unknown, type: 'access' | 'refresh'): Promise<UserDoc> {
  const claims = verifyToken(token, type);
  const user = await findUserById(claims.userId);
  if (!user || user.sessionVersion !== claims.sessionVersion) throw new AppError('UNAUTHORIZED');
  return user;
}
