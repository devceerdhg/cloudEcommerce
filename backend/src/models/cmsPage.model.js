import mongoose from 'mongoose';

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
