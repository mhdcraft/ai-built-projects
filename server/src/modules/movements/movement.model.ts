import { MOVEMENT_TYPES } from '@inv/shared';
import { model, Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';

// Append-only: nothing updates or deletes a movement. A mistake is corrected with a new one.
const movementSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    type: { type: String, enum: MOVEMENT_TYPES, required: true },
    // Signed, never 0.
    change: { type: Schema.Types.Decimal128, required: true },
    // Stock at recording time, even when `occurredAt` is backdated.
    quantityBefore: { type: Schema.Types.Decimal128, required: true },
    quantityAfter: { type: Schema.Types.Decimal128, required: true },
    unitPrice: { type: Number, required: true, min: 0 },
    // Admin-only: the serializer leaves it out for Staff.
    unitCost: { type: Number, required: true, min: 0 },
    supplier: { type: Schema.Types.ObjectId, ref: 'Supplier' },
    customer: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    occurredAt: { type: Date, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

movementSchema.index({ product: 1, occurredAt: -1 });
// `_id` completes the list sort. The money fields let the Dashboard sums be read from the index alone.
movementSchema.index({ type: 1, occurredAt: -1, _id: -1, change: 1, unitPrice: 1, unitCost: 1 });
movementSchema.index({ supplier: 1 });
movementSchema.index({ createdBy: 1 });
movementSchema.index({ occurredAt: -1, _id: -1 });

export type MovementDoc = HydratedDocument<InferSchemaType<typeof movementSchema>>;
export const StockMovement = model('StockMovement', movementSchema);
