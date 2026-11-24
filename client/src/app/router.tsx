import { createBrowserRouter, type RouteObject } from 'react-router';
import { AppShell } from './layout/app-shell';
import { AuthLayout } from './layout/auth-layout';
import { NotFoundPage } from './not-found-page';
import { PlaceholderPage } from './placeholder-page';

// Every page has an empty route for now; feature tasks swap in their pages and add
// RequireAuth / RequireRole('admin') guards (task 01).
const appPages: { path: string; title: string }[] = [
  { path: '/', title: 'داشبورد' },
  { path: '/products', title: 'کالاها' },
  { path: '/products/:id', title: 'جزئیات کالا' },
  { path: '/categories', title: 'دسته‌بندی‌ها' },
  { path: '/suppliers', title: 'تأمین‌کنندگان' },
  { path: '/movements', title: 'گردش موجودی' },
  { path: '/archived', title: 'بایگانی' },
  { path: '/users', title: 'کاربران' },
  { path: '/settings', title: 'تنظیمات' },
  { path: '/profile', title: 'پروفایل' },
];

const authPages: { path: string; title: string }[] = [
  { path: '/login', title: 'ورود' },
  { path: '/signup', title: 'ثبت‌نام' },
  { path: '/verify-email', title: 'تأیید ایمیل' },
  { path: '/forgot-password', title: 'فراموشی رمز عبور' },
  { path: '/reset-password', title: 'بازیابی رمز عبور' },
];

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: appPages.map(({ path, title }) => ({ path, element: <PlaceholderPage title={title} /> })),
  },
  {
    element: <AuthLayout />,
    children: authPages.map(({ path, title }) => ({ path, element: <PlaceholderPage title={title} /> })),
  },
  { path: '*', element: <NotFoundPage /> },
];

export const router = createBrowserRouter(routes);
