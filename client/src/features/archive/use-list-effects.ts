import { useEffect } from 'react';
import { toastError } from '@/features/auth/form-errors';

interface ListQuery {
  data: { totalPages: number } | undefined;
  error: Error | null;
  isPlaceholderData: boolean;
}

/** What both tabs do with their list: toast a failure, and step back from a page past the end. */
export function useListEffects(query: ListQuery, page: number, setPage: (page: number) => void) {
  const totalPages = query.data?.totalPages;
  // Restoring the last row of a page would otherwise leave an empty table.
  useEffect(() => {
    if (!query.isPlaceholderData && totalPages && page > totalPages) setPage(totalPages);
  }, [query.isPlaceholderData, totalPages, page, setPage]);

  useEffect(() => {
    if (query.error) toastError(query.error);
  }, [query.error]);
}
