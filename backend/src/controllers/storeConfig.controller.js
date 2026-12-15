import { StoreConfig } from '../models/storeConfig.model.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cached, invalidate } from '../utils/memoryCache.js';

const ALLOWED_KEYS = [
  'shippingZones',
  'paymentGateways',
  'deliveryMethods',
  'checkoutConfig',
  'storefrontCms',
  'siteThemeConfig',
  'invoiceConfig',
  'generalSettings',
  'warehouses',
  'rmaRequests',
  'fraudAlerts',
  'flashSales',
  'automationRules',
  'auditLogs',
];

export const getStoreConfig = asyncHandler(async (_req, res) => {
  const config = await cached('config:default', 30 * 1000, async () => {
    const doc = await StoreConfig.findOne({ key: 'default' }).lean();
    const result = {};
    if (doc) {
      for (const k of ALLOWED_KEYS) {
        if (doc[k] !== undefined) {
          result[k] = doc[k];
        }
      }
    }
    return result;
  });
  return res.status(200).json(new ApiResponse(200, { config }, 'Store config fetched'));
});

export const updateStoreConfig = asyncHandler(async (req, res) => {
  const patch = {};
  for (const k of ALLOWED_KEYS) {
    if (req.body[k] !== undefined) {
      patch[k] = req.body[k];
    }
  }

  const doc = await StoreConfig.findOneAndUpdate(
    { key: 'default' },
    { $set: patch },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).lean();
  invalidate('config:');
  const config = {};
  for (const k of ALLOWED_KEYS) {
    if (doc[k] !== undefined) {
      config[k] = doc[k];
    }
  }

  return res.status(200).json(new ApiResponse(200, { config }, 'Store config saved'));
});

export const resetStoreConfig = asyncHandler(async (_req, res) => {
  await StoreConfig.deleteOne({ key: 'default' });
  invalidate('config:');
  return res.status(200).json(new ApiResponse(200, { config: {} }, 'Store config reset to default'));
});
