import mongoose from 'mongoose';

const cmsFormSubmissionSchema = new mongoose.Schema(
  {
    pageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CmsPage',
      default: null,
      index: true,
    },
    pageSlug: {
      type: String,
      trim: true,
      default: '',
    },
    formId: {
      type: String,
      trim: true,
      default: 'default-form',
      index: true,
    },
    formName: {
      type: String,
      trim: true,
      default: 'Contact Form',
    },
    fields: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    customerName: {
      type: String,
      trim: true,
      default: '',
    },
    customerPhone: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    customerEmail: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    status: {
      type: String,
      enum: ['NEW', 'CONTACTED', 'ARCHIVED'],
      default: 'NEW',
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

cmsFormSubmissionSchema.index({ createdAt: -1 });

export const CmsFormSubmission = mongoose.model('CmsFormSubmission', cmsFormSubmissionSchema);
