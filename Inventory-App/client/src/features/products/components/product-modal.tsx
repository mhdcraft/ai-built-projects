import { zodResolver } from '@hookform/resolvers/zod';
import {
  productCreateSchema,
  UNIT_LABELS_FA,
  UNITS,
  type ProductCreateInput,
  type ProductDto,
} from '@inv/shared';
import { WandSparklesIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';
import { NumberInput } from '@/components/number-input';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useMe } from '@/features/auth/api';
import { applyFieldErrors, toastError } from '@/features/auth/form-errors';
import { useCategories } from '@/features/categories/api';
import { formatQuantity } from '@/lib/format';
import { useNextSku, useRemoveProductImage, useSaveProduct } from '../api';
import { changedFields, createFields, toFormData } from '../product-form-data';
import { ProductImagePicker } from './product-image-picker';
import { SupplierCombobox } from './supplier-combobox';

// Prices are typed as text (Persian or Latin digits); the shared schema turns them into numbers.
type FormValues = z.input<typeof productCreateSchema>;
type FieldName =
  | 'title'
  | 'sku'
  | 'description'
  | 'category'
  | 'supplier'
  | 'unit'
  | 'price'
  | 'costPrice'
  | 'initialQuantity';
const FIELD_NAMES: FieldName[] = [
  'initialQuantity',
  'title',
  'sku',
  'description',
  'category',
  'supplier',
  'unit',
  'price',
  'costPrice',
];

/** A titled group of related fields. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3 rounded-lg border p-3 sm:p-4">
      <legend className="px-1.5 text-sm font-bold">{title}</legend>
      {children}
    </fieldset>
  );
}

export function ProductModal({ product, onClose }: { product?: ProductDto; onClose: () => void }) {
  const { isAdmin } = useMe();
  const categories = useCategories();
  const save = useSaveProduct(product?._id);
  const nextSku = useNextSku();
  const removeImage = useRemoveProductImage();
  const [image, setImage] = useState<File | null>(null);
  const [imageRemoved, setImageRemoved] = useState(false);

  const form = useForm<FormValues, unknown, ProductCreateInput>({
    mode: 'onTouched',
    resolver: zodResolver(productCreateSchema),
    defaultValues: {
      title: product?.title ?? '',
      sku: product?.sku ?? '',
      description: product?.description ?? '',
      category: product?.category._id ?? '',
      supplier: product?.supplier?._id ?? '',
      unit: product?.unit ?? 'pcs',
      price: product ? String(product.price) : '',
      costPrice: product?.costPrice !== undefined ? String(product.costPrice) : '',
      initialQuantity: '0',
    },
  });

  const generateSku = () =>
    nextSku.mutate(undefined, {
      onSuccess: ({ sku }) => form.setValue('sku', sku, { shouldValidate: true, shouldDirty: true }),
      onError: toastError,
    });

  const onSubmit = form.handleSubmit((values) => {
    const fields = product ? changedFields(values, product, isAdmin) : createFields(values, isAdmin);
    // A replacement image wins over a removal; otherwise a removal is its own request after the save.
    const removeSaved = Boolean(product?.imageUrl) && imageRemoved && !image;
    if (product && Object.keys(fields).length === 0 && !image && !removeSaved) {
      onClose();
      return;
    }
    const finish = (stockMissing = false) => {
      // The product is created even when its initial movement failed: say so instead of «done».
      if (stockMissing) toast.warning('کالا ایجاد شد، اما موجودی اولیه ثبت نشد. از «تنظیم موجودی» ثبت کنید.');
      else toast.success(product ? 'کالا ذخیره شد' : 'کالا ایجاد شد');
      onClose();
    };
    save.mutate(toFormData(fields, image), {
      onSuccess: (saved) => {
        if (product && removeSaved) {
          removeImage.mutate(product._id, { onSuccess: () => finish(), onError: toastError });
        } else {
          finish(!product && values.initialQuantity > 0 && saved.quantity === 0);
        }
      },
      onError: (error) => {
        if (!applyFieldErrors(error, form.setError, FIELD_NAMES)) toastError(error);
      },
    });
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{product ? 'ویرایش کالا' : 'کالای جدید'}</DialogTitle>
          <DialogDescription>عنوان و کد هر کالا باید یکتا باشد.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <Section title="مشخصات کالا">
              <ProductImagePicker
                currentUrl={product?.imageUrl ?? null}
                file={image}
                removed={imageRemoved}
                onFileChange={setImage}
                onRemovedChange={setImageRemoved}
              />

              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>عنوان</FormLabel>
                    <FormControl>
                      {/* A new product is typed from here; Tab and Enter do the rest. */}
                      <Input maxLength={100} autoFocus={!product} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="sku"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>کد کالا</FormLabel>
                    <div className="flex gap-2">
                      <FormControl>
                        <Input dir="ltr" maxLength={30} className="uppercase" {...field} />
                      </FormControl>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={generateSku}
                        disabled={nextSku.isPending}
                      >
                        <WandSparklesIcon /> تولید کد
                      </Button>
                    </div>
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
                      <Textarea rows={2} maxLength={1000} {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>دسته‌بندی</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full" onBlur={field.onBlur}>
                            <SelectValue placeholder="انتخاب دسته‌بندی" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {(categories.data ?? []).map((category) => (
                            <SelectItem key={category._id} value={category._id}>
                              {category.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="unit"
                  // The initial quantity's precision depends on the unit.
                  rules={{ deps: ['initialQuantity'] }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>واحد</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={product?.hasMovements}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full" onBlur={field.onBlur}>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {UNITS.map((unit) => (
                            <SelectItem key={unit} value={unit}>
                              {UNIT_LABELS_FA[unit]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {product?.hasMovements && (
                        <p className="text-xs text-muted-foreground">
                          واحد کالایی که گردش موجودی دارد قابل تغییر نیست.
                        </p>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </Section>

            <Section title="قیمت، تأمین و موجودی">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>قیمت فروش (تومان)</FormLabel>
                      <FormControl>
                        <NumberInput inputMode="numeric" {...field} value={String(field.value ?? '')} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Admin only: not rendered for Staff, and the server ignores it from them anyway. */}
                {isAdmin && (
                  <FormField
                    control={form.control}
                    name="costPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>قیمت خرید (تومان)</FormLabel>
                        <FormControl>
                          <NumberInput inputMode="numeric" {...field} value={String(field.value ?? '')} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>

              <FormField
                control={form.control}
                name="supplier"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>تأمین‌کننده پیش‌فرض (اختیاری)</FormLabel>
                    <SupplierCombobox
                      // The shared supplier field preprocesses its input, so its form type is `unknown`.
                      value={typeof field.value === 'string' ? field.value : ''}
                      onChange={field.onChange}
                      current={product?.supplier ?? null}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />

              {!product && (
                <FormField
                  control={form.control}
                  name="initialQuantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>موجودی اولیه</FormLabel>
                      <FormControl>
                        <NumberInput inputMode="decimal" {...field} value={String(field.value ?? '')} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {product && (
                <div className="space-y-2">
                  <label className="text-sm leading-none font-medium" htmlFor="product-quantity">
                    موجودی
                  </label>
                  <Input
                    id="product-quantity"
                    value={formatQuantity(product.quantity, product.unit)}
                    readOnly
                    disabled
                  />
                  <p className="text-xs text-muted-foreground">
                    برای تغییر موجودی از «تنظیم موجودی» استفاده کنید.
                  </p>
                </div>
              )}
            </Section>

            {/* Stays in reach while the form scrolls. */}
            <DialogFooter className="sticky -bottom-4 -mx-4 -mb-4 border-t bg-card p-4 sm:-bottom-6 sm:-mx-6 sm:-mb-6 sm:px-6">
              <Button type="button" variant="outline" onClick={onClose}>
                انصراف
              </Button>
              <Button type="submit" disabled={save.isPending || removeImage.isPending}>
                {save.isPending || removeImage.isPending ? 'در حال ذخیره…' : 'ذخیره'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
