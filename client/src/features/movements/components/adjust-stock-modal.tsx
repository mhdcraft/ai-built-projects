import { zodResolver } from '@hookform/resolvers/zod';
import {
  receiveMovementSchemaFor,
  shipMovementSchemaFor,
  toLatinNumber,
  UNIT_LABELS_FA,
  type ProductDto,
  type receiveMovementSchema,
  type shipMovementSchema,
} from '@inv/shared';
import { ArrowDownToLineIcon, ArrowUpFromLineIcon } from 'lucide-react';
import { useForm, useWatch, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useMe } from '@/features/auth/api';
import { applyFieldErrors, toastError } from '@/features/auth/form-errors';
import { useProduct } from '@/features/products/api';
import { SupplierCombobox } from '@/features/products/components/supplier-combobox';
import { useRecordMovement } from '../api';
import { DateTimeField } from './date-time-field';
import { Transition } from './stock-change';

interface FormProps {
  product: ProductDto;
  onClose: () => void;
}

/** The typed amount, or 0 while it is not a usable number. */
function amountOf(value: unknown): number {
  const amount = Number(toLatinNumber(String(value ?? '')));
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

/** «current → result», updated while typing. */
function Preview({ product, change }: { product: ProductDto; change: number }) {
  return (
    <p
      className="flex items-center gap-2 rounded-md border border-s-4 border-s-primary bg-band px-3 py-2.5 text-base"
      aria-live="polite"
    >
      <span className="text-muted-foreground">موجودی:</span>
      <Transition
        from={product.quantity}
        to={Number((product.quantity + change).toFixed(2))}
        unit={product.unit}
      />
      <span>{UNIT_LABELS_FA[product.unit]}</span>
    </p>
  );
}

interface FieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
}

/** The date-time and description both forms end with. */
function CommonFields<T extends FieldValues>({
  control,
  dateName,
  descriptionName,
}: {
  control: Control<T>;
  dateName: FieldProps<T>['name'];
  descriptionName: FieldProps<T>['name'];
}) {
  return (
    <>
      <FormField
        control={control}
        name={dateName}
        render={({ field }) => (
          <FormItem>
            <FormLabel>تاریخ و ساعت</FormLabel>
            <DateTimeField
              value={typeof field.value === 'string' ? field.value : undefined}
              onChange={field.onChange}
            />
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name={descriptionName}
        render={({ field }) => (
          <FormItem>
            <FormLabel>توضیحات (اختیاری)</FormLabel>
            <FormControl>
              <Textarea rows={2} maxLength={300} {...field} value={String(field.value ?? '')} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}

function Footer({
  onClose,
  pending,
  disabled,
}: {
  onClose: () => void;
  pending: boolean;
  disabled?: boolean;
}) {
  return (
    <DialogFooter>
      <Button type="button" variant="outline" onClick={onClose}>
        انصراف
      </Button>
      <Button type="submit" disabled={pending || disabled}>
        {pending ? 'در حال ثبت…' : 'ثبت'}
      </Button>
    </DialogFooter>
  );
}

type ReceiveValues = z.input<typeof receiveMovementSchema>;

function ReceiveForm({ product, onClose }: FormProps) {
  const { isAdmin } = useMe();
  const record = useRecordMovement(product._id);
  const form = useForm<ReceiveValues, unknown, z.output<typeof receiveMovementSchema>>({
    mode: 'onTouched',
    resolver: zodResolver(receiveMovementSchemaFor(product.unit)),
    defaultValues: {
      type: 'receive',
      quantity: '',
      // An archived default cannot receive, so it is not prefilled.
      supplier: product.supplier && !product.supplier.isArchived ? product.supplier._id : '',
      ...(isAdmin && { unitCost: String(product.costPrice ?? 0) }),
      occurredAt: undefined,
      description: '',
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    if (!values.supplier) {
      form.setError('supplier', { message: 'تأمین‌کننده را انتخاب کنید' });
      return;
    }
    record.mutate(values, {
      onSuccess: () => {
        toast.success('ورود کالا ثبت شد');
        onClose();
      },
      onError: (error) => {
        const fields = ['quantity', 'supplier', 'unitCost', 'occurredAt', 'description'] as const;
        if (!applyFieldErrors(error, form.setError, fields)) toastError(error);
      },
    });
  });

  const quantity = useWatch({ control: form.control, name: 'quantity' });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormField
          control={form.control}
          name="quantity"
          render={({ field }) => (
            <FormItem>
              <FormLabel>مقدار ({UNIT_LABELS_FA[product.unit]})</FormLabel>
              <FormControl>
                <NumberInput inputMode="decimal" autoFocus {...field} value={String(field.value ?? '')} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="supplier"
          render={({ field }) => (
            <FormItem>
              <FormLabel>تأمین‌کننده</FormLabel>
              <SupplierCombobox
                // The shared field preprocesses its input, so its form type is `unknown`.
                value={typeof field.value === 'string' ? field.value : ''}
                onChange={(next) => {
                  field.onChange(next);
                  form.clearErrors('supplier');
                }}
                current={null}
                allowNone={false}
                label="تأمین‌کننده"
              />
              <FormMessage />
            </FormItem>
          )}
        />
        {/* Admin only: Staff receive at the current cost price. */}
        {isAdmin && (
          <FormField
            control={form.control}
            name="unitCost"
            render={({ field }) => (
              <FormItem>
                <FormLabel>قیمت خرید واحد (تومان)</FormLabel>
                <FormControl>
                  <NumberInput inputMode="numeric" {...field} value={String(field.value ?? '')} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        <CommonFields control={form.control} dateName="occurredAt" descriptionName="description" />
        <Preview product={product} change={amountOf(quantity)} />
        <Footer onClose={onClose} pending={record.isPending} />
      </form>
    </Form>
  );
}

type ShipValues = z.input<typeof shipMovementSchema>;

function ShipForm({ product, onClose }: FormProps) {
  const record = useRecordMovement(product._id);
  const form = useForm<ShipValues, unknown, z.output<typeof shipMovementSchema>>({
    mode: 'onTouched',
    resolver: zodResolver(shipMovementSchemaFor(product.unit)),
    defaultValues: { type: 'ship', quantity: '', customer: '', occurredAt: undefined, description: '' },
  });

  const amount = amountOf(useWatch({ control: form.control, name: 'quantity' }));
  const tooMuch = amount > product.quantity;

  const onSubmit = form.handleSubmit((values) => {
    if (tooMuch) return;
    record.mutate(values, {
      onSuccess: () => {
        toast.success('خروج کالا ثبت شد');
        onClose();
      },
      onError: (error) => {
        const fields = ['quantity', 'customer', 'occurredAt', 'description'] as const;
        if (!applyFieldErrors(error, form.setError, fields)) toastError(error);
      },
    });
  });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormField
          control={form.control}
          name="quantity"
          render={({ field }) => (
            <FormItem>
              <FormLabel>مقدار ({UNIT_LABELS_FA[product.unit]})</FormLabel>
              <FormControl>
                <NumberInput inputMode="decimal" autoFocus {...field} value={String(field.value ?? '')} />
              </FormControl>
              <FormMessage />
              {tooMuch && (
                <p className="text-sm text-destructive" role="alert">
                  مقدار از موجودی فعلی بیشتر است
                </p>
              )}
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="customer"
          render={({ field }) => (
            <FormItem>
              <FormLabel>مشتری (اختیاری)</FormLabel>
              <FormControl>
                <Input maxLength={100} {...field} value={field.value ?? ''} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <CommonFields control={form.control} dateName="occurredAt" descriptionName="description" />
        <Preview product={product} change={tooMuch ? 0 : -amount} />
        <Footer onClose={onClose} pending={record.isPending} disabled={tooMuch} />
      </form>
    </Form>
  );
}

/** «تنظیم موجودی»: record a Receive or a Ship. */
export function AdjustStockModal({ product: row, onClose }: FormProps) {
  // Read by id: a refused ship must show the current stock even if the row has left the list.
  const product = useProduct(row._id).data ?? row;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>تنظیم موجودی</DialogTitle>
          <DialogDescription>{product.title}</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="receive">
          <TabsList className="w-full">
            <TabsTrigger value="receive">
              <ArrowDownToLineIcon className="text-success" aria-hidden />
              ورود
            </TabsTrigger>
            {/* Nothing to ship from an empty shelf. */}
            <TabsTrigger value="ship" disabled={product.quantity <= 0}>
              <ArrowUpFromLineIcon className="text-info" aria-hidden />
              خروج
            </TabsTrigger>
          </TabsList>
          <TabsContent value="receive">
            <ReceiveForm product={product} onClose={onClose} />
          </TabsContent>
          <TabsContent value="ship">
            <ShipForm product={product} onClose={onClose} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
