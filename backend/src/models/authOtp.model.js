import mongoose from 'mongoose';

/**
 * One-time codes / tokens used by account flows (password reset, phone login, verification).
 * Codes are stored hashed and auto-expire via a TTL index.
 */
const authOtpSchema = new mongoose.Schema(
  {
    purpose: {
      type: String,
      enum: ['PASSWORD_RESET', 'PHONE_LOGIN', 'EMAIL_VERIFY', 'PHONE_VERIFY'],
      required: true,
      index: true,
    },
    channel: { type: String, enum: ['SMS', 'EMAIL'], required: true },
    target: { type: String, required: true, trim: true, lowercase: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    codeHash: { type: String, required: true },
    tokenHash: { type: String, default: '', index: true },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    consumedAt: { type: Date, default: null },
    expiresAt: { type: Date, required: true },
    requestIp: { type: String, default: '' },
  },
  { timestamps: true }
);

authOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
authOtpSchema.index({ purpose: 1, target: 1, createdAt: -1 });

export const AuthOtp = mongoose.model('AuthOtp', authOtpSchema);
