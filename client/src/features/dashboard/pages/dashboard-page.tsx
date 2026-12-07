import { DASHBOARD_RANGES, movementsChartQuerySchema } from '@inv/shared';
import { PageHeader } from '@/components/page-header';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { formatNumber } from '@/lib/format';
import { useUrlState } from '@/lib/url-state';
import { KpiCards } from '../components/kpi-cards';
import { MovementsChart } from '../components/movements-chart';
import { RecentMovements } from '../components/recent-movements';
import { RestockList } from '../components/restock-list';
import { StockValueChart } from '../components/stock-value-chart';
import { SummaryCards } from '../components/summary-cards';

export function DashboardPage() {
  // `days` drives the value cards and the movements chart; `metric` only the chart.
  const [{ days, metric }, setParams] = useUrlState(movementsChartQuerySchema);

  return (
    <>
      <PageHeader
        title="داشبورد"
        description="نمای کلی موجودی و گردش انبار"
        actions={
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={1}
            aria-label="بازه زمانی"
            value={String(days)}
            onValueChange={(value) => value && setParams({ days: value })}
          >
            {DASHBOARD_RANGES.map((range) => (
              <ToggleGroupItem key={range} value={String(range)}>
                {formatNumber(range)} روز
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        }
      />

      <div className="space-y-4">
        <KpiCards />
        <SummaryCards days={days} />
        <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
          <MovementsChart
            days={days}
            metric={metric}
            onMetricChange={(next) => setParams({ metric: next })}
          />
          <StockValueChart />
        </div>
        <RestockList />
        <RecentMovements />
      </div>
    </>
  );
}
