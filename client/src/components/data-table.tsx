import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table';
import { PAGE_SIZES, type SortOrder } from '@inv/shared';
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatNumber } from '@/lib/format';
import { sortToState, stateToSort } from '@/lib/table-sort';

export interface DataTableProps<T> {
  columns: ColumnDef<T, unknown>[];
  /** Undefined while the first page loads. */
  data: T[] | undefined;
  isLoading: boolean;
  /** Row id, normally `_id`. */
  getRowId: (row: T) => string;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  /** Current `sort` field and `order` params, e.g. `quantity` + `desc`. Columns sort only when `enableSorting` is set on them. */
  sort?: string;
  order?: SortOrder;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onSortChange?: (change: { sort: string; order: SortOrder } | undefined) => void;
  /** Shown when the list is empty, usually <EmptyState> with a call to action. */
  emptyState: ReactNode;
  /** Makes rows clickable (e.g. open the products of a supplier). Buttons inside a row must stop propagation. */
  onRowClick?: (row: T) => void;
}

/** Server-side table: pagination, sorting and filtering all happen in the API (state lives in the URL). */
export function DataTable<T>({
  columns,
  data,
  isLoading,
  getRowId,
  page,
  limit,
  total,
  totalPages,
  sort,
  order,
  onPageChange,
  onLimitChange,
  onSortChange,
  emptyState,
  onRowClick,
}: DataTableProps<T>) {
  const sorting = sortToState(sort, order);
  // TanStack only treats a column as sortable when it has an accessor; our columns are id-only because
  // the server does the sorting, so give each sortable column a no-op accessor.
  const tableColumns = useMemo(
    () =>
      columns.map((column) =>
        column.enableSorting && !('accessorFn' in column || 'accessorKey' in column)
          ? ({ ...column, accessorFn: () => null } as ColumnDef<T, unknown>)
          : column,
      ),
    [columns],
  );
  // TanStack Table v8 returns unmemoizable functions; React Compiler skips this component, which is fine here.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: data ?? [],
    columns: tableColumns,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    // Headers only flip asc/desc; the table never ends up unsorted.
    enableSortingRemoval: false,
    enableSorting: Boolean(onSortChange),
    defaultColumn: { enableSorting: false },
    pageCount: totalPages,
    state: { sorting, pagination: { pageIndex: page - 1, pageSize: limit } },
    onSortingChange: (updater) => {
      const next = typeof updater === 'function' ? updater(sorting) : updater;
      onSortChange?.(stateToSort(next));
    },
  });

  const showSkeleton = isLoading && !data;
  const isEmpty = !isLoading && data?.length === 0;

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const SortIcon =
                    sorted === 'asc' ? ArrowUpIcon : sorted === 'desc' ? ArrowDownIcon : ArrowUpDownIcon;
                  return (
                    <TableHead
                      key={header.id}
                      className="text-start whitespace-nowrap"
                      aria-sort={
                        sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined
                      }
                    >
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="-ms-2"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <SortIcon className="size-3.5" aria-hidden />
                        </Button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {showSkeleton &&
              Array.from({ length: Math.min(limit, 10) }, (_, i) => (
                <TableRow key={`skeleton-${i}`} data-testid="data-table-skeleton">
                  {columns.map((_c, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-5 w-full min-w-12" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            {isEmpty && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length}>{emptyState}</TableCell>
              </TableRow>
            )}
            {table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className={onRowClick ? 'cursor-pointer' : undefined}
                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="whitespace-nowrap">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {!isEmpty && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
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
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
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
              size="icon"
              aria-label="صفحه بعد"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              <ChevronLeftIcon />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
