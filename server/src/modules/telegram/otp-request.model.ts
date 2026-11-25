import { OTP_PURPOSES } from '@inv/shared';
import { model, Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';

// One attempt to log in, sign up or link through Telegram. Only hashes of the deep-link token and
// the code are stored.
const otpRequestSchema = new Schema(
  {
    purpose: { type: String, enum: OTP_PURPOSES, required: true },
    tokenHash: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User' },
    telegramUserId: { type: String },
    telegramChatId: { type: String },
    telegramName: { type: String },
    telegramUsername: { type: String },
    codeHash: { type: String },
    codeExpiresAt: { type: Date },
    codeVerifiedAt: { type: Date },
    attempts: { type: Number, default: 0, required: true },
    sends: { type: Number, default: 0, required: true },
    resendAvailableAt: { type: Date },
    consumedAt: { type: Date },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// MongoDB deletes the document once `expiresAt` passes. The sweep runs about once a minute, so
// the service still checks the date itself.
otpRequestSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type OtpRequestDoc = HydratedDocument<InferSchemaType<typeof otpRequestSchema>>;
export const OtpRequest = model('OtpRequest', otpRequestSchema);
