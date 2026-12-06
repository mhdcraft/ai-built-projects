// Active-product counts per category and per supplier. The Product model arrives in task 03, which
// fills these in with an `isArchived: false` aggregation; until then every count is 0.
export type CountBy = 'category' | 'supplier';

export async function countActiveProductsBy(
  _by: CountBy,
  ids: readonly string[],
): Promise<Map<string, number>> {
  return new Map(ids.map((id) => [id, 0]));
}
