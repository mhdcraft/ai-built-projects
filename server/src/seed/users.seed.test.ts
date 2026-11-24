import { beforeAll, describe, expect, it } from 'vitest';
import { logger } from '../lib/logger.js';
import { verifyPassword } from '../lib/password.js';
import { User } from '../modules/users/user.model.js';
import { SEED_USERS } from './data/users.js';
import { createRandom } from './random.js';
import { usersSeeder } from './users.seed.js';

const ctx = { size: 'normal', random: createRandom(), logger } as const;

beforeAll(async () => {
  await User.init();
});

describe('users seeder', () => {
  it('creates every seed user, including the default dev Admin', async () => {
    await usersSeeder.run(ctx);

    expect(await User.countDocuments()).toBe(SEED_USERS.length);
    const admin = await User.findOne({ email: 'admin@example.test' });
    expect(admin).toMatchObject({ role: 'admin', status: 'active' });
    expect(admin?.emailVerifiedAt).toBeInstanceOf(Date);
    expect(await verifyPassword('Seed-password-1', admin?.passwordHash ?? '')).toBe(true);
    expect(await User.countDocuments({ role: 'admin' })).toBe(2);
    expect(await User.countDocuments({ role: 'staff', status: 'active' })).toBe(4);
  });

  it('changes nothing on a second run', async () => {
    await usersSeeder.run(ctx);
    const before = await User.find().sort({ email: 1 }).lean();
    await usersSeeder.run(ctx);
    const after = await User.find().sort({ email: 1 }).lean();
    expect(after).toEqual(before);
  });
});
