import mongoose from 'mongoose';

const financeTransactionSchema = new mongoose.Schema(
  {
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FinanceAccount',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['INCOME', 'EXPENSE', 'TRANSFER_IN', 'TRANSFER_OUT', 'OPENING', 'ADJUSTMENT'],
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    balanceAfter: {
      type: Number,
      required: true,
    },
    date: {
      type: Date,
      default: Date.now,
      index: true,
    },
    category: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    referenceType: {
      type: String,
      trim: true,
      default: '',
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      index: true,
    },
    createdBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, trim: true, default: '' },
    },
  },
  { timestamps: true }
);

financeTransactionSchema.index({ date: -1, createdAt: -1 });

export const FinanceTransaction = mongoose.model('FinanceTransaction', financeTransactionSchema);
