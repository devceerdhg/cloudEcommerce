import mongoose from 'mongoose';

const redemptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    orderNumber: { type: String, default: '' },
    amount: { type: Number, required: true, min: 0 },
    redeemedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const giftCardSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    initialBalance: { type: Number, required: true, min: 1 },
    balance: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'BDT' },
    recipientName: { type: String, trim: true, default: '' },
    recipientEmail: { type: String, trim: true, lowercase: true, default: '' },
    recipientPhone: { type: String, trim: true, default: '' },
    message: { type: String, trim: true, maxlength: 300, default: '' },
    isActive: { type: Boolean, default: true },
    expiresAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    redemptions: [redemptionSchema],
  },
  { timestamps: true }
);

export const GiftCard = mongoose.model('GiftCard', giftCardSchema);
