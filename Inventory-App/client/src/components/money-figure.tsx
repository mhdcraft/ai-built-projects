import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

/**
 * A headline amount. The leading digit group is heavy and the rest light, so millions and thousands
 * read apart at a glance.
 */
export function MoneyFigure({ value, className }: { value: number; className?: string }) {
  const text = formatNumber(Math.round(value));
  const cut = text.indexOf('٬');
  const lead = cut === -1 ? text : text.slice(0, cut);
  return (
    <span className={cn('inline-block leading-snug wrap-anywhere', className)}>
      <span className="font-extrabold">{lead}</span>
      {cut !== -1 && <span className="font-medium text-muted-foreground">{text.slice(cut)}</span>}{' '}
      <span className="text-sm font-medium text-muted-foreground">تومان</span>
    </span>
  );
}
