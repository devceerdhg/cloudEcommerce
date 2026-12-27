import crypto from 'crypto';
import { env } from '../config/env.js';
import { getRedis } from '../config/redis.js';
import { Order } from '../models/order.model.js';
import { Product } from '../models/product.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { User } from '../models/user.model.js';
import { WebStatBucket } from '../models/webStatBucket.model.js';
import { getStoreDomain, verifyHubToken } from './hubLicense.service.js';
import { isS3Enabled, listObjects } from './storage.service.js';
import { ApiError } from '../utils/ApiError.js';

// Single-use SSO nonce replay protection (atomic across PM2 cluster workers via Redis when available + memory map)
const usedSsoNonces = new Map();
async function consumeSsoNonce(jti) {
  const now = Date.now();
  for (const [k, exp] of usedSsoNonces.entries()) {
    if (exp < now) usedSsoNonces.delete(k);
  }
  const key = String(jti || '').trim();
  if (!key || key.length < 12) return false;
  if (usedSsoNonces.has(key)) return false;

  const redis = getRedis();
  if (redis) {
    try {
      const ok = await redis.set(`ces:sso:jti:${key}`, '1', 'EX', 300, 'NX');
      if (!ok) return false;
    } catch {
      // fall back to in-memory map if Redis is transiently unreachable
    }
  }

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
  if (!(await consumeSsoNonce(decoded.jti))) {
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

const DHAKA_TZ = 'Asia/Dhaka';
const DHAKA_OFFSET_MS = 6 * 3600 * 1000;

function toDhakaDateKey(dateInput = new Date()) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return new Date(d.getTime() + DHAKA_OFFSET_MS).toISOString().slice(0, 10);
}

function dhakaStartOfDayUtc(dateKey) {
  return new Date(`${dateKey}T00:00:00.000+06:00`);
}

function dhakaEndOfDayUtc(dateKey) {
  return new Date(`${dateKey}T23:59:59.999+06:00`);
}

function parseFilterWindow(query = {}) {
  const now = new Date();
  const todayKey = toDhakaDateKey(now);
  const rawFrom = String(query.from || '').trim().slice(0, 10);
  const rawTo = String(query.to || '').trim().slice(0, 10);

  if (rawFrom || rawTo) {
    const start = /^\d{4}-\d{2}-\d{2}$/.test(rawFrom) ? dhakaStartOfDayUtc(rawFrom) : null;
    const end = /^\d{4}-\d{2}-\d{2}$/.test(rawTo) ? dhakaEndOfDayUtc(rawTo) : now;
    if (start && !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end >= start) {
      const span = Math.max(86_400_000, end.getTime() - start.getTime());
      return {
        start,
        end,
        prevStart: new Date(start.getTime() - span),
        prevEnd: new Date(start.getTime() - 1),
        label: 'custom',
      };
    }
  }

  const r = String(query.range || '30d').toLowerCase();
  if (r === 'all') {
    return { start: null, end: now, prevStart: null, prevEnd: null, label: 'all' };
  }
  if (r === 'today') {
    const s = dhakaStartOfDayUtc(todayKey);
    const e = dhakaEndOfDayUtc(todayKey);
    const ps = new Date(s.getTime() - 86_400_000);
    return { start: s, end: e, prevStart: ps, prevEnd: new Date(s.getTime() - 1), label: 'today' };
  }
  if (r === 'yesterday') {
    const yKey = toDhakaDateKey(new Date(now.getTime() - 86_400_000));
    const s = dhakaStartOfDayUtc(yKey);
    const e = dhakaEndOfDayUtc(yKey);
    const ps = new Date(s.getTime() - 86_400_000);
    return { start: s, end: e, prevStart: ps, prevEnd: new Date(s.getTime() - 1), label: 'yesterday' };
  }

  const days = r === '7d' ? 7 : r === '90d' ? 90 : r === '24h' ? 1 : 30;
  const span = days * 86_400_000;
  const start =
    days === 1
      ? new Date(now.getTime() - span)
      : dhakaStartOfDayUtc(toDhakaDateKey(new Date(now.getTime() - (days - 1) * 86_400_000)));
  return {
    start,
    end: now,
    prevStart: new Date(start.getTime() - span),
    prevEnd: new Date(start.getTime() - 1),
    label: r,
  };
}

function pctChange(curr = 0, prev = 0) {
  if (!prev) return curr > 0 ? 100 : 0;
  return Math.round(((curr - prev) / prev) * 100);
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
    const win = parseFilterWindow(query);
    const statusFilter = String(query.status || '').trim().toUpperCase();
    const orderMatch = {};
    if (win.start) orderMatch.createdAt = { $gte: win.start, $lte: win.end };
    if (statusFilter) orderMatch.orderStatus = statusFilter;

    const validOrderMatch = statusFilter
      ? { ...orderMatch }
      : { ...orderMatch, orderStatus: { $ne: 'CANCELLED' } };

    const prevMatch = win.prevStart
      ? {
          createdAt: { $gte: win.prevStart, $lte: win.prevEnd },
          ...(statusFilter ? { orderStatus: statusFilter } : { orderStatus: { $ne: 'CANCELLED' } }),
        }
      : null;

    const visitMatch = win.start ? { bucket: { $gte: win.start, $lte: win.end } } : {};
    const newUsersMatch = win.start ? { role: 'CUSTOMER', createdAt: { $gte: win.start, $lte: win.end } } : { role: 'CUSTOMER' };

    const [
      totalOrders,
      orderStatusAgg,
      salesAgg,
      prevSalesAgg,
      paymentMethodAgg,
      paymentStatusAgg,
      topProductsAgg,
      topCitiesAgg,
      repeatAgg,
      totalProducts,
      activeProducts,
      lowStockProducts,
      outOfStockProducts,
      totalCustomers,
      newCustomersInPeriod,
      visitsAgg,
      dailySalesAgg,
      mediaFiles,
    ] = await Promise.all([
      Order.countDocuments(orderMatch),
      Order.aggregate([
        ...(Object.keys(orderMatch).length ? [{ $match: orderMatch }] : []),
        { $group: { _id: '$orderStatus', count: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      ]),
      Order.aggregate([
        ...(Object.keys(validOrderMatch).length ? [{ $match: validOrderMatch }] : []),
        {
          $group: {
            _id: null,
            revenue: { $sum: '$totalAmount' },
            subtotal: { $sum: '$subtotal' },
            shipping: { $sum: '$shippingFee' },
            discount: { $sum: { $ifNull: ['$discountAmount', 0] } },
            count: { $sum: 1 },
            units: { $sum: { $sum: '$items.quantity' } },
          },
        },
      ]),
      prevMatch
        ? Order.aggregate([
            { $match: prevMatch },
            { $group: { _id: null, revenue: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
          ])
        : Promise.resolve([]),
      Order.aggregate([
        ...(Object.keys(validOrderMatch).length ? [{ $match: validOrderMatch }] : []),
        { $group: { _id: '$paymentMethod', count: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
        { $sort: { revenue: -1 } },
      ]),
      Order.aggregate([
        ...(Object.keys(validOrderMatch).length ? [{ $match: validOrderMatch }] : []),
        { $group: { _id: '$paymentStatus', count: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      ]),
      Order.aggregate([
        ...(Object.keys(validOrderMatch).length ? [{ $match: validOrderMatch }] : []),
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.titleSnapshot',
            qty: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.lineTotal' },
            image: { $first: '$items.imageSnapshot' },
          },
        },
        { $sort: { revenue: -1 } },
        { $limit: 5 },
      ]),
      Order.aggregate([
        ...(Object.keys(validOrderMatch).length ? [{ $match: validOrderMatch }] : []),
        {
          $group: {
            _id: { $cond: [{ $gt: [{ $strLenCP: { $ifNull: ['$shippingAddress.city', ''] } }, 0] }, '$shippingAddress.city', 'Unspecified'] },
            orders: { $sum: 1 },
            revenue: { $sum: '$totalAmount' },
          },
        },
        { $sort: { orders: -1 } },
        { $limit: 5 },
      ]),
      Order.aggregate([
        ...(Object.keys(validOrderMatch).length ? [{ $match: validOrderMatch }] : []),
        { $group: { _id: '$shippingAddress.phone', cnt: { $sum: 1 } } },
        {
          $group: {
            _id: null,
            uniqueBuyers: { $sum: 1 },
            repeatBuyers: { $sum: { $cond: [{ $gt: ['$cnt', 1] }, 1, 0] } },
          },
        },
      ]),
      Product.countDocuments(),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ totalStock: { $gt: 0, $lte: 5 } }),
      Product.countDocuments({ totalStock: { $lte: 0 } }),
      User.countDocuments({ role: 'CUSTOMER' }),
      User.countDocuments(newUsersMatch),
      WebStatBucket.aggregate([
        ...(Object.keys(visitMatch).length ? [{ $match: visitMatch }] : []),
        {
          $group: {
            _id: null,
            visits: { $sum: '$visits' },
            requests: { $sum: '$requests' },
            bytes: { $sum: '$bytes' },
            latencySum: { $sum: '$latencySum' },
            latencyCount: { $sum: '$latencyCount' },
          },
        },
      ]),
      Order.aggregate([
        ...(Object.keys(validOrderMatch).length ? [{ $match: validOrderMatch }] : []),
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: DHAKA_TZ } },
            orders: { $sum: 1 },
            revenue: { $sum: '$totalAmount' },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 60 },
      ]),
      listObjects().catch(() => []),
    ]);

    const statusCounts = orderStatusAgg.reduce((acc, r) => {
      acc[r._id || 'UNKNOWN'] = r.count;
      return acc;
    }, {});
    const totalRevenue = Math.round(salesAgg[0]?.revenue || 0);
    const validOrders = salesAgg[0]?.count || 0;
    const prevRevenue = Math.round(prevSalesAgg[0]?.revenue || 0);
    const prevOrders = prevSalesAgg[0]?.count || 0;
    const cancelledCount = statusCounts.CANCELLED || 0;
    const cancelRate = totalOrders > 0 ? Math.round((cancelledCount / totalOrders) * 100) : 0;

    const uniqueBuyers = repeatAgg[0]?.uniqueBuyers || 0;
    const repeatBuyers = repeatAgg[0]?.repeatBuyers || 0;
    const repeatRate = uniqueBuyers > 0 ? Math.round((repeatBuyers / uniqueBuyers) * 100) : 0;

    const visits = visitsAgg[0]?.visits || 0;
    const conversionRate = visits > 0 ? Number(((validOrders / visits) * 100).toFixed(2)) : 0;

    const paidRow = paymentStatusAgg.find((r) => r._id === 'PAID');
    const pendingPayRow = paymentStatusAgg.find((r) => r._id === 'PENDING');
    const totalMediaBytes = (mediaFiles || []).reduce((s, f) => s + (Number(f.sizeBytes ?? f.size) || 0), 0);

    return {
      section: 'summary',
      filter: {
        range: win.label,
        status: statusFilter,
        from: query.from || '',
        to: query.to || '',
      },
      sales: {
        totalRevenue,
        prevRevenue,
        revenueDeltaPct: win.prevStart ? pctChange(totalRevenue, prevRevenue) : null,
        validOrders,
        prevOrders,
        ordersDeltaPct: win.prevStart ? pctChange(validOrders, prevOrders) : null,
        unitsSold: salesAgg[0]?.units || 0,
        subtotal: Math.round(salesAgg[0]?.subtotal || 0),
        shippingCollected: Math.round(salesAgg[0]?.shipping || 0),
        discountGiven: Math.round(salesAgg[0]?.discount || 0),
        paidRevenue: Math.round(paidRow?.revenue || 0),
        pendingRevenue: Math.round(pendingPayRow?.revenue || 0),
        avgOrderValue: validOrders ? Math.round(totalRevenue / validOrders) : 0,
        cancelRate,
        dailyTrend: dailySalesAgg,
      },
      orders: {
        total: totalOrders,
        statusCounts,
        statusBreakdown: orderStatusAgg
          .map((r) => ({ status: r._id || 'UNKNOWN', count: r.count, revenue: Math.round(r.revenue || 0) }))
          .sort((a, b) => b.count - a.count),
      },
      payments: paymentMethodAgg.map((r) => ({
        method: r._id || 'OTHER',
        count: r.count,
        revenue: Math.round(r.revenue || 0),
      })),
      topProducts: topProductsAgg.map((p) => ({
        title: p._id || 'Product',
        qty: p.qty || 0,
        revenue: Math.round(p.revenue || 0),
        image: p.image || '',
      })),
      topCities: topCitiesAgg.map((c) => ({
        city: c._id || 'Unspecified',
        orders: c.orders || 0,
        revenue: Math.round(c.revenue || 0),
      })),
      products: {
        total: totalProducts,
        active: activeProducts,
        lowStock: lowStockProducts,
        outOfStock: outOfStockProducts,
      },
      customers: {
        registered: totalCustomers,
        newInPeriod: newCustomersInPeriod,
        uniqueBuyers,
        repeatBuyers,
        repeatRate,
      },
      media: {
        count: (mediaFiles || []).length,
        totalBytes: totalMediaBytes,
        driver: isS3Enabled() ? 's3' : 'local',
      },
      visitors: {
        visits,
        requests: visitsAgg[0]?.requests || 0,
        bytes: visitsAgg[0]?.bytes || 0,
        avgLatencyMs: visitsAgg[0]?.latencyCount ? Math.round(visitsAgg[0].latencySum / visitsAgg[0].latencyCount) : 0,
        conversionRate,
      },
    };
  }

  if (sec === 'orders') {
    const filter = {};
    const status = String(query.status || '').trim().toUpperCase();
    const paymentStatus = String(query.paymentStatus || '').trim().toUpperCase();
    const win = parseFilterWindow({ ...query, range: query.range || 'all' });
    if (status) filter.orderStatus = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (win.start) filter.createdAt = { $gte: win.start, $lte: win.end };
    if (search) {
      const rx = { $regex: escapeRegex(search), $options: 'i' };
      filter.$or = [
        { orderNumber: rx },
        { 'shippingAddress.fullName': rx },
        { 'shippingAddress.phone': rx },
        { 'shippingAddress.city': rx },
      ];
    }

    const [orders, total, statsAgg] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('orderNumber shippingAddress.fullName shippingAddress.phone shippingAddress.city items totalAmount subtotal shippingFee paymentMethod paymentStatus orderStatus createdAt')
        .lean(),
      Order.countDocuments(filter),
      Order.aggregate([
        ...(Object.keys(filter).length ? [{ $match: filter }] : []),
        {
          $group: {
            _id: null,
            totalValue: {
              $sum: status
                ? '$totalAmount'
                : { $cond: [{ $ne: ['$orderStatus', 'CANCELLED'] }, '$totalAmount', 0] },
            },
            grossValue: { $sum: '$totalAmount' },
            pendingCount: { $sum: { $cond: [{ $eq: ['$orderStatus', 'PENDING'] }, 1, 0] } },
            confirmedCount: { $sum: { $cond: [{ $eq: ['$orderStatus', 'CONFIRMED'] }, 1, 0] } },
            shippedCount: { $sum: { $cond: [{ $eq: ['$orderStatus', 'SHIPPED'] }, 1, 0] } },
            deliveredCount: {
              $sum: { $cond: [{ $in: ['$orderStatus', ['DELIVERED', 'COMPLETED']] }, 1, 0] },
            },
            cancelledCount: { $sum: { $cond: [{ $eq: ['$orderStatus', 'CANCELLED'] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const os = statsAgg[0] || {};
    return {
      section: 'orders',
      stats: {
        totalOrders: total,
        totalValue: Math.round(os.totalValue || 0),
        grossValue: Math.round(os.grossValue || 0),
        pendingCount: os.pendingCount || 0,
        confirmedCount: os.confirmedCount || 0,
        shippedCount: os.shippedCount || 0,
        deliveredCount: os.deliveredCount || 0,
        cancelledCount: os.cancelledCount || 0,
      },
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

    const [products, total, prodStatsAgg] = await Promise.all([
      Product.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('category', 'name')
        .select('title slug sku brand basePrice discountPrice totalStock soldCount isActive isFeatured images category createdAt')
        .lean(),
      Product.countDocuments(filter),
      Product.aggregate([
        ...(Object.keys(filter).length ? [{ $match: filter }] : []),
        {
          $group: {
            _id: null,
            activeCount: { $sum: { $cond: [{ $ne: ['$isActive', false] }, 1, 0] } },
            lowStockCount: {
              $sum: {
                $cond: [
                  { $and: [{ $gt: ['$totalStock', 0] }, { $lte: ['$totalStock', 5] }] },
                  1,
                  0,
                ],
              },
            },
            outOfStockCount: { $sum: { $cond: [{ $lte: ['$totalStock', 0] }, 1, 0] } },
            totalUnits: { $sum: { $ifNull: ['$totalStock', 0] } },
          },
        },
      ]),
    ]);

    const ps = prodStatsAgg[0] || {};
    return {
      section: 'products',
      stats: {
        totalProducts: total,
        activeCount: ps.activeCount || 0,
        lowStockCount: ps.lowStockCount || 0,
        outOfStockCount: ps.outOfStockCount || 0,
        totalUnits: ps.totalUnits || 0,
      },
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
          meta: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                totalOrders: { $sum: '$ordersCount' },
                totalSpent: { $sum: '$totalSpent' },
                repeatBuyers: { $sum: { $cond: [{ $gt: ['$ordersCount', 1] }, 1, 0] } },
              },
            },
          ],
        },
      },
    ]);

    const meta = agg[0]?.meta?.[0] || {};
    const total = meta.total || 0;
    const totalSpent = Math.round(meta.totalSpent || 0);
    return {
      section: 'customers',
      stats: {
        uniqueBuyers: total,
        totalOrders: meta.totalOrders || 0,
        totalSpent,
        avgSpend: total > 0 ? Math.round(totalSpent / total) : 0,
        repeatBuyers: meta.repeatBuyers || 0,
      },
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
    const totalBytes = filtered.reduce((s, f) => s + (Number(f.sizeBytes ?? f.size) || 0), 0);
    const paged = filtered.slice(skip, skip + limit).map((f) => ({
      ...f,
      size: Number(f.sizeBytes ?? f.size) || 0,
    }));
    return {
      section: 'media',
      driver: isS3Enabled() ? 's3' : 'local',
      stats: {
        totalFiles: total,
        totalBytes,
        avgFileBytes: total > 0 ? Math.round(totalBytes / total) : 0,
      },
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

      const day = toDhakaDateKey(b.bucket);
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
