import type { DashboardRangeQuery, MovementsChartQuery, RestockQuery, Role } from '@inv/shared';
import type { Request, Response } from 'express';
import * as serializer from './dashboard.serializer.js';
import * as dashboardService from './dashboard.service.js';

// requireAuth runs before every dashboard route, so `req.user` is always set.
function roleOf(req: Request): Role {
  return req.user?.role ?? 'staff';
}

export async function kpis(req: Request, res: Response) {
  res.json(serializer.serializeKpis(await dashboardService.getKpis(), roleOf(req)));
}

export async function movementSummary(req: Request, res: Response) {
  const { days } = req.query as unknown as DashboardRangeQuery;
  res.json(serializer.serializeSummary(await dashboardService.getMovementSummary(days), roleOf(req)));
}

export async function movementsChart(req: Request, res: Response) {
  const { days, metric } = req.query as unknown as MovementsChartQuery;
  const points = await dashboardService.getMovementsChart(days, metric);
  res.json(serializer.serializeChart(points, metric, roleOf(req)));
}

export async function stockValue(_req: Request, res: Response) {
  res.json(serializer.serializeStockValue(await dashboardService.getStockValueByCategory()));
}

export async function restock(req: Request, res: Response) {
  const { limit } = req.query as unknown as RestockQuery;
  res.json(serializer.serializeRestock(await dashboardService.listRestock(limit)));
}
