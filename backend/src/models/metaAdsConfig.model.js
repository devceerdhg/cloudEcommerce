import mongoose from 'mongoose';

const metaAdsConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'default',
    },
    enabled: {
      type: Boolean,
      default: false,
    },
    adAccountId: {
      type: String,
      trim: true,
      default: '',
    },
    pageId: {
      type: String,
      trim: true,
      default: '',
    },
    pixelId: {
      type: String,
      trim: true,
      default: '',
    },
    accessToken: {
      type: String,
      trim: true,
      default: '',
    },
    apiVersion: {
      type: String,
      trim: true,
      default: 'v27.0',
    },
    accountName: {
      type: String,
      trim: true,
      default: '',
    },
    accountCurrency: {
      type: String,
      trim: true,
      uppercase: true,
      default: 'USD',
    },
    accountStatus: {
      type: String,
      trim: true,
      default: '',
    },
    usdToBdtRate: {
      type: Number,
      min: 1,
      default: 120,
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export const MetaAdsConfig = mongoose.model('MetaAdsConfig', metaAdsConfigSchema);
