// The Users page: listing, and every status or role change an Admin can make.
import type { Role, UserActionInput, UsersQuery, UserStatus } from '@inv/shared';
import { AppError } from '../../errors/app-error.js';
import { sendMessage } from '../../lib/telegram.js';
import { User, type UserDoc } from './user.model.js';

const STATUS_CHANGED_FA = 'وضعیت کاربر تغییر کرده است';

const ROLE_LABELS_FA: Record<Role, string> = { admin: 'مدیر', staff: 'کارمند' };

type Change = 'approve' | 'reject' | 'block' | 'reactivate' | 'role';

const NOTICES: Record<Change, (role: Role) => string> = {
  approve: (role) =>
    `حساب شما در «مدیریت انبار» با نقش ${ROLE_LABELS_FA[role]} تأیید شد. اکنون می‌توانید وارد شوید.`,
  reject: () => 'درخواست ثبت‌نام شما در «مدیریت انبار» رد شد.',
  block: () => 'دسترسی شما به «مدیریت انبار» غیرفعال شد.',
  reactivate: (role) => `حساب شما در «مدیریت انبار» دوباره با نقش ${ROLE_LABELS_FA[role]} فعال شد.`,
  role: (role) => `نقش شما در «مدیریت انبار» به ${ROLE_LABELS_FA[role]} تغییر کرد.`,
};

const TRANSITIONS = {
  approve: { from: 'pending', to: 'active' },
  reject: { from: 'pending', to: 'rejected' },
  block: { from: 'active', to: 'rejected' },
  reactivate: { from: 'rejected', to: 'active' },
} as const satisfies Record<string, { from: UserStatus; to: UserStatus }>;

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function listUsers({ status, search, sort, order, page, limit }: UsersQuery) {
  const pattern = search && new RegExp(escapeRegex(search), 'i');
  const filter = { status, ...(pattern && { $or: [{ name: pattern }, { email: pattern }] }) };
  const direction = order === 'asc' ? 1 : -1;
  const [items, total] = await Promise.all([
    User.find(filter)
      .sort({ [sort]: direction, _id: direction })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);
  return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
}

function notify(user: UserDoc, change: Change): void {
  // Not awaited: a slow Telegram must not delay the Admin's request.
  if (user.telegramChatId) void sendMessage(user.telegramChatId, NOTICES[change](user.role));
}

/**
 * Two Admins can block or demote each other at the same moment, and there are no transactions. If a
 * change that took an Admin away left none, it is undone.
 */
async function keepAnAdmin(user: UserDoc, undo: { status: 'active' } | { role: 'admin' }): Promise<void> {
  if (await User.exists({ role: 'admin', status: 'active' })) return;
  await User.updateOne({ _id: user._id }, { $set: undo });
  throw new AppError('FORBIDDEN', { message: 'دست‌کم یک مدیر فعال باید باقی بماند' });
}

async function changeStatus(
  actorId: string,
  userId: string,
  action: keyof typeof TRANSITIONS,
  role: Role | undefined,
): Promise<UserDoc> {
  const { from, to } = TRANSITIONS[action];
  const activates = to === 'active';
  if (!activates && role) throw new AppError('VALIDATION_ERROR');

  // The expected status is part of the filter, so of two Admins acting at once only one wins.
  const user = await User.findOneAndUpdate(
    { _id: userId, status: from, ...(activates && { emailVerified: true }) },
    {
      $set: {
        status: to,
        ...(activates && { role: role ?? 'staff', approvedBy: actorId, approvedAt: new Date() }),
      },
    },
    { new: true },
  );
  if (!user) {
    const current = await User.findById(userId);
    if (!current) throw new AppError('NOT_FOUND');
    if (activates && current.status === from && !current.emailVerified) {
      throw new AppError('EMAIL_NOT_VERIFIED', { message: 'ایمیل این کاربر هنوز تأیید نشده است' });
    }
    throw new AppError('VALIDATION_ERROR', { message: STATUS_CHANGED_FA });
  }
  if (action === 'block' && user.role === 'admin') await keepAnAdmin(user, { status: 'active' });
  notify(user, action);
  return user;
}

async function changeRole(userId: string, role: Role): Promise<UserDoc> {
  const user = await User.findOneAndUpdate(
    { _id: userId, status: 'active', role: { $ne: role } },
    { $set: { role } },
    { new: true },
  );
  if (!user) {
    const current = await User.findById(userId);
    if (!current) throw new AppError('NOT_FOUND');
    // Already has the role: nothing to change and nothing to tell them.
    if (current.status === 'active') return current;
    throw new AppError('VALIDATION_ERROR', { message: STATUS_CHANGED_FA });
  }
  if (role !== 'admin') await keepAnAdmin(user, { role: 'admin' });
  notify(user, 'role');
  return user;
}

export async function applyUserAction(
  actorId: string,
  userId: string,
  { action, role }: UserActionInput,
): Promise<UserDoc> {
  // Ids are accepted in either case, so compare them in one.
  if (userId.toLowerCase() === actorId.toLowerCase()) {
    throw new AppError('FORBIDDEN', { message: 'نمی‌توانید حساب خودتان را تغییر دهید' });
  }
  if (action) return changeStatus(actorId, userId, action, role);
  // The shared schema requires one of the two.
  if (!role) throw new AppError('VALIDATION_ERROR');
  return changeRole(userId, role);
}
