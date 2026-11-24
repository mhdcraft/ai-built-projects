import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiErrorResponse } from '@/mocks/handlers/auth';
import { server } from '@/mocks/server';
import { ApiError, apiClient, setSessionExpiredHandler } from './api-client';

afterEach(() => setSessionExpiredHandler(() => {}));

/** A protected endpoint that answers 401 until `refresh` has been called. */
function protectedAfterRefresh() {
  let refreshed = false;
  const calls = { data: 0, refresh: 0 };
  server.use(
    http.get('/api/data', () => {
      calls.data += 1;
      return refreshed ? HttpResponse.json({ ok: true }) : apiErrorResponse(401, 'UNAUTHORIZED', 'x');
    }),
    http.post('/api/auth/refresh', async () => {
      calls.refresh += 1;
      await new Promise((resolve) => setTimeout(resolve, 20));
      refreshed = true;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return calls;
}

describe('api-client 401 handling', () => {
  it('refreshes once and retries the original request', async () => {
    const calls = protectedAfterRefresh();
    await expect(apiClient.get('/data')).resolves.toEqual({ ok: true });
    expect(calls).toEqual({ data: 2, refresh: 1 });
  });

  it('shares one refresh between parallel requests', async () => {
    const calls = protectedAfterRefresh();
    await Promise.all([apiClient.get('/data'), apiClient.get('/data'), apiClient.get('/data')]);
    expect(calls.refresh).toBe(1);
  });

  it('ends the session when the refresh fails', async () => {
    const expired = vi.fn();
    setSessionExpiredHandler(expired);
    server.use(http.get('/api/data', () => apiErrorResponse(401, 'UNAUTHORIZED', 'x')));

    await expect(apiClient.get('/data')).rejects.toMatchObject({ status: 401, code: 'UNAUTHORIZED' });
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it('does not try to refresh on a wrong login password', async () => {
    const expired = vi.fn();
    setSessionExpiredHandler(expired);
    let refreshCalls = 0;
    server.use(
      http.post('/api/auth/login', () =>
        apiErrorResponse(401, 'UNAUTHORIZED', 'ایمیل یا رمز عبور اشتباه است'),
      ),
      http.post('/api/auth/refresh', () => {
        refreshCalls += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    const error = await apiClient.post('/auth/login', {}).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).message).toBe('ایمیل یا رمز عبور اشتباه است');
    expect(refreshCalls).toBe(0);
    expect(expired).not.toHaveBeenCalled();
  });

  it('ends the session when a blocked account is refused on a normal request', async () => {
    const expired = vi.fn();
    setSessionExpiredHandler(expired);
    server.use(http.get('/api/data', () => apiErrorResponse(403, 'ACCOUNT_REJECTED', 'x')));

    await expect(apiClient.get('/data')).rejects.toMatchObject({ code: 'ACCOUNT_REJECTED' });
    expect(expired).toHaveBeenCalledTimes(1);
  });
});
