import { ROLES, USER_STATUSES } from '@inv/shared';
import { model, Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';

// Every field of sub-PRD 01 exists from the start so later slices (verification, Telegram, reset)
// need no migration. Hashes are never serialised: see user.serializer.ts.
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String },
    telegramUserId: { type: String },
    telegramChatId: { type: String },
    telegramUsername: { type: String },
    role: { type: String, enum: ROLES, default: 'staff', required: true },
    status: { type: String, enum: USER_STATUSES, default: 'pending', required: true },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
    emailVerified: { type: Boolean, default: false, required: true },
    verifyTokenHash: { type: String },
    verifyTokenExpiresAt: { type: Date },
    resetTokenHash: { type: String },
    resetTokenExpiresAt: { type: Date },
    // Raised on every password change; tokens signed with an older value are refused.
    sessionVersion: { type: Number, default: 0, required: true },
  },
  { timestamps: true },
);

// Unique only when set, so many Telegram-less users can coexist.
userSchema.index(
  { telegramUserId: 1 },
  { unique: true, partialFilterExpression: { telegramUserId: { $type: 'string' } } },
);
userSchema.index({ status: 1, createdAt: -1 });

export type UserDoc = HydratedDocument<InferSchemaType<typeof userSchema>>;
export const User = model('User', userSchema);
