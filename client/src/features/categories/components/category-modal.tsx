import { zodResolver } from '@hookform/resolvers/zod';
import { categoryCreateSchema, type CategoryDto } from '@inv/shared';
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
import { useSaveCategory } from '../api';

type FormValues = z.input<typeof categoryCreateSchema>;

interface CategoryModalProps {
  /** The category being edited; undefined creates a new one. */
  category?: CategoryDto;
  onClose: () => void;
}

export function CategoryModal({ category, onClose }: CategoryModalProps) {
  const save = useSaveCategory(category?._id);
  const form = useForm<FormValues, unknown, z.output<typeof categoryCreateSchema>>({
    mode: 'onTouched',
    resolver: zodResolver(categoryCreateSchema),
    defaultValues: { title: category?.title ?? '', description: category?.description ?? '' },
  });

  const onSubmit = form.handleSubmit((values) => {
    save.mutate(values, {
      onSuccess: () => {
        toast.success(category ? 'دسته‌بندی ذخیره شد' : 'دسته‌بندی ایجاد شد');
        onClose();
      },
      onError: (error) => {
        if (!applyFieldErrors(error, form.setError, ['title', 'description'])) toastError(error);
      },
    });
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{category ? 'ویرایش دسته‌بندی' : 'دسته‌بندی جدید'}</DialogTitle>
          <DialogDescription>عنوان هر دسته‌بندی باید یکتا باشد.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>عنوان</FormLabel>
                  <FormControl>
                    <Input maxLength={50} autoFocus {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>توضیحات (اختیاری)</FormLabel>
                  <FormControl>
                    <Textarea rows={3} maxLength={300} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
