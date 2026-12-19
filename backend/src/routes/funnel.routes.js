import { Router } from 'express';
import {
  aiCloneFunnel,
  createFunnel,
  deleteFunnel,
  duplicateFunnel,
  getAdminFunnelById,
  getAdminFunnels,
  getFunnelBySlug,
  placeFunnelOrder,
  updateFunnel,
  updateFunnelStatus,
} from '../controllers/funnel.controller.js';
import { requirePermission, requireStaff, optionalProtect, protect } from '../middlewares/auth.middleware.js';
import { uploadMemory } from '../middlewares/upload.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  createFunnelOrderSchema,
  createFunnelSchema,
  updateFunnelSchema,
  updateFunnelStatusSchema,
} from '../validators/funnel.validator.js';

const router = Router();

// Public standalone funnel endpoints
router.get('/slug/:slug', optionalProtect, getFunnelBySlug);
router.post('/slug/:slug/order', optionalProtect, validate(createFunnelOrderSchema), placeFunnelOrder);

// Admin funnel builder endpoints
router.use(protect, requirePermission('campaigns.manage'));
router.get('/admin', getAdminFunnels);
router.post('/admin/ai-clone', uploadMemory.single('screenshot'), aiCloneFunnel);
router.post('/admin', validate(createFunnelSchema), createFunnel);
router.get('/admin/:id', getAdminFunnelById);
router.patch('/admin/:id', validate(updateFunnelSchema), updateFunnel);
router.patch('/admin/:id/status', validate(updateFunnelStatusSchema), updateFunnelStatus);
router.post('/admin/:id/duplicate', duplicateFunnel);
router.delete('/admin/:id', deleteFunnel);

export default router;
