import { cn } from '@/lib/utils';

export const APP_NAME = 'مدیریت موجودی';

/** A stock card: the tab on top, ruled lines under it. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn('size-7 shrink-0', className)} aria-hidden>
      <path d="M13 2h7a1 1 0 0 1 1 1v4h-8z" fill="var(--sidebar-marker)" />
      <rect x="3" y="6" width="18" height="16" rx="2" fill="var(--sidebar-marker)" />
      <path d="M7 11h10M7 14.5h10M7 18h6" stroke="#152a41" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 font-extrabold">
      <BrandMark />
      <span className={cn(compact && 'sr-only')}>{APP_NAME}</span>
    </div>
  );
}
