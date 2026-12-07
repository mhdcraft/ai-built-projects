import { PAGE_SIZES } from '@inv/shared';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatNumber } from '@/lib/format';

interface PaginationProps {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  /** Extra view controls, e.g. the table density. */
  children?: ReactNode;
}

export function Pagination({
  page,
  limit,
  total,
  totalPages,
  onPageChange,
  onLimitChange,
  children,
}: PaginationProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
        <span>تعداد در صفحه</span>
        <Select value={String(limit)} onValueChange={(v) => onLimitChange(Number(v))}>
          <SelectTrigger size="sm" className="w-20" aria-label="تعداد در صفحه">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PAGE_SIZES.map((size) => (
              <SelectItem key={size} value={String(size)}>
                {formatNumber(size)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span>از {formatNumber(total)} مورد</span>
      </div>
      <div className="flex items-center gap-3">
        {children}
        <div className="flex items-center gap-2">
          {/* Right to left: «previous» points right. */}
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="صفحه قبل"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronRightIcon />
          </Button>
          <span className="tabular-nums">
            صفحه {formatNumber(page)} از {formatNumber(Math.max(totalPages, 1))}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="صفحه بعد"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronLeftIcon />
          </Button>
        </div>
      </div>
    </div>
  );
}
