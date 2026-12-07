import type { NewUser } from '../../modules/users/user.service.js';

type SeedUser = Omit<NewUser, 'password'> & {
  /** No password: this person can only log in through Telegram. */
  telegramOnly?: boolean;
  /** Created active, then blocked by the seeded Admin. */
  blocked?: boolean;
};

/**
 * Dev demo users. The first one is the default dev Admin: log in with `admin@example.test`
 * and SEED_USER_PASSWORD.
 */
export const SEED_USERS: readonly SeedUser[] = [
  { name: 'مدیر سیستم', email: 'admin@example.test', role: 'admin', status: 'active', verified: true },
  {
    name: 'سارا احمدی',
    email: 'admin2@example.test',
    role: 'admin',
    status: 'active',
    verified: true,
    // Fake IDs: Telegram is stubbed while seeding, so nothing is ever sent to them.
    telegram: { userId: '900000001', chatId: '900000001', username: 'sara_demo' },
  },
  { name: 'علی رضایی', email: 'staff1@example.test', role: 'staff', status: 'active', verified: true },
  { name: 'مریم کریمی', email: 'staff2@example.test', role: 'staff', status: 'active', verified: true },
  { name: 'حسین موسوی', email: 'staff3@example.test', role: 'staff', status: 'active', verified: true },
  { name: 'زهرا نوری', email: 'staff4@example.test', role: 'staff', status: 'active', verified: true },
  {
    name: 'کیان رستمی',
    email: 'staff5@example.test',
    role: 'staff',
    status: 'active',
    verified: true,
    telegramOnly: true,
    telegram: { userId: '900000002', chatId: '900000002', username: 'kian_demo' },
  },
  // Sign-ups waiting for an Admin; the last one has not verified their email yet.
  { name: 'رضا حیدری', email: 'pending1@example.test', role: 'staff', status: 'pending', verified: true },
  { name: 'نرگس صادقی', email: 'pending2@example.test', role: 'staff', status: 'pending', verified: true },
  { name: 'امیر جعفری', email: 'pending3@example.test', role: 'staff', status: 'pending', verified: false },
  // A declined sign-up that never verified (cannot be re-activated), and a blocked former Staff.
  {
    name: 'سمیرا قاسمی',
    email: 'rejected1@example.test',
    role: 'staff',
    status: 'rejected',
    verified: false,
  },
  {
    name: 'بهنام شریفی',
    email: 'rejected2@example.test',
    role: 'staff',
    status: 'active',
    verified: true,
    blocked: true,
  },
];
