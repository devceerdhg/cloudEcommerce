import { Order } from '../models/order.model.js';
import { User } from '../models/user.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { ApiError } from '../utils/ApiError.js';
import { cached, invalidate } from '../utils/memoryCache.js';

export const DEFAULT_STAFF_ASSIGNMENT_CONFIG = {
  autoAssignEnabled: false,
  strategy: 'ROUND_ROBIN', // 'ROUND_ROBIN' | 'LEAST_ACTIVE'
  eligibleStaffIds: [],
  lastAssignedIndex: 0,
  commissionEnabled: true,
  commissionTriggerStatus: 'DELIVERED', // 'CONFIRMED' | 'DELIVERED'
  commissionType: 'PERCENTAGE', // 'PERCENTAGE' | 'FIXED_PER_ORDER'
  defaultCommissionValue: 2,
  staffOverrides: {}, // { [staffId]: { type: 'PERCENTAGE'|'FIXED_PER_ORDER', value: Number } }
};

export function normalizeStaffAssignmentConfig(raw = {}) {
  const strategy = raw.strategy === 'LEAST_ACTIVE' ? 'LEAST_ACTIVE' : 'ROUND_ROBIN';
  const trigger = raw.commissionTriggerStatus === 'CONFIRMED' ? 'CONFIRMED' : 'DELIVERED';
  const type = raw.commissionType === 'FIXED_PER_ORDER' ? 'FIXED_PER_ORDER' : 'PERCENTAGE';

  const eligibleStaffIds = Array.isArray(raw.eligibleStaffIds)
    ? [...new Set(raw.eligibleStaffIds.map((id) => String(id || '').trim()).filter((id) => /^[0-9a-fA-F]{24}$/.test(id)))]
    : [];

  const overrides = {};
  if (raw.staffOverrides && typeof raw.staffOverrides === 'object') {
    for (const [k, v] of Object.entries(raw.staffOverrides)) {
      if (!/^[0-9a-fA-F]{24}$/.test(k) || !v || typeof v !== 'object') continue;
      const val = Number(v.value);
      if (!Number.isFinite(val) || val < 0) continue;
      overrides[k] = {
        type: v.type === 'FIXED_PER_ORDER' ? 'FIXED_PER_ORDER' : 'PERCENTAGE',
        value: val,
      };
    }
  }

  return {
    autoAssignEnabled: Boolean(raw.autoAssignEnabled),
    strategy,
    eligibleStaffIds,
    lastAssignedIndex: Math.max(0, Number(raw.lastAssignedIndex ?? 0) || 0),
    commissionEnabled:
      raw.commissionEnabled !== undefined
        ? Boolean(raw.commissionEnabled)
        : DEFAULT_STAFF_ASSIGNMENT_CONFIG.commissionEnabled,
    commissionTriggerStatus: trigger,
    commissionType: type,
    defaultCommissionValue: Math.max(0, Number(raw.defaultCommissionValue ?? 2) || 0),
    staffOverrides: overrides,
  };
}

export async function getStaffAssignmentConfig() {
  return cached('config:staffAssignment', 20 * 1000, async () => {
    const doc = await StoreConfig.findOne({ key: 'default' }).select('staffAssignmentConfig').lean();
    return normalizeStaffAssignmentConfig(doc?.staffAssignmentConfig || {});
  });
}

export async function saveStaffAssignmentConfig(patch = {}) {
  const current = await getStaffAssignmentConfig();
  const next = normalizeStaffAssignmentConfig({ ...current, ...patch });
  await StoreConfig.findOneAndUpdate(
    { key: 'default' },
    { $set: { staffAssignmentConfig: next } },
    { upsert: true, setDefaultsOnInsert: true }
  );
  invalidate('config:');
  return next;
}

export async function listEligibleStaffMembers() {
  return User.find({
    role: { $in: ['ADMIN', 'STAFF', 'MANAGER', 'OPERATOR'] },
    isActive: { $ne: false },
  })
    .select('name email phone role customRoleName avatar')
    .sort({ name: 1 })
    .lean();
}

async function pickNextStaffId(config) {
  const ids = config.eligibleStaffIds || [];
  if (ids.length === 0) return null;

  const activeUsers = await User.find({
    _id: { $in: ids },
    isActive: { $ne: false },
  })
    .select('_id')
    .lean();
  const activeSet = new Set(activeUsers.map((u) => String(u._id)));
  const pool = ids.filter((id) => activeSet.has(String(id)));
  if (pool.length === 0) return null;

  if (config.strategy === 'LEAST_ACTIVE') {
    const counts = await Order.aggregate([
      {
        $match: {
          assignedTo: { $in: activeUsers.map((u) => u._id) },
          orderStatus: { $in: ['PENDING', 'CONFIRMED', 'PROCESSING'] },
        },
      },
      { $group: { _id: '$assignedTo', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
    let bestId = pool[0];
    let bestCount = countMap.get(bestId) || 0;
    for (const id of pool) {
      const c = countMap.get(id) || 0;
      if (c < bestCount) {
        bestCount = c;
        bestId = id;
      }
    }
    return bestId;
  }

  // Round-robin
  const idx = (config.lastAssignedIndex || 0) % pool.length;
  const chosenId = pool[idx];
  const nextIndex = (idx + 1) % pool.length;
  await StoreConfig.findOneAndUpdate(
    { key: 'default' },
    { $set: { 'staffAssignmentConfig.lastAssignedIndex': nextIndex } }
  );
  invalidate('config:');
  return chosenId;
}

export async function assignOrderAutomatically(order) {
  try {
    if (!order?._id || order.assignedTo) return null;
    const config = await getStaffAssignmentConfig();
    if (!config.autoAssignEnabled || !config.eligibleStaffIds?.length) return null;

    const chosenStaffId = await pickNextStaffId(config);
    if (!chosenStaffId) return null;

    await Order.updateOne(
      { _id: order._id },
      {
        $set: {
          assignedTo: chosenStaffId,
          assignedAt: new Date(),
          assignedMode: 'AUTO',
        },
      }
    );
    return chosenStaffId;
  } catch {
    return null;
  }
}

export async function manuallyAssignOrder(orderId, staffId = null) {
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found');

  if (!staffId) {
    order.assignedTo = null;
    order.assignedAt = null;
    order.assignedMode = '';
    await order.save();
    return order;
  }

  const staff = await User.findById(staffId).select('_id name role').lean();
  if (!staff) throw new ApiError(404, 'Staff member not found');

  order.assignedTo = staff._id;
  order.assignedAt = new Date();
  order.assignedMode = 'MANUAL';
  order.statusHistory.push({
    status: order.orderStatus,
    note: `Order assigned to ${staff.name}`,
    updatedAt: new Date(),
  });
  await order.save();
  return order;
}

export async function autoDistributeUnassignedOrders() {
  const config = await getStaffAssignmentConfig();
  if (!config.eligibleStaffIds?.length) {
    throw new ApiError(400, 'Please select at least one eligible staff member first');
  }

  const unassigned = await Order.find({
    assignedTo: null,
    orderStatus: { $in: ['PENDING', 'CONFIRMED', 'PROCESSING'] },
  })
    .select('_id')
    .sort({ createdAt: 1 })
    .limit(200)
    .lean();

  let assignedCount = 0;
  for (const ord of unassigned) {
    const chosenId = await pickNextStaffId(config);
    if (!chosenId) break;
    await Order.updateOne(
      { _id: ord._id },
      {
        $set: {
          assignedTo: chosenId,
          assignedAt: new Date(),
          assignedMode: 'AUTO',
        },
      }
    );
    config.lastAssignedIndex = ((config.lastAssignedIndex || 0) + 1) % config.eligibleStaffIds.length;
    assignedCount += 1;
  }

  return { assignedCount, totalPendingUnassigned: unassigned.length };
}

const RANGE_DAYS = { '7d': 7, '30d': 30, '90d': 90, '365d': 365 };
const DAY_MS = 24 * 60 * 60 * 1000;

export async function getStaffCommissionReport({ range = '30d' } = {}) {
  const config = await getStaffAssignmentConfig();
  const days = RANGE_DAYS[range] || 30;
  const startDate = new Date(Date.now() - days * DAY_MS);

  const [staffList, orders] = await Promise.all([
    listEligibleStaffMembers(),
    Order.find({
      assignedTo: { $ne: null },
      createdAt: { $gte: startDate },
    })
      .select('assignedTo orderStatus totalAmount createdAt')
      .lean(),
  ]);

  const staffMap = new Map(
    staffList.map((s) => [
      String(s._id),
      {
        staffId: String(s._id),
        name: s.name || s.email,
        email: s.email || '',
        role: s.customRoleName || s.role || 'STAFF',
        assignedOrders: 0,
        pending: 0,
        confirmed: 0,
        delivered: 0,
        cancelled: 0,
        eligibleOrders: 0,
        totalRevenue: 0,
        eligibleRevenue: 0,
        commissionType: config.staffOverrides?.[String(s._id)]?.type || config.commissionType,
        commissionValue:
          config.staffOverrides?.[String(s._id)]?.value ?? config.defaultCommissionValue,
        earnedCommission: 0,
      },
    ])
  );

  for (const o of orders) {
    const sid = String(o.assignedTo);
    if (!staffMap.has(sid)) continue;
    const row = staffMap.get(sid);
    const amt = Number(o.totalAmount || 0);

    row.assignedOrders += 1;
    if (o.orderStatus === 'DELIVERED') row.delivered += 1;
    else if (o.orderStatus === 'CANCELLED') row.cancelled += 1;
    else if (['CONFIRMED', 'PROCESSING', 'SHIPPED'].includes(o.orderStatus)) row.confirmed += 1;
    else row.pending += 1;

    if (o.orderStatus !== 'CANCELLED') {
      row.totalRevenue += amt;
    }

    const isEligible =
      config.commissionTriggerStatus === 'CONFIRMED'
        ? ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(o.orderStatus)
        : o.orderStatus === 'DELIVERED';

    if (isEligible) {
      row.eligibleOrders += 1;
      row.eligibleRevenue += amt;
    }
  }

  const rows = [...staffMap.values()]
    .map((r) => {
      if (config.commissionEnabled && r.eligibleOrders > 0) {
        r.earnedCommission =
          r.commissionType === 'FIXED_PER_ORDER'
            ? Math.round(r.eligibleOrders * r.commissionValue)
            : Math.round((r.eligibleRevenue * r.commissionValue) / 100);
      }
      r.totalRevenue = Math.round(r.totalRevenue);
      r.eligibleRevenue = Math.round(r.eligibleRevenue);
      return r;
    })
    .sort((a, b) => b.earnedCommission - a.earnedCommission || b.assignedOrders - a.assignedOrders);

  const summary = {
    totalAssignedOrders: rows.reduce((s, r) => s + r.assignedOrders, 0),
    totalEligibleOrders: rows.reduce((s, r) => s + r.eligibleOrders, 0),
    totalCommissionPayable: rows.reduce((s, r) => s + r.earnedCommission, 0),
    eligiblePoolCount: (config.eligibleStaffIds || []).length,
  };

  return { range, config, summary, rows };
}
