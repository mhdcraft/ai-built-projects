import type { Logger } from 'pino';
import type { SeedRandom } from './random.js';
import { archiveSeeder } from './archive.seed.js';
import { catalogSeeder } from './catalog.seed.js';
import { largeSeeder } from './large.seed.js';
import { movementsSeeder } from './movements.seed.js';
import { productsSeeder } from './products.seed.js';
import { usersSeeder } from './users.seed.js';

export type SeedSize = 'normal' | 'large';

export interface SeedContext {
  size: SeedSize;
  random: SeedRandom;
  logger: Logger;
}

export interface Seeder {
  /** Used by `--only=<name>`. */
  name: string;
  run(ctx: SeedContext): Promise<void>;
}

/**
 * Seeders in dependency order: users → catalog → products → movements → archive → large (only with `--size=large`).
 * Each feature task appends its own `src/seed/<feature>.seed.ts` here.
 */
export const seeders: Seeder[] = [
  usersSeeder,
  catalogSeeder,
  productsSeeder,
  movementsSeeder,
  archiveSeeder,
  largeSeeder,
];
