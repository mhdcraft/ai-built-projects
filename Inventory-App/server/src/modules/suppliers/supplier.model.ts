import { model, Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';

const supplierSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    contactPerson: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    address: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
    isArchived: { type: Boolean, required: true, default: false },
    // Set by the archive flow (sub-PRD 05).
    archivedAt: { type: Date },
    archivedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

// Archived suppliers keep reserving their name, so the index covers every document.
supplierSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
supplierSchema.index({ isArchived: 1, createdAt: -1 });
supplierSchema.index({ isArchived: 1, archivedAt: -1 });

export type SupplierDoc = HydratedDocument<InferSchemaType<typeof supplierSchema>>;
export const Supplier = model('Supplier', supplierSchema);
