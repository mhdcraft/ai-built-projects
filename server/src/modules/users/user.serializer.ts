import { userDto, type UserDto } from '@inv/shared';
import type { UserDoc } from './user.model.js';

/** User document → shared DTO. No hashes or tokens ever leave the server. */
export function serializeUser(user: UserDoc): UserDto {
  return userDto.parse({
    _id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    emailVerified: user.emailVerifiedAt != null,
    telegramLinked: user.telegramUserId != null,
    telegramUsername: user.telegramUsername ?? null,
    hasPassword: user.passwordHash != null,
    approvedAt: user.approvedAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  });
}
