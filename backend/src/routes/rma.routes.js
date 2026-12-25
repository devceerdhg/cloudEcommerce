import { Router } from 'express';
import {
  createAdminRmaRequest,
  createCustomerRma,
  getAdminRmaRequests,
  getMyRmaRequests,
  getPublicRmaConfig,
  updateAdminRmaConfig,
  updateAdminRmaRequest,
} from '../controllers/rma.controller.js';
import { optionalProtect, protect, requireAnyPermission, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/config', getPublicRmaConfig);
router.post('/', optionalProtect, createCustomerRma);
router.get('/my', protect, getMyRmaRequests);

router.get('/admin/all', protect, requireStaff, requirePermission('returns.view'), getAdminRmaRequests);
router.post('/admin', protect, requireStaff, requireAnyPermission('returns.process', 'returns.refund_approve'), createAdminRmaRequest);
router.patch('/admin/:id', protect, requireStaff, requireAnyPermission('returns.process', 'returns.refund_approve'), updateAdminRmaRequest);
router.put('/admin/config', protect, requireStaff, requireAnyPermission('returns.refund_approve', 'settings.checkout'), updateAdminRmaConfig);

export default router;
