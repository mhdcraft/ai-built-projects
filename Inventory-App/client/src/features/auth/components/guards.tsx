import type { Role } from '@inv/shared';
import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router';
import { ForbiddenPage } from '@/app/forbidden-page';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '../api';
import { loginPathFor, useReturnPath } from '../return-path';

function FullPageSkeleton() {
  return (
    <div className="space-y-4 p-6" role="status" aria-label="در حال بارگذاری">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

/** Everything inside needs a logged-in, active user; others go to Login and come back after. */
export function RequireAuth() {
  const { user, isPending } = useMe();
  const location = useLocation();
  if (isPending) return <FullPageSkeleton />;
  if (!user) return <Navigate to={loginPathFor(location.pathname, location.search)} replace />;
  return <Outlet />;
}

/** Use inside RequireAuth. The server enforces the role too; this just keeps the UI honest. */
export function RequireRole({ role }: { role: Role }) {
  const { user, isPending } = useMe();
  if (isPending) return <FullPageSkeleton />;
  if (user?.role !== role) return <ForbiddenPage />;
  return <Outlet />;
}

/** React Router stamps each entry with its position; 0 means nothing of ours lies behind it. */
function hasEarlierEntry(): boolean {
  const idx = (window.history.state as { idx?: number } | null)?.idx;
  return typeof idx === 'number' && idx > 0;
}

/** Login and Sign up are for guests; a logged-in user is sent to the app. */
export function RedirectIfAuthenticated() {
  const { user, isPending } = useMe();
  // Right after a login the session exists before the form's own navigation runs: go where it was headed.
  const returnPath = useReturnPath();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  // Logged in already when this guard mounted = the person walked onto a guest page (Back button).
  // Logging in on the page itself must not count, or Telegram login would also step backwards.
  const [arrivedLoggedIn] = useState(Boolean(user) && !isPending);
  // Can't remove old entries from history, so on Back step over guest pages instead of
  // bouncing forward: that bounce made the Back button look stuck.
  const skipBack = arrivedLoggedIn && navigationType === 'POP' && hasEarlierEntry();

  useEffect(() => {
    if (skipBack) void navigate(-1);
  }, [skipBack, navigate]);

  if (isPending || skipBack) return <FullPageSkeleton />;
  if (user) return <Navigate to={returnPath} replace />;
  return <Outlet />;
}
