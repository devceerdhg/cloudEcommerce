import mongoose from 'mongoose';

const warehouseStockSchema = new mongoose.Schema(
  {
    warehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      required: true,
      index: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      index: true,
    },
    sku: { type: String, trim: true, default: '', index: true },
    variantLabel: { type: String, trim: true, default: '' },
    onHand: { type: Number, default: 0, min: 0 },
    reserved: { type: Number, default: 0, min: 0 },
    incoming: { type: Number, default: 0, min: 0 },
    damaged: { type: Number, default: 0, min: 0 },
    binLocation: { type: String, trim: true, default: '' },
    reorderPoint: { type: Number, default: null, min: 0 },
    safetyStock: { type: Number, default: null, min: 0 },
    targetStockLevel: { type: Number, default: null, min: 0 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

warehouseStockSchema.index(
  { warehouseId: 1, productId: 1, variantId: 1 },
  { unique: true }
);

warehouseStockSchema.virtual('available').get(function () {
  return Math.max(0, Number(this.onHand || 0) - Number(this.reserved || 0));
});

export const WarehouseStock = mongoose.model('WarehouseStock', warehouseStockSchema);
