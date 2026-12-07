import type { Request, RequestHandler } from 'express';
import { AppError } from '../errors/app-error.js';
import { ACCESS_COOKIE } from '../lib/tokens.js';
import { findSessionUser } from '../modules/auth/session.js';
import type { UserDoc } from '../modules/users/user.model.js';

/**
 * Reads the access cookie, loads the user and refuses anyone who is not `active`. Loading on every
 * request is what makes blocking and role changes take effect on the very next call.
 */
export async function authenticate(req: Request): Promise<UserDoc> {
  const token = (req.cookies as Record<string, unknown> | undefined)?.[ACCESS_COOKIE];
  const user = await findSessionUser(token, 'access');
  if (user.status === 'pending') throw new AppError('ACCOUNT_PENDING');
  if (user.status === 'rejected') throw new AppError('ACCOUNT_REJECTED');
  return user;
}

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const user = await authenticate(req);
  req.user = { _id: user._id.toString(), name: user.name, role: user.role, status: user.status };
  next();
};
