import type { Unit } from '@inv/shared';
import { ArrowRightIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { formatNumber } from '@/lib/format';

const format = (value: number, unit: Unit) => formatNumber(value, unit === 'kg' ? 2 : 0);

/** «+۵» or «−۳», kept left-to-right so the sign stays in front of the digits. */
export function SignedQuantity({ value, unit }: { value: number; unit: Unit }) {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return (
    <bdi dir="ltr" className="tabular-nums">
      {sign}
      {format(Math.abs(value), unit)}
    </bdi>
  );
}

/** «۱۲ ← ۱۷»: in right-to-left order, with the arrow mirrored to point at the result. */
export function Transition({ from, to, unit }: { from: ReactNode; to: number; unit: Unit }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums">
      <span>{typeof from === 'number' ? format(from, unit) : from}</span>
      <ArrowRightIcon className="size-3.5 text-muted-foreground rtl:rotate-180" aria-label="به" />
      <span className="font-medium">{format(to, unit)}</span>
    </span>
  );
}
