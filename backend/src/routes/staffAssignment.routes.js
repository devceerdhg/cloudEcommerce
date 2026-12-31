import { Router } from 'express';
import {
  autoDistributeUnassignedOrders,
  getStaffAssignmentConfig,
  getStaffCommissionReport,
  listEligibleStaffMembers,
  manuallyAssignOrder,
  saveStaffAssignmentConfig,
} from '../services/staffAssignment.service.js';
import { hasPermission } from '../config/permissions.js';
import { logActivity } from '../services/audit.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import {
  protect,
  requireAnyPermission,
  requirePermission,
  requireStaff,
} from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

router.get(
  '/config',
  requireAnyPermission('commissions.rules_manage', 'orders.assign', 'commissions.view_all'),
  asyncHandler(async (_req, res) => {
    const config = await getStaffAssignmentConfig();
    return res.status(200).json(new ApiResponse(200, { config }, 'Staff assignment config loaded'));
  })
);

router.patch(
  '/config',
  requirePermission('commissions.rules_manage'),
  asyncHandler(async (req, res) => {
    const config = await saveStaffAssignmentConfig(req.body || {});
    return res.status(200).json(new ApiResponse(200, { config }, 'Staff assignment config saved'));
  })
);

router.get(
  '/eligible-staff',
  requireAnyPermission('orders.assign', 'orders.claim', 'commissions.rules_manage', 'staff.view'),
  asyncHandler(async (_req, res) => {
    const staff = await listEligibleStaffMembers();
    return res.status(200).json(new ApiResponse(200, { staff }, 'Eligible staff loaded'));
  })
);

router.get(
  '/report',
  requireAnyPermission('commissions.view_all', 'commissions.view_own'),
  asyncHandler(async (req, res) => {
    const range = String(req.query.range || '30d');
    const report = await getStaffCommissionReport({ range });
    if (!hasPermission(req.user, 'commissions.view_all')) {
      const uid = String(req.user._id);
      const ownRows = (report.rows || []).filter((r) => String(r.staffId) === uid);
      report.rows = ownRows;
      report.summary = {
        totalAssignedOrders: ownRows.reduce((s, r) => s + r.assignedOrders, 0),
        totalEligibleOrders: ownRows.reduce((s, r) => s + r.eligibleOrders, 0),
        totalCommissionPayable: ownRows.reduce((s, r) => s + r.earnedCommission, 0),
        eligiblePoolCount: ownRows.length,
      };
    }
    return res.status(200).json(new ApiResponse(200, report, 'Staff commission report loaded'));
  })
);

router.post(
  '/auto-distribute',
  requireAnyPermission('orders.assign', 'orders.bulk_action'),
  asyncHandler(async (_req, res) => {
    const result = await autoDistributeUnassignedOrders();
    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          result,
          `Assigned ${result.assignedCount} unassigned order(s)`
        )
      );
  })
);

router.patch(
  '/orders/:orderId/assign',
  requireAnyPermission('orders.assign', 'orders.claim'),
  asyncHandler(async (req, res) => {
    const { staffId = null } = req.body || {};
    if (!hasPermission(req.user, 'orders.assign')) {
      if (!staffId || String(staffId) !== String(req.user._id)) {
        throw new ApiError(403, 'You can only claim orders for yourself.');
      }
    }
    const order = await manuallyAssignOrder(req.params.orderId, staffId);
    const lastNote = Array.isArray(order?.statusHistory)
      ? order.statusHistory[order.statusHistory.length - 1]?.note || ''
      : '';
    const assignedName = lastNote.startsWith('Order assigned to ')
      ? lastNote.slice('Order assigned to '.length).trim()
      : 'staff member';
    const orderLabel = order?.orderNumber || `#${String(req.params.orderId).slice(-6)}`;
    await logActivity(req, {
      action: 'order.assigned',
      category: 'order',
      entityType: 'order',
      entityId: order?._id || req.params.orderId,
      entityLabel: order?.orderNumber || '',
      summary: staffId
        ? `Assigned order ${orderLabel} to ${assignedName}`
        : `Unassigned order ${orderLabel}`,
    });
    return res.status(200).json(new ApiResponse(200, { order }, 'Order assignment updated'));
  })
);

export default router;
