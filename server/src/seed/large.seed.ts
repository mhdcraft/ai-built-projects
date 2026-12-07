// `--size=large`: bulk data on top of the normal seed, for checking the 300 ms target (sub-PRD 06).
import { productCreateSchema, UNITS } from '@inv/shared';
import { Category } from '../modules/categories/category.model.js';
import { StockMovement } from '../modules/movements/movement.model.js';
import { applyMovement } from '../modules/movements/movement.service.js';
import { Product } from '../modules/products/product.model.js';
import { createProduct } from '../modules/products/product.service.js';
import { loadPeople, planProduct, type People, type Target } from './movements.seed.js';
import { createRandom, DEFAULT_SEED } from './random.js';
import type { Seeder } from './registry.js';

const PRODUCTS = 10_000;
/** Products handled at once. Each one's own movements still go in one by one, oldest first. */
const BATCH = 50;
/** Between the opening and closing movement, so a product averages about ten. */
const MOVES: [number, number] = [7, 9];

// Not `PRD-`, so the «Generate» button's numbering is left alone.
const skuFor = (n: number) => `BULK-${String(n).padStart(6, '0')}`;
const targetFor = (n: number): Target => (n % 20 === 0 ? 'out' : n % 7 === 0 ? 'low' : 'in');

interface Context {
  people: People;
  categoryIds: readonly string[];
  now: number;
}

async function seedProduct(n: number, existingId: string | undefined, ctx: Context): Promise<number> {
  // Its own generator, so the data does not depend on which product of a batch finishes first.
  const random = createRandom(DEFAULT_SEED + n);
  const price = random.int(10, 2000) * 500;
  const input = productCreateSchema.parse({
    title: `کالای آزمایشی ${n}`,
    sku: skuFor(n),
    category: random.pick(ctx.categoryIds),
    supplier: random.pick(ctx.people.supplierIds),
    unit: random.pick(UNITS),
    price,
    costPrice: Math.round((price * 0.8) / 500) * 500,
  });
  const id = existingId ?? (await createProduct(ctx.people.admin, input)).doc._id.toString();
  const product = await Product.findById(id);
  if (!product) throw new Error(`Bulk product ${input.sku} disappeared.`);

  const planned = planProduct(random, product, targetFor(n), ctx.people, ctx.now, MOVES);
  for (const { productId, type, change, meta, actor } of planned) {
    await applyMovement(productId, type, change, meta, actor);
  }
  return planned.length;
}

export const largeSeeder: Seeder = {
  name: 'large',
  async run({ size, logger }) {
    if (size !== 'large') return;

    const [people, categories, existing] = await Promise.all([
      loadPeople(),
      Category.find({}, { _id: 1 }).sort({ title: 1 }),
      Product.find({ sku: /^BULK-/ }, { sku: 1 }),
    ]);
    if (categories.length === 0) throw new Error('Seed the catalog first: no category.');
    const ctx = { people, categoryIds: categories.map((c) => c._id.toString()), now: Date.now() };

    const idBySku = new Map(existing.map((p) => [p.sku, p._id.toString()]));
    // Movements are append-only, so a product that has any history is left as it is.
    const moved = new Set(
      (await StockMovement.distinct('product', { product: { $in: existing.map((p) => p._id) } })).map(String),
    );

    let movements = 0;
    let products = 0;
    for (let first = 1; first <= PRODUCTS; first += BATCH) {
      const batch = Array.from({ length: Math.min(BATCH, PRODUCTS - first + 1) }, (_, i) => first + i)
        .map((n) => ({ n, id: idBySku.get(skuFor(n)) }))
        .filter(({ id }) => !id || !moved.has(id));
      const counts = await Promise.all(batch.map(({ n, id }) => seedProduct(n, id, ctx)));
      products += counts.length;
      movements += counts.reduce((sum, count) => sum + count, 0);
      if ((first - 1) % 1000 === 0) logger.info({ products, movements }, 'Bulk data so far');
    }
    logger.info({ products, movements }, 'Bulk data seeded');
  },
};
