import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { Providers } from '@/app/providers';
import { createQueryClient } from '@/app/query-client';
import { router } from '@/app/router';
import { setSessionExpiredHandler } from '@/lib/api-client';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root not found');

const queryClient = createQueryClient();

// A failed refresh (or a blocked account) ends the session: forget cached data and go to Login.
setSessionExpiredHandler(() => {
  queryClient.clear();
  const { pathname, search } = router.state.location;
  if (pathname === '/login' || pathname === '/signup') return;
  void router.navigate('/login', { replace: true, state: { from: { pathname, search } } });
});

createRoot(root).render(
  <StrictMode>
    <Providers queryClient={queryClient}>
      <RouterProvider router={router} />
    </Providers>
  </StrictMode>,
);
