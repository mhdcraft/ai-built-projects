import type { MovementType, Unit } from '@inv/shared';
import { StockMovement } from '../modules/movements/movement.model.js';
import { applyMovement, type MovementMeta } from '../modules/movements/movement.service.js';
import { Product, type ProductDoc } from '../modules/products/product.model.js';
import type { Actor } from '../modules/products/product.service.js';
import { Supplier } from '../modules/suppliers/supplier.model.js';
import { User } from '../modules/users/user.model.js';
import { SEED_ARCHIVED_PRODUCTS } from './data/archive.js';
import {
  SEED_ADDITION_NOTES,
  SEED_CUSTOMERS,
  SEED_RECEIVE_NOTES,
  SEED_REMOVAL_NOTES,
  SEED_SHIP_NOTES,
} from './data/movements.js';
import { SEED_PRODUCTS } from './data/products.js';
import type { SeedRandom } from './random.js';
import type { Seeder } from './registry.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const HISTORY_DAYS = 180;
/** Every 8th product gets no movements: it stays out of stock with its unit still editable. */
const UNTOUCHED_EVERY = 8;
/** Final stock of the products with history; with the untouched ones this is about 60/25/15. */
const OUT_COUNT = 3;
const LOW_COUNT = 15;

export type Target = 'in' | 'low' | 'out';

interface Planned {
  productId: string;
  type: MovementType;
  change: number;
  meta: MovementMeta & { occurredAt: Date };
  actor: Actor;
}

// Amounts per unit; kg moves in quarters (12.5, 3.25), the others in whole numbers.
const AMOUNTS: Record<
  Unit,
  Record<'initial' | 'receive' | 'ship' | 'fix' | 'low' | 'in', [number, number]>
> = {
  pcs: { initial: [30, 120], receive: [10, 60], ship: [1, 12], fix: [1, 3], low: [1, 5], in: [8, 60] },
  box: { initial: [10, 40], receive: [5, 20], ship: [1, 5], fix: [1, 2], low: [1, 5], in: [6, 30] },
  kg: { initial: [80, 400], receive: [40, 160], ship: [2, 48], fix: [1, 6], low: [4, 20], in: [24, 200] },
};
const STEP: Record<Unit, number> = { pcs: 1, box: 1, kg: 0.25 };
/** Stock is topped up only below this, so it hovers instead of piling up over 180 days. */
const REORDER_AT: Record<Unit, number> = { pcs: 30, box: 10, kg: 30 };

const amount = (random: SeedRandom, unit: Unit, kind: keyof (typeof AMOUNTS)['pcs']) =>
  random.int(...AMOUNTS[unit][kind]) * STEP[unit];

function shuffled<T>(random: SeedRandom, items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = random.int(0, i);
    [items[i], items[j]] = [items[j] as T, items[i] as T];
  }
  return items;
}

export interface People {
  admin: Actor;
  everyone: readonly Actor[];
  supplierIds: readonly string[];
}

/** The active users and suppliers that seeded movements are attributed to. */
export async function loadPeople(): Promise<People> {
  const [users, suppliers] = await Promise.all([
    User.find({ status: 'active' }).sort({ email: 1 }),
    Supplier.find({ isArchived: false }).sort({ name: 1 }),
  ]);
  const everyone = users.map((u) => ({ _id: u._id.toString(), role: u.role }));
  const admin = everyone.find((u) => u.role === 'admin');
  if (!admin) throw new Error('Seed users first: no active Admin.');
  if (suppliers.length === 0) throw new Error('Seed the catalog first: no active supplier.');
  return { admin, everyone, supplierIds: suppliers.map((s) => s._id.toString()) };
}

/** One product's 180 days up to `now`: initial stock, history, then a movement that lands on `target`. */
export function planProduct(
  random: SeedRandom,
  product: ProductDoc,
  target: Target,
  people: People,
  now: number,
  /** How many movements, as a range, between the opening and the closing one. */
  moves: [number, number] = [20, 34],
): Planned[] {
  const { unit } = product;
  const productId = product._id.toString();
  const start = now - HISTORY_DAYS * DAY_MS;
  const planned: Planned[] = [];
  let quantity = 0;

  const add = (type: MovementType, change: number, at: number, actor: Actor, meta: MovementMeta = {}) => {
    quantity += change;
    // A few rows are entered hours after they happened, to show the backdated marker.
    const backdated = (type === 'receive' || type === 'ship') && random.chance(0.02);
    const recordedAt = backdated ? Math.min(at + random.int(6, 30) * 60 * 60 * 1000, now) : at;
    planned.push({
      productId,
      type,
      change,
      actor,
      meta: { ...meta, occurredAt: new Date(at), recordedAt: new Date(recordedAt) },
    });
  };

  const receive = (change: number, at: number) => {
    const actor = random.pick(people.everyone);
    // Admin receives drift around the catalog cost (a cost of 0 stays 0).
    const unitCost = Math.round((product.costPrice * (random.int(92, 108) / 100)) / 500) * 500;
    add('receive', change, at, actor, {
      supplier: product.supplier?.toString() ?? random.pick(people.supplierIds),
      ...(actor.role === 'admin' && { unitCost }),
      ...(random.chance(0.2) && { description: random.pick(SEED_RECEIVE_NOTES) }),
    });
  };

  const ship = (change: number, at: number) =>
    add('ship', -change, at, random.pick(people.everyone), {
      ...(random.chance(0.5) && { customer: random.pick(SEED_CUSTOMERS) }),
      ...(random.chance(0.15) && { description: random.pick(SEED_SHIP_NOTES) }),
    });

  add('initial', amount(random, unit, 'initial'), start + random.int(0, 6 * 60) * 60_000, people.admin);

  // From the second day up to yesterday, in time order so the running quantity is the real one.
  const times = Array.from({ length: random.int(...moves) }, () =>
    Math.floor(start + DAY_MS + random.next() * (HISTORY_DAYS - 2) * DAY_MS),
  ).sort((a, b) => a - b);

  for (const [index, at] of times.entries()) {
    const roll = random.next();
    if (roll < 0.1) {
      const size = amount(random, unit, 'fix');
      const change = random.chance(0.4) || size > quantity ? size : -size;
      add('adjustment', change, at, random.pick(people.everyone), {
        ...(random.chance(0.8) && {
          description: random.pick(change > 0 ? SEED_ADDITION_NOTES : SEED_REMOVAL_NOTES),
        }),
      });
      continue;
    }
    const size = amount(random, unit, 'ship');
    // Products that end low or out stop being topped up near the end, so they run down.
    const winding = target !== 'in' && index >= times.length - 6;
    if (size > quantity || (!winding && quantity < REORDER_AT[unit] && roll < 0.7))
      receive(amount(random, unit, 'receive'), at);
    else ship(size, at);
  }

  const goal = target === 'out' ? 0 : amount(random, unit, target);
  const last = now - random.int(5, 20 * 60) * 60_000;
  if (goal > quantity) receive(goal - quantity, last);
  else if (goal < quantity) ship(quantity - goal, last);

  return planned;
}

export const movementsSeeder: Seeder = {
  name: 'movements',
  async run({ random, logger }) {
    const skus = SEED_PRODUCTS.map((_, index) => `PRD-${String(index + 1).padStart(6, '0')}`);
    const products = await Product.find({ sku: { $in: skus } }).sort({ sku: 1 });
    if (products.length === 0) throw new Error('Seed products first: none to move.');

    // Movements are append-only, so there is no upsert: any history at all means this already ran.
    if (await StockMovement.exists({ product: { $in: products.map((p) => p._id) } })) {
      logger.info('Movements exist; nothing to seed');
      return;
    }

    const people = await loadPeople();

    const stocked = products.filter((_, index) => index % UNTOUCHED_EVERY !== UNTOUCHED_EVERY - 1);
    const targets = shuffled<Target>(
      random,
      stocked.map((_, i) => (i < OUT_COUNT ? 'out' : i < OUT_COUNT + LOW_COUNT ? 'low' : 'in')),
    );

    const now = Date.now();
    // Everything is planned first and applied oldest first, so `quantityBefore` and `quantityAfter`
    // follow the timeline.
    const planned = stocked
      .flatMap((product, i) => {
        // A product the archive seeder retires stops moving before the day it is archived.
        const archived = SEED_ARCHIVED_PRODUCTS.find((a) => a.sku === product.sku);
        if (!archived) return planProduct(random, product, targets[i] ?? 'in', people, now);
        const target = archived.keepsStock ? 'in' : 'out';
        return planProduct(random, product, target, people, now - archived.daysAgo * DAY_MS);
      })
      .sort((a, b) => a.meta.occurredAt.getTime() - b.meta.occurredAt.getTime());

    for (const { productId, type, change, meta, actor } of planned) {
      await applyMovement(productId, type, change, meta, actor);
    }
    logger.info({ movements: planned.length, products: stocked.length }, 'Movements seeded');
  },
};
