import type { StockStatus } from '@inv/shared';

export const STOCK_STATUS_LABELS_FA: Record<StockStatus, string> = {
  in_stock: 'موجود',
  low_stock: 'کم‌موجود',
  out_of_stock: 'ناموجود',
};
