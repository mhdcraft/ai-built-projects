import type { Bot } from 'grammy';
import { sendMessage } from '../../lib/telegram.js';
import { openRequest } from './otp.service.js';

const HELP = 'برای ورود یا ثبت‌نام، از صفحه ورود سایت «مدیریت انبار» شروع کنید.';

/** Handlers only parse the update; the rules live in otp.service. */
export function registerTelegramHandlers(bot: Bot): void {
  // Private chats only: a code posted in a group would be readable by everyone in it.
  bot.chatType('private').command('start', async (ctx) => {
    const chatId = String(ctx.chat.id);
    const token = ctx.match.trim();
    if (!token) {
      await sendMessage(chatId, HELP);
      return;
    }
    await openRequest(token, {
      telegramUserId: String(ctx.from.id),
      chatId,
      name: [ctx.from.first_name, ctx.from.last_name].filter(Boolean).join(' '),
      username: ctx.from.username,
    });
  });
}
