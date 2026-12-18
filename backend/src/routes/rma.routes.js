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
import { optionalProtect, protect, requirePermission } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/config', getPublicRmaConfig);
router.post('/', optionalProtect, createCustomerRma);
router.get('/my', protect, getMyRmaRequests);

router.get('/admin/all', protect, requirePermission('orders.view'), getAdminRmaRequests);
router.post('/admin', protect, requirePermission('orders.edit'), createAdminRmaRequest);
router.patch('/admin/:id', protect, requirePermission('orders.edit'), updateAdminRmaRequest);
router.put('/admin/config', protect, requirePermission('settings.manage'), updateAdminRmaConfig);

export default router;
