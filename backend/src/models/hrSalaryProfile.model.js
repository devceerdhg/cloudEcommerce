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
    shiftStart: {
      type: String,
      trim: true,
      default: '10:00',
    },
    shiftHours: {
      type: Number,
      default: 8,
      min: 1,
      max: 24,
    },
    payoutAccountInfo: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

export const HrSalaryProfile = mongoose.model('HrSalaryProfile', hrSalaryProfileSchema);
