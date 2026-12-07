import { PackageCheckIcon } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/empty-state';
import { QuantityText } from '@/components/quantity-text';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ProductThumbnail } from '@/features/products/components/product-thumbnail';
import { useRestock } from '../api';
import { QueryView } from './query-view';

const HEADERS = ['تصویر', 'عنوان', 'کد کالا', 'موجودی', 'تأمین‌کننده', 'وضعیت'];

export function RestockList() {
  const restock = useRestock();
  return (
    <Card className="min-w-0">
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
      <CardContent>
        <QueryView
          query={restock}
          errorTitle="فهرست نیازمند تأمین دریافت نشد"
          skeleton={<Skeleton className="h-72 w-full" />}
          isEmpty={(items) => items.length === 0}
          empty={
            <EmptyState
              icon={PackageCheckIcon}
              title="همه کالاها موجودی کافی دارند"
              action={
                <Button asChild variant="outline">
                  <Link to="/products">رفتن به کالاها</Link>
                </Button>
              }
            />
          }
        >
          {(items) => (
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
                {items.map((item) => (
                  <TableRow key={item._id}>
                    <TableCell>
                      <ProductThumbnail imageUrl={item.imageUrl} />
                    </TableCell>
                    <TableCell className="font-medium">{item.title}</TableCell>
                    <TableCell>
                      <span dir="ltr">{item.sku}</span>
                    </TableCell>
                    <TableCell>
                      <QuantityText value={item.quantity} unit={item.unit} />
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
