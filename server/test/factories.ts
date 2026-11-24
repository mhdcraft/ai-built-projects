// Test data factories. Each feature task adds its own here.
// Quantities are created only through applyMovement (task 04), never by setting Product.quantity.
import { createUser, type NewUser } from '../src/modules/users/user.service.js';

export const TEST_PASSWORD = 'Password123!';

let counter = 0;

/** An active, verified Staff user with a password, unless overridden. */
export function makeUser(overrides: Partial<NewUser> = {}) {
  counter += 1;
  return createUser({
    name: 'کاربر آزمایشی',
    email: `user${counter}@example.test`,
    password: TEST_PASSWORD,
    role: 'staff',
    status: 'active',
    verified: true,
    ...overrides,
  });
}
