import { zodResolver } from '@hookform/resolvers/zod';
import { profileUpdateSchema, type UserDto } from '@inv/shared';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useChangePassword } from '../api';
import { applyFieldErrors, toastError } from '../form-errors';

// Both passwords are required here; `confirmPassword` exists only in the form.
const passwordFormSchema = z
  .object({
    currentPassword: profileUpdateSchema.shape.currentPassword.unwrap(),
    newPassword: profileUpdateSchema.shape.newPassword.unwrap(),
    confirmPassword: z.string().min(1, 'تکرار رمز عبور را وارد کنید'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: 'تکرار رمز عبور با رمز عبور یکسان نیست',
    path: ['confirmPassword'],
  });
type PasswordFormValues = z.infer<typeof passwordFormSchema>;

const FIELDS = [
  { name: 'currentPassword', label: 'رمز عبور فعلی', autoComplete: 'current-password' },
  { name: 'newPassword', label: 'رمز عبور تازه', autoComplete: 'new-password' },
  { name: 'confirmPassword', label: 'تکرار رمز عبور تازه', autoComplete: 'new-password' },
] as const;

export function PasswordForm({ user }: { user: UserDto }) {
  const change = useChangePassword();
  const form = useForm<PasswordFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(passwordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  // Editing the password rechecks the match, but only once the confirmation has been visited.
  const { confirmPassword: confirmTouched } = form.formState.touchedFields;

  if (!user.hasPassword) {
    return (
      <Button asChild variant="outline">
        <Link to={`/forgot-password?email=${encodeURIComponent(user.email)}`}>ساختن رمز عبور</Link>
      </Button>
    );
  }

  const onSubmit = form.handleSubmit(({ currentPassword, newPassword }) => {
    change.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          form.reset();
          toast.success('رمز عبور تغییر کرد');
        },
        onError: (error) => {
          if (!applyFieldErrors(error, form.setError, ['currentPassword', 'newPassword'])) toastError(error);
        },
      },
    );
  });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {FIELDS.map(({ name, label, autoComplete }) => (
          <FormField
            key={name}
            control={form.control}
            name={name}
            rules={{ deps: name === 'newPassword' && confirmTouched ? ['confirmPassword'] : [] }}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <Input type="password" dir="ltr" autoComplete={autoComplete} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
        <Button type="submit" disabled={change.isPending}>
          {change.isPending ? 'در حال تغییر…' : 'تغییر رمز عبور'}
        </Button>
      </form>
    </Form>
  );
}
