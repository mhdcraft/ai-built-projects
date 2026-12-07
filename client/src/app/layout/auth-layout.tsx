import { Outlet } from 'react-router';
import { SkuTag } from '@/components/sku-tag';
import { StatusBadge } from '@/components/status-badge';
import { Brand } from './brand';
import { ThemeToggle } from './theme-toggle';

const LEGEND = ['in_stock', 'low_stock', 'out_of_stock'] as const;

/** Login, sign-up and email-link pages: the form, beside a short key to the labels used inside. */
export function AuthLayout() {
  return (
    <div className="grid min-h-svh bg-background lg:grid-cols-[minmax(20rem,2fr)_3fr]">
      <aside className="hidden flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <Brand />
        <div className="space-y-8">
          <p className="max-w-sm text-3xl leading-relaxed font-extrabold">هر تغییر موجودی ثبت می‌شود.</p>
          <ul className="space-y-3" aria-label="راهنمای وضعیت موجودی">
            {LEGEND.map((status) => (
              <li key={status} className="flex items-center gap-3 text-foreground">
                <SkuTag sku="PRD-000042" status={status} />
                <StatusBadge status={status} className="bg-card" />
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-sidebar-muted">ورود با تلگرام یا ایمیل</p>
      </aside>
      <div className="flex flex-col p-4">
        <div className="flex items-center justify-between">
          <div className="rounded-md bg-sidebar px-3 py-2 text-sidebar-foreground lg:invisible">
            <Brand />
          </div>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center py-6">
          <div className="w-full max-w-md rounded-xl border border-t-[3px] border-t-primary bg-card p-6">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
