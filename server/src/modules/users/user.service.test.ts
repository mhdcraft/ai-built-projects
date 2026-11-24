import { beforeAll, describe, expect, it } from 'vitest';
import { makeUser } from '../../../test/factories.js';
import { verifyPassword } from '../../lib/password.js';
import { User } from './user.model.js';
import { createUserIfMissing, ensureAdmin } from './user.service.js';

beforeAll(async () => {
  await User.init();
});

describe('ensureAdmin', () => {
  it('creates an active, verified Admin with a hashed password', async () => {
    const { user, created } = await ensureAdmin({
      name: 'مدیر',
      email: 'boss@example.test',
      password: 'Admin-pass-1',
    });
    expect(created).toBe(true);
    expect(user).toMatchObject({ role: 'admin', status: 'active' });
    expect(user.emailVerifiedAt).toBeInstanceOf(Date);
    expect(await verifyPassword('Admin-pass-1', user.passwordHash ?? '')).toBe(true);
  });

  it('promotes an existing user but never overwrites their password', async () => {
    const existing = await makeUser({ email: 'boss@example.test', role: 'staff', status: 'rejected' });
    const originalHash = existing.passwordHash;

    const { user, created } = await ensureAdmin({
      name: 'مدیر',
      email: 'boss@example.test',
      password: 'Another-pass-9',
    });
    expect(created).toBe(false);
    expect(user).toMatchObject({ role: 'admin', status: 'active' });
    expect((await User.findById(existing._id))?.passwordHash).toBe(originalHash);
  });
});

describe('createUserIfMissing', () => {
  it('leaves an existing user untouched, so a second seed run changes nothing', async () => {
    const first = await createUserIfMissing({
      name: 'الف',
      email: 'same@example.test',
      password: 'Password123!',
    });
    const second = await createUserIfMissing({
      name: 'ب',
      email: 'same@example.test',
      password: 'Different-1',
    });
    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.user.name).toBe('الف');
    expect(await User.countDocuments({ email: 'same@example.test' })).toBe(1);
  });
});
