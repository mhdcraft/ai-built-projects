import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it } from 'vitest';
import { routes } from '@/app/router';
import { meKey } from '@/features/auth/api';
import { apiClient, setSessionExpiredHandler } from '@/lib/api-client';
import { apiErrorResponse, makeUserDto } from '@/mocks/handlers/auth';
import { server } from '@/mocks/server';
import { createTestQueryClient, renderRoutes } from '@/test/render-with-providers';
import { handleSessionExpired } from './session-expired';

/** Renders the app with the session handler wired as in main.tsx. */
function renderApp(path: string) {
  const queryClient = createTestQueryClient();
  const result = renderRoutes(routes, path, queryClient);
  setSessionExpiredHandler(() => handleSessionExpired(queryClient, result.router));
  return result;
}

describe('Session expiry', () => {
  afterEach(() => setSessionExpiredHandler(() => {}));

  it('shows the login form to a visitor with no session', async () => {
    renderApp('/login');
    expect(await screen.findByLabelText('ایمیل')).toBeInTheDocument();
  });

  it('sends a visitor with no session from a protected page to the login form', async () => {
    const { router } = renderApp('/categories');
    expect(await screen.findByLabelText('ایمیل')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('forgets cached data and goes to Login when a session ends', async () => {
    server.use(http.get('/api/auth/me', () => HttpResponse.json(makeUserDto())));
    const { router, queryClient } = renderApp('/categories');
    await waitFor(() => expect(queryClient.getQueryData(meKey)).toBeTruthy());
    queryClient.setQueryData(['categories'], ['cached']);
    server.use(http.get('/api/categories', () => apiErrorResponse(401, 'UNAUTHORIZED', 'x')));

    await expect(apiClient.get('/categories')).rejects.toThrow();

    expect(await screen.findByLabelText('ایمیل')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(queryClient.getQueryData(['categories'])).toBeUndefined();
  });
});
