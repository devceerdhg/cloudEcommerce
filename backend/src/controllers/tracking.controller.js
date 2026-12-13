import { Order } from '../models/order.model.js';
import { TrackingConfig } from '../models/trackingConfig.model.js';
import { TrackingEventLog } from '../models/trackingEventLog.model.js';
import {
  dispatchConversionEvent,
  getFullTrackingConfig,
  getPublicTrackingConfig,
} from '../services/tracking.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { invalidate } from '../utils/memoryCache.js';

const ALLOWED_EVENTS = new Set([
  'PageView',
  'ViewContent',
  'Search',
  'AddToCart',
  'AddToWishlist',
  'InitiateCheckout',
  'AddPaymentInfo',
  'Purchase',
  'ViewCampaign',
]);

export const getPublicConfig = asyncHandler(async (_req, res) => {
  const config = await getPublicTrackingConfig();
  return res.status(200).json(new ApiResponse(200, { config }, 'Public tracking config fetched'));
});

export const relayBrowserEvent = asyncHandler(async (req, res) => {
  const {
    eventName,
    eventId = '',
    sourceUrl = '',
    custom = {},
    attribution = {},
    userHint = {},
  } = req.body || {};

  if (!eventName || !ALLOWED_EVENTS.has(eventName)) {
    throw new ApiError(400, 'Unsupported or missing tracking eventName');
  }

  // Purchase is dispatched authoritatively by order.controller / payment.controller
  // to prevent client-side spoofing of purchase values.
  if (eventName === 'Purchase') {
    return res.status(202).json(new ApiResponse(202, { skipped: true }, 'Handled by order pipeline'));
  }

  const forwardedIp = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const clientIp = forwardedIp || req.ip || '';
  const userAgent = String(req.headers['user-agent'] || '').slice(0, 400);

  const user = {
    fullName: req.user?.name || userHint?.fullName || '',
    email: req.user?.email || userHint?.email || '',
    phone: req.user?.phone || userHint?.phone || '',
    city: userHint?.city || '',
    externalId: req.user?._id ? String(req.user._id) : '',
    clientIp,
    userAgent,
    fbc: attribution?.fbc || req.cookies?._fbc || '',
    fbp: attribution?.fbp || req.cookies?._fbp || '',
    gclid: attribution?.gclid || '',
    ttclid: attribution?.ttclid || '',
    ttp: attribution?.ttp || req.cookies?._ttp || '',
    gaClientId: attribution?.gaClientId || '',
    referrer: attribution?.referrer || req.headers.referer || '',
  };

  // Fire asynchronously so storefront UI never waits on external ad networks
  dispatchConversionEvent({
    eventName,
    eventId,
    sourceUrl,
    user,
    custom,
    attribution,
  }).catch(() => {});

  return res.status(202).json(new ApiResponse(202, { queued: true }, 'Event queued'));
});

export const getAdminTrackingConfig = asyncHandler(async (_req, res) => {
  const config = await getFullTrackingConfig();
  return res.status(200).json(new ApiResponse(200, { config }, 'Admin tracking config fetched'));
});

export const updateAdminTrackingConfig = asyncHandler(async (req, res) => {
  const { currency, purchaseTriggerMode, facebook, google, tiktok, events } = req.body || {};
  const existing = await getFullTrackingConfig();

  const update = {
    currency: currency ? String(currency).trim().toUpperCase().slice(0, 6) : existing.currency,
    purchaseTriggerMode:
      purchaseTriggerMode === 'ON_ORDER_CREATE' ? 'ON_ORDER_CREATE' : 'SMART',
    facebook: {
      ...existing.facebook,
      ...(facebook && typeof facebook === 'object' ? facebook : {}),
    },
    google: {
      ...existing.google,
      ...(google && typeof google === 'object' ? google : {}),
    },
    tiktok: {
      ...existing.tiktok,
      ...(tiktok && typeof tiktok === 'object' ? tiktok : {}),
    },
    events: {
      ...existing.events,
      ...(events && typeof events === 'object' ? events : {}),
    },
  };

  await TrackingConfig.findOneAndUpdate(
    { key: 'default' },
    { $set: update },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
  await invalidate('tracking:');

  const config = await getFullTrackingConfig();
  return res.status(200).json(new ApiResponse(200, { config }, 'Tracking configuration saved'));
});

export const sendAdminTestEvent = asyncHandler(async (req, res) => {
  const { platform, eventName = 'ViewContent' } = req.body || {};
  const allowedPlatforms = ['FACEBOOK_CAPI', 'GOOGLE_MP', 'TIKTOK_EVENTS_API'];
  if (!allowedPlatforms.includes(platform)) {
    throw new ApiError(400, 'Invalid platform. Expected FACEBOOK_CAPI, GOOGLE_MP, or TIKTOK_EVENTS_API');
  }

  const cfg = await getFullTrackingConfig();
  if (platform === 'FACEBOOK_CAPI' && (!cfg.facebook.pixelId || !cfg.facebook.accessToken)) {
    throw new ApiError(400, 'Save your Facebook Pixel ID and CAPI Access Token first');
  }
  if (platform === 'GOOGLE_MP' && (!cfg.google.measurementId || !cfg.google.apiSecret)) {
    throw new ApiError(400, 'Save your GA4 Measurement ID and API Secret first');
  }
  if (platform === 'TIKTOK_EVENTS_API' && (!cfg.tiktok.pixelId || !cfg.tiktok.accessToken)) {
    throw new ApiError(400, 'Save your TikTok Pixel ID and Events API Access Token first');
  }

  const forwardedIp = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const results = await dispatchConversionEvent({
    eventName: ALLOWED_EVENTS.has(eventName) ? eventName : 'ViewContent',
    eventId: `test_${Date.now()}`,
    sourceUrl: `${req.protocol}://${req.get('host')}/`,
    isTest: true,
    onlyPlatform: platform,
    user: {
      fullName: req.user?.name || 'Test Customer',
      email: req.user?.email || 'test@example.com',
      phone: req.user?.phone || '01700000000',
      city: 'Dhaka',
      externalId: req.user?._id ? String(req.user._id) : 'test_admin',
      clientIp: forwardedIp || req.ip || '103.108.140.1',
      userAgent: String(req.headers['user-agent'] || 'Mozilla/5.0'),
    },
    custom: {
      currency: cfg.currency || 'BDT',
      value: 1490,
      items: [{ id: 'TEST-SKU-01', sku: 'TEST-SKU-01', name: 'Sample Diagnostics Item', price: 1490, quantity: 1 }],
    },
    attribution: {
      utmSource: 'diagnostic_test',
      utmMedium: 'capi_verifier',
      utmCampaign: 'admin_test_event',
    },
  });

  const outcome = results[0];
  return res.status(200).json(
    new ApiResponse(
      200,
      { result: outcome },
      outcome?.status === 'SUCCESS'
        ? `Test event accepted by ${platform}`
        : `Platform returned an error: ${outcome?.responseMessage || 'Failed'}`
    )
  );
});

export const getAdminTrackingAnalytics = asyncHandler(async (req, res) => {
  const days = Math.min(365, Math.max(1, Number(req.query.days) || 30));
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [recentLogs, deliveryStats, sourceAttribution, campaignAttribution] = await Promise.all([
    TrackingEventLog.find().sort({ createdAt: -1 }).limit(50).lean(),
    TrackingEventLog.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { platform: '$platform', status: '$status' },
          count: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: since },
          orderStatus: { $ne: 'CANCELLED' },
        },
      },
      {
        $project: {
          totalAmount: 1,
          source: {
            $cond: [
              { $gt: [{ $strLenCP: { $ifNull: ['$attribution.utmSource', ''] } }, 0] },
              { $toLower: '$attribution.utmSource' },
              {
                $switch: {
                  branches: [
                    {
                      case: { $gt: [{ $strLenCP: { $ifNull: ['$attribution.fbclid', ''] } }, 0] },
                      then: 'facebook',
                    },
                    {
                      case: { $gt: [{ $strLenCP: { $ifNull: ['$attribution.gclid', ''] } }, 0] },
                      then: 'google',
                    },
                    {
                      case: { $gt: [{ $strLenCP: { $ifNull: ['$attribution.ttclid', ''] } }, 0] },
                      then: 'tiktok',
                    },
                  ],
                  default: 'direct / organic',
                },
              },
            ],
          },
        },
      },
      {
        $group: {
          _id: '$source',
          orders: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 12 },
    ]),
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: since },
          orderStatus: { $ne: 'CANCELLED' },
          'attribution.utmCampaign': { $exists: true, $ne: '' },
        },
      },
      {
        $group: {
          _id: {
            campaign: '$attribution.utmCampaign',
            source: '$attribution.utmSource',
            medium: '$attribution.utmMedium',
          },
          orders: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 15 },
    ]),
  ]);

  const platformSummary = {
    FACEBOOK_CAPI: { success: 0, failed: 0 },
    GOOGLE_MP: { success: 0, failed: 0 },
    TIKTOK_EVENTS_API: { success: 0, failed: 0 },
  };
  for (const row of deliveryStats) {
    const p = row._id.platform;
    if (platformSummary[p]) {
      if (row._id.status === 'SUCCESS') platformSummary[p].success += row.count;
      else platformSummary[p].failed += row.count;
    }
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        days,
        platformSummary,
        sourceAttribution: sourceAttribution.map((r) => ({
          source: r._id,
          orders: r.orders,
          revenue: Math.round(r.revenue),
        })),
        campaignAttribution: campaignAttribution.map((r) => ({
          campaign: r._id.campaign,
          source: r._id.source || 'direct',
          medium: r._id.medium || '-',
          orders: r.orders,
          revenue: Math.round(r.revenue),
        })),
        recentLogs,
      },
      'Tracking analytics fetched'
    )
  );
});

export const clearAdminTrackingLogs = asyncHandler(async (_req, res) => {
  await TrackingEventLog.deleteMany({});
  return res.status(200).json(new ApiResponse(200, {}, 'Tracking event logs cleared'));
});
