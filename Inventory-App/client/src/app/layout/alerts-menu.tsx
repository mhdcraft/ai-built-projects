import { BellIcon, CircleXIcon, TriangleAlertIcon, UserPlusIcon, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useMe } from '@/features/auth/api';
import { useKpis } from '@/features/dashboard/api';
import { usePendingCount } from '@/features/users/api';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

interface Alert {
  count: number;
  label: string;
  to: string;
  icon: LucideIcon;
  className: string;
}

function AlertList({ alerts }: { alerts: Alert[] }) {
  const open = alerts.filter((alert) => alert.count > 0);
  const total = open.reduce((sum, alert) => sum + alert.count, 0);
  const label = total === 0 ? 'هشدارها' : `هشدارها: ${formatNumber(total)} مورد`;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={label} title={label}>
          <BellIcon />
          {total > 0 && (
            <span className="absolute end-0 top-0 min-w-4 rounded-sm bg-marker px-1 text-[0.65rem] leading-4 font-bold text-[#16232f]">
              {formatNumber(total)}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>نیازمند توجه</DropdownMenuLabel>
        {open.length === 0 && (
          <p className="px-2 py-3 text-sm text-muted-foreground">موردی برای پیگیری نیست.</p>
        )}
        {open.map(({ count, label: text, to, icon: Icon, className }) => (
          <DropdownMenuItem key={to} asChild>
            <Link to={to}>
              <Icon className={cn(className)} aria-hidden />
              {text}
              <span className="ms-auto font-bold">{formatNumber(count)}</span>
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function useStockAlerts(): Alert[] {
  const kpis = useKpis();
  return [
    {
      count: kpis.data?.outOfStock ?? 0,
      label: 'کالای ناموجود',
      to: '/products?stockStatus=out_of_stock',
      icon: CircleXIcon,
      className: 'text-danger!',
    },
    {
      count: kpis.data?.lowStock ?? 0,
      label: 'کالای کم‌موجود',
      to: '/products?stockStatus=low_stock',
      icon: TriangleAlertIcon,
      className: 'text-warning!',
    },
  ];
}

function StaffAlerts() {
  return <AlertList alerts={useStockAlerts()} />;
}

// Separate so Staff never ask for the user list.
function AdminAlerts() {
  const stock = useStockAlerts();
  const pending: Alert = {
    count: usePendingCount(),
    label: 'ثبت‌نام در انتظار تأیید',
    to: '/users',
    icon: UserPlusIcon,
    className: 'text-info!',
  };
  return <AlertList alerts={[...stock, pending]} />;
}

export function AlertsMenu() {
  const { isAdmin } = useMe();
  return isAdmin ? <AdminAlerts /> : <StaffAlerts />;
}
