import { idParams, productsQuerySchema } from '@inv/shared';
import { Router } from 'express';
import { requireAuth } from '../../middleware/require-auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './product.controller.js';

export const productRoutes: Router = Router();

productRoutes.use(requireAuth);

// Static paths (/next-sku here, /archived in 05) must be declared before /:id.
productRoutes.get('/', validate({ query: productsQuerySchema }), controller.list);
productRoutes.get('/:id', validate({ params: idParams }), controller.getOne);
