import type { StockStatus } from '@inv/shared';
import { cn } from '@/lib/utils';

// The stripe differs in pattern as well as colour: solid, floor tape, hollow.
const STRIPES: Record<StockStatus, string> = {
  in_stock: 'bg-success',
  low_stock: 'bg-hazard',
  out_of_stock: 'border-e border-dashed border-danger',
};

/** A product code as a rack label. With a stock status the label's edge shows it at a glance. */
export function SkuTag({ sku, status }: { sku: string; status?: StockStatus }) {
  return (
    <span
      dir="ltr"
      className={cn(
        'inline-flex items-stretch overflow-hidden rounded-xs border border-foreground/40 bg-card align-middle',
        status === 'out_of_stock' && 'border-dashed border-danger',
      )}
    >
      {status && <span className={cn('w-2 shrink-0', STRIPES[status])} aria-hidden />}
      <span className="px-1.5 text-xs leading-5 font-semibold whitespace-nowrap">{sku}</span>
    </span>
  );
}
