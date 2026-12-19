import mongoose from 'mongoose';

const pageRevisionSchema = new mongoose.Schema(
  {
    savedAt: { type: Date, default: Date.now },
    savedBy: { type: String, trim: true, default: 'Admin' },
    layoutMode: {
      type: String,
      enum: ['DEFAULT', 'CANVAS', 'HEADER_ONLY', 'FOOTER_ONLY'],
      default: 'DEFAULT',
    },
    builderData: { type: mongoose.Schema.Types.Mixed, default: null },
    rawHtml: { type: String, default: '' },
    label: { type: String, default: 'Auto snapshot' },
  },
  { _id: true }
);

const cmsPageSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Page title is required'],
      trim: true,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    excerpt: {
      type: String,
      trim: true,
      default: '',
    },
    content: {
      type: String,
      default: '',
    },
    featuredImage: {
      type: String,
      trim: true,
      default: '',
    },
    template: {
      type: String,
      enum: ['DEFAULT', 'FULL_WIDTH', 'POLICY'],
      default: 'DEFAULT',
    },
    layoutMode: {
      type: String,
      enum: ['DEFAULT', 'CANVAS', 'HEADER_ONLY', 'FOOTER_ONLY'],
      default: 'DEFAULT',
      index: true,
    },
    hideAnnouncementBar: {
      type: Boolean,
      default: false,
    },
    transparentHeader: {
      type: Boolean,
      default: false,
    },
    isHomepage: {
      type: Boolean,
      default: false,
      index: true,
    },
    builderVersion: {
      type: Number,
      default: 2,
    },
    renderMode: {
      type: String,
      enum: ['builder', 'raw_html'],
      default: 'builder',
    },
    rawHtml: {
      type: String,
      default: '',
    },
    builderData: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    revisions: {
      type: [pageRevisionSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ['DRAFT', 'PUBLISHED'],
      default: 'DRAFT',
      index: true,
    },
    seoTitle: {
      type: String,
      trim: true,
      default: '',
    },
    seoDescription: {
      type: String,
      trim: true,
      default: '',
    },
    authorName: {
      type: String,
      trim: true,
      default: 'Admin',
    },
    publishedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export const CmsPage = mongoose.model('CmsPage', cmsPageSchema);
