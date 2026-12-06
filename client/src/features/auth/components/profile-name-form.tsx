import { zodResolver } from '@hookform/resolvers/zod';
import { profileUpdateSchema, type UserDto } from '@inv/shared';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useUpdateName } from '../api';
import { EmailVerifiedBadge } from './email-verified-badge';
import { applyFieldErrors, toastError } from '../form-errors';

// The form always sends a name, unlike the API schema where it is optional.
const nameFormSchema = z.object({ name: profileUpdateSchema.shape.name.unwrap() });
type NameFormValues = z.infer<typeof nameFormSchema>;

export function ProfileNameForm({ user }: { user: UserDto }) {
  const update = useUpdateName();
  const form = useForm<NameFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(nameFormSchema),
    defaultValues: { name: user.name },
  });

  const onSubmit = form.handleSubmit((values) => {
    update.mutate(values, {
      onSuccess: (saved) => {
        form.reset({ name: saved.name });
        toast.success('نام ذخیره شد');
      },
      onError: (error) => {
        if (!applyFieldErrors(error, form.setError, ['name'])) toastError(error);
      },
    });
  });

  return (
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
        <div className="grid gap-2">
          <div className="flex items-center gap-2">
            <Label htmlFor="profile-email">ایمیل</Label>
            <EmailVerifiedBadge verified={user.emailVerified} />
          </div>
          <Input id="profile-email" type="email" dir="ltr" value={user.email} readOnly disabled />
        </div>
        <Button type="submit" disabled={update.isPending || !form.formState.isDirty}>
          {update.isPending ? 'در حال ذخیره…' : 'ذخیره'}
        </Button>
      </form>
    </Form>
  );
}
