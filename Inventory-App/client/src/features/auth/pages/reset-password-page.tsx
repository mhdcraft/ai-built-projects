import { zodResolver } from '@hookform/resolvers/zod';
import { resetPasswordSchema } from '@inv/shared';
import { CircleAlertIcon, CircleCheckIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router';
import { z } from 'zod';
import { EmptyState } from '@/components/empty-state';
import { PasswordInput } from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { ApiError } from '@/lib/api-client';
import { ERROR_MESSAGES_FA } from '@/lib/messages.fa';
import { useResetPassword } from '../api';
import { applyFieldErrors, toastError } from '../form-errors';

// `confirmPassword` exists only in the form; the token comes from the link, not from a field.
const resetFormSchema = z
  .object({
    newPassword: resetPasswordSchema.shape.newPassword,
    confirmPassword: z.string().min(1, 'تکرار رمز عبور را وارد کنید'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: 'تکرار رمز عبور با رمز عبور یکسان نیست',
    path: ['confirmPassword'],
  });
type ResetFormValues = z.infer<typeof resetFormSchema>;

const FIELDS = [
  { name: 'newPassword', label: 'رمز عبور تازه' },
  { name: 'confirmPassword', label: 'تکرار رمز عبور تازه' },
] as const;

function InvalidLink() {
  return (
    <div className="space-y-4">
      <EmptyState
        icon={CircleAlertIcon}
        title={ERROR_MESSAGES_FA.RESET_TOKEN_INVALID}
        action={
          <Button asChild>
            <Link to="/forgot-password">درخواست پیوند تازه</Link>
          </Button>
        }
      />
      <Button asChild variant="ghost" className="w-full">
        <Link to="/login">رفتن به صفحه ورود</Link>
      </Button>
    </div>
  );
}

function ResetForm({ token }: { token: string }) {
  const reset = useResetPassword();
  const form = useForm<ResetFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(resetFormSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  // Editing the password rechecks the match, but only once the confirmation has been visited.
  const { confirmPassword: confirmTouched } = form.formState.touchedFields;

  const onSubmit = form.handleSubmit(({ newPassword }) => {
    reset.mutate(
      { token, newPassword },
      {
        onError: (error) => {
          if (error instanceof ApiError && error.code === 'RESET_TOKEN_INVALID') return;
          if (!applyFieldErrors(error, form.setError, ['newPassword'])) toastError(error);
        },
      },
    );
  });

  if (reset.error instanceof ApiError && reset.error.code === 'RESET_TOKEN_INVALID') return <InvalidLink />;

  if (reset.isSuccess) {
    return (
      <EmptyState
        icon={CircleCheckIcon}
        title="رمز عبور تازه ثبت شد"
        description="اکنون با ایمیل و رمز عبور تازه وارد شوید."
        action={
          <Button asChild>
            <Link to="/login">رفتن به صفحه ورود</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-center text-2xl font-bold">تعیین رمز عبور تازه</h1>
      <Form {...form}>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {FIELDS.map(({ name, label }) => (
            <FormField
              key={name}
              control={form.control}
              name={name}
              rules={{ deps: name === 'newPassword' && confirmTouched ? ['confirmPassword'] : [] }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{label}</FormLabel>
                  <FormControl>
                    <PasswordInput autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ))}
          <Button type="submit" className="w-full" disabled={reset.isPending}>
            {reset.isPending ? 'در حال ثبت…' : 'ثبت رمز عبور'}
          </Button>
        </form>
      </Form>
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const parsed = resetPasswordSchema.shape.token.safeParse(searchParams.get('token'));
  return parsed.success ? <ResetForm key={parsed.data} token={parsed.data} /> : <InvalidLink />;
}
