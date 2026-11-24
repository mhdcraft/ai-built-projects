import { describe, expect, it } from 'vitest';
import {
  ERROR_STATUS,
  dashboardRangeSchema,
  isErrorCode,
  loginSchema,
  movementCreateSchema,
  movementCreateSchemaFor,
  movementsQuerySchema,
  paginationQuery,
  productCreateSchema,
  productUpdateSchema,
  productsQuerySchema,
  profileUpdateSchema,
  quantityForUnit,
  settingsUpdateSchema,
  signupSchema,
  skuSchema,
  stockStatusOf,
  supplierCreateSchema,
  suppliersQuerySchema,
  telegramVerifySchema,
  toLatinNumber,
  toman,
  userActionSchema,
} from '../index.js';

const id = '64b7f0c2a1b2c3d4e5f6a7b8';

describe('common', () => {
  it('normalises Persian and Arabic digits and separators', () => {
    expect(toLatinNumber('۱۲٬۵۰۰')).toBe('12500');
    expect(toLatinNumber('٣٫٢٥')).toBe('3.25');
  });

  it('toman accepts whole non-negative amounts, including Persian digits', () => {
    expect(toman.parse('۱۲٬۵۰۰')).toBe(12500);
    expect(toman.safeParse(10.5).success).toBe(false);
    expect(toman.safeParse(-1).success).toBe(false);
  });

  it('quantity precision follows the unit', () => {
    expect(quantityForUnit('kg').parse('۲٫۲۵')).toBe(2.25);
    expect(quantityForUnit('kg').safeParse(2.255).success).toBe(false);
    expect(quantityForUnit('pcs').safeParse(1.5).success).toBe(false);
    expect(quantityForUnit('box').safeParse(3).success).toBe(true);
  });

  it('pagination defaults and page sizes', () => {
    expect(paginationQuery.parse({})).toEqual({ page: 1, limit: 10 });
    expect(paginationQuery.parse({ page: '2', limit: '50' })).toEqual({ page: 2, limit: 50 });
    expect(paginationQuery.safeParse({ limit: '25' }).success).toBe(false);
  });

  it('stock status boundaries', () => {
    expect(stockStatusOf(0, 5)).toBe('out_of_stock');
    expect(stockStatusOf(5, 5)).toBe('low_stock');
    expect(stockStatusOf(0.5, 5)).toBe('low_stock');
    expect(stockStatusOf(6, 5)).toBe('in_stock');
  });

  it('error codes map to statuses', () => {
    expect(ERROR_STATUS.INSUFFICIENT_STOCK).toBe(409);
    expect(isErrorCode('OTP_LOCKED')).toBe(true);
    expect(isErrorCode('NOPE')).toBe(false);
  });
});

describe('auth and users', () => {
  it('signup lowercases email and requires 8+ character passwords', () => {
    expect(
      signupSchema.parse({ name: 'علی رضایی', email: ' Ali@Example.COM ', password: '12345678' }).email,
    ).toBe('ali@example.com');
    expect(signupSchema.safeParse({ name: 'علی', email: 'a@b.co', password: '123' }).success).toBe(false);
    expect(signupSchema.safeParse({ name: 'علی', email: 'not-an-email', password: '12345678' }).success).toBe(
      false,
    );
  });

  it('login accepts any non-empty password', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'x' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'a@b.co', password: '' }).success).toBe(false);
  });

  it('OTP code is 6 digits and accepts Persian digits', () => {
    expect(telegramVerifySchema.parse({ requestId: id, code: '۱۲۳۴۵۶' }).code).toBe('123456');
    expect(telegramVerifySchema.safeParse({ requestId: id, code: '12345' }).success).toBe(false);
  });

  it('user action needs an action or a role', () => {
    expect(userActionSchema.safeParse({ action: 'approve', role: 'admin' }).success).toBe(true);
    expect(userActionSchema.safeParse({ role: 'staff' }).success).toBe(true);
    expect(userActionSchema.safeParse({}).success).toBe(false);
  });

  it('changing password requires the current one', () => {
    expect(profileUpdateSchema.safeParse({ newPassword: '12345678' }).success).toBe(false);
    expect(profileUpdateSchema.safeParse({ newPassword: '12345678', currentPassword: 'old' }).success).toBe(
      true,
    );
  });
});

describe('catalog and settings', () => {
  it('supplier phone is stored with Latin digits; blank email allowed', () => {
    const parsed = supplierCreateSchema.parse({ name: 'پخش البرز', phone: '۰۹۱۲۱۲۳۴۵۶۷', email: '' });
    expect(parsed.phone).toBe('09121234567');
  });

  it('supplier sort is limited to known fields', () => {
    expect(suppliersQuerySchema.parse({}).sort).toBe('-createdAt');
    expect(suppliersQuerySchema.safeParse({ sort: '-phone' }).success).toBe(false);
  });

  it('settings update needs at least one field and coerces form strings', () => {
    expect(settingsUpdateSchema.parse({ lowStockThreshold: '۷', lowStockAlerts: 'false' })).toEqual({
      lowStockThreshold: 7,
      lowStockAlerts: false,
    });
    expect(settingsUpdateSchema.safeParse({}).success).toBe(false);
  });
});

describe('products', () => {
  const base = { title: 'دفتر ۱۰۰ برگ', sku: 'prd-000001', category: id, price: '25000' };

  it('SKU is uppercased and limited to Latin letters, digits and hyphens', () => {
    expect(skuSchema.parse(' prd-12 ')).toBe('PRD-12');
    expect(skuSchema.safeParse('کد-۱').success).toBe(false);
  });

  it('create coerces multipart strings and checks initial quantity against the unit', () => {
    const parsed = productCreateSchema.parse({ ...base, initialQuantity: '3' });
    expect(parsed).toMatchObject({ sku: 'PRD-000001', price: 25000, unit: 'pcs', initialQuantity: 3 });
    expect(productCreateSchema.safeParse({ ...base, initialQuantity: '1.5' }).success).toBe(false);
    expect(productCreateSchema.safeParse({ ...base, unit: 'kg', initialQuantity: '1.25' }).success).toBe(
      true,
    );
  });

  it("'' clears the default supplier", () => {
    expect(productCreateSchema.parse({ ...base, supplier: '' }).supplier).toBeNull();
  });

  it('update rejects quantity', () => {
    expect(productUpdateSchema.safeParse({ quantity: 5 }).success).toBe(false);
    expect(productUpdateSchema.safeParse({ price: '1000' }).success).toBe(true);
  });

  it('list query defaults to newest first and validates filters', () => {
    expect(productsQuerySchema.parse({ category: '', stockStatus: '' })).toMatchObject({
      sort: '-createdAt',
    });
    expect(productsQuerySchema.safeParse({ stockStatus: 'nope' }).success).toBe(false);
  });
});

describe('movements', () => {
  it('discriminates on type', () => {
    expect(movementCreateSchema.safeParse({ type: 'ship', quantity: '2' }).success).toBe(true);
    expect(movementCreateSchema.safeParse({ type: 'initial', quantity: 2 }).success).toBe(false);
    expect(movementCreateSchema.safeParse({ type: 'adjustment', change: 0 }).success).toBe(false);
    expect(movementCreateSchema.safeParse({ type: 'receive', quantity: -1 }).success).toBe(false);
  });

  it('refuses future dates', () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    expect(movementCreateSchema.safeParse({ type: 'ship', quantity: 1, occurredAt: future }).success).toBe(
      false,
    );
  });

  it('applies unit precision when the unit is known', () => {
    expect(movementCreateSchemaFor('kg').safeParse({ type: 'receive', quantity: 2.25 }).success).toBe(true);
    expect(movementCreateSchemaFor('pcs').safeParse({ type: 'receive', quantity: 1.5 }).success).toBe(false);
    expect(movementCreateSchemaFor('kg').safeParse({ type: 'adjustment', change: -0.5 }).success).toBe(true);
  });

  it('type filter accepts repeated or comma-separated values', () => {
    expect(movementsQuerySchema.parse({ type: 'receive,ship' }).type).toEqual(['receive', 'ship']);
    expect(movementsQuerySchema.parse({ type: ['ship'] }).type).toEqual(['ship']);
    expect(movementsQuerySchema.safeParse({ type: 'refund' }).success).toBe(false);
  });

  it('from must not be after to', () => {
    expect(
      movementsQuerySchema.safeParse({ from: '2026-02-01T00:00:00Z', to: '2026-01-01T00:00:00Z' }).success,
    ).toBe(false);
  });
});

describe('dashboard', () => {
  it('range is 7, 30 or 90 days, default 30', () => {
    expect(dashboardRangeSchema.parse({})).toEqual({ days: 30 });
    expect(dashboardRangeSchema.parse({ days: '90' })).toEqual({ days: 90 });
    expect(dashboardRangeSchema.safeParse({ days: '14' }).success).toBe(false);
  });
});
