import { zodResolver } from '@hookform/resolvers/zod';
import { telegramSignupVerifySchema } from '@inv/shared';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { applyFieldErrors } from '../form-errors';
import type { SubmitCode } from './telegram-attempt';

const detailsSchema = telegramSignupVerifySchema.pick({ name: true, email: true });
type DetailsValues = z.infer<typeof detailsSchema>;

interface TelegramDetailsFormProps {
  code: string;
  telegramName: string | undefined;
  pending: boolean;
  onSubmit: SubmitCode;
}

/** The second sign-up step. The accepted code is sent again with the details. */
export function TelegramDetailsForm({ code, telegramName, pending, onSubmit }: TelegramDetailsFormProps) {
  const form = useForm<DetailsValues>({
    mode: 'onTouched',
    resolver: zodResolver(detailsSchema),
    defaultValues: { name: telegramName ?? '', email: '' },
  });

  const submit = form.handleSubmit((values) => {
    onSubmit({ code, ...values }, (error) => applyFieldErrors(error, form.setError, ['name', 'email']));
  });

  return (
    <Form {...form}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <p className="text-sm text-muted-foreground">کد تأیید شد. نام و ایمیل خود را وارد کنید.</p>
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
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? 'در حال ثبت‌نام…' : 'تکمیل ثبت‌نام'}
        </Button>
      </form>
    </Form>
  );
}
