import type { ProfileUpdateInput } from '@inv/shared';
import { AppError } from '../../errors/app-error.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import type { UserDoc } from '../users/user.model.js';
import { findUserById } from '../users/user.service.js';

// VALIDATION_ERROR, never 401: the client would take a 401 for an expired session.
function currentPasswordError(message: string): AppError {
  return new AppError('VALIDATION_ERROR', { message, fields: { currentPassword: message } });
}

/**
 * The user's own changes: name, and password (which needs the current one). A new password ends
 * every session, so the caller must sign this one in again.
 */
export async function updateProfile(
  userId: string,
  { name, currentPassword, newPassword }: ProfileUpdateInput,
): Promise<UserDoc> {
  const user = await findUserById(userId);
  if (!user) throw new AppError('UNAUTHORIZED');

  if (newPassword !== undefined) {
    // A Telegram-only user sets their first password through the reset email (sub-PRD 07).
    if (!user.passwordHash) throw currentPasswordError('این حساب رمز عبور ندارد');
    if (!(await verifyPassword(currentPassword ?? '', user.passwordHash))) {
      throw currentPasswordError('رمز عبور فعلی درست نیست');
    }
    user.passwordHash = await hashPassword(newPassword);
    // A reset link asked for before this change must not undo it.
    user.resetTokenHash = undefined;
    user.resetTokenExpiresAt = undefined;
    user.sessionVersion += 1;
  }
  if (name !== undefined) user.name = name;
  await user.save();
  return user;
}
