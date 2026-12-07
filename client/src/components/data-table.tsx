import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from '@tanstack/react-table';
import type { SortOrder } from '@inv/shared';
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, Rows3Icon, Rows4Icon } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { Pagination } from '@/components/pagination';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useDensity } from '@/lib/preferences';
import { sortToState, stateToSort } from '@/lib/table-sort';
import { cn } from '@/lib/utils';

// Wide tables scroll sideways with the row's name and its actions held in place. The actions column is
// found by its id; the name column asks with `meta: { pinned: true }`.
function pinClass(columnId: string, meta: unknown): string | undefined {
  if (columnId === 'actions') return 'sm:sticky sm:end-0 sm:border-s';
  if ((meta as { pinned?: boolean } | undefined)?.pinned)
    return 'sticky start-0 max-w-44 truncate md:max-w-72';
  return undefined;
}

function DensityToggle() {
  const [density, setDensity] = useDensity();
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      spacing={1}
      aria-label="تراکم جدول"
      value={density}
      onValueChange={(value) => (value === 'compact' || value === 'comfortable') && setDensity(value)}
    >
      <ToggleGroupItem value="comfortable" aria-label="ردیف‌های راحت" title="ردیف‌های راحت">
        <Rows3Icon />
      </ToggleGroupItem>
      <ToggleGroupItem value="compact" aria-label="ردیف‌های فشرده" title="ردیف‌های فشرده">
        <Rows4Icon />
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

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
  const [density] = useDensity();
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
      {/* The table scrolls inside its own frame, so the header stays put on long pages. */}
      <div className="overflow-hidden rounded-lg border bg-card" data-density={density}>
        <Table containerClassName="max-h-[max(28rem,calc(100svh-20.5rem))] overflow-auto">
          <TableHeader className="sticky top-0 z-10 bg-band shadow-[0_1px_0_var(--border)]">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="border-0 hover:bg-transparent">
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const SortIcon =
                    sorted === 'asc' ? ArrowUpIcon : sorted === 'desc' ? ArrowDownIcon : ArrowUpDownIcon;
                  const pin = pinClass(header.column.id, header.column.columnDef.meta);
                  return (
                    <TableHead
                      key={header.id}
                      className={cn(pin, pin && 'z-10 bg-band')}
                      aria-sort={
                        sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined
                      }
                    >
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className={cn('-ms-2 h-7 px-2 text-xs font-semibold', sorted && 'text-foreground')}
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <SortIcon className={cn('size-3.5', !sorted && 'opacity-50')} aria-hidden />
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
                <TableCell colSpan={columns.length} className="p-0">
                  {/* Stays in view when the columns are wider than the screen. */}
                  <div className="sticky start-0 w-[min(100%,100vw-2rem)] md:w-full">{emptyState}</div>
                </TableCell>
              </TableRow>
            )}
            {table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className={cn(
                  onRowClick &&
                    'cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                )}
                tabIndex={onRowClick ? 0 : undefined}
                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                onKeyDown={
                  onRowClick
                    ? (event) => {
                        // A key pressed on a button inside the row belongs to that button.
                        if (event.key === 'Enter' && event.target === event.currentTarget)
                          onRowClick(row.original);
                      }
                    : undefined
                }
              >
                {row.getVisibleCells().map((cell) => {
                  const pin = pinClass(cell.column.id, cell.column.columnDef.meta);
                  return (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        density === 'compact' ? 'py-1' : 'py-2.5',
                        pin,
                        pin && 'bg-card group-hover/row:bg-accent',
                      )}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {!isEmpty && (
        <Pagination
          page={page}
          limit={limit}
          total={total}
          totalPages={totalPages}
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
        >
          <DensityToggle />
        </Pagination>
      )}
    </div>
  );
}
