import type { Unit } from '@inv/shared';
import { formatQuantity } from '@/lib/format';
import { cn } from '@/lib/utils';

export function QuantityText({ value, unit, className }: { value: number; unit: Unit; className?: string }) {
  return (
    <span className={cn('whitespace-nowrap tabular-nums', className)}>{formatQuantity(value, unit)}</span>
  );
}
