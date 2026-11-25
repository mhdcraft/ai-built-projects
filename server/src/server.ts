import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDb, disconnectDb } from './lib/db.js';
import { logger } from './lib/logger.js';
import { bot, startPolling, stopPolling } from './lib/telegram.js';
import { registerTelegramHandlers } from './modules/telegram/telegram.handlers.js';

async function main() {
  await connectDb(env.MONGO_URI);
  registerTelegramHandlers(bot);
  const server = createApp().listen(env.PORT, () => {
    logger.info(`API listening on http://localhost:${env.PORT}`);
  });

  if (env.TELEGRAM_MODE === 'polling') startPolling();

  const shutdown = (signal: string) => {
    logger.info({ signal }, 'Shutting down');
    server.close(() => {
      void stopPolling()
        .then(disconnectDb)
        .finally(() => process.exit(0));
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err: unknown) => {
  logger.fatal({ err }, 'Server failed to start');
  process.exit(1);
});
