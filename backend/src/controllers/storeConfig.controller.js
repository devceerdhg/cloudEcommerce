import { StoreConfig } from '../models/storeConfig.model.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const ALLOWED_KEYS = [
  'shippingZones',
  'paymentGateways',
  'deliveryMethods',
  'checkoutConfig',
  'storefrontCms',
  'generalSettings',
  'warehouses',
  'rmaRequests',
  'fraudAlerts',
  'flashSales',
  'automationRules',
  'auditLogs',
];

export const getStoreConfig = asyncHandler(async (_req, res) => {
  const doc = await StoreConfig.findOne({ key: 'default' }).lean();
  const config = {};
  if (doc) {
    for (const k of ALLOWED_KEYS) {
      if (doc[k] !== undefined) {
        config[k] = doc[k];
      }
    }
  }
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
  return res.status(200).json(new ApiResponse(200, { config: {} }, 'Store config reset to default'));
});
