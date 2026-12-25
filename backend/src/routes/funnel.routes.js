import { Router } from 'express';
import {
  aiCloneFunnel,
  aiEditRawHtml,
  createFunnel,
  deleteFunnel,
  duplicateFunnel,
  getAdminFunnelById,
  getAdminFunnels,
  getAiCloneFunnelJobStatus,
  getFunnelBySlug,
  placeFunnelOrder,
  startAiCloneFunnelJob,
  updateFunnel,
  updateFunnelStatus,
} from '../controllers/funnel.controller.js';
import {
  optionalProtect,
  protect,
  requireAnyPermission,
  requirePermission,
  requireStaff,
} from '../middlewares/auth.middleware.js';
import { uploadMemory } from '../middlewares/upload.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  createFunnelOrderSchema,
  createFunnelSchema,
  updateFunnelSchema,
  updateFunnelStatusSchema,
} from '../validators/funnel.validator.js';

const router = Router();

const aiCloneUpload = uploadMemory.fields([
  { name: 'screenshot', maxCount: 1 },
  { name: 'screenshots', maxCount: 4 },
]);

// Public standalone funnel endpoints
router.get('/slug/:slug', optionalProtect, getFunnelBySlug);
router.post('/slug/:slug/order', optionalProtect, validate(createFunnelOrderSchema), placeFunnelOrder);

// Shared AI Page & Funnel Cloner endpoints (accessible to both Funnel & CMS Page managers)
router.post(
  '/admin/ai-clone/start',
  protect,
  requireAnyPermission('funnels.ai_cloner', 'pages.manage'),
  aiCloneUpload,
  startAiCloneFunnelJob
);
router.get(
  '/admin/ai-clone/jobs/:jobId',
  protect,
  requireAnyPermission('funnels.ai_cloner', 'pages.manage'),
  getAiCloneFunnelJobStatus
);
router.post(
  '/admin/ai-clone',
  protect,
  requireAnyPermission('funnels.ai_cloner', 'pages.manage'),
  aiCloneUpload,
  aiCloneFunnel
);
router.post(
  '/admin/ai-edit-html',
  protect,
  requireAnyPermission('funnels.ai_cloner', 'pages.manage'),
  aiEditRawHtml
);

// Admin funnel builder endpoints
router.use(protect, requireStaff);
router.get('/admin', requirePermission('funnels.view'), getAdminFunnels);
router.post('/admin', requirePermission('funnels.create_edit'), validate(createFunnelSchema), createFunnel);
router.get('/admin/:id', requirePermission('funnels.view'), getAdminFunnelById);
router.patch('/admin/:id', requirePermission('funnels.create_edit'), validate(updateFunnelSchema), updateFunnel);
router.patch('/admin/:id/status', requirePermission('funnels.publish_delete'), validate(updateFunnelStatusSchema), updateFunnelStatus);
router.post('/admin/:id/duplicate', requirePermission('funnels.create_edit'), duplicateFunnel);
router.delete('/admin/:id', requirePermission('funnels.publish_delete'), deleteFunnel);

export default router;
