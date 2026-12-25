import { Order } from '../models/order.model.js';
import { Product } from '../models/product.model.js';
import { User } from '../models/user.model.js';
import { Cart } from '../models/cart.model.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cached } from '../utils/memoryCache.js';

const RANGE_DAYS = { '1d': 1, '7d': 7, '30d': 30, '90d': 90, '365d': 365 };
const DAY_MS = 24 * 60 * 60 * 1000;
const TZ = 'Asia/Dhaka';
// Cost assumptions used where the store has no real data yet.
const GATEWAY_FEE_RATE = 0.018;
const COURIER_COST_PER_ORDER = 85;

const NOT_CANCELLED = { orderStatus: { $ne: 'CANCELLED' } };

function toDhakaDateKey(dt) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(dt);
}

function getDhakaTodayStartUtc() {
  const key = toDhakaDateKey(new Date());
  return new Date(`${key}T00:00:00+06:00`);
}

function resolveAnalyticsWindow(query = {}, fallbackKey = '7d') {
  const rawFrom = String(query.dateFrom || '').trim();
  const rawTo = String(query.dateTo || '').trim();

  if (rawFrom || rawTo) {
    const parsedFrom = rawFrom ? new Date(rawFrom) : null;
    const parsedTo = rawTo ? new Date(rawTo) : null;
    const validFrom = parsedFrom && !Number.isNaN(parsedFrom.getTime()) ? parsedFrom : null;
    const validTo = parsedTo && !Number.isNaN(parsedTo.getTime()) ? parsedTo : null;

    if (validFrom || validTo) {
      let endDate = validTo || new Date();
      let startDate = validFrom || new Date(endDate.getTime() - 29 * DAY_MS);
      if (startDate.getTime() >= endDate.getTime()) {
        // Expand to the full day in Asia/Dhaka rather than collapsing to 60 seconds
        const dayKey = toDhakaDateKey(startDate);
        endDate = new Date(`${dayKey}T23:59:59.999+06:00`);
        if (startDate.getTime() >= endDate.getTime()) {
          endDate = new Date(startDate.getTime() + DAY_MS - 1);
        }
      }
      // Make endDate inclusive of the chosen minute/millisecond for $lt queries
      const endExclusive = new Date(endDate.getTime() + 1);
      const spanMs = Math.max(DAY_MS, endExclusive.getTime() - startDate.getTime());
      const days = Math.min(366, Math.max(1, Math.ceil(spanMs / DAY_MS)));
      const prevStart = new Date(startDate.getTime() - (endExclusive.getTime() - startDate.getTime()));
      const cacheKey = `custom:${startDate.toISOString()}:${endExclusive.toISOString()}`;
      return {
        rangeKey: 'custom',
        cacheKey,
        startDate,
        endDate: endExclusive,
        prevStart,
        days,
        isCustom: true,
      };
    }
  }

  const rangeKey = RANGE_DAYS[query.range] ? query.range : fallbackKey;
  const days = RANGE_DAYS[rangeKey];
  const todayStart = getDhakaTodayStartUtc();
  const startDate = new Date(todayStart.getTime() - (days - 1) * DAY_MS);
  const endDate = new Date(todayStart.getTime() + DAY_MS);
  const prevStart = new Date(startDate.getTime() - days * DAY_MS);
  return {
    rangeKey,
    cacheKey: rangeKey,
    startDate,
    endDate,
    prevStart,
    days,
    isCustom: false,
  };
}

const pctChange = (current, previous) => {
  if (!previous) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
};

async function periodSummary(from, to) {
  const [row] = await Order.aggregate([
    { $match: { createdAt: { $gte: from, $lt: to }, ...NOT_CANCELLED } },
    {
      $group: {
        _id: null,
        revenue: { $sum: '$totalAmount' },
        orders: { $sum: 1 },
        shipping: { $sum: '$shippingFee' },
        discount: { $sum: '$discountAmount' },
        onlineRevenue: {
          $sum: { $cond: [{ $eq: ['$paymentMethod', 'SSLCOMMERZ'] }, '$totalAmount', 0] },
        },
        units: { $sum: { $sum: '$items.quantity' } },
      },
    },
  ]);
  const base = row || {
    revenue: 0,
    orders: 0,
    shipping: 0,
    discount: 0,
    onlineRevenue: 0,
    units: 0,
  };
  return { ...base, aov: base.orders ? base.revenue / base.orders : 0 };
}

export const getAdminAnalytics = asyncHandler(async (req, res) => {
  const { rangeKey, cacheKey, startDate, endDate, prevStart, days } = resolveAnalyticsWindow(req.query, '7d');
  const payload = await cached(`analytics:${cacheKey}`, 30 * 1000, async () => {
  const now = new Date();
  const todayStart = getDhakaTodayStartUtc();

  const rangeMatch = { createdAt: { $gte: startDate, $lt: endDate } };
  const staleCartBefore = new Date(now.getTime() - 60 * 60 * 1000);

  const [
    current,
    previous,
    allTime,
    todaySummary,
    statusCountsRaw,
    rangeStatusRaw,
    dailySeriesRaw,
    totalCustomers,
    newCustomers,
    prevNewCustomers,
    totalProducts,
    lowStockProducts,
    outOfStockCount,
    topSellingProducts,
    recentOrders,
    paymentMixRaw,
    cityRaw,
    itemFacet,
    hourlyRaw,
    weekdayRaw,
    customerOrderCounts,
    abandonedRaw,
    couponRaw,
  ] = await Promise.all([
    periodSummary(startDate, endDate),
    periodSummary(prevStart, startDate),
    Order.aggregate([
      { $match: NOT_CANCELLED },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          totalOrders: { $sum: 1 },
          avgOrderValue: { $avg: '$totalAmount' },
        },
      },
    ]),
    Order.aggregate([
      { $match: { createdAt: { $gte: todayStart }, ...NOT_CANCELLED } },
      { $group: { _id: null, revenue: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
    ]),
    Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: rangeMatch },
      { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { ...rangeMatch, ...NOT_CANCELLED } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    User.countDocuments({ role: 'CUSTOMER' }),
    User.countDocuments({ role: 'CUSTOMER', createdAt: { $gte: startDate, $lt: endDate } }),
    User.countDocuments({ role: 'CUSTOMER', createdAt: { $gte: prevStart, $lt: startDate } }),
    Product.countDocuments({ isActive: true }),
    Product.find({ totalStock: { $lte: 8 }, isActive: true })
      .select('title slug sku totalStock basePrice discountPrice images')
      .sort({ totalStock: 1 })
      .limit(6)
      .lean(),
    Product.countDocuments({ isActive: true, totalStock: { $lte: 0 } }),
    Product.find({ isActive: true })
      .select('title slug soldCount basePrice discountPrice totalStock images ratingsAvg')
      .sort({ soldCount: -1 })
      .limit(5)
      .lean(),
    Order.find().populate('user', 'name email').sort({ createdAt: -1 }).limit(8).lean(),
    Order.aggregate([
      { $match: { ...rangeMatch, ...NOT_CANCELLED } },
      {
        $group: {
          _id: '$paymentMethod',
          orders: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
    ]),
    Order.aggregate([
      { $match: { ...rangeMatch, ...NOT_CANCELLED } },
      {
        $group: {
          _id: { $ifNull: ['$shippingAddress.city', 'Unknown'] },
          orders: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 6 },
    ]),
    // Item level: category revenue, COGS, top products for the period
    Order.aggregate([
      { $match: { ...rangeMatch, ...NOT_CANCELLED } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'prod',
        },
      },
      { $unwind: { path: '$prod', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          product: '$items.product',
          title: '$items.titleSnapshot',
          image: '$items.imageSnapshot',
          qty: '$items.quantity',
          revenue: '$items.lineTotal',
          cost: { $multiply: ['$items.quantity', { $ifNull: ['$prod.costPrice', 0] }] },
          hasCost: { $gt: [{ $ifNull: ['$prod.costPrice', 0] }, 0] },
          category: '$prod.category',
        },
      },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                cogs: { $sum: '$cost' },
                lines: { $sum: 1 },
                costedLines: { $sum: { $cond: ['$hasCost', 1, 0] } },
              },
            },
          ],
          byCategory: [
            {
              $group: {
                _id: '$category',
                revenue: { $sum: '$revenue' },
                units: { $sum: '$qty' },
                cost: { $sum: '$cost' },
              },
            },
            { $sort: { revenue: -1 } },
            { $limit: 6 },
            {
              $lookup: {
                from: 'categories',
                localField: '_id',
                foreignField: '_id',
                as: 'cat',
              },
            },
            {
              $project: {
                name: { $ifNull: [{ $arrayElemAt: ['$cat.name', 0] }, 'Uncategorized'] },
                revenue: 1,
                units: 1,
                cost: 1,
              },
            },
          ],
          topProducts: [
            {
              $group: {
                _id: '$product',
                title: { $first: '$title' },
                image: { $first: '$image' },
                units: { $sum: '$qty' },
                revenue: { $sum: '$revenue' },
                cost: { $sum: '$cost' },
              },
            },
            { $sort: { revenue: -1 } },
            { $limit: 6 },
          ],
        },
      },
    ]),
    Order.aggregate([
      { $match: { ...rangeMatch, ...NOT_CANCELLED } },
      {
        $group: {
          _id: { $hour: { date: '$createdAt', timezone: TZ } },
          orders: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([
      { $match: { ...rangeMatch, ...NOT_CANCELLED } },
      {
        $group: {
          _id: { $dayOfWeek: { date: '$createdAt', timezone: TZ } },
          orders: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
    ]),
    Order.aggregate([
      { $match: { user: { $ne: null }, ...NOT_CANCELLED } },
      { $group: { _id: '$user', orders: { $sum: 1 }, spent: { $sum: '$totalAmount' } } },
      {
        $group: {
          _id: null,
          buyers: { $sum: 1 },
          repeatBuyers: { $sum: { $cond: [{ $gt: ['$orders', 1] }, 1, 0] } },
          totalSpent: { $sum: '$spent' },
          totalOrders: { $sum: '$orders' },
        },
      },
    ]),
    Cart.aggregate([
      { $match: { 'items.0': { $exists: true }, updatedAt: { $lte: staleCartBefore } } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'prod',
        },
      },
      { $unwind: '$prod' },
      {
        $group: {
          _id: '$_id',
          updatedAt: { $first: '$updatedAt' },
          value: {
            $sum: {
              $multiply: [
                '$items.quantity',
                { $ifNull: ['$prod.discountPrice', '$prod.basePrice'] },
              ],
            },
          },
        },
      },
      {
        $group: {
          _id: null,
          carts: { $sum: 1 },
          value: { $sum: '$value' },
          within24h: {
            $sum: { $cond: [{ $gte: ['$updatedAt', new Date(now.getTime() - DAY_MS)] }, 1, 0] },
          },
        },
      },
    ]),
    Order.aggregate([
      { $match: { ...rangeMatch, ...NOT_CANCELLED, couponCode: { $nin: [null, ''] } } },
      {
        $group: {
          _id: '$couponCode',
          uses: { $sum: 1 },
          discount: { $sum: '$discountAmount' },
          revenue: { $sum: '$totalAmount' },
        },
      },
      { $sort: { uses: -1 } },
      { $limit: 5 },
    ]),
  ]);

  // --- Daily series (zero-filled in Asia/Dhaka timezone) ---
  const seriesMap = new Map(dailySeriesRaw.map((d) => [d._id, d]));
  const revenueSeries = [];
  const startKey = toDhakaDateKey(startDate);
  const seriesStartUtc = new Date(`${startKey}T00:00:00+06:00`);
  for (let i = 0; i < days; i++) {
    const dt = new Date(seriesStartUtc.getTime() + i * DAY_MS);
    const key = toDhakaDateKey(dt);
    const entry = seriesMap.get(key);
    revenueSeries.push({
      date: key,
      label: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: TZ }),
      revenue: entry?.revenue || 0,
      orders: entry?.orders || 0,
    });
  }

  const emptyStatus = () => ({
    PENDING: 0,
    CONFIRMED: 0,
    PROCESSING: 0,
    SHIPPED: 0,
    DELIVERED: 0,
    CANCELLED: 0,
  });
  const statusBreakdown = emptyStatus();
  statusCountsRaw.forEach((r) => {
    statusBreakdown[r._id] = r.count;
  });
  const rangeStatus = emptyStatus();
  rangeStatusRaw.forEach((r) => {
    rangeStatus[r._id] = r.count;
  });

  const summary = allTime[0] || { totalRevenue: 0, totalOrders: 0, avgOrderValue: 0 };

  // --- Profitability ---
  const facet = itemFacet[0] || { totals: [], byCategory: [], topProducts: [] };
  const totals = facet.totals[0] || { cogs: 0, lines: 0, costedLines: 0 };
  const cogs = Math.round(totals.cogs);
  const gatewayFees = Math.round(current.onlineRevenue * GATEWAY_FEE_RATE);
  const courierCost = Math.round(current.orders * COURIER_COST_PER_ORDER);
  const netProfit = Math.round(current.revenue - cogs - gatewayFees - courierCost);

  const categoryRevenue = facet.byCategory.map((c) => ({
    name: c.name,
    revenue: Math.round(c.revenue),
    units: c.units,
    share: current.revenue ? Math.round((c.revenue / current.revenue) * 1000) / 10 : 0,
  }));

  const topProductsInRange = facet.topProducts.map((p) => ({
    productId: p._id,
    title: p.title,
    image: p.image,
    units: p.units,
    revenue: Math.round(p.revenue),
    profit: Math.round(p.revenue - p.cost),
  }));

  // --- Customers ---
  const buyers = customerOrderCounts[0] || {
    buyers: 0,
    repeatBuyers: 0,
    totalSpent: 0,
    totalOrders: 0,
  };
  const repeatRate = buyers.buyers
    ? Math.round((buyers.repeatBuyers / buyers.buyers) * 1000) / 10
    : 0;
  const lifetimeValue = buyers.buyers ? Math.round(buyers.totalSpent / buyers.buyers) : 0;

  // --- Time-of-day / weekday ---
  const hourly = Array.from({ length: 24 }, (_, h) => ({ hour: h, orders: 0 }));
  hourlyRaw.forEach((r) => {
    if (r._id >= 0 && r._id < 24) hourly[r._id].orders = r.orders;
  });
  const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekday = weekdayNames.map((name, i) => {
    const row = weekdayRaw.find((r) => r._id === i + 1);
    return { day: name, orders: row?.orders || 0, revenue: Math.round(row?.revenue || 0) };
  });

  // --- Fulfillment funnel (derived from real order statuses in range) ---
  const placed = Object.values(rangeStatus).reduce((a, b) => a + b, 0);
  const confirmed = rangeStatus.CONFIRMED + rangeStatus.PROCESSING + rangeStatus.SHIPPED + rangeStatus.DELIVERED;
  const shipped = rangeStatus.SHIPPED + rangeStatus.DELIVERED;
  const funnel = [
    { stage: 'Orders Placed', count: placed },
    { stage: 'Confirmed', count: confirmed },
    { stage: 'Shipped', count: shipped },
    { stage: 'Delivered', count: rangeStatus.DELIVERED },
  ].map((s) => ({ ...s, pct: placed ? Math.round((s.count / placed) * 1000) / 10 : 0 }));

  const cancelRate = placed ? Math.round((rangeStatus.CANCELLED / placed) * 1000) / 10 : 0;
  const deliveryRate = placed ? Math.round((rangeStatus.DELIVERED / placed) * 1000) / 10 : 0;

  const abandoned = abandonedRaw[0] || { carts: 0, value: 0, within24h: 0 };

  return {
        range: rangeKey,
        kpis: {
          totalRevenue: Math.round(summary.totalRevenue),
          totalOrders: summary.totalOrders,
          avgOrderValue: Math.round(summary.avgOrderValue || 0),
          todayRevenue: Math.round(todaySummary[0]?.revenue || 0),
          todayOrders: todaySummary[0]?.orders || 0,
          pendingOrders: statusBreakdown.PENDING + statusBreakdown.CONFIRMED,
          totalCustomers,
          totalProducts,
          outOfStock: outOfStockCount,
        },
        period: {
          revenue: Math.round(current.revenue),
          orders: current.orders,
          aov: Math.round(current.aov),
          units: current.units,
          discount: Math.round(current.discount),
          shipping: Math.round(current.shipping),
          newCustomers,
          cancelRate,
          deliveryRate,
          previous: {
            revenue: Math.round(previous.revenue),
            orders: previous.orders,
            aov: Math.round(previous.aov),
            newCustomers: prevNewCustomers,
          },
          change: {
            revenue: pctChange(current.revenue, previous.revenue),
            orders: pctChange(current.orders, previous.orders),
            aov: pctChange(current.aov, previous.aov),
            newCustomers: pctChange(newCustomers, prevNewCustomers),
          },
        },
        profit: {
          grossRevenue: Math.round(current.revenue),
          cogs,
          gatewayFees,
          courierCost,
          netProfit,
          marginPct: current.revenue ? Math.round((netProfit / current.revenue) * 1000) / 10 : 0,
          cogsCoveragePct: totals.lines ? Math.round((totals.costedLines / totals.lines) * 100) : 0,
          assumptions: {
            gatewayFeeRate: GATEWAY_FEE_RATE,
            courierCostPerOrder: COURIER_COST_PER_ORDER,
          },
        },
        customers: {
          buyers: buyers.buyers,
          repeatBuyers: buyers.repeatBuyers,
          repeatRate,
          lifetimeValue,
          newCustomers,
        },
        abandonedCarts: {
          carts: abandoned.carts,
          value: Math.round(abandoned.value),
          within24h: abandoned.within24h,
        },
        paymentMix: paymentMixRaw.map((p) => ({
          method: p._id,
          orders: p.orders,
          revenue: Math.round(p.revenue),
        })),
        topCities: cityRaw.map((c) => ({
          city: c._id || 'Unknown',
          orders: c.orders,
          revenue: Math.round(c.revenue),
        })),
        categoryRevenue,
        topProductsInRange,
        coupons: couponRaw.map((c) => ({
          code: c._id,
          uses: c.uses,
          discount: Math.round(c.discount),
          revenue: Math.round(c.revenue),
        })),
        hourly,
        weekday,
        funnel,
        revenueSeries,
        statusBreakdown,
        lowStockProducts,
        topSellingProducts,
        recentOrders,
      };
  });

  return res.status(200).json(new ApiResponse(200, payload, 'Analytics fetched'));
});


function parseDeviceType(ua = '') {
  const s = String(ua || '').toLowerCase();
  if (!s) return 'Unknown';
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(s)) return 'Tablet';
  if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile|wpdesktop/i.test(s)) return 'Mobile';
  return 'Desktop';
}

function parseBrowser(ua = '') {
  const s = String(ua || '');
  if (!s) return 'Unknown';
  if (/FBAN|FBAV|FB_IAB/i.test(s)) return 'Facebook App';
  if (/Instagram/i.test(s)) return 'Instagram App';
  if (/Edg\//i.test(s)) return 'Edge';
  if (/OPR\/|Opera/i.test(s)) return 'Opera';
  if (/Chrome\//i.test(s) && !/Chromium/i.test(s)) return 'Chrome';
  if (/Firefox\//i.test(s)) return 'Firefox';
  if (/Safari\//i.test(s) && !/Chrome\//i.test(s)) return 'Safari';
  return 'Other';
}

function normalizeCityName(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return 'Unknown';
  return s.replace(/\s+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export const getGeoDeviceAnalytics = asyncHandler(async (req, res) => {
  const { rangeKey, cacheKey, startDate, endDate } = resolveAnalyticsWindow(req.query, '30d');
  const payload = await cached(`analytics:geo-device:${cacheKey}`, 30 * 1000, async () => {

    const [orders, lowStockProducts] = await Promise.all([
      Order.find({ createdAt: { $gte: startDate, $lt: endDate } })
        .select('orderStatus totalAmount shippingAddress.city attribution.userAgent items.titleSnapshot items.quantity items.lineTotal')
        .lean(),
      Product.find({
        isActive: true,
        $expr: { $lte: ['$totalStock', { $ifNull: ['$lowStockThreshold', 5] }] },
      })
        .select('title slug sku totalStock lowStockThreshold basePrice discountPrice images')
        .sort({ totalStock: 1 })
        .limit(30)
        .lean(),
    ]);

    const cityMap = new Map();
    const deviceMap = new Map();
    const browserMap = new Map();

    const ensureBucket = (map, key) => {
      if (!map.has(key)) {
        map.set(key, {
          name: key,
          orders: 0,
          delivered: 0,
          cancelled: 0,
          pending: 0,
          revenue: 0,
          deliveredRevenue: 0,
          products: new Map(),
        });
      }
      return map.get(key);
    };

    for (const o of orders) {
      const city = normalizeCityName(o.shippingAddress?.city);
      const device = parseDeviceType(o.attribution?.userAgent);
      const browser = parseBrowser(o.attribution?.userAgent);
      const status = o.orderStatus;
      const amt = Number(o.totalAmount || 0);

      for (const bucket of [
        ensureBucket(cityMap, city),
        ensureBucket(deviceMap, device),
        ensureBucket(browserMap, browser),
      ]) {
        bucket.orders += 1;
        if (status === 'DELIVERED') {
          bucket.delivered += 1;
          bucket.deliveredRevenue += amt;
        } else if (status === 'CANCELLED') {
          bucket.cancelled += 1;
        } else {
          bucket.pending += 1;
        }
        if (status !== 'CANCELLED') {
          bucket.revenue += amt;
          for (const it of o.items || []) {
            const pName = String(it.titleSnapshot || 'Item').trim();
            bucket.products.set(pName, (bucket.products.get(pName) || 0) + Number(it.quantity || 1));
          }
        }
      }
    }

    const totalOrders = orders.length;
    const finalizeBuckets = (map) =>
      [...map.values()]
        .map((b) => {
          let topProduct = '—';
          let topProductUnits = 0;
          for (const [pName, qty] of b.products.entries()) {
            if (qty > topProductUnits) {
              topProduct = pName;
              topProductUnits = qty;
            }
          }
          return {
            name: b.name,
            orders: b.orders,
            sharePercent: totalOrders > 0 ? Number(((b.orders / totalOrders) * 100).toFixed(1)) : 0,
            delivered: b.delivered,
            cancelled: b.cancelled,
            pending: b.pending,
            deliveryRate: b.orders > 0 ? Number(((b.delivered / b.orders) * 100).toFixed(1)) : 0,
            cancelRate: b.orders > 0 ? Number(((b.cancelled / b.orders) * 100).toFixed(1)) : 0,
            revenue: Math.round(b.revenue),
            deliveredRevenue: Math.round(b.deliveredRevenue),
            topProduct,
            topProductUnits,
          };
        })
        .sort((a, b) => b.orders - a.orders);

    const districts = finalizeBuckets(cityMap);
    const devices = finalizeBuckets(deviceMap);
    const browsers = finalizeBuckets(browserMap);

    const topDeliveredDistrict = [...districts].sort((a, b) => b.delivered - a.delivered)[0] || null;
    const topCancelledDistrict = [...districts].sort((a, b) => b.cancelled - a.cancelled)[0] || null;
    const topRevenueDistrict = [...districts].sort((a, b) => b.revenue - a.revenue)[0] || null;

    return {
      range: rangeKey,
      totalOrders,
      highlights: {
        topDeliveredDistrict,
        topCancelledDistrict,
        topRevenueDistrict,
      },
      districts,
      devices,
      browsers,
      lowStockProducts: lowStockProducts.map((p) => ({
        _id: String(p._id),
        title: p.title,
        slug: p.slug,
        sku: p.sku || '',
        totalStock: Number(p.totalStock ?? 0),
        lowStockThreshold: Number(p.lowStockThreshold ?? 5),
        price: Number(p.discountPrice && p.discountPrice > 0 ? p.discountPrice : p.basePrice || 0),
        image: (p.images || []).find((i) => i?.isPrimary)?.url || p.images?.[0]?.url || '',
      })),
    };
  });

  return res.status(200).json(new ApiResponse(200, payload, 'District & device analytics loaded'));
});
