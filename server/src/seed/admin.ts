// `npm run seed:admin`: creates the first Admin from ADMIN_* env vars. The only seed meant for production.
import { env } from '../config/env.js';
import { connectDb, disconnectDb } from '../lib/db.js';
import { logger } from '../lib/logger.js';
import { ensureAdmin } from '../modules/users/user.service.js';

async function main() {
  const { ADMIN_NAME: name, ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = env;
  if (!name || !email || !password) {
    throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in server/.env first.');
  }
  await connectDb(env.MONGO_URI);
  try {
    const { created } = await ensureAdmin({ name, email, password });
    logger.info({ email }, created ? 'Admin created' : 'Admin already exists (password left unchanged)');
  } finally {
    await disconnectDb();
  }
}

main().catch((err: unknown) => {
  logger.fatal({ err }, 'seed:admin failed');
  process.exitCode = 1;
});
