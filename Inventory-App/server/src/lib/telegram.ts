import { Bot, BotError } from 'grammy';
import { env } from '../config/env.js';
import { logger } from './logger.js';
import { isOutboundSuppressed } from './outbound.js';

/** The one bot instance. Handlers are registered by server.ts. */
export const bot = new Bot(env.TELEGRAM_BOT_TOKEN);

const STOP_TIMEOUT_MS = 3000;

// Only the message is logged: the network error grammY wraps carries the request URL, and that URL
// contains the bot token.
function reason(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/** The only way a bot error may be logged. A grammY `BotError` also carries the token. */
export function logUpdateFailure(err: unknown): void {
  const cause = err instanceof BotError ? err.error : err;
  logger.error({ reason: reason(cause) }, 'Telegram update failed');
}

bot.catch(logUpdateFailure);

/** Never throws: a failed message is logged and must not fail the request that sent it. */
export async function sendMessage(chatId: string, text: string): Promise<void> {
  if (isOutboundSuppressed()) return;
  try {
    await bot.api.sendMessage(chatId, text);
  } catch (err) {
    logger.error({ reason: reason(err), chatId }, 'Telegram message failed');
  }
}

/** Not awaited: polling runs until stopped, and its failure must not take the API down. */
export function startPolling(): void {
  bot
    .start({
      allowed_updates: ['message'],
      onStart: ({ username }) => logger.info({ username }, 'Telegram bot polling'),
    })
    .catch((err: unknown) => {
      logger.error({ reason: reason(err) }, 'Telegram polling stopped; restart the server to retry');
    });
}

/** Safe when polling never started. Gives up after a few seconds so shutdown cannot hang. */
export async function stopPolling(): Promise<void> {
  if (!bot.isRunning()) return;
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, STOP_TIMEOUT_MS).unref());
  await Promise.race([bot.stop(), timeout]).catch((err: unknown) => {
    logger.warn({ reason: reason(err) }, 'Telegram polling did not stop cleanly');
  });
}
