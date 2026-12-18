import mongoose from 'mongoose';

const cmsThemeTemplateSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Template name is required'],
      trim: true,
      maxlength: 140,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
      index: true,
    },
    type: {
      type: String,
      enum: [
        'PAGE_TEMPLATE',
        'SECTION_BLOCK',
        'HEADER',
        'FOOTER',
        'SINGLE_PRODUCT',
        'PRODUCT_ARCHIVE',
        'CART_PAGE',
        'CHECKOUT_PAGE',
        'NOT_FOUND_404',
        'POPUP',
      ],
      default: 'PAGE_TEMPLATE',
      index: true,
    },
    layoutMode: {
      type: String,
      enum: ['DEFAULT', 'CANVAS', 'HEADER_ONLY', 'FOOTER_ONLY'],
      default: 'DEFAULT',
    },
    displayConditions: {
      include: { type: [String], default: [] },
      exclude: { type: [String], default: [] },
    },
    popupConfig: {
      trigger: {
        type: String,
        enum: ['ON_LOAD', 'EXIT_INTENT', 'SCROLL_PCT', 'CLICK'],
        default: 'ON_LOAD',
      },
      delaySec: { type: Number, default: 5, min: 0 },
      scrollPct: { type: Number, default: 50, min: 0, max: 100 },
      frequencyHours: { type: Number, default: 24, min: 0 },
    },
    thumbnailUrl: {
      type: String,
      trim: true,
      default: '',
    },
    isSystemPreset: {
      type: Boolean,
      default: false,
      index: true,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'DRAFT'],
      default: 'ACTIVE',
      index: true,
    },
    builderData: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    createdBy: {
      type: String,
      trim: true,
      default: 'System',
    },
  },
  { timestamps: true }
);

cmsThemeTemplateSchema.index({ type: 1, category: 1 });

export const CmsThemeTemplate = mongoose.model('CmsThemeTemplate', cmsThemeTemplateSchema);
