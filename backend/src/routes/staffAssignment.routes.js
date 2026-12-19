import { Router } from 'express';
import {
  autoDistributeUnassignedOrders,
  getStaffAssignmentConfig,
  getStaffCommissionReport,
  listEligibleStaffMembers,
  manuallyAssignOrder,
  saveStaffAssignmentConfig,
} from '../services/staffAssignment.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import {
  protect,
  requireAnyPermission,
  requireStaff,
} from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

router.get(
  '/config',
  requireAnyPermission('users.manage', 'orders.view', 'settings.manage'),
  asyncHandler(async (_req, res) => {
    const config = await getStaffAssignmentConfig();
    return res.status(200).json(new ApiResponse(200, { config }, 'Staff assignment config loaded'));
  })
);

router.patch(
  '/config',
  requireAnyPermission('users.manage', 'settings.manage'),
  asyncHandler(async (req, res) => {
    const config = await saveStaffAssignmentConfig(req.body || {});
    return res.status(200).json(new ApiResponse(200, { config }, 'Staff assignment config saved'));
  })
);

router.get(
  '/eligible-staff',
  requireAnyPermission('users.manage', 'orders.view', 'orders.edit'),
  asyncHandler(async (_req, res) => {
    const staff = await listEligibleStaffMembers();
    return res.status(200).json(new ApiResponse(200, { staff }, 'Eligible staff loaded'));
  })
);

router.get(
  '/report',
  requireAnyPermission('users.manage', 'analytics.view', 'orders.view'),
  asyncHandler(async (req, res) => {
    const range = String(req.query.range || '30d');
    const report = await getStaffCommissionReport({ range });
    return res.status(200).json(new ApiResponse(200, report, 'Staff commission report loaded'));
  })
);

router.post(
  '/auto-distribute',
  requireAnyPermission('users.manage', 'orders.edit'),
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
  requireAnyPermission('users.manage', 'orders.edit', 'orders.status'),
  asyncHandler(async (req, res) => {
    const { staffId = null } = req.body || {};
    const order = await manuallyAssignOrder(req.params.orderId, staffId);
    return res.status(200).json(new ApiResponse(200, { order }, 'Order assignment updated'));
  })
);

export default router;
