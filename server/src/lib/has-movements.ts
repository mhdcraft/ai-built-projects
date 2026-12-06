// Placeholder until the Movement model exists (sub-PRD 04), which replaces this body with a lookup
// of the given products' ids in the movements collection. One call per page, never one per row.
export async function findProductIdsWithMovements(_productIds: readonly string[]): Promise<Set<string>> {
  return new Set();
}
