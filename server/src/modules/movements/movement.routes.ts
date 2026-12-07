import { movementsQuerySchema } from '@inv/shared';
import { Router } from 'express';
import { requireAuth } from '../../middleware/require-auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './movement.controller.js';

// The global log. A product's own history and recording a movement live under /products/:id.
export const movementRoutes: Router = Router();

movementRoutes.use(requireAuth);

movementRoutes.get('/creators', controller.creators);
movementRoutes.get('/', validate({ query: movementsQuerySchema }), controller.list);
