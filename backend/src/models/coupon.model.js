import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Coupon code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    discountType: {
      type: String,
      enum: ['PERCENTAGE', 'FIXED', 'FREE_SHIPPING', 'BUY_X_GET_Y'],
      required: true,
    },
    discountValue: {
      type: Number,
      default: 0,
      min: 0,
    },
    freeShipping: {
      type: Boolean,
      default: false,
    },
    bogo: {
      buyQty: { type: Number, default: 2, min: 1 },
      getQty: { type: Number, default: 1, min: 1 },
      getDiscountPercent: { type: Number, default: 100, min: 1, max: 100 },
    },
    startsAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    minOrderAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxOrderAmount: {
      type: Number,
      default: null,
      min: 0,
    },
    minItemsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxDiscount: {
      type: Number,
      default: null,
      min: 0,
    },
    excludeSaleItems: {
      type: Boolean,
      default: false,
    },
    applicableCategories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
    excludedCategories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
    applicableProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    excludedProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    usageLimit: {
      type: Number,
      default: null,
      min: 1,
    },
    usedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    perUserLimit: {
      type: Number,
      default: null,
      min: 1,
    },
    firstOrderOnly: {
      type: Boolean,
      default: false,
    },
    registeredUsersOnly: {
      type: Boolean,
      default: false,
    },
    allowedEmails: [{ type: String, trim: true, lowercase: true }],
    allowedPhones: [{ type: String, trim: true }],
    allowedPaymentMethods: [{ type: String, enum: ['COD', 'SSLCOMMERZ'] }],
    allowedDeliveryMethods: [{ type: String, enum: ['STANDARD', 'EXPRESS'] }],
    allowedCities: [{ type: String, trim: true }],
    allowWithCampaigns: {
      type: Boolean,
      default: true,
    },
    showOnCheckout: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

couponSchema.index({ isActive: 1, showOnCheckout: 1, expiresAt: 1 });

export const Coupon = mongoose.model('Coupon', couponSchema);
