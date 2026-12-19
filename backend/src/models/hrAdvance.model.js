import mongoose from 'mongoose';

const recoveryEntrySchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0 },
    method: { type: String, trim: true, default: 'PAYROLL' }, // 'PAYROLL' | 'CASH' | 'BANK' | 'MFS'
    monthKey: { type: String, trim: true, default: '' },
    payrollId: { type: mongoose.Schema.Types.ObjectId, ref: 'HrPayroll', default: null },
    note: { type: String, trim: true, default: '' },
    recordedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const hrAdvanceSchema = new mongoose.Schema(
  {
    staffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: { type: Number, required: true, min: 1 },
    recoveredAmount: { type: Number, default: 0, min: 0 },
    remainingAmount: { type: Number, required: true, min: 0 },
    monthlyInstallment: { type: Number, default: 0, min: 0 }, // 0 = deduct full remaining or manual
    autoDeduct: { type: Boolean, default: true },
    reason: { type: String, trim: true, default: 'Salary Advance' },
    status: {
      type: String,
      enum: ['OPEN', 'PARTIAL', 'RECOVERED'],
      default: 'OPEN',
      index: true,
    },
    givenAt: { type: Date, default: Date.now },
    paymentMethod: {
      type: String,
      enum: ['CASH', 'BANK', 'MFS', 'OTHER'],
      default: 'CASH',
    },
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FinanceAccount',
      default: null,
    },
    financeExpenseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FinanceExpense',
      default: null,
    },
    recoveries: [recoveryEntrySchema],
    notes: { type: String, trim: true, default: '' },
    createdBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, trim: true, default: '' },
    },
  },
  { timestamps: true }
);

export const HrAdvance = mongoose.model('HrAdvance', hrAdvanceSchema);
