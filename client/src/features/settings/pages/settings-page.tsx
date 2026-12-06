import { zodResolver } from '@hookform/resolvers/zod';
import { settingsUpdateSchema, type SettingsDto } from '@inv/shared';
import { TriangleAlertIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { applyFieldErrors, toastError } from '@/features/auth/form-errors';
import { toPersianDigits } from '@/lib/format';
import { useSettings, useUpdateSettings } from '../api';

// The preprocess in the shared schema makes the threshold's input type `unknown`; both fields are
// always present in this form, so they are shown as text and the schema parses them on submit.
type FormValues = z.input<typeof settingsUpdateSchema>;

function SettingsForm({ settings }: { settings: SettingsDto }) {
  const update = useUpdateSettings();
  const form = useForm<FormValues, unknown, z.output<typeof settingsUpdateSchema>>({
    mode: 'onTouched',
    resolver: zodResolver(settingsUpdateSchema),
    defaultValues: {
      lowStockThreshold: toPersianDigits(settings.lowStockThreshold),
      lowStockAlerts: settings.lowStockAlerts,
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    update.mutate(values, {
      onSuccess: (saved) => {
        form.reset({
          lowStockThreshold: toPersianDigits(saved.lowStockThreshold),
          lowStockAlerts: saved.lowStockAlerts,
        });
        toast.success('تنظیمات ذخیره شد');
      },
      onError: (error) => {
        if (!applyFieldErrors(error, form.setError, ['lowStockThreshold', 'lowStockAlerts']))
          toastError(error);
      },
    });
  });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="space-y-6" noValidate>
        <FormField
          control={form.control}
          name="lowStockThreshold"
          render={({ field }) => (
            <FormItem>
              <FormLabel>آستانه کمبود موجودی</FormLabel>
              <FormControl>
                <Input
                  inputMode="numeric"
                  className="max-w-40"
                  {...field}
                  value={String(field.value ?? '')}
                />
              </FormControl>
              <FormDescription>
                کالایی که موجودی‌اش برابر یا کمتر از این عدد باشد «کم‌موجودی» نشان داده می‌شود.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="lowStockAlerts"
          render={({ field }) => (
            <FormItem className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <FormLabel>هشدار کمبود موجودی</FormLabel>
                <FormDescription>با رسیدن موجودی به آستانه، هشدار ارسال شود.</FormDescription>
              </div>
              <FormControl>
                <Switch checked={Boolean(field.value)} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />
        <Button type="submit" disabled={update.isPending || !form.formState.isDirty}>
          {update.isPending ? 'در حال ذخیره…' : 'ذخیره'}
        </Button>
      </form>
    </Form>
  );
}

export function SettingsPage() {
  const settings = useSettings();

  return (
    <>
      <PageHeader title="تنظیمات" description="آستانه کمبود موجودی و هشدارها" />
      <Card className="max-w-xl">
        <CardContent>
          {settings.isPending ? (
            <div className="space-y-4" aria-busy>
              <Skeleton className="h-9 w-40" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-20" />
            </div>
          ) : settings.isError ? (
            <EmptyState
              icon={TriangleAlertIcon}
              title="تنظیمات دریافت نشد"
              action={<Button onClick={() => void settings.refetch()}>تلاش دوباره</Button>}
            />
          ) : (
            <SettingsForm settings={settings.data} />
          )}
        </CardContent>
      </Card>
    </>
  );
}
