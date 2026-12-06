import { idParams, supplierCreateSchema, suppliersQuerySchema, supplierUpdateSchema } from '@inv/shared';
import { Router } from 'express';
import { requireAuth } from '../../middleware/require-auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './supplier.controller.js';

export const supplierRoutes: Router = Router();

supplierRoutes.use(requireAuth);

// Static paths before /:id.
supplierRoutes.get('/options', controller.options);
supplierRoutes.get('/', validate({ query: suppliersQuerySchema }), controller.list);
supplierRoutes.post('/', validate({ body: supplierCreateSchema }), controller.create);
supplierRoutes.patch('/:id', validate({ params: idParams, body: supplierUpdateSchema }), controller.update);
