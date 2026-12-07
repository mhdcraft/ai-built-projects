import type { ForgotPasswordInput, ResetPasswordInput } from '@inv/shared';
import { AppError } from '../../errors/app-error.js';
import { randomToken, sha256 } from '../../lib/crypto.js';
import { sendResetEmail } from '../../lib/mailer.js';
import { hashPassword } from '../../lib/password.js';
import { User } from '../users/user.model.js';
import { resendVerification } from './email-verification.service.js';

const RESET_TTL_MS = 30 * 60 * 1000;
const RESET_COOLDOWN_MS = 60 * 1000;

/** Replaces any older token. Does nothing for an unknown or unverified user, or within the cooldown. */
async function sendResetLink(email: string): Promise<void> {
  const token = randomToken();
  // The send time is the expiry minus the lifetime, so no extra field is needed.
  const sentBefore = new Date(Date.now() + RESET_TTL_MS - RESET_COOLDOWN_MS);
  // The cooldown is part of the filter, so parallel requests cannot send twice.
  const user = await User.findOneAndUpdate(
    {
      email,
      emailVerified: true,
      $or: [{ resetTokenExpiresAt: null }, { resetTokenExpiresAt: { $lte: sentBefore } }],
    },
    { $set: { resetTokenHash: sha256(token), resetTokenExpiresAt: new Date(Date.now() + RESET_TTL_MS) } },
    { new: true },
  );
  // Not awaited: a slow mail server must not make a known address answer later than an unknown one.
  if (user) void sendResetEmail({ to: user.email, name: user.name, token });
}

/**
 * Emails a reset link to a verified user. A pending, unverified one gets a verification link instead,
 * since a password needs a verified email. Anyone else is silently ignored. Both updates run for
 * every address, so response times do not tell the cases apart.
 */
export async function requestPasswordReset({ email }: ForgotPasswordInput): Promise<void> {
  await Promise.all([sendResetLink(email), resendVerification(email)]);
}

/** Single use: one atomic update checks the token, sets the password and ends every session. */
export async function resetPassword({ token, newPassword }: ResetPasswordInput): Promise<void> {
  const passwordHash = await hashPassword(newPassword);
  const user = await User.findOneAndUpdate(
    { resetTokenHash: sha256(token), resetTokenExpiresAt: { $gt: new Date() }, emailVerified: true },
    {
      $set: { passwordHash },
      $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 },
      $inc: { sessionVersion: 1 },
    },
  );
  if (!user) throw new AppError('RESET_TOKEN_INVALID');
}
