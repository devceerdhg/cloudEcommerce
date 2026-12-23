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
      enum: ['PAGE_TEMPLATE', 'SECTION_BLOCK'],
      default: 'PAGE_TEMPLATE',
      index: true,
    },
    layoutMode: {
      type: String,
      enum: ['DEFAULT', 'CANVAS'],
      default: 'DEFAULT',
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
