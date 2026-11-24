import type { NewUser } from '../../modules/users/user.service.js';

type SeedUser = Omit<NewUser, 'password'>;

/**
 * Dev demo users (slice 1: everyone is active and verified; later slices add pending, rejected and
 * Telegram-only users). The first one is the default dev Admin: log in with `admin@example.test`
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
];
