import { UNITS } from '@inv/shared';
import { model, Schema, Types, type HydratedDocument, type InferSchemaType } from 'mongoose';

const productSchema = new Schema(
  {
    // Persian look-alike letters are folded by the shared schema before saving.
    title: { type: String, required: true, trim: true },
    sku: { type: String, required: true, trim: true, uppercase: true },
    description: { type: String, trim: true, default: '' },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    // Default supplier; must be active when set.
    supplier: { type: Schema.Types.ObjectId, ref: 'Supplier' },
    unit: { type: String, enum: UNITS, required: true, default: 'pcs' },
    price: { type: Number, required: true, min: 0 },
    // Admin-only: the serializer leaves it out for Staff.
    costPrice: { type: Number, required: true, min: 0, default: 0 },
    // Written only by applyMovement (sub-PRD 04); a new product starts at 0.
    quantity: {
      type: Schema.Types.Decimal128,
      required: true,
      default: () => Types.Decimal128.fromString('0'),
    },
    imageUrl: { type: String },
    isArchived: { type: Boolean, required: true, default: false },
    // Set by the archive flow (sub-PRD 05).
    archivedAt: { type: Date },
    archivedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

// Archived products keep reserving their title and SKU, so both indexes cover every document.
const CASE_INSENSITIVE = { locale: 'en', strength: 2 } as const;
productSchema.index({ title: 1 }, { unique: true, collation: CASE_INSENSITIVE });
productSchema.index({ sku: 1 }, { unique: true, collation: CASE_INSENSITIVE });
productSchema.index({ category: 1, isArchived: 1 });
productSchema.index({ supplier: 1 });
productSchema.index({ quantity: 1 });
productSchema.index({ price: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ isArchived: 1, archivedAt: -1 });

export type ProductDoc = HydratedDocument<InferSchemaType<typeof productSchema>>;
export const Product = model('Product', productSchema);
