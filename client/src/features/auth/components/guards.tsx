import type { Role } from '@inv/shared';
import { Navigate, Outlet, useLocation } from 'react-router';
import { ForbiddenPage } from '@/app/forbidden-page';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '../api';
import { useReturnPath } from '../return-path';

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
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

/** Use inside RequireAuth. The server enforces the role too; this just keeps the UI honest. */
export function RequireRole({ role }: { role: Role }) {
  const { user, isPending } = useMe();
  if (isPending) return <FullPageSkeleton />;
  if (user?.role !== role) return <ForbiddenPage />;
  return <Outlet />;
}

/** Login and Sign up are for guests; a logged-in user is sent to the app. */
export function RedirectIfAuthenticated() {
  const { user, isPending } = useMe();
  // Right after a login the session exists before the form's own navigation runs: go where it was headed.
  const returnPath = useReturnPath();
  if (isPending) return <FullPageSkeleton />;
  if (user) return <Navigate to={returnPath} replace />;
  return <Outlet />;
}
