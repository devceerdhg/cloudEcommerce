import mongoose from 'mongoose';

const courierConfigSchema = new mongoose.Schema(
  {
    providerId: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['STEADFAST', 'PATHAO', 'REDX', 'MANUAL'],
      default: 'MANUAL',
    },
    enabled: { type: Boolean, default: true },
    isDefault: { type: Boolean, default: false },
    sandbox: { type: Boolean, default: false },
    supportsApi: { type: Boolean, default: false },
    supportsBalance: { type: Boolean, default: false },
    supportsStatusSync: { type: Boolean, default: false },
    trackingUrlTemplate: { type: String, trim: true, default: '' },
    baseChargeDhaka: { type: Number, default: 70, min: 0 },
    baseChargeOutside: { type: Number, default: 120, min: 0 },
    codFeePercent: { type: Number, default: 1, min: 0 },
    credentials: { type: mongoose.Schema.Types.Mixed, default: {} },
    lastBalance: { type: Number, default: null },
    lastBalanceAt: { type: Date, default: null },
  },
  { timestamps: true, minimize: false }
);

export const CourierConfig = mongoose.model('CourierConfig', courierConfigSchema);

export const DEFAULT_COURIER_PROVIDERS = [
  {
    providerId: 'steadfast',
    name: 'Steadfast',
    type: 'STEADFAST',
    enabled: true,
    isDefault: true,
    sandbox: false,
    supportsApi: true,
    supportsBalance: true,
    supportsStatusSync: true,
    trackingUrlTemplate: 'https://steadfast.com.bd/t/{tracking}',
    baseChargeDhaka: 60,
    baseChargeOutside: 110,
    codFeePercent: 1,
    credentials: { apiKey: '', secretKey: '' },
  },
  {
    providerId: 'pathao',
    name: 'Pathao',
    type: 'PATHAO',
    enabled: true,
    isDefault: false,
    sandbox: false,
    supportsApi: true,
    supportsBalance: false,
    supportsStatusSync: true,
    trackingUrlTemplate: 'https://merchant.pathao.com/tracking?consignment_id={tracking}',
    baseChargeDhaka: 70,
    baseChargeOutside: 120,
    codFeePercent: 1,
    credentials: { clientId: '', clientSecret: '', username: '', password: '', storeId: '' },
  },
  {
    providerId: 'redx',
    name: 'RedX',
    type: 'REDX',
    enabled: true,
    isDefault: false,
    sandbox: false,
    supportsApi: true,
    supportsBalance: false,
    supportsStatusSync: true,
    trackingUrlTemplate: 'https://redx.com.bd/track-global-parcel/?trackingId={tracking}',
    baseChargeDhaka: 60,
    baseChargeOutside: 120,
    codFeePercent: 1,
    credentials: { apiToken: '', pickupStoreId: '' },
  },
  {
    providerId: 'sundarban',
    name: 'Sundarban',
    type: 'MANUAL',
    enabled: true,
    isDefault: false,
    sandbox: false,
    supportsApi: false,
    supportsBalance: false,
    supportsStatusSync: false,
    trackingUrlTemplate: '',
    baseChargeDhaka: 80,
    baseChargeOutside: 130,
    codFeePercent: 0,
    credentials: {},
  },
  {
    providerId: 'sa-paribahan',
    name: 'SA Paribahan',
    type: 'MANUAL',
    enabled: true,
    isDefault: false,
    sandbox: false,
    supportsApi: false,
    supportsBalance: false,
    supportsStatusSync: false,
    trackingUrlTemplate: '',
    baseChargeDhaka: 100,
    baseChargeOutside: 150,
    codFeePercent: 0,
    credentials: {},
  },
  {
    providerId: 'ecourier',
    name: 'eCourier',
    type: 'MANUAL',
    enabled: true,
    isDefault: false,
    sandbox: false,
    supportsApi: false,
    supportsBalance: false,
    supportsStatusSync: false,
    trackingUrlTemplate: 'https://ecourier.com.bd/tracking/?tracking_no={tracking}',
    baseChargeDhaka: 70,
    baseChargeOutside: 120,
    codFeePercent: 1,
    credentials: {},
  },
];

export async function ensureDefaultCouriers() {
  const existing = await CourierConfig.find({}).select('providerId').lean();
  const existingIds = new Set(existing.map((c) => c.providerId));
  const missing = DEFAULT_COURIER_PROVIDERS.filter((d) => !existingIds.has(d.providerId));
  if (missing.length > 0) {
    await CourierConfig.insertMany(missing, { ordered: false }).catch(() => {});
  }
}
