import mongoose from 'mongoose';

const financeExpenseSchema = new mongoose.Schema(
  {
    entryType: {
      type: String,
      enum: ['EXPENSE', 'INCOME'],
      default: 'EXPENSE',
      index: true,
    },
    accountingNature: {
      type: String,
      enum: [
        'OPERATING_EXPENSE',
        'OPERATING_INCOME',
        'INVENTORY_PURCHASE',
        'PAYABLE_SETTLEMENT',
        'SETTLEMENT_COLLECTION',
        'EQUITY_CAPITAL',
        'OWNER_DRAWING',
        'LOAN_OR_ADVANCE',
        'REFUND_PAYOUT',
        'OTHER_NON_PNL',
      ],
      default: null,
      index: true,
    },
    sourceModule: {
      type: String,
      trim: true,
      default: 'MANUAL',
    },
    referenceId: {
      type: String,
      trim: true,
      default: '',
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: 140,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      index: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    date: {
      type: Date,
      default: Date.now,
      index: true,
    },
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FinanceAccount',
      required: [true, 'Account is required'],
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ['CASH', 'BANK', 'MFS', 'CARD', 'OTHER'],
      default: 'CASH',
    },
    vendorOrParty: {
      type: String,
      trim: true,
      default: '',
    },
    referenceNo: {
      type: String,
      trim: true,
      default: '',
    },
    receiptUrl: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'APPROVED',
      index: true,
    },
    isRecurring: {
      type: Boolean,
      default: false,
    },
    recurringInterval: {
      type: String,
      enum: ['NONE', 'WEEKLY', 'MONTHLY'],
      default: 'NONE',
    },
    createdBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, trim: true, default: '' },
    },
    approvedBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, trim: true, default: '' },
    },
    approvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

financeExpenseSchema.index({ date: -1, entryType: 1 });

export const FinanceExpense = mongoose.model('FinanceExpense', financeExpenseSchema);
