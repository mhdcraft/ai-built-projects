import type { DashboardRange, PeriodValue } from '@inv/shared';
import { ArrowDownIcon, ArrowLeftRightIcon, ArrowUpIcon } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { MoneyFigure } from '@/components/money-figure';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/api';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useMovementSummary } from '../api';
import { percentChange } from '../percent-change';
import { GoToProducts } from './go-to-products';
import { QueryView } from './query-view';
import { StatCard } from './stat-card';

interface ChangeProps {
  period: PeriodValue;
  /** Whether a rise is good news. Spending more on stock is neither good nor bad. */
  judged: boolean;
}

function Change({ period, judged }: ChangeProps) {
  const percent = percentChange(period);
  if (percent === null) return <span>— نسبت به دوره قبل</span>;
  const Arrow = percent > 0 ? ArrowUpIcon : ArrowDownIcon;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <span
        className={cn(
          'inline-flex items-center gap-0.5 font-medium',
          judged && percent > 0 && 'text-success',
          judged && percent < 0 && 'text-danger',
        )}
      >
        {percent !== 0 && (
          <Arrow className="size-3.5" role="img" aria-label={percent > 0 ? 'افزایش' : 'کاهش'} />
        )}
        {formatNumber(Math.abs(percent))}٪
      </span>
      نسبت به دوره قبل
    </span>
  );
}

const CARDS = [
  { key: 'income', title: 'درآمد فروش', judged: true },
  { key: 'receivedValue', title: 'ارزش ورودی', judged: false },
  { key: 'profit', title: 'سود', judged: true },
] as const;

export function SummaryCards({ days }: { days: DashboardRange }) {
  const { isAdmin } = useMe();
  const summary = useMovementSummary({ days });
  const grid = cn(
    'grid divide-y rounded-lg border bg-card',
    isAdmin && 'sm:grid-cols-3 sm:divide-x sm:divide-y-0',
  );
  return (
    <QueryView
      query={summary}
      errorTitle="خلاصه گردش دریافت نشد"
      skeleton={<Skeleton className={cn('rounded-lg', isAdmin ? 'h-72 sm:h-28' : 'h-28')} />}
      isEmpty={(data) => CARDS.every(({ key }) => !data[key]?.current && !data[key]?.previous)}
      empty={
        <EmptyState
          icon={ArrowLeftRightIcon}
          title={
            // Staff see income only, which is about ships.
            isAdmin
              ? 'در این بازه و دوره قبل از آن، ورود یا خروجی ثبت نشده است'
              : 'در این بازه و دوره قبل از آن، خروجی ثبت نشده است'
          }
          action={<GoToProducts />}
        />
      }
    >
      {(data) => (
        <div className={grid}>
          {CARDS.map(({ key, title, judged }) => {
            // Admin-only figures are missing from a Staff response, so their cards do not exist.
            const period = data[key];
            return (
              period && (
                <StatCard
                  key={key}
                  title={title}
                  value={<MoneyFigure value={period.current} />}
                  hint={<Change period={period} judged={judged} />}
                />
              )
            );
          })}
        </div>
      )}
    </QueryView>
  );
}
