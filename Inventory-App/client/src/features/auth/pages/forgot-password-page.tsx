import { zodResolver } from '@hookform/resolvers/zod';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@inv/shared';
import { MailCheckIcon } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { toPersianDigits } from '@/lib/format';
import { useForgotPassword } from '../api';
import { applyFieldErrors, toastError } from '../form-errors';
import { useCountdown } from '../use-countdown';

// The server silently ignores a second request for the same address within this time.
const COOLDOWN_SECONDS = 60;

export function ForgotPasswordPage() {
  const [searchParams] = useSearchParams();
  const forgot = useForgotPassword();
  const { remaining, start } = useCountdown();
  // The neutral answer, and the address it was given for.
  const [sent, setSent] = useState<{ message: string; email: string } | null>(null);

  const form = useForm<ForgotPasswordInput>({
    mode: 'onTouched',
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: searchParams.get('email') ?? '' },
  });

  const send = (input: ForgotPasswordInput) => {
    forgot.mutate(input, {
      onSuccess: ({ message }) => {
        setSent({ message, email: input.email });
        start(COOLDOWN_SECONDS);
      },
      onError: (error) => {
        if (!applyFieldErrors(error, form.setError, ['email'])) toastError(error);
      },
    });
  };

  const backToLogin = (
    <Button asChild variant="ghost" className="w-full">
      <Link to="/login">رفتن به صفحه ورود</Link>
    </Button>
  );

  if (sent) {
    let label = 'ارسال دوباره';
    if (forgot.isPending) label = 'در حال ارسال…';
    else if (remaining > 0) label = `ارسال دوباره تا ${toPersianDigits(remaining)} ثانیه دیگر`;

    return (
      <div className="space-y-4">
        <EmptyState
          icon={MailCheckIcon}
          title={sent.message}
          action={
            <p dir="ltr" className="text-sm font-medium break-all">
              {sent.email}
            </p>
          }
        />
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={forgot.isPending || remaining > 0}
          onClick={() => send({ email: sent.email })}
        >
          {label}
        </Button>
        {backToLogin}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1 text-center">
        <h1 className="text-2xl font-bold">فراموشی رمز عبور</h1>
        <p className="text-sm text-muted-foreground">
          ایمیل خود را وارد کنید تا پیوند تعیین رمز عبور برایتان فرستاده شود
        </p>
      </div>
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
          <Button type="submit" className="w-full" disabled={forgot.isPending}>
            {forgot.isPending ? 'در حال ارسال…' : 'ارسال'}
          </Button>
        </form>
      </Form>
      {backToLogin}
    </div>
  );
}
