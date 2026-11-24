import type { UserDto } from '@inv/shared';

declare global {
  namespace Express {
    interface Request {
      /** Set by `requireAuth` (task 01) for every authenticated request. */
      user?: Pick<UserDto, '_id' | 'name' | 'role' | 'status'>;
    }
  }
}

export {};
