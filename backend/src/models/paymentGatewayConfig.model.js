import mongoose from 'mongoose';

/**
 * Encrypted server-side credentials for online payment gateways.
 * Never exposed through public StoreConfig endpoints.
 */
const paymentGatewayConfigSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true, index: true },

    sslcommerz: {
      mode: { type: String, enum: ['SANDBOX', 'LIVE'], default: 'SANDBOX' },
      storeId: { type: String, trim: true, default: '' },
      storePasswdEnc: { type: String, default: '' },
    },

    bkash: {
      mode: { type: String, enum: ['SANDBOX', 'LIVE'], default: 'SANDBOX' },
      appKey: { type: String, trim: true, default: '' },
      appSecretEnc: { type: String, default: '' },
      username: { type: String, trim: true, default: '' },
      passwordEnc: { type: String, default: '' },
    },

    nagad: {
      mode: { type: String, enum: ['SANDBOX', 'LIVE'], default: 'SANDBOX' },
      merchantId: { type: String, trim: true, default: '' },
      publicKeyEnc: { type: String, default: '' },
      privateKeyEnc: { type: String, default: '' },
    },

    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export const PaymentGatewayConfig = mongoose.model('PaymentGatewayConfig', paymentGatewayConfigSchema);
