import { UNIT_LABELS_FA, type StockStatus, type Unit } from '@inv/shared';
import { logger } from '../../lib/logger.js';
import { isOutboundSuppressed } from '../../lib/outbound.js';
import { stockStatusOf } from '../../lib/stock-status.js';
import { sendMessage } from '../../lib/telegram.js';
import * as settingsService from '../settings/settings.service.js';
import { User } from '../users/user.model.js';

// A crossing is a move to a worse status: In → Low, In → Out or Low → Out.
const SEVERITY: Record<StockStatus, number> = { in_stock: 0, low_stock: 1, out_of_stock: 2 };
const HEADLINES: Record<StockStatus, string> = {
  in_stock: 'موجود',
  low_stock: '⚠️ کم‌موجود',
  out_of_stock: '⛔️ ناموجود',
};

const numberFormat = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 });

export interface AlertProduct {
  title: string;
  sku: string;
  unit: Unit;
}

/**
 * Tells every active Admin with a linked Telegram that a product just became low or ran out. Runs
 * after the movement is saved and is not awaited, so it never throws.
 */
export async function checkAndNotify(
  before: number,
  after: number,
  product: AlertProduct,
  actor: { _id: string },
): Promise<void> {
  // Seeding sends nothing, so there is no point querying for it either.
  if (isOutboundSuppressed()) return;
  try {
    const { lowStockThreshold, lowStockAlerts } = await settingsService.get();
    if (!lowStockAlerts) return;
    const status = stockStatusOf(after, lowStockThreshold);
    if (SEVERITY[status] <= SEVERITY[stockStatusOf(before, lowStockThreshold)]) return;

    const [admins, author] = await Promise.all([
      User.find(
        { role: 'admin', status: 'active', telegramChatId: { $type: 'string' } },
        { telegramChatId: 1 },
      ),
      User.findById(actor._id, { name: 1 }),
    ]);
    const text = [
      `${HEADLINES[status]}: ${product.title}`,
      `کد کالا: ${product.sku}`,
      `موجودی: ${numberFormat.format(after)} ${UNIT_LABELS_FA[product.unit]}`,
      `ثبت‌کننده: ${author?.name ?? '—'}`,
    ].join('\n');
    await Promise.all(admins.map((admin) => sendMessage(admin.telegramChatId ?? '', text)));
  } catch (err) {
    logger.error({ err, sku: product.sku }, 'Low-stock alert failed');
  }
}
