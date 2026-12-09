import { Order } from '../models/order.model.js';
import { Product } from '../models/product.model.js';
import { Category } from '../models/category.model.js';
import { User } from '../models/user.model.js';
import { Review } from '../models/review.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAdminAnalytics = asyncHandler(async (req, res) => {
  const days = req.query.range === '30d' ? 30 : 7;
  const startDate = new Date();
  startDate.setUTCHours(0, 0, 0, 0);
  startDate.setUTCDate(startDate.getUTCDate() - (days - 1));

  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);

  const [
    revenueSummary,
    todaySummary,
    statusCountsRaw,
    dailySeriesRaw,
    totalCustomers,
    totalProducts,
    lowStockProducts,
    topSellingProducts,
    recentOrders,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'CANCELLED' } } },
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
      { $match: { createdAt: { $gte: todayStart }, orderStatus: { $ne: 'CANCELLED' } } },
      {
        $group: {
          _id: null,
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([
      { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { createdAt: { $gte: startDate }, orderStatus: { $ne: 'CANCELLED' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    User.countDocuments({ role: 'CUSTOMER' }),
    Product.countDocuments({ isActive: true }),
    Product.find({ totalStock: { $lte: 8 } })
      .select('title slug sku totalStock basePrice discountPrice images')
      .sort({ totalStock: 1 })
      .limit(6)
      .lean(),
    Product.find({ isActive: true })
      .select('title slug soldCount basePrice discountPrice totalStock images ratingsAvg')
      .sort({ soldCount: -1 })
      .limit(5)
      .lean(),
    Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
  ]);

  const seriesMap = new Map(dailySeriesRaw.map((d) => [d._id, d]));
  const revenueSeries = [];
  for (let i = 0; i < days; i++) {
    const dt = new Date(startDate);
    dt.setUTCDate(startDate.getUTCDate() + i);
    const key = dt.toISOString().slice(0, 10);
    const entry = seriesMap.get(key);
    revenueSeries.push({
      date: key,
      label: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
      revenue: entry?.revenue || 0,
      orders: entry?.orders || 0,
    });
  }

  const statusBreakdown = {
    PENDING: 0,
    CONFIRMED: 0,
    PROCESSING: 0,
    SHIPPED: 0,
    DELIVERED: 0,
    CANCELLED: 0,
  };
  statusCountsRaw.forEach((row) => {
    statusBreakdown[row._id] = row.count;
  });

  const summary = revenueSummary[0] || {
    totalRevenue: 0,
    totalOrders: 0,
    avgOrderValue: 0,
  };

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        kpis: {
          totalRevenue: Math.round(summary.totalRevenue),
          totalOrders: summary.totalOrders,
          avgOrderValue: Math.round(summary.avgOrderValue || 0),
          todayRevenue: Math.round(todaySummary[0]?.revenue || 0),
          todayOrders: todaySummary[0]?.orders || 0,
          pendingOrders: statusBreakdown.PENDING + statusBreakdown.CONFIRMED,
          totalCustomers,
          totalProducts,
        },
        revenueSeries,
        statusBreakdown,
        lowStockProducts,
        topSellingProducts,
        recentOrders,
      },
      'Analytics fetched'
    )
  );
});

export const getAdminProducts = asyncHandler(async (req, res) => {
  const { q, category, status, page = 1, limit = 15 } = req.query;
  const filter = {};
  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { sku: regex }, { brand: regex }];
  }
  if (category) filter.category = category;
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;
  if (status === 'low_stock') filter.totalStock = { $lte: 8 };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        products,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      },
      'Admin products fetched'
    )
  );
});

export const getAdminCategories = asyncHandler(async (_req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().populate('parentId', 'name').sort({ name: 1 }).lean(),
    Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  const enriched = categories.map((cat) => ({
    ...cat,
    productCount: countMap.get(String(cat._id)) || 0,
  }));

  return res.status(200).json(new ApiResponse(200, { categories: enriched }, 'Admin categories fetched'));
});

export const getAdminUsers = asyncHandler(async (req, res) => {
  const { q, role } = req.query;
  const filter = {};
  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }
  if (role) filter.role = role;

  const [users, orderStats] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).lean(),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'CANCELLED' } } },
      {
        $group: {
          _id: '$user',
          orderCount: { $sum: 1 },
          totalSpent: { $sum: '$totalAmount' },
        },
      },
    ]),
  ]);

  const statsMap = new Map(orderStats.map((s) => [String(s._id), s]));
  const enriched = users.map((u) => ({
    ...u,
    orderCount: statsMap.get(String(u._id))?.orderCount || 0,
    totalSpent: statsMap.get(String(u._id))?.totalSpent || 0,
  }));

  return res.status(200).json(new ApiResponse(200, { users: enriched }, 'Users fetched'));
});

export const updateAdminUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isActive, role } = req.body;

  if (String(id) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot modify your own active status or role');
  }

  const updates = {};
  if (typeof isActive === 'boolean') updates.isActive = isActive;
  if (role && ['CUSTOMER', 'ADMIN'].includes(role)) updates.role = role;

  const user = await User.findByIdAndUpdate(id, updates, { new: true });
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  return res.status(200).json(new ApiResponse(200, { user: user.toSafeObject() }, 'User updated'));
});

export const getAdminReviews = asyncHandler(async (_req, res) => {
  const reviews = await Review.find()
    .populate('user', 'name email')
    .populate('product', 'title slug')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return res.status(200).json(new ApiResponse(200, { reviews }, 'Reviews fetched'));
});
