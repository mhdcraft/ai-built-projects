import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { apiErrorResponse, makeUserDto } from '@/mocks/handlers/auth';
import { server } from '@/mocks/server';
import { renderRoutes } from '@/test/render-with-providers';
import { routes } from '@/app/router';

async function fillLogin(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('ایمیل'), email);
  await user.type(screen.getByLabelText('رمز عبور'), password);
  await user.click(screen.getByRole('button', { name: 'ورود' }));
}

describe('Login page', () => {
  it('shows field errors from the shared schema before calling the API', async () => {
    renderRoutes(routes, '/login');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'ورود' }));
    expect(await screen.findByText('ایمیل معتبر نیست')).toBeInTheDocument();
  });

  it('validates a field when it is left, then on every keystroke', async () => {
    renderRoutes(routes, '/login');
    const user = userEvent.setup();
    const email = await screen.findByLabelText('ایمیل');

    await user.type(email, 'ali');
    expect(screen.queryByText('ایمیل معتبر نیست')).not.toBeInTheDocument();
    await user.tab();
    expect(await screen.findByText('ایمیل معتبر نیست')).toBeInTheDocument();

    await user.type(email, '@example.test');
    await waitFor(() => expect(screen.queryByText('ایمیل معتبر نیست')).not.toBeInTheDocument());
    await user.type(email, '@');
    expect(await screen.findByText('ایمیل معتبر نیست')).toBeInTheDocument();
  });

  it('puts API field errors on the matching field', async () => {
    server.use(
      http.post('/api/auth/login', () =>
        apiErrorResponse(400, 'VALIDATION_ERROR', 'اطلاعات واردشده معتبر نیست', {
          email: 'ایمیل معتبر نیست',
        }),
      ),
    );
    renderRoutes(routes, '/login');
    await fillLogin('a@b.test', 'whatever');
    expect(await screen.findByText('ایمیل معتبر نیست')).toBeInTheDocument();
  });

  it('explains a pending account under the form', async () => {
    server.use(
      http.post('/api/auth/login', () =>
        apiErrorResponse(403, 'ACCOUNT_PENDING', 'حساب شما در انتظار تأیید مدیر است'),
      ),
    );
    renderRoutes(routes, '/login');
    await fillLogin('pending@example.test', 'Password123!');
    expect(await screen.findByRole('alert')).toHaveTextContent('حساب شما در انتظار تأیید مدیر است');
  });

  it('logs in and goes back to the page that was asked for', async () => {
    let loggedIn = false;
    server.use(
      http.get('/api/auth/me', () =>
        loggedIn ? HttpResponse.json(makeUserDto()) : apiErrorResponse(401, 'UNAUTHORIZED', 'x'),
      ),
      http.post('/api/auth/login', () => {
        loggedIn = true;
        return HttpResponse.json(makeUserDto());
      }),
    );
    // Not logged in: RequireAuth sends the visitor to Login and remembers /categories.
    const { router } = renderRoutes(routes, '/categories');
    await fillLogin('staff1@example.test', 'Password123!');
    await waitFor(() => expect(router.state.location.pathname).toBe('/categories'));
  });
});
