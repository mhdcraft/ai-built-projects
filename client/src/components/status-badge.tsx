import type { StockStatus } from '@inv/shared';
import { CircleCheckIcon, CircleXIcon, TriangleAlertIcon, type LucideIcon } from 'lucide-react';
import { ToneBadge, type BadgeTone } from '@/components/tone-badge';
import { STOCK_STATUS_LABELS_FA } from '@/lib/stock-status';

const STATUS_LOOK: Record<StockStatus, { tone: BadgeTone; icon: LucideIcon }> = {
  in_stock: { tone: 'success', icon: CircleCheckIcon },
  low_stock: { tone: 'warning', icon: TriangleAlertIcon },
  out_of_stock: { tone: 'danger', icon: CircleXIcon },
};

/** Stock status as icon, text and colour. */
export function StatusBadge({ status, className }: { status: StockStatus; className?: string }) {
  return (
    <ToneBadge {...STATUS_LOOK[status]} className={className}>
      {STOCK_STATUS_LABELS_FA[status]}
    </ToneBadge>
  );
}
