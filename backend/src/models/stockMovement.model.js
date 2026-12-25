import mongoose from 'mongoose';

export const MOVEMENT_TYPES = [
  'INITIAL_SEED',
  'PO_RECEIVE',
  'ORDER_RESERVE',
  'ORDER_DEDUCT',
  'ORDER_CANCEL_RESTORE',
  'RMA_RETURN_GOOD',
  'RMA_RETURN_DAMAGED',
  'MANUAL_ADJUST',
  'DAMAGE_WRITEOFF',
  'STOCKTAKE_RECONCILE',
  'TRANSFER_OUT',
  'TRANSFER_IN',
];

const stockMovementSchema = new mongoose.Schema(
  {
    movementNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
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
    },
    titleSnapshot: { type: String, trim: true, default: '' },
    variantLabel: { type: String, trim: true, default: '' },
    sku: { type: String, trim: true, default: '', index: true },
    bucket: {
      type: String,
      enum: ['onHand', 'reserved', 'incoming', 'damaged'],
      default: 'onHand',
    },
    type: {
      type: String,
      enum: MOVEMENT_TYPES,
      required: true,
      index: true,
    },
    quantityDelta: { type: Number, required: true },
    beforeQty: { type: Number, required: true },
    afterQty: { type: Number, required: true },
    unitCost: { type: Number, default: null },
    referenceType: {
      type: String,
      enum: ['ORDER', 'PO', 'TRANSFER', 'RMA', 'STOCKTAKE', 'MANUAL', 'SYSTEM'],
      default: 'MANUAL',
    },
    referenceId: { type: String, trim: true, default: '' },
    referenceCode: { type: String, trim: true, default: '' },
    reason: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
    performedBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, trim: true, default: 'System' },
      role: { type: String, trim: true, default: '' },
    },
  },
  { timestamps: true }
);

stockMovementSchema.index({ createdAt: -1 });
stockMovementSchema.index({ warehouseId: 1, createdAt: -1 });
stockMovementSchema.index({ productId: 1, createdAt: -1 });

export const StockMovement = mongoose.model('StockMovement', stockMovementSchema);
