import { zodResolver } from '@hookform/resolvers/zod';
import { emailResendSchema, type EmailResendInput } from '@inv/shared';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { toPersianDigits } from '@/lib/format';
import { useResendVerification } from '../api';
import { applyFieldErrors, toastError } from '../form-errors';
import { useCountdown } from '../use-countdown';

const COOLDOWN_SECONDS = 60;

interface ResendVerificationProps {
  /** The address to send to. Without it, the person types one. */
  email?: string;
  /** Start counting down at once, for use right after a link was sent. */
  justSent?: boolean;
}

export function ResendVerification({ email, justSent = false }: ResendVerificationProps) {
  const resend = useResendVerification();
  const { remaining, start } = useCountdown(justSent ? COOLDOWN_SECONDS : 0);

  const form = useForm<EmailResendInput>({
    mode: 'onTouched',
    resolver: zodResolver(emailResendSchema),
    defaultValues: { email: email ?? '' },
  });

  const send = (input: EmailResendInput) => {
    resend.mutate(input, {
      onSuccess: ({ message }) => {
        toast.success(message);
        start(COOLDOWN_SECONDS);
      },
      onError: (error) => {
        if (!applyFieldErrors(error, form.setError, ['email'])) toastError(error);
      },
    });
  };

  const disabled = resend.isPending || remaining > 0;
  let label = 'ارسال دوباره ایمیل تأیید';
  if (resend.isPending) label = 'در حال ارسال…';
  else if (remaining > 0) label = `ارسال دوباره تا ${toPersianDigits(remaining)} ثانیه دیگر`;

  if (email !== undefined) {
    return (
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={disabled}
        onClick={() => send({ email })}
      >
        {label}
      </Button>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(send)} className="space-y-4" noValidate>
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>ایمیل</FormLabel>
              <FormControl>
                <Input type="email" dir="ltr" autoComplete="email" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" variant="outline" className="w-full" disabled={disabled}>
          {label}
        </Button>
      </form>
    </Form>
  );
}
