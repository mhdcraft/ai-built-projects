import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { Providers } from '@/app/providers';
import { createQueryClient } from '@/app/query-client';
import { router } from '@/app/router';
import { handleSessionExpired } from '@/app/session-expired';
import { setSessionExpiredHandler } from '@/lib/api-client';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root not found');

const queryClient = createQueryClient();

setSessionExpiredHandler(() => handleSessionExpired(queryClient, router));

createRoot(root).render(
  <StrictMode>
    <Providers queryClient={queryClient}>
      <RouterProvider router={router} />
    </Providers>
  </StrictMode>,
);
