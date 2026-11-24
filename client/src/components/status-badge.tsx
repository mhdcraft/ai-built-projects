import type { StockStatus } from '@inv/shared';
import { Badge } from '@/components/ui/badge';
import { STOCK_STATUS_LABELS_FA } from '@/lib/stock-status';
import { cn } from '@/lib/utils';

const STATUS_CLASSES: Record<StockStatus, string> = {
  in_stock: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  low_stock: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  out_of_stock: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
};

/** Stock status as coloured text (never colour alone). */
export function StatusBadge({ status, className }: { status: StockStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn('border-transparent', STATUS_CLASSES[status], className)}>
      {STOCK_STATUS_LABELS_FA[status]}
    </Badge>
  );
}
