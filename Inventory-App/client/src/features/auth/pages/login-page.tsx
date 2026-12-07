import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type ErrorCode, type LoginInput } from '@inv/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { PasswordInput } from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ApiError } from '@/lib/api-client';
import { useLogin } from '../api';
import { ResendVerification } from '../components/resend-verification';
import { TelegramFlow } from '../components/telegram-flow';
import { applyFieldErrors, toastError } from '../form-errors';
import { useReturnPath } from '../return-path';

const ACCOUNT_STATE_CODES: readonly ErrorCode[] = [
  'ACCOUNT_PENDING',
  'ACCOUNT_REJECTED',
  'EMAIL_NOT_VERIFIED',
];

export function LoginPage() {
  const navigate = useNavigate();
  const returnPath = useReturnPath();
  const login = useLogin();
  // Account-state refusals are explained under the form, not as a toast.
  const [refusal, setRefusal] = useState<{ message: string; unverifiedEmail?: string } | null>(null);

  const form = useForm<LoginInput>({
    mode: 'onTouched',
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = form.handleSubmit((values) => {
    setRefusal(null);
    login.mutate(values, {
      onSuccess: () => void navigate(returnPath, { replace: true }),
      onError: (error) => {
        if (applyFieldErrors(error, form.setError, ['email', 'password'])) return;
        if (error instanceof ApiError && ACCOUNT_STATE_CODES.includes(error.code)) {
          setRefusal({
            message: error.message,
            ...(error.code === 'EMAIL_NOT_VERIFIED' && { unverifiedEmail: values.email }),
          });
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

      <Tabs defaultValue="email" className="gap-6">
        <TabsList className="w-full">
          <TabsTrigger value="telegram">تلگرام</TabsTrigger>
          <TabsTrigger value="email">ایمیل</TabsTrigger>
        </TabsList>
        <TabsContent value="telegram">
          <TelegramFlow purpose="login" />
        </TabsContent>
        <TabsContent value="email" className="space-y-6">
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
                      <PasswordInput autoComplete="current-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {refusal && (
                <p
                  role="alert"
                  className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
                >
                  {refusal.message}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={login.isPending}>
                {login.isPending ? 'در حال ورود…' : 'ورود'}
              </Button>
            </form>
          </Form>

          {refusal?.unverifiedEmail && (
            <ResendVerification key={refusal.unverifiedEmail} email={refusal.unverifiedEmail} />
          )}

          <p className="text-center text-sm">
            <Link to="/forgot-password" className="font-bold text-info underline-offset-4 hover:underline">
              رمز عبور را فراموش کرده‌اید؟
            </Link>
          </p>
        </TabsContent>
      </Tabs>

      <p className="text-center text-sm text-muted-foreground">
        حساب ندارید؟{' '}
        <Link to="/signup" className="font-bold text-info underline-offset-4 hover:underline">
          ثبت‌نام
        </Link>
      </p>
    </div>
  );
}
