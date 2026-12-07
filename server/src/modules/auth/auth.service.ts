import type { LoginInput, SignupInput } from '@inv/shared';
import { AppError } from '../../errors/app-error.js';
import { DUMMY_HASH, verifyPassword } from '../../lib/password.js';
import { verifyToken } from '../../lib/tokens.js';
import type { UserDoc } from '../users/user.model.js';
import { createUser, findUserByEmail, findUserById } from '../users/user.service.js';
import { issueVerification } from './email-verification.service.js';

/** Sign-up always creates a pending Staff user; only an Admin can activate it. */
export async function signup(input: SignupInput): Promise<UserDoc> {
  const user = await createUser({ name: input.name, email: input.email, password: input.password });
  await issueVerification(user);
  return user;
}

/**
 * Checks the password first and the account status second, so status is only revealed to someone
 * who knows the password. Unknown email and wrong password are indistinguishable.
 */
export async function login(input: LoginInput): Promise<UserDoc> {
  const user = await findUserByEmail(input.email);
  const matches = await verifyPassword(input.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user?.passwordHash || !matches) {
    throw new AppError('UNAUTHORIZED', { message: 'ایمیل یا رمز عبور اشتباه است' });
  }
  assertActive(user);
  return user;
}

/** A valid refresh token, not outdated by a password change, for a user who is still active. */
export async function refresh(refreshToken: unknown): Promise<UserDoc> {
  const claims = verifyToken(refreshToken, 'refresh');
  const user = await findUserById(claims.userId);
  if (!user || user.sessionVersion !== claims.sessionVersion) throw new AppError('UNAUTHORIZED');
  assertActive(user);
  return user;
}

export async function getMe(userId: string): Promise<UserDoc> {
  const user = await findUserById(userId);
  if (!user) throw new AppError('UNAUTHORIZED');
  return user;
}

/** Refuses anyone who may not log in, whichever method they used. */
export function assertActive(user: UserDoc): void {
  if (user.status === 'rejected') throw new AppError('ACCOUNT_REJECTED');
  if (user.status === 'pending') {
    // Verifying is the one thing a pending user can do themselves, so it is reported first.
    throw new AppError(user.emailVerified ? 'ACCOUNT_PENDING' : 'EMAIL_NOT_VERIFIED');
  }
}
