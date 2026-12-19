import mongoose from 'mongoose';

const hrSalaryProfileSchema = new mongoose.Schema(
  {
    staffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    designation: {
      type: String,
      trim: true,
      default: 'Staff',
    },
    avatarUrl: { type: String, trim: true, default: '' },
    nidFrontUrl: { type: String, trim: true, default: '' },
    nidBackUrl: { type: String, trim: true, default: '' },
    employeeCode: { type: String, trim: true, default: '' },
    department: { type: String, trim: true, default: 'Operations' },
    employmentType: {
      type: String,
      enum: ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN', 'FREELANCE'],
      default: 'FULL_TIME',
    },
    joiningDate: { type: String, trim: true, default: '' },
    probationEndDate: { type: String, trim: true, default: '' },
    dateOfBirth: { type: String, trim: true, default: '' },
    gender: { type: String, trim: true, default: '' },
    bloodGroup: { type: String, trim: true, default: '' },
    nidNumber: { type: String, trim: true, default: '' },
    presentAddress: { type: String, trim: true, default: '' },
    emergencyContactName: { type: String, trim: true, default: '' },
    emergencyContactPhone: { type: String, trim: true, default: '' },
    emergencyContactRelation: { type: String, trim: true, default: '' },

    // Salary structure
    payFrequency: {
      type: String,
      enum: ['MONTHLY', 'DAILY', 'HOURLY'],
      default: 'MONTHLY',
    },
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
    festivalBonusRate: { type: Number, default: 0, min: 0 }, // % of base salary
    overtimeHourlyRate: {
      type: Number,
      default: 0,
      min: 0,
    },
    perOrderBonus: {
      type: Number,
      default: 0,
      min: 0,
    },
    autoPullOrderCommission: { type: Boolean, default: true },
    taxDeductionMonthly: { type: Number, default: 0, min: 0 },
    absentDeductionPerDay: { type: Number, default: 0, min: 0 }, // 0 = auto (base / 30) when autoDeductAbsent is true
    autoDeductAbsent: { type: Boolean, default: false },
    lateDaysPerDeduction: { type: Number, default: 3, min: 0 }, // e.g. 3 late days = 1 day deduction
    autoDeductLate: { type: Boolean, default: false },

    // Leave Quotas
    casualLeaveQuota: { type: Number, default: 10, min: 0 },
    sickLeaveQuota: { type: Number, default: 14, min: 0 },
    annualLeaveQuota: { type: Number, default: 15, min: 0 },

    // Schedule & shift
    shiftStart: {
      type: String,
      trim: true,
      default: '10:00',
    },
    shiftEnd: {
      type: String,
      trim: true,
      default: '18:00',
    },
    shiftHours: {
      type: Number,
      default: 8,
      min: 1,
      max: 24,
    },
    weeklyOffDay: { type: String, trim: true, default: 'Friday' },

    // Payout details
    preferredPaymentMethod: {
      type: String,
      enum: ['BANK', 'MFS', 'CASH', 'OTHER'],
      default: 'BANK',
    },
    bankName: { type: String, trim: true, default: '' },
    bankAccountNumber: { type: String, trim: true, default: '' },
    mfsProvider: { type: String, trim: true, default: 'bKash' },
    mfsNumber: { type: String, trim: true, default: '' },
    payoutAccountInfo: {
      type: String,
      trim: true,
      default: '',
    },
    hrNotes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

export const HrSalaryProfile = mongoose.model('HrSalaryProfile', hrSalaryProfileSchema);
