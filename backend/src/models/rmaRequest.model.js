import mongoose from 'mongoose';

const rmaItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    variantId: { type: mongoose.Schema.Types.ObjectId, default: null },
    titleSnapshot: { type: String, required: true, trim: true },
    skuSnapshot: { type: String, trim: true, default: '' },
    variantLabel: { type: String, trim: true, default: '' },
    quantity: { type: Number, required: true, min: 1, default: 1 },
    unitPrice: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: false }
);

const rmaTimelineSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    by: { type: String, default: 'System' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const rmaRequestSchema = new mongoose.Schema(
  {
    rmaNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
      index: true,
    },
    orderNumber: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    type: {
      type: String,
      enum: ['RETURN', 'EXCHANGE', 'REFUND_ONLY'],
      default: 'RETURN',
    },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, trim: true, default: '' },
    customerEmail: { type: String, trim: true, default: '' },
    items: { type: [rmaItemSchema], default: [] },
    reason: { type: String, required: true, trim: true },
    customerNotes: { type: String, trim: true, default: '' },
    adminNotes: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'PICKUP_SCHEDULED', 'RECEIVED', 'QC_PASSED', 'COMPLETED', 'REJECTED'],
      default: 'PENDING',
      index: true,
    },
    qcStatus: {
      type: String,
      enum: ['PENDING', 'PASSED', 'FAILED', 'DAMAGED'],
      default: 'PENDING',
    },
    resolution: {
      type: String,
      enum: ['REFUND', 'EXCHANGE', 'STORE_CREDIT', 'REPAIR'],
      default: 'REFUND',
    },
    refundAmount: { type: Number, default: 0, min: 0 },
    refundMethod: {
      type: String,
      enum: ['ORIGINAL', 'BKASH', 'NAGAD', 'BANK', 'STORE_CREDIT'],
      default: 'BKASH',
    },
    exchangeDetails: {
      newVariantLabel: { type: String, trim: true, default: '' },
      courierTracking: { type: String, trim: true, default: '' },
    },
    restocked: { type: Boolean, default: false },
    timeline: { type: [rmaTimelineSchema], default: [] },
  },
  { timestamps: true }
);

rmaRequestSchema.index({ createdAt: -1, status: 1 });

export const RmaRequest = mongoose.model('RmaRequest', rmaRequestSchema);
