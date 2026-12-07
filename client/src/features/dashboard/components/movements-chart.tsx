import { CHART_METRICS, type ChartMetric, type DashboardRange } from '@inv/shared';
import { ChartLineIcon } from 'lucide-react';
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import { EmptyState } from '@/components/empty-state';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { formatCompact, formatJalaliDay, formatNumber, formatToman } from '@/lib/format';
import { useMe } from '@/features/auth/api';
import { useMovementsChart } from '../api';
import { GoToProducts } from './go-to-products';
import { QueryView } from './query-view';

const SERIES = {
  received: { label: 'ورود', color: 'var(--chart-received)' },
  shipped: { label: 'خروج', color: 'var(--chart-shipped)' },
};
type SeriesKey = keyof typeof SERIES;

const METRIC_LABELS: Record<ChartMetric, string> = { units: 'مقدار', value: 'ارزش (تومان)' };

interface MovementsChartProps {
  days: DashboardRange;
  metric: ChartMetric;
  onMetricChange: (metric: ChartMetric) => void;
}

export function MovementsChart({ days, metric, onMetricChange }: MovementsChartProps) {
  const { isAdmin } = useMe();
  const chart = useMovementsChart({ days, metric });
  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle>ورود و خروج روزانه</CardTitle>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          // Separate items: the joined style rounds the wrong corners in RTL.
          spacing={1}
          aria-label="واحد نمودار"
          value={metric}
          // Clicking the selected item would clear it; the chart always shows one.
          onValueChange={(value) => value && onMetricChange(value as ChartMetric)}
        >
          {CHART_METRICS.map((option) => (
            <ToggleGroupItem key={option} value={option}>
              {METRIC_LABELS[option]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </CardHeader>
      <CardContent>
        <QueryView
          query={chart}
          errorTitle="نمودار دریافت نشد"
          skeleton={<Skeleton className="h-72 w-full" />}
          isEmpty={({ points }) => points.every((p) => !p.received && !p.shipped)}
          empty={
            <EmptyState
              icon={ChartLineIcon}
              title={
                metric === 'value' && !isAdmin
                  ? 'در این بازه خروجی ثبت نشده است'
                  : 'در این بازه ورود یا خروجی ثبت نشده است'
              }
              action={<GoToProducts />}
            />
          }
        >
          {({ metric: shown, points }) => {
            // Staff get no received series in Toman: it is priced at cost.
            const keys: SeriesKey[] = points.some((p) => p.received !== undefined)
              ? ['received', 'shipped']
              : ['shipped'];
            const format = shown === 'value' ? formatToman : (v: number) => formatNumber(v, 2);
            return (
              <>
                <ul className="mb-3 flex gap-4 text-sm">
                  {keys.map((key) => (
                    <li key={key} className="flex items-center gap-1.5">
                      <span className="h-0.5 w-4" style={{ background: SERIES[key].color }} aria-hidden />
                      {SERIES[key].label}
                    </li>
                  ))}
                </ul>
                {/* Time runs left to right, so the plot opts out of the page's direction. */}
                <ChartContainer config={SERIES} dir="ltr" className="aspect-auto h-64 w-full">
                  <LineChart data={points} margin={{ top: 8, right: 16 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                      minTickGap={24}
                      tickFormatter={(day: string) => formatJalaliDay(day)}
                    />
                    <YAxis tickLine={false} axisLine={false} width={72} tickFormatter={formatCompact} />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          className="[direction:rtl]"
                          labelFormatter={(_, payload) =>
                            formatJalaliDay(String(payload[0]?.payload?.date), { withYear: true })
                          }
                          formatter={(value, name) => (
                            <div className="flex w-full items-center justify-between gap-4">
                              <span className="flex items-center gap-1.5 text-muted-foreground">
                                <span
                                  className="h-0.5 w-3"
                                  style={{ background: SERIES[name as SeriesKey].color }}
                                />
                                {SERIES[name as SeriesKey].label}
                              </span>
                              <span className="font-medium tabular-nums">{format(Number(value))}</span>
                            </div>
                          )}
                        />
                      }
                    />
                    {keys.map((key) => (
                      <Line
                        key={key}
                        dataKey={key}
                        type="linear"
                        stroke={SERIES[key].color}
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                    ))}
                  </LineChart>
                </ChartContainer>
                {shown === 'units' && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    جمع مقدارها با واحدهای مختلف (عدد، جعبه و کیلوگرم)
                  </p>
                )}
              </>
            );
          }}
        </QueryView>
      </CardContent>
    </Card>
  );
}
