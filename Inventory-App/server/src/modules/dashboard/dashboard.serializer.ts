import {
  kpisDto,
  movementsChartDto,
  movementSummaryDto,
  restockDto,
  stockValueDto,
  type ChartMetric,
  type KpisDto,
  type MovementsChartDto,
  type MovementSummaryDto,
  type RestockDto,
  type Role,
  type StockValueDto,
} from '@inv/shared';
import { decimalToNumber } from '../../lib/decimal.js';
import { stockStatusOf } from '../../lib/stock-status.js';
import type * as dashboardService from './dashboard.service.js';

type Result<K extends keyof typeof dashboardService> = Awaited<ReturnType<(typeof dashboardService)[K]>>;

// Admin-only figures are left out of Staff responses entirely, not sent as null.

export function serializeKpis({ stockValueAtCost, ...kpis }: Result<'getKpis'>, role: Role): KpisDto {
  return kpisDto.parse({ ...kpis, ...(role === 'admin' && { stockValueAtCost }) });
}

export function serializeSummary(
  { income, receivedValue, profit }: Result<'getMovementSummary'>,
  role: Role,
): MovementSummaryDto {
  return movementSummaryDto.parse({ income, ...(role === 'admin' && { receivedValue, profit }) });
}

export function serializeChart(
  points: Result<'getMovementsChart'>,
  metric: ChartMetric,
  role: Role,
): MovementsChartDto {
  // In Toman, what was received is priced at cost.
  const hideReceived = metric === 'value' && role !== 'admin';
  return movementsChartDto.parse(
    hideReceived ? points.map(({ date, shipped }) => ({ date, shipped })) : points,
  );
}

export function serializeStockValue(rows: Result<'getStockValueByCategory'>): StockValueDto {
  return stockValueDto.parse(
    rows.map(({ category, value }) => ({
      category: { _id: category._id.toString(), title: category.title },
      value,
    })),
  );
}

export function serializeRestock({ docs, threshold }: Result<'listRestock'>): RestockDto {
  return restockDto.parse(
    docs.map((doc) => {
      const quantity = decimalToNumber(doc.quantity);
      return {
        _id: doc._id.toString(),
        title: doc.title,
        sku: doc.sku,
        unit: doc.unit,
        quantity,
        stockStatus: stockStatusOf(quantity, threshold),
        imageUrl: doc.imageUrl ?? null,
        supplier: doc.supplier
          ? {
              _id: doc.supplier._id.toString(),
              name: doc.supplier.name,
              isArchived: doc.supplier.isArchived,
            }
          : null,
      };
    }),
  );
}
