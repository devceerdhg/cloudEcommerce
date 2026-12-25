import mongoose from 'mongoose';
import slugify from 'slugify';
import { invalidate } from '../utils/memoryCache.js';

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: false }
);

const variantAttributeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const productVariantSchema = new mongoose.Schema(
  {
    size: { type: String, trim: true, default: '' },
    color: { type: String, trim: true, default: '' },
    colorHex: { type: String, trim: true, default: '' },
    material: { type: String, trim: true, default: '' },
    imageUrl: { type: String, trim: true, default: '' },
    attributes: [variantAttributeSchema],
    sku: { type: String, required: true, trim: true },
    barcode: { type: String, trim: true, default: '' },
    priceOverride: { type: Number, min: 0, default: null },
    costPrice: { type: Number, min: 0, default: null },
    lowStockThreshold: { type: Number, min: 0, default: null },
    reorderPoint: { type: Number, min: 0, default: null },
    stock: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: true }
);

const specificationSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      maxlength: 180,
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
      required: [true, 'Product description is required'],
      trim: true,
    },
    brand: {
      type: String,
      trim: true,
      default: 'Generic',
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
      index: true,
    },
    categories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        index: true,
      },
    ],
    basePrice: {
      type: Number,
      required: [true, 'Base price is required'],
      min: 0,
    },
    discountPrice: {
      type: Number,
      min: 0,
      default: null,
    },
    costPrice: {
      type: Number,
      min: 0,
      default: null,
    },
    productType: {
      type: String,
      enum: ['SIMPLE', 'VARIABLE', 'BUNDLE', 'DIGITAL'],
      default: 'SIMPLE',
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    tags: [{ type: String, trim: true }],
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      trim: true,
    },
    totalStock: {
      type: Number,
      min: 0,
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      min: 0,
      default: 5,
    },
    defaultSupplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      default: null,
    },
    leadTimeDays: {
      type: Number,
      min: 1,
      default: 7,
    },
    reorderPoint: {
      type: Number,
      min: 0,
      default: null,
    },
    reorderQty: {
      type: Number,
      min: 0,
      default: null,
    },
    safetyStockDays: {
      type: Number,
      min: 0,
      default: 5,
    },
    allowBackorder: {
      type: Boolean,
      default: false,
    },
    isPreOrder: {
      type: Boolean,
      default: false,
    },
    preOrderDate: {
      type: String,
      trim: true,
      default: '',
    },
    minOrderQty: {
      type: Number,
      min: 1,
      default: 1,
    },
    maxOrderQty: {
      type: Number,
      min: 1,
      default: null,
    },
    shipping: {
      weightGrams: { type: Number, min: 0, default: null },
      lengthCm: { type: Number, min: 0, default: null },
      widthCm: { type: Number, min: 0, default: null },
      heightCm: { type: Number, min: 0, default: null },
      shippingClass: {
        type: String,
        enum: ['STANDARD', 'HEAVY', 'FREE_SHIPPING'],
        default: 'STANDARD',
      },
    },
    seo: {
      metaTitle: { type: String, trim: true, maxlength: 120, default: '' },
      metaDescription: { type: String, trim: true, maxlength: 320, default: '' },
      metaKeywords: { type: String, trim: true, maxlength: 250, default: '' },
    },
    images: [productImageSchema],
    variationAttributes: [
      {
        name: { type: String, trim: true, required: true },
        values: [{ type: String, trim: true }],
      },
    ],
    variants: [productVariantSchema],
    specifications: [specificationSchema],
    productAttributes: [
      {
        _id: false,
        attribute: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Attribute',
          required: true,
        },
        slug: { type: String, required: true, trim: true, lowercase: true },
        name: { type: String, required: true, trim: true },
        values: [{ type: String, trim: true, lowercase: true }],
      },
    ],
    ratingsAvg: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    soldCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

productSchema.index({ title: 'text', description: 'text', brand: 'text' });
productSchema.index({ basePrice: 1, discountPrice: 1 });
// Compound indexes matching the storefront list queries (filter + sort)
productSchema.index({ isActive: 1, createdAt: -1 });
productSchema.index({ isActive: 1, category: 1, createdAt: -1 });
productSchema.index({ isActive: 1, categories: 1, createdAt: -1 });
productSchema.index({ isActive: 1, soldCount: -1, createdAt: -1 });
productSchema.index({ isActive: 1, ratingsAvg: -1, ratingsCount: -1 });
productSchema.index({ isActive: 1, isFeatured: 1, createdAt: -1 });
productSchema.index({ isActive: 1, brand: 1 });
productSchema.index({ isActive: 1, 'productAttributes.slug': 1, 'productAttributes.values': 1 });

productSchema.pre('validate', function () {
  if (this.title && !this.slug) {
    this.slug = slugify(this.title, { lower: true, strict: true });
  }
  const catList = Array.isArray(this.categories)
    ? this.categories.map((c) => String(c))
    : [];
  if (!this.category && catList.length > 0) {
    this.category = this.categories[0];
  } else if (this.category && !catList.includes(String(this.category))) {
    this.categories = [this.category, ...(this.categories || [])];
  }
});

productSchema.pre('save', function () {
  if (this.variants && this.variants.length > 0) {
    this.totalStock = this.variants.reduce((sum, variant) => sum + (variant.stock || 0), 0);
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
  productSchema.post(op, async () => {
    await invalidate('products:');
    await invalidate('analytics:');
    await invalidate('campaigns:');
  });
});

export const Product = mongoose.model('Product', productSchema);
