import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { RedirectIfAuthenticated, RequireAuth, RequireRole } from '@/features/auth/components/guards';
import { ArchivedPage } from '@/features/archive/pages/archived-page';
import { LoginPage } from '@/features/auth/pages/login-page';
import { ForgotPasswordPage } from '@/features/auth/pages/forgot-password-page';
import { ProfilePage } from '@/features/auth/pages/profile-page';
import { ResetPasswordPage } from '@/features/auth/pages/reset-password-page';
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
    // Email-link pages and Forgot password, open with or without a session (Profile links there).
    children: [
      { path: '/verify-email', element: <VerifyEmailPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
    ],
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
