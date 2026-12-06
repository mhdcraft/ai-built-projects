import { productCreateSchema } from '@inv/shared';
import sharp from 'sharp';
import { Category } from '../modules/categories/category.model.js';
import { Product } from '../modules/products/product.model.js';
import { createProduct, setProductImage } from '../modules/products/product.service.js';
import { Supplier } from '../modules/suppliers/supplier.model.js';
import { User } from '../modules/users/user.model.js';
import { SEED_PRODUCTS } from './data/products.js';
import type { Seeder } from './registry.js';

const COLLATION = { locale: 'en', strength: 2 } as const;

// Fixed palette, picked by position, so every run draws the same pictures.
const COLOURS = ['#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0891b2', '#db2777'];

/** A coloured square with the title's first letter, as a PNG for the image pipeline to convert. */
function placeholderImage(title: string, index: number): Promise<Buffer> {
  const letter = [...title][0] ?? '?';
  const colour = COLOURS[index % COLOURS.length] ?? '#2563eb';
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400">` +
    `<rect width="400" height="400" fill="${colour}"/>` +
    `<text x="200" y="270" font-size="220" text-anchor="middle" fill="#ffffff" ` +
    `font-family="Vazirmatn, Tahoma, Arial, sans-serif">${letter}</text></svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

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
    let images = 0;
    for (const [index, seed] of SEED_PRODUCTS.entries()) {
      const sku = skuFor(index);
      const existing = await Product.findOne({ sku }).collation(COLLATION);
      if (existing) {
        // A product seeded before images existed gets its placeholder on the next run.
        if (seed.image && !existing.imageUrl) {
          await setProductImage(existing._id.toString(), await placeholderImage(seed.title, index));
          images += 1;
        }
        continue;
      }

      const category = categoryId.get(seed.category);
      if (!category) throw new Error(`Seed categories first: "${seed.category}" is missing.`);
      const supplier = seed.supplier ? supplierId.get(seed.supplier) : undefined;
      if (seed.supplier && !supplier) throw new Error(`Seed suppliers first: "${seed.supplier}" is missing.`);

      // Through the service so seeds follow the same rules as the app. Quantity stays 0 until task 04.
      const image = seed.image ? await placeholderImage(seed.title, index) : undefined;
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
        image,
      );
      created += 1;
      if (image) images += 1;
    }
    logger.info({ created, images, total: SEED_PRODUCTS.length }, 'Products seeded');
  },
};
