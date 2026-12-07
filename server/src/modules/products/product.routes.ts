import {
  archivedProductsQuerySchema,
  idParams,
  movementCreateSchema,
  productCreateSchema,
  productMovementsQuerySchema,
  productsQuerySchema,
  productUpdateSchema,
} from '@inv/shared';
import { Router } from 'express';
import { requireAuth } from '../../middleware/require-auth.js';
import { requireRole } from '../../middleware/require-role.js';
import { uploadProductImage } from '../../middleware/upload.js';
import { validate } from '../../middleware/validate.js';
import * as movementController from '../movements/movement.controller.js';
import * as controller from './product.controller.js';

export const productRoutes: Router = Router();

productRoutes.use(requireAuth);

// Static paths must be declared before /:id.
productRoutes.get('/next-sku', controller.getNextSku);
productRoutes.get('/archived', validate({ query: archivedProductsQuerySchema }), controller.listArchived);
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
productRoutes.post('/:id/archive', requireRole('admin'), validate({ params: idParams }), controller.archive);
productRoutes.post('/:id/restore', requireRole('admin'), validate({ params: idParams }), controller.restore);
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
