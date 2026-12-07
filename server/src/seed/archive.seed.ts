import { StockMovement } from '../modules/movements/movement.model.js';
import { Product } from '../modules/products/product.model.js';
import { archiveProduct } from '../modules/products/product.service.js';
import { Supplier } from '../modules/suppliers/supplier.model.js';
import { archiveSupplier } from '../modules/suppliers/supplier.service.js';
import { User } from '../modules/users/user.model.js';
import { SEED_ARCHIVED_PRODUCTS, SEED_ARCHIVED_SUPPLIERS } from './data/archive.js';
import type { Seeder } from './registry.js';

const DAY_MS = 24 * 60 * 60 * 1000;

// The archive services leave an archived item unchanged, so a second run needs no check of its own.
export const archiveSeeder: Seeder = {
  name: 'archive',
  async run({ logger }) {
    const admin = await User.findOne({ status: 'active', role: 'admin' }).sort({ email: 1 });
    if (!admin) throw new Error('Seed users first: no active Admin to archive with.');
    const actor = { _id: admin._id.toString(), role: admin.role };

    for (const { sku, daysAgo } of SEED_ARCHIVED_PRODUCTS) {
      const product = await Product.findOne({ sku }, { _id: 1 });
      if (!product) throw new Error(`Seed products first: "${sku}" is missing.`);
      const backdated = new Date(Date.now() - daysAgo * DAY_MS);
      // A database seeded before this seeder existed has movements up to today: never date the
      // archive before the product's last one.
      const movedSince = await StockMovement.exists({ product: product._id, occurredAt: { $gt: backdated } });
      await archiveProduct(product._id.toString(), actor, movedSince ? new Date() : backdated);
    }
    for (const name of SEED_ARCHIVED_SUPPLIERS) {
      const supplier = await Supplier.findOne({ name }, { _id: 1 });
      if (!supplier) throw new Error(`Seed suppliers first: "${name}" is missing.`);
      await archiveSupplier(supplier._id.toString(), actor._id);
    }
    logger.info(
      { products: SEED_ARCHIVED_PRODUCTS.length, suppliers: SEED_ARCHIVED_SUPPLIERS.length },
      'Archive seeded',
    );
  },
};
