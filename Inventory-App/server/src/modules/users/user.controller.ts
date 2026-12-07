import { usersListDto, type UserActionInput, type UsersQuery } from '@inv/shared';
import type { Request, Response } from 'express';
import * as userAdminService from './user-admin.service.js';
import { serializeUser } from './user.serializer.js';

export async function list(req: Request, res: Response) {
  const result = await userAdminService.listUsers(req.query as unknown as UsersQuery);
  res.json(usersListDto.parse({ ...result, items: result.items.map(serializeUser) }));
}

export async function update(req: Request, res: Response) {
  const user = await userAdminService.applyUserAction(
    req.user?._id ?? '',
    req.params['id'] as string,
    req.body as UserActionInput,
  );
  res.json(serializeUser(user));
}
