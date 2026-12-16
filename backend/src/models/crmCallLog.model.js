import mongoose from 'mongoose';

const crmCallLogSchema = new mongoose.Schema(
  {
    direction: {
      type: String,
      enum: ['INBOUND', 'OUTBOUND'],
      required: true,
      index: true,
    },
    provider: {
      type: String,
      trim: true,
      default: 'freepbx',
    },
    extension: {
      type: String,
      trim: true,
      default: '',
    },
    phoneNumber: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    customerKey: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    contactName: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['RINGING', 'ANSWERED', 'COMPLETED', 'MISSED', 'REJECTED', 'FAILED'],
      default: 'RINGING',
      index: true,
    },
    durationSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    disposition: {
      type: String,
      enum: ['NONE', 'CONFIRMED', 'NO_ANSWER', 'CALLBACK', 'CANCELLED', 'INQUIRY', 'OTHER'],
      default: 'NONE',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    agentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    agentName: {
      type: String,
      trim: true,
      default: '',
    },
    mode: {
      type: String,
      enum: ['WEBRTC', 'SIMULATED'],
      default: 'WEBRTC',
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    endedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

crmCallLogSchema.index({ createdAt: -1 });

export const CrmCallLog = mongoose.model('CrmCallLog', crmCallLogSchema);
