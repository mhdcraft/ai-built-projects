import type { Role, UserStatus } from '@inv/shared';

export const ROLE_LABELS_FA: Record<Role, string> = { admin: 'مدیر', staff: 'کارمند' };

export const USER_STATUS_LABELS_FA: Record<UserStatus, string> = {
  pending: 'در انتظار',
  active: 'فعال',
  rejected: 'ردشده',
};
