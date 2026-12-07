import { env } from '../config/env.js';
import { applyUserAction } from '../modules/users/user-admin.service.js';
import { createUserIfMissing, findUserByEmail } from '../modules/users/user.service.js';
import { SEED_USERS } from './data/users.js';
import type { Seeder } from './registry.js';

export const usersSeeder: Seeder = {
  name: 'users',
  async run({ logger }) {
    const password = env.SEED_USER_PASSWORD;
    if (!password) throw new Error('Set SEED_USER_PASSWORD in server/.env before seeding users.');

    let created = 0;
    for (const { telegramOnly, blocked, ...user } of SEED_USERS) {
      // Through the user service so seeds follow the app's rules; existing users stay as they are.
      const result = await createUserIfMissing({ ...user, ...(!telegramOnly && { password }) });
      if (result.created) created += 1;
      // By state, not by `created`, so an interrupted run is finished by the next one. `approvedBy`
      // is set by a re-activation, so a user an Admin brought back is left alone.
      if (blocked && result.user.status === 'active' && !result.user.approvedBy) {
        // The first seed user is the Admin who blocks them, as on the Users page.
        const admin = await findUserByEmail(SEED_USERS[0]?.email ?? '');
        if (!admin) throw new Error('Seeded Admin not found');
        await applyUserAction(admin._id.toString(), result.user._id.toString(), { action: 'block' });
      }
    }
    logger.info({ created, existing: SEED_USERS.length - created }, 'Users seeded');
  },
};
