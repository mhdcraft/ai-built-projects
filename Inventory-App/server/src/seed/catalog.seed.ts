import { Category } from '../modules/categories/category.model.js';
import { createCategory } from '../modules/categories/category.service.js';
import { Settings } from '../modules/settings/settings.model.js';
import * as settingsService from '../modules/settings/settings.service.js';
import { Supplier } from '../modules/suppliers/supplier.model.js';
import { createSupplier } from '../modules/suppliers/supplier.service.js';
import { User } from '../modules/users/user.model.js';
import { SEED_CATEGORIES, SEED_SUPPLIERS } from './data/catalog.js';
import type { Seeder } from './registry.js';

const COLLATION = { locale: 'en', strength: 2 } as const;

export const catalogSeeder: Seeder = {
  name: 'catalog',
  async run({ logger }) {
    // Insert-only: a value an Admin changed in dev is not reset (--reset restores the defaults).
    await settingsService.ensureDefaults();
    logger.info({ exists: Boolean(await Settings.exists({ key: 'global' })) }, 'Settings ready');

    let categories = 0;
    for (const { title, description } of SEED_CATEGORIES) {
      if (await Category.exists({ title }).collation(COLLATION)) continue;
      // Through the service so seeds follow the same rules as the app.
      await createCategory({ title, ...(description && { description }) });
      categories += 1;
    }

    // Creators cycle through the active seeded users, in a fixed order, so every run is the same.
    const creators = await User.find({ status: 'active' }).sort({ email: 1 });
    if (creators.length === 0) throw new Error('Seed users first: no active user to create suppliers.');

    let suppliers = 0;
    for (const [index, supplier] of SEED_SUPPLIERS.entries()) {
      if (await Supplier.exists({ name: supplier.name }).collation(COLLATION)) continue;
      // Through the service so seeds follow the same rules as the app.
      const creator = creators[index % creators.length];
      await createSupplier(creator?._id.toString() ?? '', supplier);
      suppliers += 1;
    }
    logger.info({ categories, suppliers }, 'Catalog seeded');
  },
};
