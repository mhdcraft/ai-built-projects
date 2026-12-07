import type { Role, UserStatus } from '@inv/shared';
import type { Types } from 'mongoose';
import { AppError } from '../../errors/app-error.js';
import { hashPassword } from '../../lib/password.js';
import { User, type UserDoc } from './user.model.js';

export interface NewUser {
  name: string;
  email: string;
  /** Plain password; hashed here. Omit for a Telegram-only user. */
  password?: string;
  role?: Role;
  status?: UserStatus;
  verified?: boolean;
  telegram?: { userId: string; chatId: string; username?: string };
}

export async function findUserById(id: string): Promise<UserDoc | null> {
  return User.findById(id);
}

export async function findUserByEmail(email: string): Promise<UserDoc | null> {
  return User.findOne({ email: email.toLowerCase() });
}

export async function findUserByTelegramId(telegramUserId: string): Promise<UserDoc | null> {
  return User.findOne({ telegramUserId });
}

/** Keeps the chat the bot writes to, and the displayed username, as Telegram currently has them. */
export async function updateTelegramProfile(
  user: UserDoc,
  telegram: { chatId: string; username?: string },
): Promise<void> {
  user.telegramChatId = telegram.chatId;
  user.telegramUsername = telegram.username;
  if (user.isModified()) await user.save();
}

/**
 * Attaches a Telegram account to an active user who has none. Null when they have one by now. An
 * account that belongs to someone else breaks the unique index: TELEGRAM_ALREADY_LINKED.
 */
export async function linkTelegram(
  userId: Types.ObjectId,
  telegram: { userId: string; chatId: string; username?: string },
): Promise<UserDoc | null> {
  return User.findOneAndUpdate(
    { _id: userId, status: 'active', telegramUserId: null },
    {
      $set: {
        telegramUserId: telegram.userId,
        telegramChatId: telegram.chatId,
        ...(telegram.username && { telegramUsername: telegram.username }),
      },
    },
    { new: true },
  );
}

/**
 * Detaches Telegram from an active user. Needs a password so the account keeps a way to log in:
 * PASSWORD_REQUIRED otherwise, TELEGRAM_NOT_LINKED when there is nothing to detach. One atomic
 * update, so a concurrent change cannot slip between the check and the write.
 */
export async function unlinkTelegram(userId: string): Promise<UserDoc> {
  // $unset, not null: the unique index only covers string values, and a freed ID can be linked again.
  const updated = await User.findOneAndUpdate(
    { _id: userId, status: 'active', telegramUserId: { $type: 'string' }, passwordHash: { $type: 'string' } },
    { $unset: { telegramUserId: '', telegramChatId: '', telegramUsername: '' } },
    { new: true },
  );
  if (updated) return updated;
  const user = await User.findById(userId);
  if (!user || user.telegramUserId == null) throw new AppError('TELEGRAM_NOT_LINKED');
  throw new AppError('PASSWORD_REQUIRED');
}

/** Creates a user. A taken email is DUPLICATE_EMAIL. */
export async function createUser(input: NewUser): Promise<UserDoc> {
  if (await findUserByEmail(input.email)) {
    throw new AppError('DUPLICATE_EMAIL', { fields: { email: new AppError('DUPLICATE_EMAIL').message } });
  }
  const status = input.status ?? 'pending';
  return User.create({
    name: input.name,
    email: input.email,
    ...(input.password !== undefined && { passwordHash: await hashPassword(input.password) }),
    role: input.role ?? 'staff',
    status,
    emailVerified: input.verified ?? false,
    ...(status === 'active' && { approvedAt: new Date() }),
    ...(input.telegram && {
      telegramUserId: input.telegram.userId,
      telegramChatId: input.telegram.chatId,
      ...(input.telegram.username && { telegramUsername: input.telegram.username }),
    }),
  });
}

/**
 * A Telegram sign-up whose email nobody has confirmed. A mistyped address would strand its Telegram
 * account, so signing up again from that account may replace it.
 */
export function isReplaceableSignup(user: UserDoc): boolean {
  return user.status === 'pending' && !user.emailVerified && !user.passwordHash;
}

/** Null when the user stopped being replaceable in the meantime. */
export async function replaceSignup(
  userId: Types.ObjectId,
  input: { name: string; email: string; chatId: string; username?: string },
): Promise<UserDoc | null> {
  return User.findOneAndUpdate(
    { _id: userId, status: 'pending', emailVerified: false, passwordHash: null },
    {
      $set: {
        name: input.name,
        email: input.email,
        telegramChatId: input.chatId,
        ...(input.username && { telegramUsername: input.username }),
      },
      // In the same write: the link sent to the old address must never verify the new one.
      $unset: {
        verifyTokenHash: 1,
        verifyTokenExpiresAt: 1,
        ...(!input.username && { telegramUsername: 1 }),
      },
    },
    { new: true },
  );
}

/** Seeds use this: an existing user is left exactly as it is, so a second run changes nothing. */
export async function createUserIfMissing(input: NewUser): Promise<{ user: UserDoc; created: boolean }> {
  const existing = await findUserByEmail(input.email);
  if (existing) return { user: existing, created: false };
  return { user: await createUser(input), created: true };
}

/**
 * The first Admin (`npm run seed:admin`). Creates an active, verified Admin, or repairs an existing
 * user with that email to be one. An existing password is never overwritten.
 */
export async function ensureAdmin(input: { name: string; email: string; password: string }) {
  const existing = await findUserByEmail(input.email);
  if (!existing) {
    const user = await createUser({ ...input, role: 'admin', status: 'active', verified: true });
    return { user, created: true };
  }
  existing.role = 'admin';
  existing.status = 'active';
  existing.emailVerified = true;
  existing.approvedAt ??= new Date();
  if (existing.isModified()) await existing.save();
  return { user: existing, created: false };
}
