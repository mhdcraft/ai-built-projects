import { PackageSearchIcon, SearchIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useMe } from '@/features/auth/api';
import { NAV_ITEMS } from './nav-items';

/** Ctrl+K: jump to a page, or open Products searched for what was typed. */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const { isAdmin } = useMe();
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // `code`, so the shortcut also works with the Persian keyboard layout.
      if ((event.ctrlKey || event.metaKey) && event.code === 'KeyK') {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const change = (next: boolean) => {
    setOpen(next);
    if (!next) setText('');
  };
  const go = (to: string) => {
    change(false);
    void navigate(to);
  };

  const term = text.trim().slice(0, 100);
  const pages = NAV_ITEMS.filter((item) => (!item.adminOnly || isAdmin) && item.label.includes(term));

  return (
    <>
      <Button
        variant="outline"
        className="min-w-0 justify-start gap-2 font-normal text-muted-foreground max-sm:size-9 max-sm:justify-center max-sm:px-0 sm:w-72"
        aria-label="جستجو"
        onClick={() => setOpen(true)}
      >
        <SearchIcon aria-hidden />
        <span className="max-sm:hidden">جستجوی کالا یا صفحه</span>
        <kbd dir="ltr" className="ms-auto rounded-xs border bg-muted px-1.5 font-sans text-xs max-sm:hidden">
          Ctrl K
        </kbd>
      </Button>
      <Dialog open={open} onOpenChange={change}>
        <DialogContent
          className="top-[20%] translate-y-0 gap-0 overflow-hidden p-0 sm:p-0"
          showCloseButton={false}
        >
          <DialogTitle className="sr-only">جستجو</DialogTitle>
          <DialogDescription className="sr-only">رفتن به یک صفحه یا جستجوی کالا</DialogDescription>
          <Command shouldFilter={false}>
            <CommandInput placeholder="نام صفحه، عنوان یا کد کالا" value={text} onValueChange={setText} />
            <CommandList>
              {term && (
                <CommandGroup heading="کالاها">
                  <CommandItem
                    value="search-products"
                    onSelect={() => go(`/products?search=${encodeURIComponent(term)}`)}
                  >
                    <PackageSearchIcon aria-hidden />
                    <span className="truncate">جستجوی «{term}» در کالاها</span>
                  </CommandItem>
                </CommandGroup>
              )}
              {pages.length > 0 && (
                <CommandGroup heading="صفحه‌ها">
                  {pages.map(({ label, to, icon: Icon }) => (
                    <CommandItem key={to} value={to} onSelect={() => go(to)}>
                      <Icon aria-hidden />
                      {label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
