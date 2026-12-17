import mongoose from 'mongoose';

const hrAttendanceSchema = new mongoose.Schema(
  {
    staffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    dateKey: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['PRESENT', 'LATE', 'HALF_DAY', 'ABSENT', 'LEAVE'],
      default: 'PRESENT',
      index: true,
    },
    shiftName: {
      type: String,
      trim: true,
      default: 'Regular (10:00-19:00)',
    },
    checkInAt: {
      type: Date,
      default: null,
    },
    checkOutAt: {
      type: Date,
      default: null,
    },
    workedMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    overtimeMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    markedBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, trim: true, default: '' },
    },
  },
  { timestamps: true }
);

hrAttendanceSchema.index({ staffId: 1, dateKey: 1 }, { unique: true });

export const HrAttendance = mongoose.model('HrAttendance', hrAttendanceSchema);
