import mongoose from 'mongoose';

const postPurchaseUpsellSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    badgeText: { type: String, trim: true, maxlength: 60, default: '' },
    isActive: { type: Boolean, default: true, index: true },
    priority: { type: Number, default: 10 },

    // Offered product & optional locked variant
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    variantId: { type: mongoose.Schema.Types.ObjectId, default: null },
    maxQuantity: { type: Number, default: 1, min: 1, max: 10 },

    // Pricing / discount rules
    discountType: {
      type: String,
      enum: ['PERCENTAGE', 'FIXED', 'SPECIAL_PRICE'],
      default: 'PERCENTAGE',
    },
    discountValue: { type: Number, default: 15, min: 0 },

    // Targeting / trigger conditions
    triggerType: {
      type: String,
      enum: ['ALL', 'MIN_ORDER_AMOUNT', 'PRODUCTS', 'CATEGORIES'],
      default: 'ALL',
    },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxOrderAmount: { type: Number, default: 0, min: 0 },
    triggerProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    triggerCategories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
    allowedPaymentMethods: {
      type: [String],
      default: ['COD', 'SSLCOMMERZ'],
    },
    excludeIfAlreadyInOrder: { type: Boolean, default: true },

    // Timing & usage limits
    timerMinutes: { type: Number, default: 0, min: 0, max: 120 }, // 0 = use global default
    startsAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    maxRedemptions: { type: Number, default: 0, min: 0 }, // 0 = unlimited

    // Optional per-offer copy/visual override
    customHeading: { type: String, trim: true, maxlength: 160, default: '' },
    customSubheading: { type: String, trim: true, maxlength: 300, default: '' },
    customImage: { type: String, trim: true, default: '' },
    acceptButtonText: { type: String, trim: true, maxlength: 80, default: '' },
    declineButtonText: { type: String, trim: true, maxlength: 80, default: '' },
    accentColor: { type: String, trim: true, default: '' },

    // Analytics counters
    stats: {
      impressions: { type: Number, default: 0, min: 0 },
      accepted: { type: Number, default: 0, min: 0 },
      declined: { type: Number, default: 0, min: 0 },
      revenue: { type: Number, default: 0, min: 0 },
    },
  },
  { timestamps: true }
);

postPurchaseUpsellSchema.index({ isActive: 1, priority: -1, createdAt: -1 });

export const PostPurchaseUpsell = mongoose.model('PostPurchaseUpsell', postPurchaseUpsellSchema);
