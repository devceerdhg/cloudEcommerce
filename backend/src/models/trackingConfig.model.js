import mongoose from 'mongoose';
import { invalidate } from '../utils/memoryCache.js';

const trackingConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'default',
    },
    currency: {
      type: String,
      trim: true,
      uppercase: true,
      default: 'BDT',
    },
    // SMART = fire Purchase on order creation for COD, and on payment validation for SSLCommerz.
    // ON_ORDER_CREATE = fire Purchase immediately on all order creations.
    purchaseTriggerMode: {
      type: String,
      enum: ['SMART', 'ON_ORDER_CREATE'],
      default: 'SMART',
    },
    facebook: {
      enabled: { type: Boolean, default: false },
      pixelId: { type: String, trim: true, default: '' },
      capiEnabled: { type: Boolean, default: false },
      accessToken: { type: String, trim: true, default: '' },
      testEventCode: { type: String, trim: true, default: '' },
      advancedMatching: { type: Boolean, default: true },
    },
    google: {
      ga4Enabled: { type: Boolean, default: false },
      measurementId: { type: String, trim: true, default: '' },
      mpEnabled: { type: Boolean, default: false },
      apiSecret: { type: String, trim: true, default: '' },
      googleAdsEnabled: { type: Boolean, default: false },
      googleAdsId: { type: String, trim: true, default: '' },
      googleAdsPurchaseLabel: { type: String, trim: true, default: '' },
      gtmEnabled: { type: Boolean, default: false },
      gtmContainerId: { type: String, trim: true, default: '' },
    },
    tiktok: {
      enabled: { type: Boolean, default: false },
      pixelId: { type: String, trim: true, default: '' },
      eventsApiEnabled: { type: Boolean, default: false },
      accessToken: { type: String, trim: true, default: '' },
      testEventCode: { type: String, trim: true, default: '' },
    },
    events: {
      pageView: { type: Boolean, default: true },
      viewContent: { type: Boolean, default: true },
      search: { type: Boolean, default: true },
      addToCart: { type: Boolean, default: true },
      addToWishlist: { type: Boolean, default: true },
      initiateCheckout: { type: Boolean, default: true },
      addPaymentInfo: { type: Boolean, default: true },
      purchase: { type: Boolean, default: true },
      viewCampaign: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

[
  'save',
  'updateOne',
  'findOneAndUpdate',
  'deleteOne',
  'findOneAndDelete',
].forEach((op) => {
  trackingConfigSchema.post(op, async () => {
    await invalidate('tracking:');
  });
});

export const TrackingConfig = mongoose.model('TrackingConfig', trackingConfigSchema);
