import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginInput } from '@inv/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { ApiError } from '@/lib/api-client';
import { useLogin } from '../api';
import { applyFieldErrors, toastError } from '../form-errors';
import { useReturnPath } from '../return-path';

export function LoginPage() {
  const navigate = useNavigate();
  const returnPath = useReturnPath();
  const login = useLogin();
  // Account-state refusals (pending, rejected) are explained under the form, not as a toast.
  const [accountMessage, setAccountMessage] = useState<string | null>(null);

  const form = useForm<LoginInput>({
    mode: 'onTouched',
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = form.handleSubmit((values) => {
    setAccountMessage(null);
    login.mutate(values, {
      onSuccess: () => void navigate(returnPath, { replace: true }),
      onError: (error) => {
        if (applyFieldErrors(error, form.setError, ['email', 'password'])) return;
        if (
          error instanceof ApiError &&
          (error.code === 'ACCOUNT_PENDING' || error.code === 'ACCOUNT_REJECTED')
        ) {
          setAccountMessage(error.message);
          return;
        }
        toastError(error);
      },
    });
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1 text-center">
        <h1 className="text-2xl font-bold">ورود به حساب</h1>
        <p className="text-sm text-muted-foreground">برای ادامه وارد حساب خود شوید</p>
      </div>

      <Form {...form}>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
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
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>رمز عبور</FormLabel>
                <FormControl>
                  <Input type="password" dir="ltr" autoComplete="current-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {accountMessage && (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              {accountMessage}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={login.isPending}>
            {login.isPending ? 'در حال ورود…' : 'ورود'}
          </Button>
        </form>
      </Form>

      <div className="space-y-2 text-center text-sm">
        <Link to="/forgot-password" className="text-primary hover:underline">
          رمز عبور را فراموش کرده‌اید؟
        </Link>
        <p className="text-muted-foreground">
          حساب ندارید؟{' '}
          <Link to="/signup" className="text-primary hover:underline">
            ثبت‌نام
          </Link>
        </p>
      </div>
    </div>
  );
}
