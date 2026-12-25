import mongoose from 'mongoose';
import slugify from 'slugify';
import { invalidate } from '../utils/memoryCache.js';

const attributeTermSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, trim: true, lowercase: true },
    colorHex: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const attributeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Attribute name is required'],
      trim: true,
      maxlength: 80,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    terms: {
      type: [attributeTermSchema],
      default: [],
    },
    isFilterable: {
      type: Boolean,
      default: true,
    },
    showOnProduct: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

attributeSchema.pre('validate', function () {
  if (this.name && !this.slug) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }
  if (Array.isArray(this.terms)) {
    const seen = new Set();
    this.terms = this.terms
      .filter((t) => t && t.label && String(t.label).trim())
      .map((t) => {
        const label = String(t.label).trim();
        let slug = t.slug ? slugify(String(t.slug), { lower: true, strict: true }) : slugify(label, { lower: true, strict: true });
        if (!slug) slug = label.toLowerCase().replace(/\s+/g, '-');
        return {
          label,
          slug,
          colorHex: String(t.colorHex || '').trim(),
        };
      })
      .filter((t) => {
        if (seen.has(t.slug)) return false;
        seen.add(t.slug);
        return true;
      });
  }
});

const CACHE_INVALIDATING_OPS = [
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
CACHE_INVALIDATING_OPS.forEach((op) => {
  attributeSchema.post(op, async () => {
    await invalidate('attr:');
    await invalidate('products:');
  });
});

export const Attribute = mongoose.model('Attribute', attributeSchema);
