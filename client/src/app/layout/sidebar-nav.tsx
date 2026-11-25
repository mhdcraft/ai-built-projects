import { NavLink } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { useMe } from '@/features/auth/api';
import { usePendingCount } from '@/features/users/api';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { NAV_ITEMS } from './nav-items';

interface SidebarNavProps {
  onNavigate?: () => void;
}

/** Rendered only on the Admin-only Users item, so Staff never ask for the list. */
function PendingBadge() {
  const count = usePendingCount();
  if (count === 0) return null;
  return (
    <Badge
      className="ms-auto bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
      aria-label={`${formatNumber(count)} ثبت‌نام در انتظار`}
    >
      {formatNumber(count)}
    </Badge>
  );
}

export function SidebarNav({ onNavigate }: SidebarNavProps) {
  const { isAdmin } = useMe();
  // Not rendered at all for Staff (not just disabled); the server enforces the role anyway.
  const items = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  return (
    <nav aria-label="منوی اصلی" className="flex flex-col gap-1 p-3">
      {items.map(({ label, to, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
              'outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring',
              isActive ? 'bg-accent text-accent-foreground' : 'text-muted-foreground',
            )
          }
        >
          <Icon className="size-4 shrink-0" aria-hidden />
          {label}
          {to === '/users' && <PendingBadge />}
        </NavLink>
      ))}
    </nav>
  );
}
