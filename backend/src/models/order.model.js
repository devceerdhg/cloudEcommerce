import mongoose from 'mongoose';
import { invalidate } from '../utils/memoryCache.js';

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    titleSnapshot: { type: String, required: true },
    skuSnapshot: { type: String, default: '' },
    imageSnapshot: { type: String, default: '' },
    variantLabel: { type: String, default: '' },
    unitPrice: { type: Number, required: true, min: 0 },
    unitCostSnapshot: { type: Number, min: 0, default: null },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
    isUpsell: { type: Boolean, default: false },
    upsellId: { type: mongoose.Schema.Types.ObjectId, ref: 'PostPurchaseUpsell', default: null },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      trim: true,
      uppercase: true,
      required: true,
    },
    note: { type: String, default: '' },
    by: {
      id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, default: '' },
      role: { type: String, default: '' },
    },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
    },
    shippingAddress: {
      fullName: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      additionalPhone: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, default: '' },
      street: { type: String, required: true, trim: true },
      city: { type: String, trim: true, default: '' },
      postalCode: { type: String, trim: true, default: '' },
      country: { type: String, trim: true, default: 'Bangladesh' },
      customFields: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
    deliveryMethod: {
      type: String,
      enum: ['STANDARD', 'EXPRESS'],
      default: 'STANDARD',
    },
    subtotal: { type: Number, required: true, min: 0 },
    shippingFee: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    campaignDiscountAmount: { type: Number, default: 0, min: 0 },
    appliedCampaigns: [
      {
        campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign' },
        title: { type: String, default: '' },
        campaignType: { type: String, default: '' },
        discountAmount: { type: Number, default: 0 },
      },
    ],
    totalAmount: { type: Number, required: true, min: 0 },
    couponCode: { type: String, default: null },
    paymentMethod: {
      type: String,
      enum: ['COD', 'SSLCOMMERZ', 'BKASH', 'NAGAD'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'PAID', 'FAILED', 'CANCELLED', 'REFUNDED'],
      default: 'PENDING',
    },
    orderStatus: {
      type: String,
      trim: true,
      uppercase: true,
      default: 'PENDING',
      index: true,
    },
    statusHistory: [statusHistorySchema],
    deliveredAt: { type: Date, default: null, index: true },
    returnedAt: { type: Date, default: null, index: true },
    packagingCost: { type: Number, default: 0, min: 0 },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    adminNotes: { type: String, trim: true, maxlength: 1000, default: '' },
    tracking: {
      courierId: { type: String, trim: true, default: '' },
      courierName: { type: String, trim: true, default: '' },
      trackingNumber: { type: String, trim: true, default: '' },
      trackingUrl: { type: String, trim: true, default: '' },
      consignmentId: { type: String, trim: true, default: '' },
      courierStatus: { type: String, trim: true, default: '' },
      bookingMode: { type: String, enum: ['', 'API', 'MANUAL'], default: '' },
      codAmount: { type: Number, default: 0, min: 0 },
      deliveryCharge: { type: Number, default: 0, min: 0 },
      codFee: { type: Number, default: 0, min: 0 },
      netPayable: { type: Number, default: 0 },
      weightKg: { type: Number, default: 0.5, min: 0 },
      bookedAt: { type: Date, default: null },
      lastSyncedAt: { type: Date, default: null },
      settlementStatus: { type: String, enum: ['NA', 'PENDING', 'SETTLED'], default: 'NA' },
      settledAmount: { type: Number, default: 0, min: 0 },
      settlementVariance: { type: Number, default: 0 },
      settledAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'FinanceAccount', default: null },
      settledAt: { type: Date, default: null },
      settlementRef: { type: String, trim: true, default: '' },
    },
    attribution: {
      utmSource: { type: String, trim: true, default: '' },
      utmMedium: { type: String, trim: true, default: '' },
      utmCampaign: { type: String, trim: true, default: '' },
      utmContent: { type: String, trim: true, default: '' },
      utmTerm: { type: String, trim: true, default: '' },
      fbclid: { type: String, trim: true, default: '' },
      fbc: { type: String, trim: true, default: '' },
      fbp: { type: String, trim: true, default: '' },
      gclid: { type: String, trim: true, default: '' },
      ttclid: { type: String, trim: true, default: '' },
      ttp: { type: String, trim: true, default: '' },
      gaClientId: { type: String, trim: true, default: '' },
      landingPage: { type: String, trim: true, default: '' },
      referrer: { type: String, trim: true, default: '' },
      checkoutUrl: { type: String, trim: true, default: '' },
      clientIp: { type: String, trim: true, default: '' },
      userAgent: { type: String, trim: true, default: '' },
      purchaseEventId: { type: String, trim: true, default: '' },
      capiPurchaseSentAt: { type: Date, default: null },
    },
    source: {
      type: String,
      enum: ['WEBSITE', 'FUNNEL', 'ADMIN_MANUAL', 'WOOCOMMERCE', 'API'],
      default: 'WEBSITE',
      index: true,
    },
    funnel: {
      funnelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Funnel', default: null },
      slug: { type: String, trim: true, default: '' },
      title: { type: String, trim: true, default: '' },
      packageName: { type: String, trim: true, default: '' },
      bumpCount: { type: Number, default: 0 },
    },
    postPurchaseUpsells: [
      {
        upsellId: { type: mongoose.Schema.Types.ObjectId, ref: 'PostPurchaseUpsell', default: null },
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
        titleSnapshot: { type: String, default: '' },
        variantLabel: { type: String, default: '' },
        quantity: { type: Number, default: 1 },
        originalUnitPrice: { type: Number, default: 0 },
        upsellUnitPrice: { type: Number, default: 0 },
        discountAmount: { type: Number, default: 0 },
        lineTotal: { type: Number, default: 0 },
        addedAt: { type: Date, default: Date.now },
      },
    ],
    declinedUpsellIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'PostPurchaseUpsell' }],
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    assignedAt: { type: Date, default: null },
    assignedMode: { type: String, enum: ['', 'AUTO', 'MANUAL'], default: '' },
    readAt: { type: Date, default: null, index: true },
    readBy: {
      id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, default: '' },
    },
    fraudCheck: {
      score: { type: Number, default: 0, min: 0, max: 100 },
      level: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'LOW' },
      status: { type: String, enum: ['CLEARED', 'FLAGGED', 'BLOCKED'], default: 'CLEARED' },
      reasons: { type: [String], default: [] },
      signals: {
        deviceFingerprint: { type: String, trim: true, default: '' },
        cookieId: { type: String, trim: true, default: '' },
        isIncognito: { type: Boolean, default: false },
        timezone: { type: String, trim: true, default: '' },
        language: { type: String, trim: true, default: '' },
        screen: { type: String, trim: true, default: '' },
        webdriver: { type: Boolean, default: false },
        checkoutDurationSec: { type: Number, default: null },
      },
      otpRequired: { type: Boolean, default: false },
      otpVerified: { type: Boolean, default: false },
      otpCodeHash: { type: String, default: '', select: false },
      otpExpiresAt: { type: Date, default: null },
      otpAttempts: { type: Number, default: 0 },
      otpResendCount: { type: Number, default: 0 },
      otpSentAt: { type: Date, default: null },
      otpVerifiedAt: { type: Date, default: null },
      otpDeliveryStatus: { type: String, trim: true, default: '' },
      reviewedBy: { type: String, trim: true, default: '' },
      reviewedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1, orderStatus: 1 });
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1, createdAt: -1 });
orderSchema.index({ 'attribution.utmSource': 1, createdAt: -1 });
orderSchema.index({ 'tracking.courierId': 1, 'tracking.settlementStatus': 1 });
orderSchema.index({ 'fraudCheck.status': 1, createdAt: -1 });
orderSchema.index({ 'shippingAddress.phone': 1, createdAt: -1 });
orderSchema.index({ 'attribution.clientIp': 1, createdAt: -1 });
orderSchema.index({ 'fraudCheck.signals.deviceFingerprint': 1, createdAt: -1 });

[
  'save',
  'insertMany',
  'updateOne',
  'updateMany',
  'deleteOne',
  'deleteMany',
  'findOneAndUpdate',
  'findOneAndDelete',
].forEach((op) => {
  orderSchema.post(op, async () => {
    await invalidate('analytics:');
  });
});

export const Order = mongoose.model('Order', orderSchema);
