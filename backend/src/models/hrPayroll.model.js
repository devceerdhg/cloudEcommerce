import mongoose from 'mongoose';

const hrPayrollSchema = new mongoose.Schema(
  {
    staffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    monthKey: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    designation: {
      type: String,
      trim: true,
      default: 'Staff',
    },
    department: { type: String, trim: true, default: '' },
    payFrequency: { type: String, trim: true, default: 'MONTHLY' },
    baseSalary: {
      type: Number,
      default: 0,
      min: 0,
    },
    allowances: {
      type: Number,
      default: 0,
      min: 0,
    },
    houseRentAllowance: { type: Number, default: 0, min: 0 },
    medicalAllowance: { type: Number, default: 0, min: 0 },
    transportAllowance: { type: Number, default: 0, min: 0 },
    foodAllowance: { type: Number, default: 0, min: 0 },
    festivalBonus: { type: Number, default: 0, min: 0 },
    overtimePay: {
      type: Number,
      default: 0,
      min: 0,
    },
    commissionBonus: {
      type: Number,
      default: 0,
      min: 0,
    },
    absentDeduction: { type: Number, default: 0, min: 0 },
    lateDeduction: { type: Number, default: 0, min: 0 },
    taxDeduction: { type: Number, default: 0, min: 0 },
    deductions: {
      type: Number,
      default: 0,
      min: 0,
    },
    advanceAdjusted: {
      type: Number,
      default: 0,
      min: 0,
    },
    netPayable: {
      type: Number,
      default: 0,
    },
    presentDays: {
      type: Number,
      default: 0,
    },
    halfDays: {
      type: Number,
      default: 0,
    },
    lateDays: {
      type: Number,
      default: 0,
    },
    leaveDays: {
      type: Number,
      default: 0,
    },
    absentDays: {
      type: Number,
      default: 0,
    },
    overtimeHours: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['DRAFT', 'APPROVED', 'PAID'],
      default: 'DRAFT',
      index: true,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FinanceAccount',
      default: null,
    },
    paymentMethod: {
      type: String,
      enum: ['CASH', 'BANK', 'MFS', 'OTHER'],
      default: 'BANK',
    },
    financeExpenseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FinanceExpense',
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, trim: true, default: '' },
    },
  },
  { timestamps: true }
);

hrPayrollSchema.index({ staffId: 1, monthKey: 1 }, { unique: true });

export const HrPayroll = mongoose.model('HrPayroll', hrPayrollSchema);
