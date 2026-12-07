import { StockMovement } from '../modules/movements/movement.model.js';

/** Which of these products have any movement. One call per page, never one per row. */
export async function findProductIdsWithMovements(productIds: readonly string[]): Promise<Set<string>> {
  const ids = await StockMovement.distinct('product', { product: { $in: productIds } });
  return new Set(ids.map(String));
}
