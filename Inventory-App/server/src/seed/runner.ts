import mongoose from 'mongoose';
import type { Logger } from 'pino';
import { z } from 'zod';
import { createRandom } from './random.js';
import type { Seeder } from './registry.js';

export const seedArgsSchema = z.object({
  reset: z.boolean().default(false),
  only: z.string().min(1).optional(),
  size: z.enum(['normal', 'large']).default('normal'),
});
export type SeedArgs = z.infer<typeof seedArgsSchema>;

/** `--reset`, `--only=<name>`, `--size=<normal|large>`. Unknown flags are an error. */
export function parseSeedArgs(argv: readonly string[]): SeedArgs {
  const raw: Record<string, unknown> = {};
  for (const arg of argv) {
    const match = /^--([a-z]+)(?:=(.*))?$/.exec(arg);
    const key = match?.[1];
    if (!key || !['reset', 'only', 'size'].includes(key)) throw new Error(`Unknown seed argument: ${arg}`);
    raw[key] = key === 'reset' ? true : match[2];
  }
  return seedArgsSchema.parse(raw);
}

export function assertSeedAllowed(nodeEnv: string): void {
  if (nodeEnv === 'production') {
    throw new Error('Refusing to seed: NODE_ENV=production. Use `npm run seed:admin` for the first Admin.');
  }
}

export interface RunSeedOptions {
  args: SeedArgs;
  seeders: readonly Seeder[];
  logger: Logger;
}

/** Runs the seeders on the current mongoose connection. Returns the names of the seeders that ran. */
export async function runSeed({ args, seeders, logger }: RunSeedOptions): Promise<string[]> {
  if (args.only && !seeders.some((s) => s.name === args.only)) {
    throw new Error(
      `Unknown seeder "${args.only}". Known: ${seeders.map((s) => s.name).join(', ') || '(none)'}`,
    );
  }
  if (args.reset) {
    await mongoose.connection.dropDatabase();
    logger.info({ db: mongoose.connection.name }, 'Database dropped');
  }

  const selected = args.only ? seeders.filter((s) => s.name === args.only) : seeders;
  const random = createRandom();
  for (const seeder of selected) {
    logger.info({ seeder: seeder.name }, 'Seeding');
    await seeder.run({ size: args.size, random, logger: logger.child({ seeder: seeder.name }) });
  }
  return selected.map((s) => s.name);
}
