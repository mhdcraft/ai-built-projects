import { Outlet } from 'react-router';

/** Centered card layout for login, sign-up and email-link pages. */
export function AuthLayout() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-sm">
        <Outlet />
      </div>
    </div>
  );
}
