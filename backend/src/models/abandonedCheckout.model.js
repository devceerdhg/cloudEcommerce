import mongoose from 'mongoose';

const abandonedItemSchema = new mongoose.Schema(
  {
    productId: { type: String, trim: true, default: '' },
    variantId: { type: String, trim: true, default: '' },
    title: { type: String, trim: true, default: 'Product' },
    variantLabel: { type: String, trim: true, default: '' },
    image: { type: String, trim: true, default: '' },
    unitPrice: { type: Number, default: 0, min: 0 },
    quantity: { type: Number, default: 1, min: 1 },
    lineTotal: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const reminderLogSchema = new mongoose.Schema(
  {
    channel: {
      type: String,
      enum: ['SMS', 'EMAIL', 'WHATSAPP', 'MANUAL_CALL'],
      required: true,
    },
    step: { type: Number, default: 1 },
    status: {
      type: String,
      enum: ['SENT', 'FAILED', 'SIMULATED'],
      default: 'SENT',
    },
    isAuto: { type: Boolean, default: false },
    couponCode: { type: String, trim: true, default: '' },
    messagePreview: { type: String, trim: true, default: '' },
    errorMessage: { type: String, trim: true, default: '' },
    sentAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const abandonedCheckoutSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    recoveryToken: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    source: {
      type: String,
      enum: ['CHECKOUT', 'FUNNEL', 'CART'],
      default: 'CHECKOUT',
      index: true,
    },
    funnelSlug: { type: String, trim: true, default: '', index: true },
    funnelTitle: { type: String, trim: true, default: '' },
    packageId: { type: String, trim: true, default: '' },
    packageQuantity: { type: Number, default: 1, min: 1 },
    bumpIds: { type: [String], default: [] },
    customer: {
      fullName: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, lowercase: true, default: '' },
      street: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
    },
    phoneDigits: { type: String, trim: true, default: '', index: true },
    items: { type: [abandonedItemSchema], default: [] },
    subtotal: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, default: 0, min: 0 },
    couponCode: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['ABANDONED', 'CONTACTED', 'RECOVERED', 'DISMISSED'],
      default: 'ABANDONED',
      index: true,
    },
    recoveredOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    recoveredOrderNumber: { type: String, trim: true, default: '' },
    recoveredAt: { type: Date, default: null },
    remindersSent: { type: [reminderLogSchema], default: [] },
    reminderCount: { type: Number, default: 0, min: 0 },
    lastReminderAt: { type: Date, default: null },
    nextReminderAt: { type: Date, default: null, index: true },
    autoLockedUntil: { type: Date, default: null },
    lastActivityAt: { type: Date, default: Date.now, index: true },
    attribution: {
      utmSource: { type: String, trim: true, default: '' },
      utmMedium: { type: String, trim: true, default: '' },
      utmCampaign: { type: String, trim: true, default: '' },
      utmContent: { type: String, trim: true, default: '' },
      landingPage: { type: String, trim: true, default: '' },
    },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

abandonedCheckoutSchema.index({ status: 1, lastActivityAt: -1 });
abandonedCheckoutSchema.index({ sessionId: 1, source: 1, funnelSlug: 1, status: 1 });

export const AbandonedCheckout = mongoose.model('AbandonedCheckout', abandonedCheckoutSchema);
