import type { StockStatus } from '@inv/shared';

/** The one definition of the rule: out at 0, low up to the threshold, in stock above it. */
export function stockStatusOf(quantity: number, threshold: number): StockStatus {
  if (quantity <= 0) return 'out_of_stock';
  return quantity <= threshold ? 'low_stock' : 'in_stock';
}

/** The same rule as a Mongo condition on `quantity`, for the list filter. */
export function quantityFilterFor(status: StockStatus, threshold: number): Record<string, number> {
  if (status === 'out_of_stock') return { $lte: 0 };
  if (status === 'low_stock') return { $gt: 0, $lte: threshold };
  return { $gt: threshold };
}

/** Out of stock and low stock together: everything up to the threshold. */
export function restockQuantityFilter(threshold: number): Record<string, number> {
  return { $lte: threshold };
}
