import { Router } from 'express';
import {
  createStaff,
  getStaffMeta,
  listStaff,
  removeStaffAccess,
  resetStaffPassword,
  revokeStaffSessions,
  updateStaff,
} from '../controllers/staff.controller.js';
import {
  createRole,
  deleteRole,
  listRoles,
  updateRole,
} from '../controllers/role.controller.js';
import {
  addOrderNote,
  exportActivityCsv,
  getActivityStats,
  getEntityActivity,
  listActivity,
} from '../controllers/activity.controller.js';
import { protect, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

// Staff accounts & permissions
router.get('/staff/meta', requirePermission('users.manage'), getStaffMeta);
router.get('/staff', requirePermission('users.manage'), listStaff);
router.post('/staff', requirePermission('users.manage'), createStaff);
router.patch('/staff/:id', requirePermission('users.manage'), updateStaff);
router.post('/staff/:id/reset-password', requirePermission('users.manage'), resetStaffPassword);
router.post('/staff/:id/revoke-sessions', requirePermission('users.manage'), revokeStaffSessions);
router.delete('/staff/:id', requirePermission('users.manage'), removeStaffAccess);

// User Roles & Permissions CRUD
router.get('/roles', requirePermission('users.manage'), listRoles);
router.post('/roles', requirePermission('users.manage'), createRole);
router.patch('/roles/:id', requirePermission('users.manage'), updateRole);
router.delete('/roles/:id', requirePermission('users.manage'), deleteRole);

// Activity log
router.get('/activity', requirePermission('activity.view'), listActivity);
router.get('/activity/stats', requirePermission('activity.view'), getActivityStats);
router.get('/activity/export', requirePermission('activity.view'), exportActivityCsv);
router.get('/activity/entity/:entityType/:entityId', getEntityActivity);

// WordPress-style order notes
router.post('/orders/:id/notes', requirePermission('orders.edit'), addOrderNote);

export default router;
