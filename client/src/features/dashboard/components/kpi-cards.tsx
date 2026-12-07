import { PackageIcon } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatNumber, formatToman } from '@/lib/format';
import { useKpis } from '../api';
import { QueryView } from './query-view';
import { StatCard } from './stat-card';

const GRID = 'grid grid-cols-2 gap-3 lg:grid-cols-4';

/** What is in stock right now; the range selector does not apply. */
export function KpiCards() {
  const kpis = useKpis();
  return (
    <QueryView
      query={kpis}
      errorTitle="خلاصه موجودی دریافت نشد"
      skeleton={
        <div className={GRID}>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      }
      isEmpty={(data) => data.totalProducts === 0}
      empty={
        <EmptyState
          icon={PackageIcon}
          title="هنوز کالایی ثبت نشده است"
          action={
            <Button asChild>
              <Link to="/products">رفتن به کالاها</Link>
            </Button>
          }
        />
      }
    >
      {(data) => (
        <div className={GRID}>
          <StatCard title="تعداد کالاها" value={formatNumber(data.totalProducts)} />
          <StatCard
            title="ارزش موجودی"
            value={formatToman(data.stockValue)}
            // Only an Admin's response has it.
            hint={
              data.stockValueAtCost !== undefined && `به قیمت خرید: ${formatToman(data.stockValueAtCost)}`
            }
          />
          <StatCard
            title="کم‌موجود"
            value={formatNumber(data.lowStock)}
            to="/products?stockStatus=low_stock"
          />
          <StatCard
            title="ناموجود"
            value={formatNumber(data.outOfStock)}
            to="/products?stockStatus=out_of_stock"
          />
        </div>
      )}
    </QueryView>
  );
}
