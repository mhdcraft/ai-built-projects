import { idParams, userActionSchema, usersQuerySchema } from '@inv/shared';
import { Router } from 'express';
import { requireAuth } from '../../middleware/require-auth.js';
import { requireRole } from '../../middleware/require-role.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './user.controller.js';

export const userRoutes: Router = Router();

userRoutes.use(requireAuth, requireRole('admin'));

userRoutes.get('/', validate({ query: usersQuerySchema }), controller.list);
userRoutes.patch('/:id', validate({ params: idParams, body: userActionSchema }), controller.update);
