import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { RedirectIfAuthenticated, RequireAuth, RequireRole } from '@/features/auth/components/guards';
import { ArchivedPage } from '@/features/archive/pages/archived-page';
import { LoginPage } from '@/features/auth/pages/login-page';
import { ProfilePage } from '@/features/auth/pages/profile-page';
import { SignupPage } from '@/features/auth/pages/signup-page';
import { VerifyEmailPage } from '@/features/auth/pages/verify-email-page';
import { CategoriesPage } from '@/features/categories/pages/categories-page';
import { DashboardPage } from '@/features/dashboard/pages/dashboard-page';
import { MovementsPage } from '@/features/movements/pages/movements-page';
import { ProductsPage } from '@/features/products/pages/products-page';
import { SettingsPage } from '@/features/settings/pages/settings-page';
import { SuppliersPage } from '@/features/suppliers/pages/suppliers-page';
import { UsersPage } from '@/features/users/pages/users-page';
import { AppShell } from './layout/app-shell';
import { AuthLayout } from './layout/auth-layout';
import { NotFoundPage } from './not-found-page';
import { PlaceholderPage } from './placeholder-page';

// Pages without a feature yet render a placeholder; each feature task swaps its own in.
const appPages: { path: string; title: string }[] = [{ path: '/products/:id', title: 'جزئیات کالا' }];

// Public pages that need no session. Their real pages come in later slices and tasks.
const publicPages: { path: string; title: string }[] = [
  { path: '/forgot-password', title: 'فراموشی رمز عبور' },
  { path: '/reset-password', title: 'بازیابی رمز عبور' },
];

const placeholder = ({ path, title }: { path: string; title: string }) => ({
  path,
  element: <PlaceholderPage title={title} />,
});

export const routes: RouteObject[] = [
  {
    element: <RedirectIfAuthenticated />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/signup', element: <SignupPage /> },
        ],
      },
    ],
  },
  {
    element: <AuthLayout />,
    children: [{ path: '/verify-email', element: <VerifyEmailPage /> }, ...publicPages.map(placeholder)],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/', element: <Navigate to="/dashboard" replace /> },
          ...appPages.map(placeholder),
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/products', element: <ProductsPage /> },
          { path: '/movements', element: <MovementsPage /> },
          { path: '/archived', element: <ArchivedPage /> },
          { path: '/categories', element: <CategoriesPage /> },
          { path: '/suppliers', element: <SuppliersPage /> },
          { path: '/profile', element: <ProfilePage /> },
          {
            element: <RequireRole role="admin" />,
            children: [
              { path: '/users', element: <UsersPage /> },
              { path: '/settings', element: <SettingsPage /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];

export const router = createBrowserRouter(routes);
