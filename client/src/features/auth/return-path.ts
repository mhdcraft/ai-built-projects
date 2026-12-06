import { useLocation } from 'react-router';

/** Where RequireAuth (or an expired session) sent the person from, so Login can take them back. */
export function useReturnPath(): string {
  const state = useLocation().state as { from?: { pathname?: string; search?: string } } | null;
  const from = state?.from;
  return from?.pathname ? `${from.pathname}${from.search ?? ''}` : '/dashboard';
}
