import mongoose from 'mongoose';

const menuChildSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    openInNewTab: { type: Boolean, default: false },
  },
  { _id: false }
);

const menuItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['CUSTOM', 'PAGE', 'POST', 'CATEGORY', 'SHOP'],
      default: 'CUSTOM',
    },
    badge: { type: String, trim: true, default: '' },
    openInNewTab: { type: Boolean, default: false },
    children: { type: [menuChildSchema], default: [] },
  },
  { _id: false }
);

const cmsMenuSchema = new mongoose.Schema(
  {
    location: {
      type: String,
      enum: ['HEADER', 'FOOTER_QUICK', 'FOOTER_POLICY', 'MOBILE'],
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    items: {
      type: [menuItemSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export const CmsMenu = mongoose.model('CmsMenu', cmsMenuSchema);
