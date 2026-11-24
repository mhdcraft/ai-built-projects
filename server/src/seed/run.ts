// `npm run seed -w @inv/server -- [--reset] [--only=<name>] [--size=<normal|large>]`
// Dev demo data only; refuses to run in production.
import { env } from '../config/env.js';
import { connectDb, disconnectDb } from '../lib/db.js';
import { logger } from '../lib/logger.js';
import { suppressOutbound } from '../lib/outbound.js';
import { seeders } from './registry.js';
import { assertSeedAllowed, parseSeedArgs, runSeed } from './runner.js';

async function main() {
  assertSeedAllowed(env.NODE_ENV);
  const args = parseSeedArgs(process.argv.slice(2));
  suppressOutbound();

  await connectDb(env.MONGO_URI);
  try {
    const ran = await runSeed({ args, seeders, logger });
    logger.info({ seeders: ran, ...args }, `Seed finished (${ran.length} seeders)`);
  } finally {
    await disconnectDb();
  }
}

main().catch((err: unknown) => {
  logger.fatal({ err }, 'Seed failed');
  process.exitCode = 1;
});
