// Sub-PRD 01: users, Profile and the Users admin page.
import { z } from 'zod';
import { ROLES, USER_ACTIONS, USER_STATUSES } from '../enums.js';
import {
  isoDate,
  objectId,
  paginated,
  paginationQuery,
  searchParam,
  sortOrderParam,
  sortParam,
} from './common.js';
import { password, personName } from './auth.js';

export const roleSchema = z.enum(ROLES);
export const userStatusSchema = z.enum(USER_STATUSES);

/** A user as the API returns it. Never contains hashes or tokens. */
export const userDto = z.object({
  _id: objectId,
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  status: userStatusSchema,
  emailVerified: z.boolean(),
  telegramLinked: z.boolean(),
  telegramUsername: z.string().nullable(),
  /** False for Telegram-only users; Profile then offers «Set a password» (sub-PRD 07). */
  hasPassword: z.boolean(),
  approvedAt: isoDate.nullable(),
  createdAt: isoDate,
});
export type UserDto = z.infer<typeof userDto>;

/** GET /auth/me */
export const meDto = userDto;
export type MeDto = UserDto;

/** GET /users */
export const usersQuerySchema = paginationQuery.extend({
  status: userStatusSchema.default('pending'),
  search: searchParam,
  sort: sortParam(['createdAt'], 'createdAt'),
  order: sortOrderParam('desc'),
});
export type UsersQuery = z.infer<typeof usersQuerySchema>;

export const usersListDto = paginated(userDto);
export type UsersListDto = z.infer<typeof usersListDto>;

/**
 * PATCH /users/:id. Either a status action (approve may also set the role, default staff),
 * or a role change on its own.
 */
export const userActionSchema = z
  .object({
    action: z.enum(USER_ACTIONS).optional(),
    role: roleSchema.optional(),
  })
  .refine((v) => v.action !== undefined || v.role !== undefined, {
    message: 'عملیات یا نقش را مشخص کنید',
  });
export type UserActionInput = z.infer<typeof userActionSchema>;

/** PATCH /profile. Changing the password needs the current one; Telegram-only users use the reset email. */
export const profileUpdateSchema = z
  .object({
    name: personName.optional(),
    currentPassword: z.string().min(1, 'رمز عبور فعلی را وارد کنید').optional(),
    newPassword: password.optional(),
  })
  .refine((v) => v.name !== undefined || v.newPassword !== undefined, {
    message: 'چیزی برای تغییر وجود ندارد',
  })
  .refine((v) => v.newPassword === undefined || v.currentPassword !== undefined, {
    message: 'رمز عبور فعلی را وارد کنید',
    path: ['currentPassword'],
  });
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
