import { zodResolver } from '@hookform/resolvers/zod';
import { telegramVerifySchema } from '@inv/shared';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { ApiError } from '@/lib/api-client';
import { toPersianDigits } from '@/lib/format';
import { useTelegramResend } from '../api';
import { applyFieldErrors, toastError } from '../form-errors';
import { useCountdown } from '../use-countdown';
import type { SubmitCode } from './telegram-attempt';

// The shared code rule accepts Persian digits and hands back Latin ones.
const codeSchema = telegramVerifySchema.pick({ code: true });
type CodeFormValues = z.input<typeof codeSchema>;

interface TelegramCodeFormProps {
  requestId: string;
  resendAvailableAt: string | undefined;
  resendsLeft: number | undefined;
  pending: boolean;
  onSubmit: SubmitCode;
}

export function TelegramCodeForm({
  requestId,
  resendAvailableAt,
  resendsLeft,
  pending,
  onSubmit,
}: TelegramCodeFormProps) {
  const resend = useTelegramResend(requestId);
  const { remaining, start } = useCountdown();

  useEffect(() => {
    if (!resendAvailableAt) return;
    // Capped at the server's cooldown, so a wrong clock on this device cannot hold the button longer.
    const seconds = Math.ceil((Date.parse(resendAvailableAt) - Date.now()) / 1000);
    start(Math.min(60, Math.max(0, seconds)));
  }, [resendAvailableAt, start]);

  const form = useForm<CodeFormValues, unknown, z.output<typeof codeSchema>>({
    mode: 'onTouched',
    resolver: zodResolver(codeSchema),
    defaultValues: { code: '' },
  });

  const submit = form.handleSubmit(({ code }) => {
    onSubmit({ code }, (error) => {
      if (error instanceof ApiError) {
        if (error.code === 'OTP_INVALID' || error.code === 'OTP_EXPIRED') {
          form.setError('code', { message: error.message });
          return true;
        }
        // The next poll replaces this form with the locked message.
        if (error.code === 'OTP_LOCKED') return true;
      }
      return applyFieldErrors(error, form.setError, ['code']);
    });
  });

  let resendLabel = 'ارسال دوباره کد';
  if (resendsLeft === 0) resendLabel = 'ارسال دوباره دیگر ممکن نیست';
  else if (resend.isPending) resendLabel = 'در حال ارسال…';
  else if (remaining > 0) resendLabel = `ارسال دوباره تا ${toPersianDigits(remaining)} ثانیه دیگر`;

  return (
    <Form {...form}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormField
          control={form.control}
          name="code"
          render={({ field }) => (
            <FormItem>
              <FormLabel>کد شش‌رقمی ارسال‌شده در تلگرام</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  value={String(field.value)}
                  dir="ltr"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  autoFocus
                  className="text-center text-lg tracking-[0.5em]"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? 'در حال بررسی…' : 'تأیید کد'}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={resend.isPending || remaining > 0 || resendsLeft === 0}
          onClick={() =>
            resend.mutate(undefined, {
              onSuccess: () => form.reset(),
              onError: toastError,
            })
          }
        >
          {resendLabel}
        </Button>
      </form>
    </Form>
  );
}
