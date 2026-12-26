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
import { requireModule, softModuleGate } from '../middlewares/moduleGate.middleware.js';
import { ApiResponse } from '../utils/ApiResponse.js';

const router = Router();

router.get(
  '/config',
  softModuleGate('rma_returns', (_req, res) =>
    res.status(200).json(new ApiResponse(200, { config: { enabled: false } }, 'OK'))
  ),
  getPublicRmaConfig
);
router.post('/', requireModule('rma_returns'), optionalProtect, createCustomerRma);
router.get(
  '/my',
  protect,
  softModuleGate('rma_returns', (_req, res) =>
    res.status(200).json(new ApiResponse(200, { requests: [] }, 'OK'))
  ),
  getMyRmaRequests
);

router.get('/admin/all', protect, requireStaff, requireModule('rma_returns'), requirePermission('returns.view'), getAdminRmaRequests);
router.post('/admin', protect, requireStaff, requireModule('rma_returns'), requireAnyPermission('returns.process', 'returns.refund_approve'), createAdminRmaRequest);
router.patch('/admin/:id', protect, requireStaff, requireModule('rma_returns'), requireAnyPermission('returns.process', 'returns.refund_approve'), updateAdminRmaRequest);
router.put('/admin/config', protect, requireStaff, requireModule('rma_returns'), requireAnyPermission('returns.refund_approve', 'settings.checkout'), updateAdminRmaConfig);

export default router;
