import { settingsUpdateSchema } from '@inv/shared';
import { Router } from 'express';
import { requireAuth } from '../../middleware/require-auth.js';
import { requireRole } from '../../middleware/require-role.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './settings.controller.js';

export const settingsRoutes: Router = Router();

settingsRoutes.use(requireAuth);

settingsRoutes.get('/', controller.get);
settingsRoutes.patch('/', requireRole('admin'), validate({ body: settingsUpdateSchema }), controller.update);
