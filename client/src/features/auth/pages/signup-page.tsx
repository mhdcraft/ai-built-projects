import { zodResolver } from '@hookform/resolvers/zod';
import { signupSchema } from '@inv/shared';
import { ClockIcon } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useSignup } from '../api';
import { applyFieldErrors, toastError } from '../form-errors';

// `confirmPassword` exists only in the form; the API never sees it.
const signupFormSchema = signupSchema
  .extend({ confirmPassword: z.string().min(1, 'تکرار رمز عبور را وارد کنید') })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'تکرار رمز عبور با رمز عبور یکسان نیست',
    path: ['confirmPassword'],
  });
type SignupFormValues = z.input<typeof signupFormSchema>;

export function SignupPage() {
  const signup = useSignup();
  const [done, setDone] = useState(false);

  const form = useForm<SignupFormValues, unknown, z.output<typeof signupFormSchema>>({
    mode: 'onTouched',
    resolver: zodResolver(signupFormSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  // Editing the password rechecks the match, but only once the confirmation has been visited.
  const { confirmPassword: confirmTouched } = form.formState.touchedFields;

  const onSubmit = form.handleSubmit(({ name, email, password }) => {
    signup.mutate(
      { name, email, password },
      {
        onSuccess: () => setDone(true),
        onError: (error) => {
          if (!applyFieldErrors(error, form.setError, ['name', 'email', 'password'])) toastError(error);
        },
      },
    );
  });

  // Slice 2 replaces this with «check your email» once verification emails exist.
  if (done) {
    return (
      <div className="space-y-4">
        <EmptyState
          icon={ClockIcon}
          title="ثبت‌نام انجام شد"
          description="حساب شما پس از بررسی و تأیید مدیر فعال می‌شود."
        />
        <Button asChild variant="outline" className="w-full">
          <Link to="/login">بازگشت به صفحه ورود</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1 text-center">
        <h1 className="text-2xl font-bold">ثبت‌نام</h1>
        <p className="text-sm text-muted-foreground">پس از ثبت‌نام، مدیر حساب شما را بررسی می‌کند</p>
      </div>

      <Form {...form}>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>نام و نام خانوادگی</FormLabel>
                <FormControl>
                  <Input autoComplete="name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
            rules={{ deps: confirmTouched ? ['confirmPassword'] : [] }}
            render={({ field }) => (
              <FormItem>
                <FormLabel>رمز عبور</FormLabel>
                <FormControl>
                  <Input type="password" dir="ltr" autoComplete="new-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>تکرار رمز عبور</FormLabel>
                <FormControl>
                  <Input type="password" dir="ltr" autoComplete="new-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="w-full" disabled={signup.isPending}>
            {signup.isPending ? 'در حال ثبت‌نام…' : 'ثبت‌نام'}
          </Button>
        </form>
      </Form>

      <p className="text-center text-sm text-muted-foreground">
        قبلاً ثبت‌نام کرده‌اید؟{' '}
        <Link to="/login" className="text-primary hover:underline">
          ورود
        </Link>
      </p>
    </div>
  );
}
