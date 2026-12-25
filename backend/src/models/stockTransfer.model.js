import mongoose from 'mongoose';

const transferItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    variantId: { type: mongoose.Schema.Types.ObjectId, default: null },
    titleSnapshot: { type: String, trim: true, default: '' },
    variantLabel: { type: String, trim: true, default: '' },
    sku: { type: String, trim: true, default: '' },
    requestedQty: { type: Number, required: true, min: 1 },
    dispatchedQty: { type: Number, default: 0, min: 0 },
    receivedQty: { type: Number, default: 0, min: 0 },
    damagedQty: { type: Number, default: 0, min: 0 },
  },
  { _id: true }
);

const stockTransferSchema = new mongoose.Schema(
  {
    transferNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    fromWarehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      required: true,
      index: true,
    },
    toWarehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['DRAFT', 'IN_TRANSIT', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED'],
      default: 'DRAFT',
      index: true,
    },
    items: {
      type: [transferItemSchema],
      validate: [(v) => Array.isArray(v) && v.length > 0, 'At least one transfer item is required'],
    },
    courierOrDriver: { type: String, trim: true, default: '' },
    trackingRef: { type: String, trim: true, default: '' },
    shippingCost: { type: Number, default: 0, min: 0 },
    notes: { type: String, trim: true, default: '' },
    dispatchedAt: { type: Date, default: null },
    receivedAt: { type: Date, default: null },
    createdBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, trim: true, default: '' },
    },
    receivedBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, trim: true, default: '' },
    },
  },
  { timestamps: true }
);

stockTransferSchema.index({ createdAt: -1 });

export const StockTransfer = mongoose.model('StockTransfer', stockTransferSchema);
