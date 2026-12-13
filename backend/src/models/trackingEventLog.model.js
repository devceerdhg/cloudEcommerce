import mongoose from 'mongoose';

const trackingEventLogSchema = new mongoose.Schema(
  {
    platform: {
      type: String,
      enum: ['FACEBOOK_CAPI', 'GOOGLE_MP', 'TIKTOK_EVENTS_API'],
      required: true,
      index: true,
    },
    eventName: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    eventId: {
      type: String,
      trim: true,
      default: '',
    },
    orderNumber: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['SUCCESS', 'FAILED'],
      required: true,
      index: true,
    },
    httpStatus: {
      type: Number,
      default: 0,
    },
    isTest: {
      type: Boolean,
      default: false,
    },
    utmSource: {
      type: String,
      trim: true,
      default: '',
    },
    utmCampaign: {
      type: String,
      trim: true,
      default: '',
    },
    value: {
      type: Number,
      default: 0,
    },
    currency: {
      type: String,
      default: 'BDT',
    },
    responseMessage: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { timestamps: true }
);

// Auto-expire event logs after 30 days so the collection stays compact and fast
trackingEventLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });
trackingEventLogSchema.index({ createdAt: -1, platform: 1 });

export const TrackingEventLog = mongoose.model('TrackingEventLog', trackingEventLogSchema);
