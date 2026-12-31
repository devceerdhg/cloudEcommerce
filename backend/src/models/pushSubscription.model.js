import mongoose from 'mongoose';

const pushSubscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    endpoint: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    keys: {
      p256dh: { type: String, required: true },
      auth: { type: String, required: true },
    },
    notifyOrders: { type: Boolean, default: true },
    notifyCalls: { type: Boolean, default: true },
    userAgent: { type: String, default: '' },
    deviceLabel: { type: String, default: '' },
    lastUsedAt: { type: Date, default: Date.now },

    // Delivery health tracking (server -> push service)
    lastSuccessAt: { type: Date, default: null },
    lastFailureAt: { type: Date, default: null },
    lastStatusCode: { type: Number, default: 0 },
    lastError: { type: String, default: '' },
    failCount: { type: Number, default: 0 },

    // Device receipt tracking (push service -> device, confirmed by the service worker)
    lastReceivedAt: { type: Date, default: null },
    lastReceivedTag: { type: String, default: '' },
  },
  { timestamps: true }
);

export const PushSubscription = mongoose.model('PushSubscription', pushSubscriptionSchema);
