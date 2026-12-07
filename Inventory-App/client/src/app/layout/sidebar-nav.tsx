import { NavLink } from 'react-router';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useMe } from '@/features/auth/api';
import { usePendingCount } from '@/features/users/api';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { NAV_ITEMS } from './nav-items';

interface SidebarNavProps {
  onNavigate?: () => void;
  /** Icons only, with the name in a tooltip. */
  collapsed?: boolean;
}

/** Rendered only on the Admin-only Users item, so Staff never ask for the list. */
function PendingBadge({ collapsed }: { collapsed: boolean }) {
  const count = usePendingCount();
  if (count === 0) return null;
  return (
    <span
      className={cn(
        'rounded-sm bg-marker px-1.5 text-xs leading-5 font-bold text-[#16232f]',
        collapsed ? 'absolute end-0 top-0 px-1 text-[0.65rem] leading-4' : 'ms-auto',
      )}
      aria-label={`${formatNumber(count)} ثبت‌نام در انتظار`}
    >
      {formatNumber(count)}
    </span>
  );
}

export function SidebarNav({ onNavigate, collapsed = false }: SidebarNavProps) {
  const { isAdmin } = useMe();
  // Not rendered at all for Staff (not just disabled); the server enforces the role anyway.
  const items = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  return (
    <nav aria-label="منوی اصلی" className="flex flex-col gap-0.5 overflow-y-auto px-2 py-3">
      {items.map(({ label, to, icon: Icon }) => {
        const link = (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'relative flex h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors outline-none',
                'hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-marker',
                // The turquoise marker at the start edge says «you are here».
                'before:absolute before:inset-y-2 before:start-0 before:w-[3px] before:rounded-full',
                isActive
                  ? 'bg-sidebar-accent font-bold text-sidebar-foreground before:bg-sidebar-marker'
                  : 'text-sidebar-muted',
                collapsed && 'justify-center px-0',
              )
            }
          >
            <Icon className="size-[1.15rem] shrink-0" aria-hidden />
            <span className={cn(collapsed && 'sr-only')}>{label}</span>
            {to === '/users' && <PendingBadge collapsed={collapsed} />}
          </NavLink>
        );
        return collapsed ? (
          <Tooltip key={to}>
            <TooltipTrigger asChild>
              <div>{link}</div>
            </TooltipTrigger>
            <TooltipContent side="left">{label}</TooltipContent>
          </Tooltip>
        ) : (
          link
        );
      })}
    </nav>
  );
}
