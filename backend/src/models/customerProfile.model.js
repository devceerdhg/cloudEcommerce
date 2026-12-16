import mongoose from 'mongoose';

const crmNoteSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    outcome: {
      type: String,
      enum: ['NOTE', 'CALL_CONFIRMED', 'NO_ANSWER', 'CALLBACK', 'WHATSAPP', 'MESSENGER'],
      default: 'NOTE',
    },
    nextFollowUpAt: { type: Date, default: null },
    authorName: { type: String, trim: true, default: 'Staff' },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

const customerProfileSchema = new mongoose.Schema(
  {
    customerKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    phone: { type: String, trim: true, default: '', index: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    tags: [{ type: String, trim: true }],
    riskLevel: {
      type: String,
      enum: ['NORMAL', 'WATCH', 'HIGH_RISK', 'BLOCKED'],
      default: 'NORMAL',
      index: true,
    },
    codRestricted: { type: Boolean, default: false },
    messengerPsid: { type: String, trim: true, default: '', index: true },
    whatsappWaId: { type: String, trim: true, default: '', index: true },
    notes: [crmNoteSchema],
  },
  { timestamps: true }
);

export const CustomerProfile = mongoose.model('CustomerProfile', customerProfileSchema);
