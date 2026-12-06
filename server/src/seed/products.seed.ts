import { productCreateSchema } from '@inv/shared';
import { Category } from '../modules/categories/category.model.js';
import { Product } from '../modules/products/product.model.js';
import { createProduct } from '../modules/products/product.service.js';
import { Supplier } from '../modules/suppliers/supplier.model.js';
import { User } from '../modules/users/user.model.js';
import { SEED_PRODUCTS } from './data/products.js';
import type { Seeder } from './registry.js';

const COLLATION = { locale: 'en', strength: 2 } as const;

const skuFor = (index: number) => `PRD-${String(index + 1).padStart(6, '0')}`;

export const productsSeeder: Seeder = {
  name: 'products',
  async run({ logger }) {
    // An Admin creates them so the cost prices are kept; the first one by email keeps every run the same.
    const admin = await User.findOne({ status: 'active', role: 'admin' }).sort({ email: 1 });
    if (!admin) throw new Error('Seed users first: no active Admin to create products.');
    const actor = { _id: admin._id.toString(), role: admin.role };

    const [categories, suppliers] = await Promise.all([Category.find(), Supplier.find()]);
    const categoryId = new Map(categories.map((c) => [c.title, c._id.toString()]));
    const supplierId = new Map(suppliers.map((s) => [s.name, s._id.toString()]));

    let created = 0;
    for (const [index, seed] of SEED_PRODUCTS.entries()) {
      const sku = skuFor(index);
      if (await Product.exists({ sku }).collation(COLLATION)) continue;

      const category = categoryId.get(seed.category);
      if (!category) throw new Error(`Seed categories first: "${seed.category}" is missing.`);
      const supplier = seed.supplier ? supplierId.get(seed.supplier) : undefined;
      if (seed.supplier && !supplier) throw new Error(`Seed suppliers first: "${seed.supplier}" is missing.`);

      // Through the service so seeds follow the same rules as the app. Quantity stays 0 until task 04.
      await createProduct(
        actor,
        productCreateSchema.parse({
          title: seed.title,
          sku,
          category,
          ...(supplier && { supplier }),
          unit: seed.unit,
          price: seed.price,
          costPrice: seed.cost,
        }),
      );
      created += 1;
    }
    logger.info({ created, total: SEED_PRODUCTS.length }, 'Products seeded');
  },
};
