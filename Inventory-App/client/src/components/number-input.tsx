import { toLatinNumber } from '@inv/shared';
import { useImperativeHandle, useLayoutEffect, useRef, type ComponentProps } from 'react';
import { Input } from '@/components/ui/input';
import { toPersianDigits } from '@/lib/format';

type NumberInputProps = Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type'> & {
  value: string;
  onChange: (value: string) => void;
};

/** «1234567.5» → «۱٬۲۳۴٬۵۶۷٫۵». Anything that is not a number yet is shown as typed. */
function grouped(raw: string): string {
  const match = /^(-?)(\d*)(\.\d*)?$/.exec(toLatinNumber(raw));
  if (!match) return raw;
  const [, sign = '', whole = '', fraction] = match;
  const withSeparators = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  return toPersianDigits(`${sign}${withSeparators}${fraction ? `٫${fraction.slice(1)}` : ''}`);
}

// Characters the caret is counted in; separators come and go, so they are skipped.
const countKept = (text: string) => text.replace(/[٬,\s]/g, '').length;

/**
 * A text field that groups thousands while typing. It hands the form the typed text without the
 * separators; the shared schemas already read Persian digits and «٫».
 */
export function NumberInput({ value, onChange, ref, ...props }: NumberInputProps) {
  const input = useRef<HTMLInputElement>(null);
  // How many kept characters were before the caret at the last keystroke.
  const caret = useRef<number | null>(null);
  const shown = grouped(value);
  // The form focuses an invalid field through its own ref.
  useImperativeHandle(ref, () => input.current as HTMLInputElement, []);

  useLayoutEffect(() => {
    const element = input.current;
    if (!element || caret.current === null) return;
    let position = 0;
    while (position < shown.length && countKept(shown.slice(0, position)) < caret.current) position += 1;
    element.setSelectionRange(position, position);
    caret.current = null;
  });

  return (
    <Input
      {...props}
      ref={input}
      dir="ltr"
      value={shown}
      onChange={(event) => {
        const { value: typed, selectionStart } = event.target;
        caret.current = countKept(typed.slice(0, selectionStart ?? typed.length));
        onChange(typed.replace(/[٬,\s]/g, ''));
      }}
    />
  );
}
