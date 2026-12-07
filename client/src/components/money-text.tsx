import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

/** Whole Toman with Persian digits: «۱۲٬۵۰۰ تومان». Never render Admin-only amounts for Staff. */
export function MoneyText({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn('whitespace-nowrap tabular-nums', className)}>
      {formatNumber(Math.round(value))} <span className="text-xs text-muted-foreground">تومان</span>
    </span>
  );
}
