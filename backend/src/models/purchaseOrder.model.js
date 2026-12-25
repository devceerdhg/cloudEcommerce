import mongoose from 'mongoose';

const purchaseItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    variantLabel: { type: String, trim: true, default: '' },
    titleSnapshot: { type: String, required: true, trim: true },
    sku: { type: String, trim: true, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    receivedQty: { type: Number, default: 0, min: 0 },
    damagedQty: { type: Number, default: 0, min: 0 },
    unitCost: { type: Number, required: true, min: 0 },
    taxOrDuty: { type: Number, default: 0, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: true }
);

const purchaseReceiptItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    variantId: { type: mongoose.Schema.Types.ObjectId, default: null },
    sku: { type: String, trim: true, default: '' },
    titleSnapshot: { type: String, trim: true, default: '' },
    goodQty: { type: Number, default: 0, min: 0 },
    damagedQty: { type: Number, default: 0, min: 0 },
    unitCost: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const purchaseReceiptSchema = new mongoose.Schema(
  {
    grnNumber: { type: String, required: true, trim: true },
    receivedAt: { type: Date, default: Date.now },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', default: null },
    receivedBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, trim: true, default: '' },
    },
    notes: { type: String, trim: true, default: '' },
    items: { type: [purchaseReceiptItemSchema], default: [] },
  },
  { _id: true }
);

const purchasePaymentSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0.01 },
    date: { type: Date, default: Date.now },
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'FinanceAccount', default: null },
    paymentMethod: { type: String, default: 'BANK' },
    financeExpenseId: { type: mongoose.Schema.Types.ObjectId, ref: 'FinanceExpense', default: null },
    notes: { type: String, trim: true, default: '' },
    paidBy: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const purchaseOrderSchema = new mongoose.Schema(
  {
    purchaseNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      required: true,
      index: true,
    },
    warehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: ['DRAFT', 'ORDERED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED'],
      default: 'RECEIVED',
      index: true,
    },
    costMethod: {
      type: String,
      enum: ['WAC', 'REPLACE_LATEST'],
      default: 'WAC',
    },
    allocateShippingToCost: {
      type: Boolean,
      default: false,
    },
    date: {
      type: Date,
      default: Date.now,
      index: true,
    },
    expectedDeliveryDate: { type: Date, default: null },
    orderedAt: { type: Date, default: null },
    receivedAt: { type: Date, default: null },
    items: {
      type: [purchaseItemSchema],
      validate: [(v) => Array.isArray(v) && v.length > 0, 'At least one purchase item is required'],
    },
    receipts: {
      type: [purchaseReceiptSchema],
      default: [],
    },
    subtotal: { type: Number, required: true, min: 0 },
    shippingOrOtherCost: { type: Number, default: 0, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    dueAmount: { type: Number, default: 0, min: 0 },
    paymentStatus: {
      type: String,
      enum: ['UNPAID', 'PARTIAL', 'PAID'],
      default: 'UNPAID',
      index: true,
    },
    payments: {
      type: [purchasePaymentSchema],
      default: [],
    },
    notes: { type: String, trim: true, default: '' },
    createdBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, trim: true, default: '' },
    },
    approvedBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, trim: true, default: '' },
    },
  },
  { timestamps: true }
);

purchaseOrderSchema.index({ createdAt: -1 });
purchaseOrderSchema.index({ warehouseId: 1, status: 1 });

export const PurchaseOrder = mongoose.model('PurchaseOrder', purchaseOrderSchema);
