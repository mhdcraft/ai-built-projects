import { okResponse } from '@inv/shared';
import { Router } from 'express';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { profileRoutes } from '../modules/auth/profile.routes.js';
import { telegramAuthRoutes, telegramWebhookRoutes } from '../modules/telegram/telegram.routes.js';
import { categoryRoutes } from '../modules/categories/category.routes.js';
import { dashboardRoutes } from '../modules/dashboard/dashboard.routes.js';
import { movementRoutes } from '../modules/movements/movement.routes.js';
import { productRoutes } from '../modules/products/product.routes.js';
import { settingsRoutes } from '../modules/settings/settings.routes.js';
import { supplierRoutes } from '../modules/suppliers/supplier.routes.js';
import { userRoutes } from '../modules/users/user.routes.js';

/**
 * Every API route, mounted by app.ts under /api. Each feature task adds one line here for its
 * `modules/<feature>/<feature>.routes.ts`, e.g. `apiRouter.use('/products', productRoutes);`.
 * Order matters only inside a feature (static paths like /archived before /:id).
 */
export const apiRouter: Router = Router();

apiRouter.get('/health', (_req, res) => {
  res.json(okResponse.parse({ ok: true }));
});

// Feature routes (added by tasks 01–07):
apiRouter.use('/auth', authRoutes);
apiRouter.use('/auth/telegram', telegramAuthRoutes);
apiRouter.use('/telegram', telegramWebhookRoutes);
apiRouter.use('/users', userRoutes);
apiRouter.use('/profile', profileRoutes);
apiRouter.use('/categories', categoryRoutes);
apiRouter.use('/suppliers', supplierRoutes);
apiRouter.use('/settings', settingsRoutes);
apiRouter.use('/products', productRoutes);
apiRouter.use('/movements', movementRoutes);
apiRouter.use('/dashboard', dashboardRoutes);
