import { AppError } from '../../errors/app-error.js';
import { randomToken, sha256 } from '../../lib/crypto.js';
import { sendVerificationEmail } from '../../lib/mailer.js';
import { User, type UserDoc } from '../users/user.model.js';

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

function newVerification() {
  const token = randomToken();
  return {
    token,
    fields: {
      verifyTokenHash: sha256(token),
      verifyTokenExpiresAt: new Date(Date.now() + VERIFY_TTL_MS),
    },
  };
}

// Not awaited: a slow or failing mail server must not delay or fail the request.
function mail(user: UserDoc, token: string): void {
  void sendVerificationEmail({ to: user.email, name: user.name, token });
}

/** Stores a fresh token (replacing any older one) and emails its link. */
export async function issueVerification(user: UserDoc): Promise<void> {
  const { token, fields } = newVerification();
  // The address is part of the filter: if a parallel sign-up replacement changed it, a link mailed
  // to the old one must not verify the new one.
  const { matchedCount } = await User.updateOne({ _id: user._id, email: user.email }, { $set: fields });
  if (matchedCount > 0) mail(user, token);
}

/** Single use: one atomic update both checks the token and removes it. */
export async function verifyEmail(token: string): Promise<void> {
  const user = await User.findOneAndUpdate(
    { verifyTokenHash: sha256(token), verifyTokenExpiresAt: { $gt: new Date() } },
    { $set: { emailVerifiedAt: new Date() }, $unset: { verifyTokenHash: 1, verifyTokenExpiresAt: 1 } },
  );
  if (!user) throw new AppError('VERIFY_TOKEN_INVALID');
}

/**
 * Sends a new link to a pending, unverified user whose last one is at least 60 seconds old.
 * Anyone else is silently ignored; the caller answers the same way in every case.
 */
export async function resendVerification(email: string): Promise<void> {
  const { token, fields } = newVerification();
  // The send time is the expiry minus the lifetime, so no extra field is needed.
  const sentBefore = new Date(Date.now() + VERIFY_TTL_MS - RESEND_COOLDOWN_MS);
  // The cooldown is part of the filter, so parallel requests cannot send twice.
  const user = await User.findOneAndUpdate(
    {
      email,
      status: 'pending',
      emailVerifiedAt: null,
      $or: [{ verifyTokenExpiresAt: null }, { verifyTokenExpiresAt: { $lte: sentBefore } }],
    },
    { $set: fields },
    { new: true },
  );
  if (user) mail(user, token);
}
