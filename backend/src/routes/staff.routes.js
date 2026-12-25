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
  duplicateRole,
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
import {
  protect,
  requireAnyPermission,
  requirePermission,
  requireStaff,
} from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

// Staff accounts & permissions
router.get('/staff/meta', requireAnyPermission('staff.view', 'roles.view', 'users.manage'), getStaffMeta);
router.get('/staff', requireAnyPermission('staff.view', 'users.manage'), listStaff);
router.post('/staff', requireAnyPermission('staff.create_edit', 'users.manage'), createStaff);
router.patch('/staff/:id', requireAnyPermission('staff.create_edit', 'users.manage'), updateStaff);
router.post('/staff/:id/reset-password', requireAnyPermission('staff.suspend_security', 'users.manage'), resetStaffPassword);
router.post('/staff/:id/revoke-sessions', requireAnyPermission('staff.suspend_security', 'users.manage'), revokeStaffSessions);
router.delete('/staff/:id', requireAnyPermission('staff.delete', 'users.manage'), removeStaffAccess);

// User Roles & Permissions CRUD
router.get('/roles', requireAnyPermission('roles.view', 'roles.manage', 'users.manage'), listRoles);
router.post('/roles', requireAnyPermission('roles.manage', 'users.manage'), createRole);
router.post('/roles/:id/duplicate', requireAnyPermission('roles.manage', 'users.manage'), duplicateRole);
router.patch('/roles/:id', requireAnyPermission('roles.manage', 'users.manage'), updateRole);
router.delete('/roles/:id', requireAnyPermission('roles.manage', 'users.manage'), deleteRole);

// Activity log
router.get('/activity', requirePermission('activity.view'), listActivity);
router.get('/activity/stats', requirePermission('activity.view'), getActivityStats);
router.get('/activity/export', requireAnyPermission('activity.export', 'activity.view'), exportActivityCsv);
router.get('/activity/entity/:entityType/:entityId', getEntityActivity);

// WordPress-style order notes
router.post('/orders/:id/notes', requireAnyPermission('orders.notes_manage', 'orders.edit'), addOrderNote);

export default router;
