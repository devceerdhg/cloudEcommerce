import { Router } from 'express';
import {
  createStaff,
  getStaffMeta,
  impersonateUser,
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
  authorize,
  protect,
  requireAnyPermission,
  requirePermission,
  requireStaff,
} from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

// Staff accounts & permissions
router.get('/staff/meta', requireAnyPermission('staff.view', 'roles.view'), getStaffMeta);
router.get('/staff', requirePermission('staff.view'), listStaff);
router.post('/staff', requirePermission('staff.create_edit'), createStaff);
router.patch('/staff/:id', requirePermission('staff.create_edit'), updateStaff);
router.post('/staff/:id/reset-password', requirePermission('staff.suspend_security'), resetStaffPassword);
router.post('/staff/:id/revoke-sessions', requirePermission('staff.suspend_security'), revokeStaffSessions);
router.post('/staff/:id/impersonate', authorize('ADMIN'), impersonateUser);
router.delete('/staff/:id', requirePermission('staff.delete'), removeStaffAccess);

// User Roles & Permissions CRUD
router.get('/roles', requireAnyPermission('roles.view', 'roles.manage'), listRoles);
router.post('/roles', requirePermission('roles.manage'), createRole);
router.post('/roles/:id/duplicate', requirePermission('roles.manage'), duplicateRole);
router.patch('/roles/:id', requirePermission('roles.manage'), updateRole);
router.delete('/roles/:id', requirePermission('roles.manage'), deleteRole);

// Activity log
router.get('/activity', requirePermission('activity.view'), listActivity);
router.get('/activity/stats', requirePermission('activity.view'), getActivityStats);
router.get('/activity/export', requireAnyPermission('activity.export', 'activity.view'), exportActivityCsv);
router.get('/activity/entity/:entityType/:entityId', getEntityActivity);

// WordPress-style order notes
router.post('/orders/:id/notes', requirePermission('orders.notes_manage'), addOrderNote);

export default router;
