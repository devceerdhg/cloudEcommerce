import crypto from 'crypto';
import { env } from '../config/env.js';
import { Order } from '../models/order.model.js';
import { Product } from '../models/product.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { User } from '../models/user.model.js';
import { WebStatBucket } from '../models/webStatBucket.model.js';
import { getStoreDomain, verifyHubToken } from './hubLicense.service.js';
import { isS3Enabled, listObjects } from './storage.service.js';
import { ApiError } from '../utils/ApiError.js';

// Single-use SSO nonce replay protection (auto-pruned after 5 minutes)
const usedSsoNonces = new Map();
function consumeSsoNonce(jti) {
  const now = Date.now();
  for (const [k, exp] of usedSsoNonces.entries()) {
    if (exp < now) usedSsoNonces.delete(k);
  }
  const key = String(jti || '').trim();
  if (!key || key.length < 12) return false;
  if (usedSsoNonces.has(key)) return false;
  usedSsoNonces.set(key, now + 5 * 60 * 1000);
  return true;
}

function timingSafeEqualStr(a, b) {
  const ba = Buffer.from(String(a || ''), 'utf8');
  const bb = Buffer.from(String(b || ''), 'utf8');
  return ba.length > 0 && ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function mapToSortedArray(mapLike, limit = 6) {
  const entries = mapLike instanceof Map ? [...mapLike.entries()] : Object.entries(mapLike || {});
  return entries
    .map(([key, count]) => ({ key, count: Number(count) || 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

function rangeStartDate(range = '30d') {
  const r = String(range || '30d').toLowerCase();
  if (r === 'all') return null;
  const msMap = {
    '24h': 24 * 3600 * 1000,
    '7d': 7 * 86_400_000,
    '30d': 30 * 86_400_000,
    '90d': 90 * 86_400_000,
  };
  const ms = msMap[r] || 30 * 86_400_000;
  return new Date(Date.now() - ms);
}

async function getBridgeConfig() {
  const doc = await StoreConfig.findOne({ key: 'default' }).lean();
  const db = doc?.hubLicense && typeof doc.hubLicense === 'object' ? doc.hubLicense : {};
  return {
    licenseKey: String(env.licenseKey || db.licenseKey || '').trim(),
    siteId: String(env.siteId || db.siteId || '').trim(),
    publicKeyPem: String(env.hubPublicKey || db.publicKeyPem || '').trim(),
  };
}

/**
 * Verifies a short-lived single-use Ed25519 SSO token issued by Cloud E Hub
 * and returns the store's active Super Admin user document.
 */
export async function verifyHubSsoAndFindAdmin(token) {
  const cfg = await getBridgeConfig();
  if (!cfg.publicKeyPem) {
    throw new ApiError(403, 'Store is not paired with Cloud E Hub public key.');
  }

  const decoded = verifyHubToken(token, cfg.publicKeyPem, {
    expectedDomain: getStoreDomain(),
    expectedSiteId: cfg.siteId,
  });
  if (!decoded || decoded.purpose !== 'hub_sso') {
    throw new ApiError(401, 'Invalid or tampered Hub SSO token.');
  }
  if (!decoded.exp || Number(decoded.exp) * 1000 < Date.now()) {
    throw new ApiError(401, 'SSO link expired. Please click Admin Login again from Cloud E Hub.');
  }
  if (!consumeSsoNonce(decoded.jti)) {
    throw new ApiError(401, 'SSO link already used. Please click Admin Login again.');
  }

  let adminUser = null;
  if (decoded.actorEmail) {
    adminUser = await User.findOne({
      email: String(decoded.actorEmail).toLowerCase(),
      role: 'ADMIN',
      isActive: true,
    });
  }
  if (!adminUser) {
    adminUser = await User.findOne({ role: 'ADMIN', isActive: { $ne: false } }).sort({ createdAt: 1 });
  }
  if (!adminUser) {
    throw new ApiError(404, 'No active Super Admin account found on this store.');
  }

  return { adminUser, decoded };
}

/**
 * Verifies a Hub -> Store read-only data request signed with Ed25519 + X-License-Key.
 */
export async function verifyHubDataRequest({ licenseKeyHeader, hubToken }) {
  const cfg = await getBridgeConfig();
  if (!cfg.licenseKey || !cfg.publicKeyPem) {
    throw new ApiError(403, 'Store is not connected to Cloud E Hub.');
  }
  if (!timingSafeEqualStr(licenseKeyHeader, cfg.licenseKey)) {
    throw new ApiError(401, 'Invalid license key.');
  }
  const decoded = verifyHubToken(hubToken, cfg.publicKeyPem, {
    expectedDomain: getStoreDomain(),
    expectedSiteId: cfg.siteId,
  });
  if (!decoded || decoded.purpose !== 'hub_data') {
    throw new ApiError(401, 'Invalid Hub data bridge signature.');
  }
  if (!decoded.exp || Number(decoded.exp) * 1000 < Date.now()) {
    throw new ApiError(401, 'Hub data request expired.');
  }
  return decoded;
}

/**
 * Serves read-only live store database insights for Cloud E Hub.
 */
export async function fetchHubStoreData(section, query = {}) {
  const sec = String(section || 'summary').toLowerCase();
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(60, Math.max(1, Number(query.limit) || 20));
  const skip = (page - 1) * limit;
  const search = String(query.search || '').trim().slice(0, 80);

  if (sec === 'summary') {
    const now = new Date();
    const start30d = new Date(now.getTime() - 30 * 86_400_000);
    const start7d = new Date(now.getTime() - 7 * 86_400_000);

    const [
      totalOrders,
      orderStatusAgg,
      salesAgg,
      sales30dAgg,
      totalProducts,
      activeProducts,
      outOfStockProducts,
      totalCustomers,
      guestCustomerPhones,
      visits7dAgg,
      visits30dAgg,
      dailySalesAgg,
      mediaFiles,
    ] = await Promise.all([
      Order.countDocuments(),
      Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'CANCELLED' } } },
        { $group: { _id: null, revenue: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: { createdAt: { $gte: start30d }, orderStatus: { $ne: 'CANCELLED' } } },
        { $group: { _id: null, revenue: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
      ]),
      Product.countDocuments(),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ totalStock: { $lte: 0 } }),
      User.countDocuments({ role: 'CUSTOMER' }),
      Order.distinct('shippingAddress.phone'),
      WebStatBucket.aggregate([
        { $match: { bucket: { $gte: start7d } } },
        { $group: { _id: null, visits: { $sum: '$visits' }, requests: { $sum: '$requests' } } },
      ]),
      WebStatBucket.aggregate([
        { $match: { bucket: { $gte: start30d } } },
        { $group: { _id: null, visits: { $sum: '$visits' }, requests: { $sum: '$requests' } } },
      ]),
      Order.aggregate([
        { $match: { createdAt: { $gte: start7d }, orderStatus: { $ne: 'CANCELLED' } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            orders: { $sum: 1 },
            revenue: { $sum: '$totalAmount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      listObjects().catch(() => []),
    ]);

    const statusCounts = orderStatusAgg.reduce((acc, r) => {
      acc[r._id || 'UNKNOWN'] = r.count;
      return acc;
    }, {});
    const totalMediaBytes = (mediaFiles || []).reduce((s, f) => s + (Number(f.size) || 0), 0);

    return {
      section: 'summary',
      sales: {
        totalRevenue: Math.round(salesAgg[0]?.revenue || 0),
        validOrders: salesAgg[0]?.count || 0,
        last30dRevenue: Math.round(sales30dAgg[0]?.revenue || 0),
        last30dOrders: sales30dAgg[0]?.count || 0,
        avgOrderValue: salesAgg[0]?.count ? Math.round((salesAgg[0]?.revenue || 0) / salesAgg[0].count) : 0,
        daily7d: dailySalesAgg,
      },
      orders: {
        total: totalOrders,
        statusCounts,
      },
      products: {
        total: totalProducts,
        active: activeProducts,
        outOfStock: outOfStockProducts,
      },
      customers: {
        registered: totalCustomers,
        uniqueBuyers: Array.isArray(guestCustomerPhones) ? guestCustomerPhones.filter(Boolean).length : 0,
      },
      media: {
        count: (mediaFiles || []).length,
        totalBytes: totalMediaBytes,
        driver: isS3Enabled() ? 's3' : 'local',
      },
      visitors: {
        visits7d: visits7dAgg[0]?.visits || 0,
        requests7d: visits7dAgg[0]?.requests || 0,
        visits30d: visits30dAgg[0]?.visits || 0,
        requests30d: visits30dAgg[0]?.requests || 0,
      },
    };
  }

  if (sec === 'orders') {
    const filter = {};
    const status = String(query.status || '').trim().toUpperCase();
    const paymentStatus = String(query.paymentStatus || '').trim().toUpperCase();
    const start = rangeStartDate(query.range || 'all');
    if (status) filter.orderStatus = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (start) filter.createdAt = { $gte: start };
    if (search) {
      const rx = { $regex: escapeRegex(search), $options: 'i' };
      filter.$or = [
        { orderNumber: rx },
        { 'shippingAddress.fullName': rx },
        { 'shippingAddress.phone': rx },
        { 'shippingAddress.city': rx },
      ];
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('orderNumber shippingAddress.fullName shippingAddress.phone shippingAddress.city items totalAmount subtotal shippingFee paymentMethod paymentStatus orderStatus createdAt')
        .lean(),
      Order.countDocuments(filter),
    ]);

    return {
      section: 'orders',
      items: orders.map((o) => ({
        _id: o._id,
        orderNumber: o.orderNumber,
        customerName: o.shippingAddress?.fullName || 'Guest',
        phone: o.shippingAddress?.phone || '',
        city: o.shippingAddress?.city || '',
        itemsCount: Array.isArray(o.items) ? o.items.reduce((s, i) => s + (i.quantity || 1), 0) : 0,
        totalAmount: o.totalAmount || 0,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        orderStatus: o.orderStatus,
        createdAt: o.createdAt,
      })),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  if (sec === 'products') {
    const filter = {};
    const status = String(query.status || '').trim().toLowerCase();
    const stock = String(query.stock || '').trim().toLowerCase();
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;
    if (stock === 'out') filter.totalStock = { $lte: 0 };
    if (stock === 'low') filter.totalStock = { $gt: 0, $lte: 5 };
    if (stock === 'in') filter.totalStock = { $gt: 5 };
    if (search) {
      const rx = { $regex: escapeRegex(search), $options: 'i' };
      filter.$or = [{ title: rx }, { sku: rx }, { brand: rx }, { slug: rx }];
    }

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('category', 'name')
        .select('title slug sku brand basePrice discountPrice totalStock soldCount isActive isFeatured images category createdAt')
        .lean(),
      Product.countDocuments(filter),
    ]);

    return {
      section: 'products',
      items: products.map((p) => ({
        _id: p._id,
        title: p.title,
        sku: p.sku,
        brand: p.brand,
        categoryName: p.category?.name || '',
        basePrice: p.basePrice,
        discountPrice: p.discountPrice,
        totalStock: p.totalStock || 0,
        soldCount: p.soldCount || 0,
        isActive: p.isActive !== false,
        isFeatured: Boolean(p.isFeatured),
        image: (p.images?.find((i) => i.isPrimary) || p.images?.[0])?.url || '',
        createdAt: p.createdAt,
      })),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  if (sec === 'customers') {
    const match = {};
    if (search) {
      const rx = { $regex: escapeRegex(search), $options: 'i' };
      match.$or = [{ 'shippingAddress.fullName': rx }, { 'shippingAddress.phone': rx }, { 'shippingAddress.email': rx }];
    }

    const agg = await Order.aggregate([
      ...(Object.keys(match).length ? [{ $match: match }] : []),
      {
        $group: {
          _id: '$shippingAddress.phone',
          name: { $last: '$shippingAddress.fullName' },
          phone: { $last: '$shippingAddress.phone' },
          email: { $last: '$shippingAddress.email' },
          city: { $last: '$shippingAddress.city' },
          ordersCount: { $sum: 1 },
          totalSpent: { $sum: { $cond: [{ $ne: ['$orderStatus', 'CANCELLED'] }, '$totalAmount', 0] } },
          lastOrderAt: { $max: '$createdAt' },
        },
      },
      { $sort: { lastOrderAt: -1 } },
      {
        $facet: {
          items: [{ $skip: skip }, { $limit: limit }],
          meta: [{ $count: 'total' }],
        },
      },
    ]);

    const total = agg[0]?.meta?.[0]?.total || 0;
    return {
      section: 'customers',
      items: agg[0]?.items || [],
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  if (sec === 'media') {
    const allFiles = await listObjects().catch(() => []);
    const lowSearch = search.toLowerCase();
    const filtered = lowSearch
      ? allFiles.filter((f) => String(f.filename || f.name || f.url || '').toLowerCase().includes(lowSearch))
      : allFiles;
    const total = filtered.length;
    const paged = filtered.slice(skip, skip + limit);
    return {
      section: 'media',
      driver: isS3Enabled() ? 's3' : 'local',
      items: paged,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  if (sec === 'visitors') {
    const range = String(query.range || '7d').toLowerCase();
    const start = rangeStartDate(range === 'all' ? '30d' : range) || new Date(Date.now() - 7 * 86_400_000);
    const buckets = await WebStatBucket.find({ bucket: { $gte: start } }).sort({ bucket: 1 }).lean();

    let totalVisits = 0;
    let totalRequests = 0;
    let totalBytes = 0;
    let latencySum = 0;
    let latencyCount = 0;
    let cacheHits = 0;
    let cacheMisses = 0;
    const countries = {};
    const devices = {};
    const browsers = {};
    const paths = {};
    const dailyMap = new Map();

    for (const b of buckets) {
      totalVisits += b.visits || 0;
      totalRequests += b.requests || 0;
      totalBytes += b.bytes || 0;
      latencySum += b.latencySum || 0;
      latencyCount += b.latencyCount || 0;
      cacheHits += b.cacheHits || 0;
      cacheMisses += b.cacheMisses || 0;

      const day = new Date(b.bucket).toISOString().slice(0, 10);
      const prev = dailyMap.get(day) || { date: day, visits: 0, requests: 0 };
      prev.visits += b.visits || 0;
      prev.requests += b.requests || 0;
      dailyMap.set(day, prev);

      for (const [k, v] of Object.entries(b.countries || {})) countries[k] = (countries[k] || 0) + (Number(v) || 0);
      for (const [k, v] of Object.entries(b.devices || {})) devices[k] = (devices[k] || 0) + (Number(v) || 0);
      for (const [k, v] of Object.entries(b.browsers || {})) browsers[k] = (browsers[k] || 0) + (Number(v) || 0);
      for (const [k, v] of Object.entries(b.paths || {})) paths[k] = (paths[k] || 0) + (Number(v) || 0);
    }

    const totalCache = cacheHits + cacheMisses;
    return {
      section: 'visitors',
      range,
      totalVisits,
      totalRequests,
      totalBytes,
      avgLatencyMs: latencyCount ? Math.round(latencySum / latencyCount) : 0,
      cacheHitRate: totalCache ? Math.round((cacheHits / totalCache) * 100) : 0,
      topCountries: mapToSortedArray(countries, 6),
      topDevices: mapToSortedArray(devices, 5),
      topBrowsers: mapToSortedArray(browsers, 5),
      topPaths: mapToSortedArray(paths, 8),
      dailyTrend: [...dailyMap.values()],
    };
  }

  throw new ApiError(400, `Unsupported store data section: "${sec}"`);
}
