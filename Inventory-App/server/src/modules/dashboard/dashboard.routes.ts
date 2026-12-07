import { dashboardRangeSchema, movementsChartQuerySchema, restockQuerySchema } from '@inv/shared';
import { Router } from 'express';
import { requireAuth } from '../../middleware/require-auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './dashboard.controller.js';

// Read-only for every role; the serializer drops what Staff may not see.
export const dashboardRoutes: Router = Router();

dashboardRoutes.use(requireAuth);

dashboardRoutes.get('/kpis', controller.kpis);
dashboardRoutes.get(
  '/movement-summary',
  validate({ query: dashboardRangeSchema }),
  controller.movementSummary,
);
dashboardRoutes.get(
  '/movements-chart',
  validate({ query: movementsChartQuerySchema }),
  controller.movementsChart,
);
dashboardRoutes.get('/stock-value', controller.stockValue);
dashboardRoutes.get('/restock', validate({ query: restockQuerySchema }), controller.restock);
