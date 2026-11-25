import type { Role, UserStatus } from '@inv/shared';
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
    ...(input.verified && { emailVerifiedAt: new Date() }),
    ...(status === 'active' && { approvedAt: new Date() }),
    ...(input.telegram && {
      telegramUserId: input.telegram.userId,
      telegramChatId: input.telegram.chatId,
      ...(input.telegram.username && { telegramUsername: input.telegram.username }),
    }),
  });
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
  existing.emailVerifiedAt ??= new Date();
  existing.approvedAt ??= new Date();
  if (existing.isModified()) await existing.save();
  return { user: existing, created: false };
}
