import { model, Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';

const categorySchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
  },
  { timestamps: true },
);

// Case-insensitive unique; Persian look-alike letters are folded by the shared schema before saving.
categorySchema.index({ title: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export type CategoryDoc = HydratedDocument<InferSchemaType<typeof categorySchema>>;
export const Category = model('Category', categorySchema);
