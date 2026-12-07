import { ChartBarIcon } from 'lucide-react';
import { Link } from 'react-router';
import { Bar, BarChart, LabelList, XAxis, YAxis } from 'recharts';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCompact, formatToman } from '@/lib/format';
import { useStockValue } from '../api';
import { QueryView } from './query-view';

const SERIES = { value: { label: 'ارزش موجودی', color: 'var(--chart-2)' } };
const ROW_HEIGHT = 36;

export function StockValueChart() {
  const stockValue = useStockValue();
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>ارزش موجودی به تفکیک دسته‌بندی</CardTitle>
      </CardHeader>
      <CardContent>
        <QueryView
          query={stockValue}
          errorTitle="ارزش موجودی دریافت نشد"
          skeleton={<Skeleton className="h-72 w-full" />}
          isEmpty={(rows) => rows.length === 0}
          empty={
            <EmptyState
              icon={ChartBarIcon}
              title="هنوز موجودی‌ای ثبت نشده است"
              action={
                <Button asChild variant="outline">
                  <Link to="/products">رفتن به کالاها</Link>
                </Button>
              }
            />
          }
        >
          {(rows) => (
            <ChartContainer
              config={SERIES}
              dir="ltr"
              className="aspect-auto w-full"
              style={{ height: rows.length * ROW_HEIGHT + 16 }}
            >
              <BarChart
                data={rows.map(({ category, value }) => ({ title: category.title, value }))}
                layout="vertical"
                // Room for the value written after the longest bar.
                margin={{ right: 72 }}
              >
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="title" tickLine={false} axisLine={false} width={104} />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      className="[direction:rtl]"
                      formatter={(value) => (
                        <span className="font-medium tabular-nums">{formatToman(Number(value))}</span>
                      )}
                    />
                  }
                />
                <Bar
                  dataKey="value"
                  fill={SERIES.value.color}
                  radius={[0, 4, 4, 0]}
                  barSize={18}
                  isAnimationActive={false}
                >
                  <LabelList
                    dataKey="value"
                    position="right"
                    className="fill-muted-foreground"
                    formatter={(value) => formatCompact(Number(value))}
                  />
                </Bar>
              </BarChart>
            </ChartContainer>
          )}
        </QueryView>
      </CardContent>
    </Card>
  );
}
