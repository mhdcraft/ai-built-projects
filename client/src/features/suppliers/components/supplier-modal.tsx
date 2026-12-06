import { zodResolver } from '@hookform/resolvers/zod';
import { supplierCreateSchema, type SupplierDto } from '@inv/shared';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { applyFieldErrors, toastError } from '@/features/auth/form-errors';
import { useSaveSupplier } from '../api';

// The phone preprocess makes its input type `unknown`; the inputs below show it as text.
type FormValues = z.input<typeof supplierCreateSchema>;
type FieldName = 'name' | 'contactPerson' | 'phone' | 'email' | 'address' | 'notes';

const FIELDS: { name: FieldName; label: string; dir?: 'ltr'; multiline?: boolean; max: number }[] = [
  { name: 'name', label: 'نام', max: 100 },
  { name: 'contactPerson', label: 'نام مسئول (اختیاری)', max: 100 },
  { name: 'phone', label: 'تلفن (اختیاری)', dir: 'ltr', max: 20 },
  { name: 'email', label: 'ایمیل (اختیاری)', dir: 'ltr', max: 100 },
  { name: 'address', label: 'نشانی (اختیاری)', multiline: true, max: 300 },
  { name: 'notes', label: 'یادداشت (اختیاری)', multiline: true, max: 1000 },
];

export function SupplierModal({ supplier, onClose }: { supplier?: SupplierDto; onClose: () => void }) {
  const save = useSaveSupplier(supplier?._id);
  const form = useForm<FormValues, unknown, z.output<typeof supplierCreateSchema>>({
    mode: 'onTouched',
    resolver: zodResolver(supplierCreateSchema),
    defaultValues: {
      name: supplier?.name ?? '',
      contactPerson: supplier?.contactPerson ?? '',
      phone: supplier?.phone ?? '',
      email: supplier?.email ?? '',
      address: supplier?.address ?? '',
      notes: supplier?.notes ?? '',
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    save.mutate(values, {
      onSuccess: () => {
        toast.success(supplier ? 'تأمین‌کننده ذخیره شد' : 'تأمین‌کننده ایجاد شد');
        onClose();
      },
      onError: (error) => {
        if (
          !applyFieldErrors(
            error,
            form.setError,
            FIELDS.map((f) => f.name),
          )
        )
          toastError(error);
      },
    });
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{supplier ? 'ویرایش تأمین‌کننده' : 'تأمین‌کننده جدید'}</DialogTitle>
          <DialogDescription>نام هر تأمین‌کننده باید یکتا باشد.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            {FIELDS.map(({ name, label, dir, multiline, max }) => (
              <FormField
                key={name}
                control={form.control}
                name={name}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{label}</FormLabel>
                    <FormControl>
                      {multiline ? (
                        <Textarea rows={2} maxLength={max} {...field} value={String(field.value ?? '')} />
                      ) : (
                        <Input dir={dir} maxLength={max} {...field} value={String(field.value ?? '')} />
                      )}
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                انصراف
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? 'در حال ذخیره…' : 'ذخیره'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
