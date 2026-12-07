import type { ProductCreateInput, ProductDto } from '@inv/shared';

type FieldValue = string | number;
export type ProductFields = Record<string, FieldValue>;

/** The fields a create sends. A blank default supplier and the Admin-only cost price are left out. */
export function createFields(values: ProductCreateInput, isAdmin: boolean): ProductFields {
  return {
    title: values.title,
    sku: values.sku,
    description: values.description ?? '',
    category: values.category,
    ...(values.supplier && { supplier: values.supplier }),
    unit: values.unit,
    price: values.price,
    ...(isAdmin && values.costPrice !== undefined && { costPrice: values.costPrice }),
    ...(values.initialQuantity > 0 && { initialQuantity: values.initialQuantity }),
  };
}

/**
 * The fields that differ from the product, so an edit never touches what the user did not change:
 * the unit of a product with movements, or a default supplier that was archived after it was set.
 * An emptied supplier is sent as '' (the API reads that as «clear it»).
 */
export function changedFields(
  values: ProductCreateInput,
  product: ProductDto,
  isAdmin: boolean,
): ProductFields {
  const next: ProductFields = {
    title: values.title,
    sku: values.sku,
    description: values.description ?? '',
    category: values.category,
    supplier: values.supplier ?? '',
    unit: values.unit,
    price: values.price,
    ...(isAdmin && { costPrice: values.costPrice ?? 0 }),
  };
  const before: ProductFields = {
    title: product.title,
    sku: product.sku,
    description: product.description,
    category: product.category._id,
    supplier: product.supplier?._id ?? '',
    unit: product.unit,
    price: product.price,
    ...(isAdmin && { costPrice: product.costPrice ?? 0 }),
  };
  return Object.fromEntries(Object.entries(next).filter(([key, value]) => value !== before[key]));
}

/** multipart/form-data body: text fields (Latin digits) plus an optional `image` file. */
export function toFormData(fields: ProductFields, image?: File | null): FormData {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) body.append(key, String(value));
  if (image) body.append('image', image);
  return body;
}
