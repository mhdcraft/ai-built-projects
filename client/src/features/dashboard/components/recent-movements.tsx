import { movementsQuerySchema, UNIT_LABELS_FA } from '@inv/shared';
import { ArrowLeftRightIcon } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/empty-state';
import { MoneyText } from '@/components/money-text';
import { ToneBadge } from '@/components/tone-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useMovements } from '@/features/movements/api';
import { MovementDate } from '@/features/movements/components/movement-date';
import { SignedQuantity } from '@/features/movements/components/stock-change';
import { MOVEMENT_TYPE_LABELS_FA, MOVEMENT_TYPE_TONES } from '@/features/movements/labels';
import { QueryView } from './query-view';

const HEADERS = ['تاریخ', 'کالا', 'نوع', 'تغییر', 'ارزش', 'ثبت‌کننده'];

// The first page of the global log at its default size of ten.
const LATEST = movementsQuerySchema.parse({});

export function RecentMovements() {
  const movements = useMovements(LATEST);
  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle>آخرین گردش‌ها</CardTitle>
        <Button asChild variant="link" size="sm">
          <Link to="/movements">مشاهده همه</Link>
        </Button>
      </CardHeader>
      <CardContent>
        <QueryView
          query={movements}
          errorTitle="گردش موجودی دریافت نشد"
          skeleton={<Skeleton className="h-72 w-full" />}
          isEmpty={({ items }) => items.length === 0}
          empty={
            <EmptyState
              icon={ArrowLeftRightIcon}
              title="هنوز گردشی ثبت نشده است"
              action={
                <Button asChild variant="outline">
                  <Link to="/products">رفتن به کالاها</Link>
                </Button>
              }
            />
          }
        >
          {({ items }) => (
            <Table>
              <TableHeader>
                <TableRow>
                  {HEADERS.map((header) => (
                    <TableHead key={header} className="text-start">
                      {header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((movement) => (
                  <TableRow key={movement._id}>
                    <TableCell>
                      <MovementDate movement={movement} />
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-2 font-medium">
                        {movement.product.title}
                        {movement.product.isArchived && <Badge variant="secondary">بایگانی‌شده</Badge>}
                      </span>
                    </TableCell>
                    <TableCell>
                      <ToneBadge tone={MOVEMENT_TYPE_TONES[movement.type]}>
                        {MOVEMENT_TYPE_LABELS_FA[movement.type]}
                      </ToneBadge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <SignedQuantity value={movement.change} unit={movement.product.unit} />{' '}
                      {UNIT_LABELS_FA[movement.product.unit]}
                    </TableCell>
                    <TableCell>
                      <MoneyText value={movement.value} />
                    </TableCell>
                    <TableCell>{movement.createdBy.name}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </QueryView>
      </CardContent>
    </Card>
  );
}
