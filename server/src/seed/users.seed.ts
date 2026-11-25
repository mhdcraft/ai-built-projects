import { env } from '../config/env.js';
import { createUserIfMissing } from '../modules/users/user.service.js';
import { SEED_USERS } from './data/users.js';
import type { Seeder } from './registry.js';

export const usersSeeder: Seeder = {
  name: 'users',
  async run({ logger }) {
    const password = env.SEED_USER_PASSWORD;
    if (!password) throw new Error('Set SEED_USER_PASSWORD in server/.env before seeding users.');

    let created = 0;
    for (const { telegramOnly, ...user } of SEED_USERS) {
      // Through the user service so seeds follow the app's rules; existing users stay as they are.
      const result = await createUserIfMissing({ ...user, ...(!telegramOnly && { password }) });
      if (result.created) created += 1;
    }
    logger.info({ created, existing: SEED_USERS.length - created }, 'Users seeded');
  },
};
