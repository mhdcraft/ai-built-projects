// Dev demo data for sub-PRD 05.

export interface SeedArchivedProduct {
  sku: string;
  /** How long ago it was archived. Its movement history ends before then. */
  daysAgo: number;
  /** Still holds stock, which shows the archive warning case; the others end at 0. */
  keepsStock: boolean;
}

// None of these is one of the products the movements seeder leaves without history.
export const SEED_ARCHIVED_PRODUCTS: readonly SeedArchivedProduct[] = [
  { sku: 'PRD-000003', daysAgo: 45, keepsStock: false },
  { sku: 'PRD-000013', daysAgo: 30, keepsStock: true },
  { sku: 'PRD-000027', daysAgo: 21, keepsStock: false },
  { sku: 'PRD-000042', daysAgo: 10, keepsStock: true },
  { sku: 'PRD-000053', daysAgo: 3, keepsStock: false },
];

/** One is still the default supplier of products; the other only has past receives. */
export const SEED_ARCHIVED_SUPPLIERS: readonly string[] = ['گروه صنعتی آریا', 'فروشگاه مرکزی'];
