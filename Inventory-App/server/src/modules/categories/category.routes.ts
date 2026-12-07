import { categoryCreateSchema, categoryUpdateSchema, idParams } from '@inv/shared';
import { Router } from 'express';
import { requireAuth } from '../../middleware/require-auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './category.controller.js';

export const categoryRoutes: Router = Router();

categoryRoutes.use(requireAuth);

categoryRoutes.get('/', controller.list);
categoryRoutes.post('/', validate({ body: categoryCreateSchema }), controller.create);
categoryRoutes.patch('/:id', validate({ params: idParams, body: categoryUpdateSchema }), controller.update);
