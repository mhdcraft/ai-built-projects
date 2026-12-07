import type { KpisDto } from '@inv/shared';
import {
  ChevronLeftIcon,
  CircleXIcon,
  PackageCheckIcon,
  PackageIcon,
  TriangleAlertIcon,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/empty-state';
import { MoneyFigure } from '@/components/money-figure';
import { Skeleton } from '@/components/ui/skeleton';
import { formatNumber, formatToman } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useKpis } from '../api';
import { GoToProducts } from './go-to-products';
import { QueryView } from './query-view';

const GRID = 'grid gap-4 lg:grid-cols-2';

interface CountLinkProps {
  count: number;
  label: string;
  to: string;
  icon: LucideIcon;
  tone: string;
}

function CountLink({ count, label, to, icon: Icon, tone }: CountLinkProps) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-3 rounded-md border bg-card px-4 py-3 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        className={cn('text-4xl leading-tight font-extrabold', count > 0 ? tone : 'text-muted-foreground')}
      >
        {formatNumber(count)}
      </span>
      <span className="flex items-center gap-1.5 text-sm font-bold">
        <Icon className={cn('size-4', tone)} aria-hidden />
        {label}
      </span>
      <ChevronLeftIcon className="ms-auto size-4 text-muted-foreground" aria-hidden />
    </Link>
  );
}

/** What must be reordered: floor tape along the edge while anything needs it. */
function Attention({ data }: { data: KpisDto }) {
  const pending = data.lowStock + data.outOfStock;
  return (
    <section className="relative overflow-hidden rounded-lg border bg-card p-4 ps-8">
      <span
        className={cn('absolute inset-y-0 start-0 w-3.5', pending > 0 ? 'bg-hazard' : 'bg-success')}
        aria-hidden
      />
      <h2 className="mb-3 flex items-center gap-2 text-sm font-bold">
        {pending > 0 ? (
          `${formatNumber(pending)} کالا نیازمند توجه است`
        ) : (
          <>
            <PackageCheckIcon className="size-4 text-success" aria-hidden />
            موجودی همه کالاها کافی است
          </>
        )}
      </h2>
      <div className="grid gap-2 sm:grid-cols-2">
        <CountLink
          count={data.outOfStock}
          label="ناموجود"
          to="/products?stockStatus=out_of_stock"
          icon={CircleXIcon}
          tone="text-danger"
        />
        <CountLink
          count={data.lowStock}
          label="کم‌موجود"
          to="/products?stockStatus=low_stock"
          icon={TriangleAlertIcon}
          tone="text-warning"
        />
      </div>
    </section>
  );
}

function Worth({ data }: { data: KpisDto }) {
  return (
    <section className="flex flex-col justify-between gap-3 rounded-lg border bg-card p-4">
      <div>
        <h2 className="text-sm text-muted-foreground">ارزش موجودی</h2>
        <MoneyFigure value={data.stockValue} className="text-4xl sm:text-[2.75rem]" />
      </div>
      <dl className="flex flex-wrap gap-x-8 gap-y-1 border-t pt-3 text-sm">
        <div className="flex gap-2">
          <dt className="text-muted-foreground">تعداد کالاها</dt>
          <dd className="font-bold">{formatNumber(data.totalProducts)}</dd>
        </div>
        {/* Only an Admin's response has it. */}
        {data.stockValueAtCost !== undefined && (
          <div className="flex gap-2">
            <dt className="text-muted-foreground">به قیمت خرید</dt>
            <dd className="font-bold">{formatToman(data.stockValueAtCost)}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}

/** What is in stock right now; the range selector does not apply. */
export function KpiCards() {
  const kpis = useKpis();
  return (
    <QueryView
      query={kpis}
      errorTitle="خلاصه موجودی دریافت نشد"
      skeleton={
        <div className={GRID}>
          <Skeleton className="h-40 rounded-lg" />
          <Skeleton className="h-40 rounded-lg" />
        </div>
      }
      isEmpty={(data) => data.totalProducts === 0}
      empty={<EmptyState icon={PackageIcon} title="هنوز کالایی ثبت نشده است" action={<GoToProducts />} />}
    >
      {(data) => (
        <div className={GRID}>
          <Attention data={data} />
          <Worth data={data} />
        </div>
      )}
    </QueryView>
  );
}
