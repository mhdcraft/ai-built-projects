import { zodResolver } from '@hookform/resolvers/zod';
import { signupSchema } from '@inv/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import { PasswordInput } from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSignup } from '../api';
import { CheckEmail } from '../components/check-email';
import { TelegramFlow } from '../components/telegram-flow';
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
  const [sentTo, setSentTo] = useState<{ email: string; viaTelegram: boolean } | null>(null);
  const [tab, setTab] = useState('email');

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
        onSuccess: (user) => setSentTo({ email: user.email, viaTelegram: false }),
        onError: (error) => {
          if (!applyFieldErrors(error, form.setError, ['name', 'email', 'password'])) toastError(error);
        },
      },
    );
  });

  if (sentTo) {
    return (
      <CheckEmail
        email={sentTo.email}
        onSignUpAgain={sentTo.viaTelegram ? () => setSentTo(null) : undefined}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1 text-center">
        <h1 className="text-2xl font-bold">ثبت‌نام</h1>
        <p className="text-sm text-muted-foreground">پس از ثبت‌نام، مدیر حساب شما را بررسی می‌کند</p>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="gap-6">
        <TabsList className="w-full">
          <TabsTrigger value="telegram">تلگرام</TabsTrigger>
          <TabsTrigger value="email">ایمیل</TabsTrigger>
        </TabsList>
        <TabsContent value="telegram">
          <TelegramFlow purpose="signup" onSignedUp={(email) => setSentTo({ email, viaTelegram: true })} />
        </TabsContent>
        <TabsContent value="email">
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
                      <PasswordInput autoComplete="new-password" {...field} />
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
                      <PasswordInput autoComplete="new-password" {...field} />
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
        </TabsContent>
      </Tabs>

      <p className="text-center text-sm text-muted-foreground">
        قبلاً ثبت‌نام کرده‌اید؟{' '}
        <Link to="/login" className="font-bold text-info underline-offset-4 hover:underline">
          ورود
        </Link>
      </p>
    </div>
  );
}
