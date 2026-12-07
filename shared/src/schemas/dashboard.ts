// Sub-PRD 06: dashboard. Admin-only keys are left out (not null) for Staff.
import { z } from 'zod';
import { CHART_METRICS, DASHBOARD_RANGES } from '../enums.js';
import { categoryRef } from './category.js';
import { numberFromInput } from './common.js';
import { productDto } from './product.js';

/** `?days=7|30|90`, default 30. */
export const dashboardRangeSchema = z.object({
  days: numberFromInput(z.literal(DASHBOARD_RANGES, { error: 'بازه باید ۷، ۳۰ یا ۹۰ روز باشد' })).default(30),
});
export type DashboardRangeQuery = z.infer<typeof dashboardRangeSchema>;

/** GET /dashboard/kpis */
export const kpisDto = z.object({
  totalProducts: z.number().int(),
  stockValue: z.number().int(),
  stockValueAtCost: z.number().int().optional(),
  lowStock: z.number().int(),
  outOfStock: z.number().int(),
});
export type KpisDto = z.infer<typeof kpisDto>;

const periodValue = z.object({ current: z.number().int(), previous: z.number().int() });
export type PeriodValue = z.infer<typeof periodValue>;

/** GET /dashboard/movement-summary */
export const movementSummaryDto = z.object({
  income: periodValue,
  receivedValue: periodValue.optional(),
  profit: periodValue.optional(),
});
export type MovementSummaryDto = z.infer<typeof movementSummaryDto>;

/** GET /dashboard/movements-chart */
export const movementsChartQuerySchema = dashboardRangeSchema.extend({
  metric: z.enum(CHART_METRICS).default('units'),
});
export type MovementsChartQuery = z.infer<typeof movementsChartQuerySchema>;

/** One entry per day (Tehran days), zero-filled, oldest first. */
export const movementsChartDto = z.array(
  z.object({
    /** `YYYY-MM-DD` in Asia/Tehran. */
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    /** Left out for Staff in `value` mode, where it is priced at cost. */
    received: z.number().optional(),
    shipped: z.number(),
  }),
);
export type MovementsChartDto = z.infer<typeof movementsChartDto>;

/** GET /dashboard/stock-value */
export const stockValueDto = z.array(z.object({ category: categoryRef, value: z.number().int() }));
export type StockValueDto = z.infer<typeof stockValueDto>;

/** GET /dashboard/restock */
export const restockQuerySchema = z.object({
  limit: numberFromInput(z.number().int().min(1).max(50)).default(10),
});
export type RestockQuery = z.infer<typeof restockQuerySchema>;

export const restockItemDto = productDto.pick({
  _id: true,
  title: true,
  sku: true,
  unit: true,
  quantity: true,
  stockStatus: true,
  imageUrl: true,
  supplier: true,
});
export const restockDto = z.array(restockItemDto);
export type RestockDto = z.infer<typeof restockDto>;
