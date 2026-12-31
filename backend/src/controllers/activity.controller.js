import mongoose from 'mongoose';
import { AuditLog } from '../models/auditLog.model.js';
import { Order } from '../models/order.model.js';
import { hasPermission } from '../config/permissions.js';
import { logActivity } from '../services/audit.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildFilter = (query) => {
  const { category, action, actorId, entityType, entityId, q, from, to, role, system } = query;
  const filter = {};
  if (category) filter.category = { $in: String(category).split(',').filter(Boolean) };
  if (action) filter.action = { $regex: `^${escapeRegex(action)}` };
  if (actorId && mongoose.isValidObjectId(actorId)) filter['actor.id'] = new mongoose.Types.ObjectId(actorId);
  if (entityType) filter.entityType = entityType;
  if (entityId) filter.entityId = String(entityId);
  if (role) filter['actor.role'] = { $in: String(role).split(',').filter(Boolean) };
  if (system === 'false') filter.isSystem = false;
  if (system === 'only') filter.isSystem = true;
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      if (String(to).length <= 10) end.setUTCHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }
  if (q && String(q).trim()) {
    const rx = new RegExp(escapeRegex(String(q).trim().slice(0, 80)), 'i');
    filter.$or = [
      { summary: rx },
      { entityLabel: rx },
      { entityId: rx },
      { action: rx },
      { 'actor.name': rx },
      { 'actor.email': rx },
      { ip: rx },
    ];
  }
  return filter;
};

export const listActivity = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(5, Number(req.query.limit) || 30));
  const filter = buildFilter(req.query);

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        logs,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
      },
      'Activity log fetched'
    )
  );
});

export const getActivityStats = asyncHandler(async (req, res) => {
  const days = Math.min(90, Math.max(1, Number(req.query.days) || 7));
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [byCategory, byActor, daily, total] = await Promise.all([
    AuditLog.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    AuditLog.aggregate([
      { $match: { createdAt: { $gte: since }, isSystem: false, 'actor.id': { $ne: null } } },
      {
        $group: {
          _id: '$actor.id',
          name: { $last: '$actor.name' },
          email: { $last: '$actor.email' },
          role: { $last: '$actor.role' },
          count: { $sum: 1 },
          lastAt: { $max: '$createdAt' },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
    AuditLog.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Dhaka' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    AuditLog.countDocuments({ createdAt: { $gte: since } }),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        days,
        total,
        byCategory: byCategory.map((r) => ({ category: r._id, count: r.count })),
        byActor: byActor.map((r) => ({
          id: r._id,
          name: r.name,
          email: r.email,
          role: r.role,
          count: r.count,
          lastAt: r.lastAt,
        })),
        daily: daily.map((r) => ({ date: r._id, count: r.count })),
      },
      'Activity stats fetched'
    )
  );
});

const csvCell = (v) => {
  const s = v === null || v === undefined ? '' : String(v);
  return `"${s.replace(/"/g, '""')}"`;
};

export const exportActivityCsv = asyncHandler(async (req, res) => {
  const filter = buildFilter(req.query);
  const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(10000).lean();

  const header = ['Time (UTC)', 'User', 'Email', 'Role', 'Action', 'Category', 'Entity', 'Summary', 'Changes', 'IP'];
  const rows = logs.map((l) => [
    new Date(l.createdAt).toISOString(),
    l.actor?.name || '',
    l.actor?.email || '',
    l.actor?.role || '',
    l.action,
    l.category,
    [l.entityType, l.entityLabel || l.entityId].filter(Boolean).join(' '),
    l.summary,
    (l.changes || []).map((c) => `${c.label || c.field}: ${JSON.stringify(c.from)} -> ${JSON.stringify(c.to)}`).join(' | '),
    l.ip,
  ]);

  const csv = `\uFEFF${[header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n')}`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="activity-log-${Date.now()}.csv"`);
  return res.status(200).send(csv);
});

const ENTITY_PERMISSION = {
  order: 'orders.view',
  product: 'products.view',
  category: 'products.view',
  user: 'customers.view',
  staff: 'staff.view',
  coupon: 'coupons.manage',
  campaign: 'campaigns.manage',
};

/**
 * Per-record history (e.g. everything that ever happened to one order).
 * Permission follows the entity type so an order manager can see order history without activity.view.
 */
export const getEntityActivity = asyncHandler(async (req, res) => {
  const { entityType, entityId } = req.params;
  const needed = ENTITY_PERMISSION[entityType] || 'activity.view';
  if (!hasPermission(req.user, needed) && !hasPermission(req.user, 'activity.view')) {
    throw new ApiError(403, 'You do not have permission to view this history');
  }

  const rawLogs = await AuditLog.find({ entityType, entityId: String(entityId) })
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  let logs = rawLogs;
  if (entityType === 'order') {
    const hasViewed = rawLogs.some((l) => l.action === 'order.viewed');
    if (hasViewed) {
      logs = rawLogs.filter((l) => l.action !== 'order.read');
    } else {
      // Keep only the single earliest legacy `order.read` entry (rawLogs is sorted newest first).
      let earliestReadId = null;
      for (let i = rawLogs.length - 1; i >= 0; i -= 1) {
        if (rawLogs[i].action === 'order.read') {
          earliestReadId = String(rawLogs[i]._id);
          break;
        }
      }
      if (earliestReadId) {
        logs = rawLogs
          .filter((l) => l.action !== 'order.read' || String(l._id) === earliestReadId)
          .map((l) =>
            String(l._id) === earliestReadId
              ? {
                  ...l,
                  action: 'order.viewed',
                  summary: l.entityLabel
                    ? `Viewed new order ${l.entityLabel}`
                    : `Viewed new order #${String(entityId).slice(-6)}`,
                }
              : l
          );
      }
    }
  }

  return res.status(200).json(new ApiResponse(200, { logs }, 'Entity history fetched'));
});

/**
 * WordPress-style order notes.
 * - private: staff-only note (shown in the activity timeline)
 * - customer: also appended to the customer-visible order timeline
 */
export const addOrderNote = asyncHandler(async (req, res) => {
  const note = String(req.body?.note || '').trim();
  const type = req.body?.type === 'customer' ? 'customer' : 'private';
  if (note.length < 2) throw new ApiError(400, 'Note cannot be empty');
  if (note.length > 1000) throw new ApiError(400, 'Note is too long (max 1000 characters)');

  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  if (type === 'customer') {
    order.statusHistory.push({
      status: order.orderStatus,
      note: `Note from store: ${note}`,
    });
    await order.save();
  }

  await logActivity(req, {
    action: 'order.note_added',
    category: 'order',
    entityType: 'order',
    entityId: order._id,
    entityLabel: order.orderNumber,
    summary: `${type === 'customer' ? 'Customer note' : 'Private note'} added to order ${order.orderNumber}`,
    meta: { type, note },
  });

  return res.status(201).json(new ApiResponse(201, { type, note }, 'Note added'));
});
