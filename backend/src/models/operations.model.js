import mongoose from 'mongoose';

const billPaymentSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0 },
    method: { type: String, trim: true, default: 'CASH' },
    reference: { type: String, trim: true, default: '' },
    paidAt: { type: Date, default: Date.now },
    note: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const billStatementSchema = new mongoose.Schema(
  {
    billNumber: { type: String, trim: true, default: '', index: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null, index: true },
    purchaseOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', default: null },
    partyName: { type: String, required: true, trim: true, maxlength: 140 },
    partyPhone: { type: String, trim: true, default: '' },
    partyType: {
      type: String,
      enum: ['SUPPLIER', 'VENDOR', 'COURIER', 'UTILITY', 'OTHER'],
      default: 'SUPPLIER',
    },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    totalAmount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    dueDate: { type: Date, default: null },
    status: {
      type: String,
      enum: ['UNPAID', 'PARTIAL', 'PAID', 'OVERDUE'],
      default: 'UNPAID',
      index: true,
    },
    notes: { type: String, trim: true, maxlength: 600, default: '' },
    syncSupplierBalance: { type: Boolean, default: true },
    payments: [billPaymentSchema],
  },
  { timestamps: true }
);

const teamTaskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    priority: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
      default: 'MEDIUM',
      index: true,
    },
    status: {
      type: String,
      enum: ['TODO', 'IN_PROGRESS', 'DONE'],
      default: 'TODO',
      index: true,
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignedName: { type: String, trim: true, default: '' },
    dueDate: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export const BillStatement = mongoose.model('BillStatement', billStatementSchema);
export const TeamTask = mongoose.model('TeamTask', teamTaskSchema);
