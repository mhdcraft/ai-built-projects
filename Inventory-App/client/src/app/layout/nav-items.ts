import {
  ArchiveIcon,
  ArrowLeftRightIcon,
  LayoutDashboardIcon,
  PackageIcon,
  SettingsIcon,
  TagsIcon,
  TruckIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  /** Shown only to Admins (filtered with useMe() in sidebar-nav). */
  adminOnly?: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'داشبورد', to: '/dashboard', icon: LayoutDashboardIcon },
  { label: 'کالاها', to: '/products', icon: PackageIcon },
  { label: 'دسته‌بندی‌ها', to: '/categories', icon: TagsIcon },
  { label: 'تأمین‌کنندگان', to: '/suppliers', icon: TruckIcon },
  { label: 'گردش موجودی', to: '/movements', icon: ArrowLeftRightIcon },
  { label: 'بایگانی', to: '/archived', icon: ArchiveIcon },
  { label: 'کاربران', to: '/users', icon: UsersIcon, adminOnly: true },
  { label: 'تنظیمات', to: '/settings', icon: SettingsIcon, adminOnly: true },
];
