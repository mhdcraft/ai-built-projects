import { model, Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';

// A single document: the fixed unique `key` lets an atomic upsert create it exactly once.
const settingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'global' },
    lowStockThreshold: { type: Number, required: true, min: 0, default: 5 },
    lowStockAlerts: { type: Boolean, required: true, default: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export type SettingsDoc = HydratedDocument<InferSchemaType<typeof settingsSchema>>;
export const Settings = model('Settings', settingsSchema);
