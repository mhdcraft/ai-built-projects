import { ChevronsLeftIcon, ChevronsRightIcon, LogOutIcon, MenuIcon, UserIcon } from 'lucide-react';
import { useState } from 'react';
import { Link, Outlet } from 'react-router';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useLogout, useMe } from '@/features/auth/api';
import { ROLE_LABELS_FA } from '@/features/users/labels';
import { useSidebarState } from '@/lib/preferences';
import { cn } from '@/lib/utils';
import { AlertsMenu } from './alerts-menu';
import { Brand, BrandMark } from './brand';
import { CommandPalette } from './command-palette';
import { SidebarNav } from './sidebar-nav';
import { ThemeToggle } from './theme-toggle';

function UserMenu() {
  const { user } = useMe();
  const logout = useLogout();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="gap-2 px-1.5">
          <span
            className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground"
            aria-hidden
          >
            {user?.name.trim().charAt(0)}
          </span>
          <span className="max-w-32 truncate max-sm:sr-only">{user?.name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {user && (
          <>
            <DropdownMenuLabel>
              <span className="block truncate">{user.name}</span>
              <span className="block text-xs font-normal text-muted-foreground">
                {ROLE_LABELS_FA[user.role]}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem asChild>
          <Link to="/profile">
            <UserIcon aria-hidden />
            پروفایل
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => logout.mutate()}>
          <LogOutIcon aria-hidden />
          خروج
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Sidebar on the right (start side in RTL) on desktop; a drawer on mobile. */
export function AppShell() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebar, setSidebar] = useSidebarState();
  const collapsed = sidebar === 'collapsed';
  const toggleLabel = collapsed ? 'باز کردن نوار کناری' : 'جمع کردن نوار کناری';
  // Right to left: closing pushes the bar to the right edge.
  const ToggleIcon = collapsed ? ChevronsLeftIcon : ChevronsRightIcon;

  return (
    <div className="flex min-h-svh bg-background">
      <a
        href="#content"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:start-2 focus:top-2"
      >
        رفتن به محتوا
      </a>
      <aside
        className={cn(
          'sticky top-0 hidden h-svh shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200 md:flex',
          collapsed ? 'w-16' : 'w-56',
        )}
      >
        <div
          className={cn(
            'flex h-14 shrink-0 items-center border-b border-sidebar-border px-4',
            collapsed && 'justify-center px-0',
          )}
        >
          <Brand compact={collapsed} />
        </div>
        <SidebarNav collapsed={collapsed} />
        <div className="mt-auto border-t border-sidebar-border p-2">
          <Button
            variant="ghost"
            className={cn(
              'w-full justify-start text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground dark:hover:bg-sidebar-accent',
              collapsed && 'justify-center',
            )}
            aria-label={toggleLabel}
            aria-expanded={!collapsed}
            title={toggleLabel}
            onClick={() => setSidebar(collapsed ? 'expanded' : 'collapsed')}
          >
            <ToggleIcon />
            {!collapsed && 'جمع کردن'}
          </Button>
        </div>
      </aside>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent
          side="right"
          className="w-64 gap-0 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
        >
          <SheetHeader className="h-14 justify-center border-b border-sidebar-border">
            <SheetTitle className="text-sidebar-foreground">
              <Brand />
            </SheetTitle>
            <SheetDescription className="sr-only">منوی اصلی</SheetDescription>
          </SheetHeader>
          <SidebarNav onNavigate={() => setDrawerOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-1.5 border-b bg-card px-3 md:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="باز کردن منو"
            onClick={() => setDrawerOpen(true)}
          >
            <MenuIcon />
          </Button>
          <BrandMark className="md:hidden" />
          <div className="ms-auto md:ms-0">
            <CommandPalette />
          </div>
          <div className="flex items-center gap-0.5 md:ms-auto">
            <AlertsMenu />
            <ThemeToggle />
            <UserMenu />
          </div>
        </header>
        <main id="content" className="mx-auto w-full max-w-[96rem] flex-1 p-3 sm:p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
