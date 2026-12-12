import mongoose from 'mongoose';
import slugify from 'slugify';
import { invalidate } from '../utils/memoryCache.js';

const tierSchema = new mongoose.Schema(
  {
    minSpend: { type: Number, required: true, min: 0 },
    discountType: { type: String, enum: ['PERCENTAGE', 'FIXED'], default: 'PERCENTAGE' },
    discountValue: { type: Number, required: true, min: 0 },
    label: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const customRuleSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: { type: String, required: true },
    label: { type: String, trim: true, default: '' },
    value: { type: mongoose.Schema.Types.Mixed, default: null },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const campaignSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Campaign title is required'],
      trim: true,
      maxlength: 140,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    campaignType: {
      type: String,
      enum: [
        'DISCOUNT',
        'BOGO',
        'ORDER_BUMP',
        'NOMINAL_UNLOCK',
        'BUNDLE',
        'FLASH_SALE',
        'FREE_SHIPPING',
      ],
      default: 'DISCOUNT',
      index: true,
    },
    status: {
      type: String,
      enum: ['DRAFT', 'ACTIVE', 'PAUSED', 'ENDED'],
      default: 'DRAFT',
      index: true,
    },
    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },
    priority: { type: Number, default: 10 },
    showOnHome: { type: Boolean, default: true },
    showInNavbar: { type: Boolean, default: false },

    targetScope: {
      type: String,
      enum: ['SELECTED_PRODUCTS', 'CATEGORIES', 'ALL_PRODUCTS'],
      default: 'SELECTED_PRODUCTS',
    },
    productIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    categoryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],

    offer: {
      discountType: {
        type: String,
        enum: ['PERCENTAGE', 'FIXED', 'NONE'],
        default: 'PERCENTAGE',
      },
      discountValue: { type: Number, min: 0, default: 0 },
      maxDiscount: { type: Number, min: 0, default: null },

      // BOGO options
      buyQty: { type: Number, min: 1, default: 1 },
      getQty: { type: Number, min: 1, default: 1 },
      getDiscountPercent: { type: Number, min: 1, max: 100, default: 100 },
      rewardProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },

      // Order Bump & Nominal Unlock options
      specialProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
      specialPrice: { type: Number, min: 0, default: null },
      specialMaxQty: { type: Number, min: 1, default: 1 },
      bumpHeadline: { type: String, trim: true, default: '' },
      bumpDescription: { type: String, trim: true, default: '' },
      showBumpInCart: { type: Boolean, default: true },
      showBumpInCheckout: { type: Boolean, default: true },

      // Bundle options
      bundlePrice: { type: Number, min: 0, default: null },

      // Tiered spend discounts
      tiers: { type: [tierSchema], default: [] },
    },

    rules: {
      minOrderAmountToCheckout: { type: Number, min: 0, default: null },
      enforceCheckoutGlobally: { type: Boolean, default: false },
      minQtyToCheckout: { type: Number, min: 1, default: null },
      maxQtyPerOrder: { type: Number, min: 1, default: null },

      nominalMinQualifyingSpend: { type: Number, min: 0, default: null },
      nominalConditionMode: {
        type: String,
        enum: ['OTHER_ITEMS_SUBTOTAL', 'PAYABLE_TOTAL'],
        default: 'OTHER_ITEMS_SUBTOTAL',
      },
      enforceNominalGate: { type: Boolean, default: true },

      requiredPaymentMethod: {
        type: String,
        enum: ['ANY', 'SSLCOMMERZ', 'COD'],
        default: 'ANY',
      },
      requireLoggedIn: { type: Boolean, default: false },
      firstOrderOnly: { type: Boolean, default: false },
      freeShippingAbove: { type: Number, min: 0, default: null },
      requiredCategoryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
      usageLimit: { type: Number, min: 1, default: null },
      usedCount: { type: Number, min: 0, default: 0 },
      stackableWithCoupon: { type: Boolean, default: true },
      customRules: { type: [customRuleSchema], default: [] },
    },

    design: {
      themeId: { type: String, default: 'rose-editorial' },
      bannerImageUrl: { type: String, default: '' },
      mobileBannerImageUrl: { type: String, default: '' },
      bannerOverlayOpacity: { type: Number, min: 0, max: 90, default: 45 },
      bannerHeight: {
        type: String,
        enum: ['COMPACT', 'STANDARD', 'TALL'],
        default: 'STANDARD',
      },
      announcementBarText: { type: String, trim: true, default: '' },
      badgeText: { type: String, trim: true, default: 'LIMITED CAMPAIGN' },
      headline: { type: String, trim: true, default: '' },
      subheadline: { type: String, trim: true, default: '' },
      ctaText: { type: String, trim: true, default: 'Shop Offer Now' },
      showCountdown: { type: Boolean, default: true },
      countdownLabel: { type: String, trim: true, default: 'Offer Ends In' },
      countdownStyle: {
        type: String,
        enum: ['CARDS', 'PILL', 'MINIMAL', 'URGENT'],
        default: 'CARDS',
      },
      expiredAction: {
        type: String,
        enum: ['SHOW_ENDED', 'HIDE_OFFER'],
        default: 'SHOW_ENDED',
      },
      showLogicBanner: { type: Boolean, default: true },
      highlights: { type: [String], default: [] },
      termsText: { type: String, trim: true, default: '' },
      accentColor: { type: String, trim: true, default: '' },
    },

    analytics: {
      views: { type: Number, default: 0 },
      ordersCount: { type: Number, default: 0 },
      revenueGenerated: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

campaignSchema.index({ status: 1, priority: -1, createdAt: -1 });
campaignSchema.index({ status: 1, startsAt: 1, endsAt: 1 });

campaignSchema.pre('validate', function () {
  if (this.title && !this.slug) {
    this.slug = `${slugify(this.title, { lower: true, strict: true }) || 'campaign'}-${Date.now().toString(36).slice(-4)}`;
  } else if (this.slug) {
    this.slug = slugify(this.slug, { lower: true, strict: true }) || this.slug;
  }
});

const CACHE_OPS = [
  'save',
  'insertMany',
  'updateOne',
  'updateMany',
  'deleteOne',
  'deleteMany',
  'findOneAndUpdate',
  'findOneAndDelete',
  'findOneAndReplace',
];
CACHE_OPS.forEach((op) => {
  campaignSchema.post(op, async () => {
    await invalidate('campaigns:');
  });
});

export const Campaign = mongoose.model('Campaign', campaignSchema);
