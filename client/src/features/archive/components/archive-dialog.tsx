import type { ProductDto, SupplierDto } from '@inv/shared';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { toastError } from '@/features/auth/form-errors';
import { useProduct } from '@/features/products/api';
import { formatNumber, formatQuantity } from '@/lib/format';
import { useArchiveAction, type ArchiveRequest } from '../api';

export type ArchiveTarget =
  | {
      resource: 'products';
      action: ArchiveRequest['action'];
      item: Pick<ProductDto, '_id' | 'title' | 'quantity' | 'unit'>;
    }
  | {
      resource: 'suppliers';
      action: ArchiveRequest['action'];
      item: Pick<SupplierDto, '_id' | 'name' | 'productCount'>;
    };

const COPY = {
  products: {
    archive: { title: 'بایگانی کالا', confirm: 'بایگانی', done: 'کالا بایگانی شد' },
    restore: { title: 'بازگردانی کالا', confirm: 'بازگردانی', done: 'کالا بازگردانده شد' },
  },
  suppliers: {
    archive: { title: 'بایگانی تأمین‌کننده', confirm: 'بایگانی', done: 'تأمین‌کننده بایگانی شد' },
    restore: { title: 'بازگردانی تأمین‌کننده', confirm: 'بازگردانی', done: 'تأمین‌کننده بازگردانده شد' },
  },
} as const;

/** What still depends on the item being archived, if anything. */
function warningFor(target: ArchiveTarget): string | null {
  if (target.action === 'restore') return null;
  if (target.resource === 'products') {
    const { quantity, unit } = target.item;
    return quantity > 0 ? `این کالا هنوز ${formatQuantity(quantity, unit)} موجودی دارد.` : null;
  }
  const { productCount } = target.item;
  return productCount > 0 ? `این تأمین‌کننده، پیش‌فرض ${formatNumber(productCount)} کالای فعال است.` : null;
}

/** Confirmation for archiving or restoring one item. Mount it only while it is open. */
export function ArchiveDialog({ target, onClose }: { target: ArchiveTarget; onClose: () => void }) {
  const mutation = useArchiveAction();
  const { resource, action } = target;
  const copy = COPY[resource][action];
  const name = target.resource === 'products' ? target.item.title : target.item.name;
  // The row may be minutes old and someone else may have moved stock since: read the product again.
  const fresh = useProduct(
    target.resource === 'products' && action === 'archive' ? target.item._id : undefined,
  ).data;
  const warning = warningFor(target.resource === 'products' && fresh ? { ...target, item: fresh } : target);

  const confirm = () =>
    mutation.mutate(
      { resource, action, id: target.item._id },
      { onSuccess: () => toast.success(copy.done), onError: toastError, onSettled: onClose },
    );

  return (
    <ConfirmDialog
      open
      // Escape must not close it mid-request: unmounting would drop the success or error toast.
      onOpenChange={(open) => !open && !mutation.isPending && onClose()}
      title={copy.title}
      description={
        action === 'archive'
          ? `«${name}» به بایگانی منتقل می‌شود و دیگر در فهرست‌ها و انتخاب‌ها دیده نمی‌شود. سوابق آن حفظ می‌شود.`
          : `«${name}» دوباره در فهرست‌ها و انتخاب‌ها دیده می‌شود.`
      }
      confirmLabel={copy.confirm}
      destructive={action === 'archive'}
      pending={mutation.isPending}
      onConfirm={confirm}
    >
      {warning && <p className="text-sm font-medium text-destructive">{warning}</p>}
    </ConfirmDialog>
  );
}
