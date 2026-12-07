import { CheckIcon, ChevronsUpDownIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useProduct, useProducts } from '@/features/products/api';
import { useSearchBox } from '@/features/products/use-search-box';
import { cn } from '@/lib/utils';

interface ProductFilterProps {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
}

/** Searchable product filter. The server does the searching, over active products only. */
export function ProductFilter({ value, onChange }: ProductFilterProps) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const [text, setText] = useSearchBox(term, setTerm);
  const options = useProducts({
    search: term || undefined,
    page: 1,
    limit: 20,
    sort: 'createdAt',
    order: 'desc',
  });
  // The chosen product may not be among the options (a reload, or a link).
  const selected = useProduct(value);

  const choose = (next: string | undefined) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label="فیلتر کالا"
          className="w-full justify-between border-input font-normal sm:w-56"
        >
          <span className="truncate">{value ? (selected.data?.title ?? '…') : 'همه کالاها'}</span>
          <ChevronsUpDownIcon className="size-4 shrink-0 opacity-50" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput placeholder="جستجوی عنوان یا کد کالا" value={text} onValueChange={setText} />
          <CommandList>
            <CommandEmpty>{options.isPending ? 'در حال دریافت…' : 'کالایی پیدا نشد'}</CommandEmpty>
            <CommandGroup>
              <CommandItem value="__all__" onSelect={() => choose(undefined)}>
                <CheckIcon className={cn('size-4', value ? 'opacity-0' : 'opacity-100')} aria-hidden />
                همه کالاها
              </CommandItem>
              {(options.data?.items ?? []).map((product) => (
                <CommandItem key={product._id} value={product._id} onSelect={() => choose(product._id)}>
                  <CheckIcon
                    className={cn('size-4', value === product._id ? 'opacity-100' : 'opacity-0')}
                    aria-hidden
                  />
                  {product.title}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
