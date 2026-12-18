import { env } from '../config/env.js';
import { Order } from '../models/order.model.js';
import { Product } from '../models/product.model.js';
import { Category } from '../models/category.model.js';
import { User } from '../models/user.model.js';
import { Review } from '../models/review.model.js';
import { cleanupUnusedUploadedImages } from '../utils/imageOptimizer.js';
import { logActivity } from '../services/audit.service.js';
import { addToFraudBlocklist, getFraudConfig, saveFraudConfig } from '../services/fraud.service.js';
import { restoreStock } from '../services/order.service.js';
import { dispatchOrderPurchaseTracking } from '../services/tracking.service.js';
import { dispatchAutomatedOrderNotifications, getOmnichannelConfig } from '../services/omnichannel.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAdminProducts = asyncHandler(async (req, res) => {
  const { q, category, status, sort = 'newest', page = 1, limit = 15 } = req.query;
  const filter = {};
  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { sku: regex }, { brand: regex }];
  }
  if (category) {
    filter.$or = [{ category }, { categories: category }];
  }
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;
  if (status === 'low_stock') filter.totalStock = { $gt: 0, $lte: 8 };
  if (status === 'out_of_stock') filter.totalStock = { $lte: 0 };
  if (status === 'featured') filter.isFeatured = true;

  const SORT_MAP = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    price_asc: { basePrice: 1 },
    price_desc: { basePrice: -1 },
    stock_asc: { totalStock: 1 },
    stock_desc: { totalStock: -1 },
    top_selling: { soldCount: -1 },
  };
  const sortOrder = SORT_MAP[sort] || SORT_MAP.newest;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(200, Math.max(1, Number(limit) || 15));

  const [products, total, totalCount, activeCount, draftCount, lowStockCount, outOfStockCount, featuredCount] =
    await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .populate('categories', 'name slug')
        .sort(sortOrder)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Product.countDocuments(filter),
      Product.countDocuments(),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ isActive: false }),
      Product.countDocuments({ totalStock: { $gt: 0, $lte: 8 } }),
      Product.countDocuments({ totalStock: { $lte: 0 } }),
      Product.countDocuments({ isFeatured: true }),
    ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        products,
        stats: {
          totalCount,
          activeCount,
          draftCount,
          lowStockCount,
          outOfStockCount,
          featuredCount,
        },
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

export const bulkUpdateProducts = asyncHandler(async (req, res) => {
  const { ids = [], action, categoryId } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new ApiError(400, 'Select at least one product');
  }

  let result;
  switch (action) {
    case 'activate':
      result = await Product.updateMany({ _id: { $in: ids } }, { $set: { isActive: true } });
      break;
    case 'deactivate':
      result = await Product.updateMany({ _id: { $in: ids } }, { $set: { isActive: false } });
      break;
    case 'feature':
      result = await Product.updateMany({ _id: { $in: ids } }, { $set: { isFeatured: true } });
      break;
    case 'unfeature':
      result = await Product.updateMany({ _id: { $in: ids } }, { $set: { isFeatured: false } });
      break;
    case 'set_category':
      if (!categoryId) throw new ApiError(400, 'Target category is required');
      result = await Product.updateMany(
        { _id: { $in: ids } },
        { $set: { category: categoryId }, $addToSet: { categories: categoryId } }
      );
      break;
    case 'delete': {
      const targetProducts = await Product.find({ _id: { $in: ids } }, 'images').lean();
      const candidateUrls = targetProducts.flatMap((p) => (p.images || []).map((img) => img.url));
      result = await Product.deleteMany({ _id: { $in: ids } });
      await cleanupUnusedUploadedImages(candidateUrls);
      break;
    }
    default:
      throw new ApiError(400, 'Invalid bulk action');
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      { modifiedCount: result.modifiedCount ?? result.deletedCount ?? 0 },
      'Bulk action completed'
    )
  );
});

export const duplicateProduct = asyncHandler(async (req, res) => {
  const source = await Product.findById(req.params.id).lean();
  if (!source) {
    throw new ApiError(404, 'Product not found');
  }

  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  const { _id, createdAt, updatedAt, soldCount, ratingsAvg, ratingsCount, ...rest } = source;
  const copy = await Product.create({
    ...rest,
    title: `${source.title} (Copy)`,
    slug: `${source.slug}-copy-${suffix.toLowerCase()}`,
    sku: `${source.sku}-${suffix}`,
    variants: (source.variants || []).map((v, i) => ({
      ...v,
      _id: undefined,
      sku: `${v.sku || source.sku}-${suffix}-V${i + 1}`,
    })),
    isActive: false,
    isFeatured: false,
  });

  return res.status(201).json(new ApiResponse(201, { product: copy }, 'Product duplicated as draft'));
});

export const getAdminCategories = asyncHandler(async (_req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().populate('parentId', 'name').sort({ name: 1 }).lean(),
    Product.aggregate([
      {
        $project: {
          allCats: {
            $setUnion: [
              { $cond: [{ $ifNull: ['$category', false] }, ['$category'], []] },
              { $ifNull: ['$categories', []] },
            ],
          },
        },
      },
      { $unwind: '$allCats' },
      { $group: { _id: '$allCats', count: { $sum: 1 } } },
    ]),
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

  const target = await User.findById(id);
  if (!target) {
    throw new ApiError(404, 'User not found');
  }

  if (target.role !== 'CUSTOMER' && req.user.role !== 'ADMIN') {
    throw new ApiError(403, 'Use Team & Staff management to modify back-office accounts');
  }

  const beforeActive = target.isActive;
  const beforeRole = target.role;
  const updates = {};
  if (typeof isActive === 'boolean') updates.isActive = isActive;
  if (role && ['CUSTOMER', 'ADMIN'].includes(role)) {
    if (req.user.role !== 'ADMIN') {
      throw new ApiError(403, 'Only a Super Admin can change account roles');
    }
    updates.role = role;
  }

  if (updates.isActive === false) {
    updates.refreshTokenHash = undefined;
  }

  const user = await User.findByIdAndUpdate(id, updates, { returnDocument: 'after' });
  const changes = [];
  if (updates.isActive !== undefined && updates.isActive !== beforeActive) {
    changes.push({ field: 'isActive', label: 'Active', from: beforeActive, to: updates.isActive });
  }
  if (updates.role && updates.role !== beforeRole) {
    changes.push({ field: 'role', label: 'Role', from: beforeRole, to: updates.role });
  }
  if (changes.length > 0) {
    await logActivity(req, {
      action: updates.isActive === false ? 'user.suspended' : updates.isActive === true ? 'user.activated' : 'user.updated',
      category: 'user',
      entityType: 'user',
      entityId: user._id,
      entityLabel: `${user.name} <${user.email}>`,
      summary: `Updated customer account ${user.name}`,
      changes,
    });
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

export const getFraudAlerts = asyncHandler(async (req, res) => {
  const { status = 'ALL', limit = 50 } = req.query;
  const filter = {
    $or: [
      { 'fraudCheck.score': { $gt: 0 } },
      { 'fraudCheck.status': { $in: ['FLAGGED', 'BLOCKED'] } },
      { 'fraudCheck.otpRequired': true },
    ],
  };

  if (['FLAGGED', 'BLOCKED', 'CLEARED'].includes(status)) {
    filter['fraudCheck.status'] = status;
  }

  const [orders, config, omniConfig, flaggedCount, blockedCount, unverifiedOtpCount] = await Promise.all([
    Order.find(filter)
      .select(
        'orderNumber shippingAddress totalAmount paymentMethod orderStatus paymentStatus attribution.clientIp attribution.userAgent fraudCheck createdAt'
      )
      .sort({ createdAt: -1 })
      .limit(Math.min(100, Math.max(1, Number(limit) || 50)))
      .lean(),
    getFraudConfig(),
    getOmnichannelConfig({ includeSecrets: false }),
    Order.countDocuments({ 'fraudCheck.status': 'FLAGGED' }),
    Order.countDocuments({ 'fraudCheck.status': 'BLOCKED' }),
    Order.countDocuments({
      'fraudCheck.otpRequired': true,
      'fraudCheck.otpVerified': false,
      'fraudCheck.status': { $ne: 'BLOCKED' },
    }),
  ]);

  const alerts = orders.map((o) => ({
    id: String(o._id),
    orderNumber: o.orderNumber,
    customer: o.shippingAddress?.fullName || 'Guest',
    phone: o.shippingAddress?.phone || '',
    city: o.shippingAddress?.city || '',
    amount: o.totalAmount,
    paymentMethod: o.paymentMethod,
    orderStatus: o.orderStatus,
    score: o.fraudCheck?.score ?? 0,
    level: o.fraudCheck?.level || 'LOW',
    status: o.fraudCheck?.status || 'CLEARED',
    reasons: o.fraudCheck?.reasons || [],
    signals: o.fraudCheck?.signals || {},
    clientIp: o.attribution?.clientIp || '',
    userAgent: o.attribution?.userAgent || '',
    otpRequired: Boolean(o.fraudCheck?.otpRequired),
    otpVerified: Boolean(o.fraudCheck?.otpVerified),
    otpDeliveryStatus: o.fraudCheck?.otpDeliveryStatus || '',
    reviewedBy: o.fraudCheck?.reviewedBy || '',
    reviewedAt: o.fraudCheck?.reviewedAt || null,
    createdAt: o.createdAt,
  }));

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        alerts,
        stats: { flaggedCount, blockedCount, unverifiedOtpCount },
        config,
        smsStatus: {
          smsEnabled: Boolean(omniConfig?.smsEnabled),
          smsHasApiKey: Boolean(omniConfig?.smsHasApiKey || omniConfig?.smsProvider === 'custom'),
          smsProvider: omniConfig?.smsProvider || '',
        },
      },
      'Fraud alerts fetched'
    )
  );
});

export const resolveFraudAlert = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  const { action, addToBlacklist = false } = req.body;

  if (!['CLEARED', 'BLOCKED'].includes(action)) {
    throw new ApiError(400, 'Action must be CLEARED or BLOCKED');
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  const prevStatus = order.fraudCheck?.status || 'CLEARED';
  order.fraudCheck = {
    ...(order.fraudCheck?.toObject?.() || order.fraudCheck || {}),
    status: action,
    reviewedBy: req.user?.email || req.user?.name || 'Admin',
    reviewedAt: new Date(),
  };

  if (action === 'BLOCKED' && !['CANCELLED', 'DELIVERED'].includes(order.orderStatus)) {
    order.orderStatus = 'CANCELLED';
    order.statusHistory.push({
      status: 'CANCELLED',
      note: 'Order cancelled & blocked by Fraud Shield review',
      by: { id: req.user?._id || null, name: req.user?.name || 'Admin', role: req.user?.role || 'ADMIN' },
    });
    await restoreStock(order.items || []);
  }

  await order.save();

  if (action === 'BLOCKED' && addToBlacklist) {
    await addToFraudBlocklist({
      phone: order.shippingAddress?.phone || '',
      ip: order.attribution?.clientIp || '',
      deviceFingerprint: order.fraudCheck?.signals?.deviceFingerprint || '',
    });
  }

  if (
    action === 'CLEARED' &&
    order.fraudCheck?.otpRequired &&
    !order.fraudCheck?.otpVerified &&
    !order.attribution?.capiPurchaseSentAt
  ) {
    dispatchOrderPurchaseTracking(order, { baseClientUrl: env.clientUrl }).catch(() => {});
    dispatchAutomatedOrderNotifications(order, 'ORDER_PLACED').catch(() => {});
  }

  await logActivity(req, {
    action: action === 'BLOCKED' ? 'fraud.order_blocked' : 'fraud.order_cleared',
    category: 'order',
    entityType: 'order',
    entityId: order._id,
    entityLabel: order.orderNumber,
    summary: `Fraud alert for ${order.orderNumber} marked ${action} (from ${prevStatus})${
      addToBlacklist ? ' + added to blocklist' : ''
    }`,
  });

  return res.status(200).json(new ApiResponse(200, { order }, `Order marked ${action}`));
});

export const getAdminFraudConfig = asyncHandler(async (_req, res) => {
  const config = await getFraudConfig();
  return res.status(200).json(new ApiResponse(200, { config }, 'Fraud config fetched'));
});

export const updateAdminFraudConfig = asyncHandler(async (req, res) => {
  const config = await saveFraudConfig(req.body || {});
  await logActivity(req, {
    action: 'fraud.config_updated',
    category: 'settings',
    entityType: 'settings',
    summary: 'Updated Fraud Shield & OTP rules',
  });
  return res.status(200).json(new ApiResponse(200, { config }, 'Fraud config updated'));
});
