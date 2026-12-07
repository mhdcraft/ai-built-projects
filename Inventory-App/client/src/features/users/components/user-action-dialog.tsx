import { roleSchema, ROLES, type Role, type UserDto } from '@inv/shared';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toastError } from '@/features/auth/form-errors';
import { useUserAction } from '../api';
import { ROLE_LABELS_FA } from '../labels';
import type { UserRowAction } from './row-actions';

interface UserActionDialogProps {
  user: UserDto;
  action: UserRowAction;
  onClose: () => void;
}

const COPY: Record<UserRowAction, { title: string; confirm: string; done: string }> = {
  approve: { title: 'تأیید کاربر', confirm: 'تأیید', done: 'کاربر تأیید شد' },
  reject: { title: 'رد درخواست ثبت‌نام', confirm: 'رد کردن', done: 'درخواست رد شد' },
  block: { title: 'مسدود کردن کاربر', confirm: 'مسدود کردن', done: 'کاربر مسدود شد' },
  reactivate: { title: 'فعال‌سازی دوباره', confirm: 'فعال‌سازی', done: 'کاربر دوباره فعال شد' },
  role: { title: 'تغییر نقش', confirm: 'تغییر نقش', done: 'نقش کاربر تغییر کرد' },
};

/** Confirmation for one action on one user. Mount it only while it is open. */
export function UserActionDialog({ user, action, onClose }: UserActionDialogProps) {
  const mutation = useUserAction();
  const [pickedRole, setPickedRole] = useState<Role>('staff');
  const picksRole = action === 'approve' || action === 'reactivate';
  const otherRole: Role = user.role === 'admin' ? 'staff' : 'admin';

  const description = {
    approve: `${user.name} می‌تواند وارد سامانه شود.`,
    reject: `درخواست ثبت‌نام ${user.name} رد می‌شود.`,
    block: `${user.name} دیگر نمی‌تواند وارد سامانه شود. سوابق او حفظ می‌شود.`,
    reactivate: `${user.name} دوباره می‌تواند وارد سامانه شود.`,
    role: `نقش ${user.name} به «${ROLE_LABELS_FA[otherRole]}» تغییر می‌کند.`,
  }[action];

  const confirm = () => {
    const input =
      action === 'role' ? { role: otherRole } : { action, ...(picksRole && { role: pickedRole }) };
    mutation.mutate(
      { userId: user._id, ...input },
      {
        onSuccess: () => toast.success(COPY[action].done),
        onError: toastError,
        onSettled: onClose,
      },
    );
  };

  return (
    <ConfirmDialog
      open
      // Escape must not close it mid-request: unmounting would drop the success or error toast.
      onOpenChange={(open) => !open && !mutation.isPending && onClose()}
      title={COPY[action].title}
      description={description}
      confirmLabel={COPY[action].confirm}
      destructive={action === 'reject' || action === 'block'}
      pending={mutation.isPending}
      onConfirm={confirm}
    >
      {picksRole && (
        <div className="space-y-2">
          <Label htmlFor="user-role">نقش</Label>
          <Select value={pickedRole} onValueChange={(value) => setPickedRole(roleSchema.parse(value))}>
            <SelectTrigger id="user-role" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLES.map((role) => (
                <SelectItem key={role} value={role}>
                  {ROLE_LABELS_FA[role]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </ConfirmDialog>
  );
}
