import { Types } from 'mongoose';
import { Product } from '../modules/products/product.model.js';

export type CountBy = 'category' | 'supplier';

/** Active (non-archived) products per category or per default supplier; ids with none count 0. */
export async function countActiveProductsBy(
  by: CountBy,
  ids: readonly string[],
): Promise<Map<string, number>> {
  const counts = new Map(ids.map((id) => [id, 0]));
  if (ids.length === 0) return counts;
  const rows = await Product.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { isArchived: false, [by]: { $in: ids.map((id) => new Types.ObjectId(id)) } } },
    { $group: { _id: `$${by}`, count: { $sum: 1 } } },
  ]);
  for (const row of rows) counts.set(row._id.toString(), row.count);
  return counts;
}
