import type { UseQueryResult } from '@tanstack/react-query';
import { TriangleAlertIcon } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { toastError } from '@/features/auth/form-errors';
import { cn } from '@/lib/utils';

interface QueryViewProps<T> {
  query: UseQueryResult<T>;
  errorTitle: string;
  skeleton: ReactNode;
  isEmpty: (data: T) => boolean;
  empty: ReactNode;
  children: (data: T) => ReactNode;
}

/** The states of one Dashboard block, so a slow or failed block never holds up the others. */
export function QueryView<T>({ query, errorTitle, skeleton, isEmpty, empty, children }: QueryViewProps<T>) {
  const { data, error, isPlaceholderData, refetch } = query;

  useEffect(() => {
    if (error) toastError(error);
  }, [error]);

  if (data === undefined) {
    return error ? (
      <EmptyState
        icon={TriangleAlertIcon}
        title={errorTitle}
        action={<Button onClick={() => void refetch()}>تلاش دوباره</Button>}
      />
    ) : (
      skeleton
    );
  }
  if (isEmpty(data)) return empty;
  // Dimmed while the numbers of the newly picked range are on their way.
  return <div className={cn(isPlaceholderData && 'opacity-60')}>{children(data)}</div>;
}
