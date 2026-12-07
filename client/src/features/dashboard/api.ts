import {
  kpisDto,
  movementsChartDto,
  movementSummaryDto,
  restockDto,
  stockValueDto,
  type DashboardRangeQuery,
  type MovementsChartQuery,
} from '@inv/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { dashboardKeys } from '@/lib/query-keys';

export function useKpis() {
  return useQuery({
    queryKey: dashboardKeys.detail('kpis'),
    queryFn: () => apiClient.get('/dashboard/kpis', { schema: kpisDto }),
  });
}

export function useMovementSummary({ days }: DashboardRangeQuery) {
  return useQuery({
    queryKey: dashboardKeys.list({ block: 'movement-summary', days }),
    queryFn: () =>
      apiClient.get('/dashboard/movement-summary', { query: { days }, schema: movementSummaryDto }),
    placeholderData: keepPreviousData,
  });
}

export function useMovementsChart({ days, metric }: MovementsChartQuery) {
  return useQuery({
    queryKey: dashboardKeys.list({ block: 'movements-chart', days, metric }),
    // The metric travels with its points: while the next one loads, old numbers keep their own format.
    queryFn: async () => ({
      metric,
      points: await apiClient.get('/dashboard/movements-chart', {
        query: { days, metric },
        schema: movementsChartDto,
      }),
    }),
    placeholderData: keepPreviousData,
  });
}

export function useStockValue() {
  return useQuery({
    queryKey: dashboardKeys.detail('stock-value'),
    queryFn: () => apiClient.get('/dashboard/stock-value', { schema: stockValueDto }),
  });
}

export function useRestock() {
  return useQuery({
    queryKey: dashboardKeys.detail('restock'),
    queryFn: () => apiClient.get('/dashboard/restock', { query: { limit: 10 }, schema: restockDto }),
  });
}
