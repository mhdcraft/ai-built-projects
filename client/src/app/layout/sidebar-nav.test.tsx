import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { routes } from '@/app/router';
import { makeUserDto } from '@/mocks/handlers/auth';
import { server } from '@/mocks/server';
import { renderRoutes } from '@/test/render-with-providers';

function loginAs(role: 'admin' | 'staff') {
  server.use(http.get('/api/auth/me', () => HttpResponse.json(makeUserDto({ role }))));
}

describe('sidebar and route guards', () => {
  it('hides Users and Settings from Staff', async () => {
    loginAs('staff');
    renderRoutes(routes, '/');
    await screen.findAllByRole('link', { name: 'کالاها' });
    expect(screen.queryByRole('link', { name: 'کاربران' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'تنظیمات' })).not.toBeInTheDocument();
  });

  it('shows Users and Settings to Admins', async () => {
    loginAs('admin');
    renderRoutes(routes, '/');
    expect(await screen.findAllByRole('link', { name: 'کاربران' })).not.toHaveLength(0);
    expect(screen.getAllByRole('link', { name: 'تنظیمات' })).not.toHaveLength(0);
  });

  it('shows the forbidden page when Staff open an Admin URL by hand', async () => {
    loginAs('staff');
    renderRoutes(routes, '/users');
    expect(await screen.findByText('دسترسی به این بخش را ندارید')).toBeInTheDocument();
  });

  it('sends a logged-out visitor to Login', async () => {
    const { router } = renderRoutes(routes, '/products');
    await screen.findByRole('button', { name: 'ورود' });
    expect(router.state.location.pathname).toBe('/login');
  });

  it('sends a logged-in user away from Login', async () => {
    loginAs('staff');
    const { router } = renderRoutes(routes, '/login');
    await screen.findAllByRole('link', { name: 'کالاها' });
    expect(router.state.location.pathname).toBe('/');
  });
});
