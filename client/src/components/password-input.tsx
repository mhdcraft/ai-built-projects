import { Eye, EyeOff } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

// Controlled only: the toggle depends on knowing the current value.
type PasswordInputProps = Omit<ComponentProps<'input'>, 'type' | 'value'> & { value: string };

export function PasswordInput({ className, disabled, value, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const hasValue = value !== '';
  const Icon = visible ? EyeOff : Eye;

  // An emptied field goes back to hidden, so the next password is not typed in the clear.
  if (!hasValue && visible) setVisible(false);

  return (
    // Passwords are typed left to right, so the wrapper is too: the button stays at the end of the text.
    <div dir="ltr" className="relative">
      <Input
        {...props}
        value={value}
        type={visible ? 'text' : 'password'}
        disabled={disabled}
        // Edge draws its own reveal button, which would sit beside ours.
        className={cn('pe-10 [&::-ms-reveal]:hidden', className)}
      />
      {hasValue && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute inset-y-0 end-0 text-muted-foreground hover:bg-transparent"
          onClick={() => setVisible((v) => !v)}
          disabled={disabled}
          aria-label={visible ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'}
        >
          <Icon aria-hidden />
        </Button>
      )}
    </div>
  );
}
