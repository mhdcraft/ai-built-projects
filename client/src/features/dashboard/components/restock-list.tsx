import { PackageCheckIcon } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/empty-state';
import { QuantityText } from '@/components/quantity-text';
import { SkuTag } from '@/components/sku-tag';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ProductThumbnail } from '@/features/products/components/product-thumbnail';
import { useRestock } from '../api';
import { GoToProducts } from './go-to-products';
import { QueryView } from './query-view';

const HEADERS = ['تصویر', 'عنوان', 'کد کالا', 'موجودی', 'تأمین‌کننده', 'وضعیت'];
// On a phone the quantity stays on screen while the other columns scroll under it.
const HELD = 'max-sm:sticky max-sm:end-0 max-sm:border-s';

export function RestockList() {
  const restock = useRestock();
  return (
    <Card className="min-w-0 gap-0 pb-0">
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle>نیازمند تأمین</CardTitle>
        {/* Products filters one status at a time, so there is a link for each. */}
        <div className="flex flex-wrap gap-1">
          <Button asChild variant="link" size="sm">
            <Link to="/products?stockStatus=low_stock">مشاهده کم‌موجودها</Link>
          </Button>
          <Button asChild variant="link" size="sm">
            <Link to="/products?stockStatus=out_of_stock">مشاهده ناموجودها</Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="px-0">
        <QueryView
          query={restock}
          errorTitle="فهرست نیازمند تأمین دریافت نشد"
          skeleton={<Skeleton className="h-72 w-full" />}
          isEmpty={(items) => items.length === 0}
          empty={
            <EmptyState
              icon={PackageCheckIcon}
              title="همه کالاها موجودی کافی دارند"
              action={<GoToProducts />}
            />
          }
        >
          {(items) => (
            <Table className="[&_td]:py-1.5 [&_td:first-child]:ps-4 [&_th:first-child]:ps-4">
              <TableHeader>
                <TableRow>
                  {HEADERS.map((header) => (
                    <TableHead
                      key={header}
                      className={header === 'موجودی' ? `${HELD} max-sm:bg-card` : undefined}
                    >
                      {header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item._id}>
                    <TableCell>
                      <span data-density="compact">
                        <ProductThumbnail imageUrl={item.imageUrl} />
                      </span>
                    </TableCell>
                    <TableCell className="max-w-28 truncate font-bold sm:max-w-none">{item.title}</TableCell>
                    <TableCell>
                      <SkuTag sku={item.sku} status={item.stockStatus} />
                    </TableCell>
                    <TableCell className={`${HELD} max-sm:bg-card`}>
                      <QuantityText value={item.quantity} unit={item.unit} className="font-bold" />
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-2">
                        {item.supplier?.name ?? '—'}
                        {item.supplier?.isArchived && <Badge variant="secondary">بایگانی‌شده</Badge>}
                      </span>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={item.stockStatus} />
                    </TableCell>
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
