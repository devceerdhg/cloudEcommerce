import mongoose from 'mongoose';
import slugify from 'slugify';
import { invalidate } from '../utils/memoryCache.js';

export const FUNNEL_STATUSES = ['DRAFT', 'ACTIVE', 'PAUSED'];
export const FUNNEL_NICHES = [
  'ORGANIC',
  'SEASONAL_FRUITS',
  'FOOD',
  'ELECTRONICS',
  'FASHION',
  'BEAUTY',
  'HOME',
  'BOOKS',
  'KIDS',
  'COMBO',
];

const packageItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 99,
      default: 1,
    },
  },
  { _id: false }
);

const packageSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    subtitle: { type: String, trim: true, default: '' },
    badgeText: { type: String, trim: true, default: '' },
    isDefault: { type: Boolean, default: false },
    isPopular: { type: Boolean, default: false },
    items: { type: [packageItemSchema], default: [] },
    regularPrice: { type: Number, min: 0, default: 0 },
    offerPrice: { type: Number, min: 0, default: 0 },
    freeShipping: { type: Boolean, default: false },
    imageUrl: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const orderBumpSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    quantity: { type: Number, min: 1, max: 20, default: 1 },
    badgeText: { type: String, trim: true, default: 'ONE-TIME OFFER' },
    headline: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    regularPrice: { type: Number, min: 0, default: 0 },
    offerPrice: { type: Number, min: 0, default: 0 },
    imageUrl: { type: String, trim: true, default: '' },
    preChecked: { type: Boolean, default: false },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const sectionConfigSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: [
        'announcement',
        'hero',
        'problemSolution',
        'benefits',
        'gallery',
        'comparison',
        'timeline',
        'reviews',
        'faq',
        'checkout',
      ],
      required: true,
    },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const funnelSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    status: {
      type: String,
      enum: FUNNEL_STATUSES,
      default: 'DRAFT',
      index: true,
    },
    templateId: {
      type: String,
      trim: true,
      default: 'organic-honey-pure',
    },
    niche: {
      type: String,
      enum: FUNNEL_NICHES,
      default: 'ORGANIC',
      index: true,
    },

    seo: {
      metaTitle: { type: String, trim: true, default: '' },
      metaDescription: { type: String, trim: true, default: '' },
      ogImage: { type: String, trim: true, default: '' },
    },

    packages: { type: [packageSchema], default: [] },
    orderBumps: { type: [orderBumpSchema], default: [] },

    checkout: {
      heading: { type: String, trim: true, default: 'Complete Your Order' },
      subheading: {
        type: String,
        trim: true,
        default: 'Select your package below and confirm delivery details in 30 seconds.',
      },
      ctaText: { type: String, trim: true, default: 'Confirm Order Now' },
      guaranteeText: {
        type: String,
        trim: true,
        default: '100% Authentic Product · Cash on Delivery Available · Easy Return',
      },
      dhakaShippingFee: { type: Number, min: 0, default: 70 },
      outsideDhakaShippingFee: { type: Number, min: 0, default: 120 },
      freeShippingAbove: { type: Number, min: 0, default: 0 },
      defaultShippingZone: { type: String, enum: ['DHAKA', 'OUTSIDE', 'NONE'], default: 'NONE' },
      dhakaLabel: { type: String, trim: true, default: 'Dhaka City' },
      outsideDhakaLabel: { type: String, trim: true, default: 'Outside Dhaka' },
      fields: { type: mongoose.Schema.Types.Mixed, default: {} },
      allowCod: { type: Boolean, default: true },
      allowSslcommerz: { type: Boolean, default: true },
      allowCoupon: { type: Boolean, default: true },
      allowMultiSelect: { type: Boolean, default: true },
      showEmailField: { type: Boolean, default: false },
      showNotesField: { type: Boolean, default: true },
      whatsappNumber: { type: String, trim: true, default: '' },
      callNumber: { type: String, trim: true, default: '' },
      showStickyMobileBar: { type: Boolean, default: true },
      thankYouMode: {
        type: String,
        enum: ['REDIRECT_ORDER_SUCCESS', 'INLINE_THANK_YOU'],
        default: 'REDIRECT_ORDER_SUCCESS',
      },
      thankYouHeadline: {
        type: String,
        trim: true,
        default: 'Thank You! Your Order Is Confirmed',
      },
      thankYouMessage: {
        type: String,
        trim: true,
        default: 'Our team will verify and dispatch your parcel shortly.',
      },
    },

    socialProof: {
      visitorCounterEnabled: { type: Boolean, default: false },
      visitorMin: { type: Number, min: 1, max: 50000, default: 12 },
      visitorMax: { type: Number, min: 1, max: 50000, default: 48 },
      visitorLabel: {
        type: String,
        trim: true,
        maxlength: 120,
        default: 'জন এখন এই পেজটি দেখছেন',
      },
      orderPopupEnabled: { type: Boolean, default: false },
      orderPopupMode: {
        type: String,
        enum: ['REAL', 'FAKE'],
        default: 'FAKE',
      },
      orderPopupIntervalSec: { type: Number, min: 0, max: 120, default: 10 },
      orderPopupDurationSec: { type: Number, min: 2, max: 30, default: 5 },
      orderPopupTemplate: {
        type: String,
        trim: true,
        maxlength: 160,
        default: '{name}, {district} থেকে এখনই অর্ডার করলেন',
      },
      orderPopupImageUrl: { type: String, trim: true, default: '' },
      fakeNames: { type: [String], default: [] },
      useAll64Districts: { type: Boolean, default: true },
      fakeDistricts: { type: [String], default: [] },
    },

    sections: { type: [sectionConfigSchema], default: [] },

    builderVersion: { type: Number, default: 2 },
    renderMode: {
      type: String,
      enum: ['builder', 'raw_html'],
      default: 'builder',
    },
    rawHtml: {
      type: String,
      default: '',
    },
    htmlRevisions: {
      type: [
        new mongoose.Schema(
          {
            savedAt: { type: Date, default: Date.now },
            savedBy: { type: String, default: 'Admin' },
            label: { type: String, default: 'Auto snapshot' },
            rawHtml: { type: String, default: '' },
          },
          { _id: true }
        ),
      ],
      default: [],
    },
    builderData: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    content: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    style: {
      primaryColor: { type: String, trim: true, default: '' },
      accentColor: { type: String, trim: true, default: '' },
      bgColor: { type: String, trim: true, default: '' },
      surfaceColor: { type: String, trim: true, default: '' },
      textColor: { type: String, trim: true, default: '' },
      fontPairing: {
        type: String,
        enum: ['sans', 'serif', 'bold'],
        default: 'sans',
      },
      buttonRadius: {
        type: String,
        enum: ['rounded', 'pill', 'sharp'],
        default: 'rounded',
      },
    },

    analytics: {
      views: { type: Number, default: 0 },
      ordersCount: { type: Number, default: 0 },
      revenueGenerated: { type: Number, default: 0 },
      bumpAcceptedCount: { type: Number, default: 0 },
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

funnelSchema.index({ status: 1, updatedAt: -1 });

funnelSchema.pre('validate', function () {
  if (this.title && !this.slug) {
    this.slug = `${slugify(this.title, { lower: true, strict: true }) || 'funnel'}-${Date.now().toString(36).slice(-4)}`;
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
  funnelSchema.post(op, async () => {
    await invalidate('funnels:');
  });
});

export const Funnel = mongoose.model('Funnel', funnelSchema);
