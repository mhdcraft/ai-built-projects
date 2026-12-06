import type { QueryClient } from '@tanstack/react-query';
import type { createBrowserRouter } from 'react-router';
import { meKey } from '@/features/auth/api';
import { loginPathFor } from '@/features/auth/return-path';

type Router = ReturnType<typeof createBrowserRouter>;

/** A failed refresh (or a blocked account) ends the session: forget cached data and go to Login. */
export function handleSessionExpired(queryClient: QueryClient, router: Router): void {
  // Not `clear()`: removing the `me` query while it is loading leaves the guards on their skeleton
  // for good. Keep it and record that nobody is logged in.
  queryClient.removeQueries({ predicate: (query) => query.queryHash !== JSON.stringify(meKey) });
  queryClient.getMutationCache().clear();
  queryClient.setQueryData(meKey, null);

  const { pathname, search } = router.state.location;
  if (pathname === '/login' || pathname === '/signup') return;
  void router.navigate(loginPathFor(pathname, search), { replace: true });
}
