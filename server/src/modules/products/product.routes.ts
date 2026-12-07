import {
  idParams,
  movementCreateSchema,
  productCreateSchema,
  productMovementsQuerySchema,
  productsQuerySchema,
  productUpdateSchema,
} from '@inv/shared';
import { Router } from 'express';
import { requireAuth } from '../../middleware/require-auth.js';
import { uploadProductImage } from '../../middleware/upload.js';
import { validate } from '../../middleware/validate.js';
import * as movementController from '../movements/movement.controller.js';
import * as controller from './product.controller.js';

export const productRoutes: Router = Router();

productRoutes.use(requireAuth);

// Static paths (/next-sku here, /archived in 05) must be declared before /:id.
productRoutes.get('/next-sku', controller.getNextSku);
productRoutes.get('/', validate({ query: productsQuerySchema }), controller.list);
// Create and edit are multipart/form-data: the upload middleware must run before validation.
productRoutes.post('/', uploadProductImage, validate({ body: productCreateSchema }), controller.create);
productRoutes.get('/:id', validate({ params: idParams }), controller.getOne);
productRoutes.patch(
  '/:id',
  uploadProductImage,
  validate({ params: idParams, body: productUpdateSchema }),
  controller.update,
);
productRoutes.delete('/:id/image', validate({ params: idParams }), controller.removeImage);
productRoutes.get(
  '/:id/movements',
  validate({ params: idParams, query: productMovementsQuerySchema }),
  movementController.listForProduct,
);
productRoutes.post(
  '/:id/movements',
  validate({ params: idParams, body: movementCreateSchema }),
  movementController.create,
);
