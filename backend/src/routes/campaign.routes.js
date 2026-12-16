import { Router } from 'express';
import {
  createCampaign,
  deleteCampaign,
  duplicateCampaign,
  evaluateCartCampaigns,
  getAdminCampaignById,
  getAdminCampaigns,
  getCampaignBySlug,
  getPublicActiveCampaigns,
  updateCampaign,
  updateCampaignStatus,
} from '../controllers/campaign.controller.js';
import { requirePermission, requireStaff, optionalProtect, protect } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  createCampaignSchema,
  evaluateCartCampaignSchema,
  updateCampaignSchema,
  updateCampaignStatusSchema,
} from '../validators/campaign.validator.js';

const router = Router();

// Public storefront endpoints
router.get('/active', getPublicActiveCampaigns);
router.get('/slug/:slug', getCampaignBySlug);
router.post('/evaluate', optionalProtect, validate(evaluateCartCampaignSchema), evaluateCartCampaigns);

// Admin endpoints
router.use(protect, requirePermission('campaigns.manage'));
router.get('/admin/all', getAdminCampaigns);
router.get('/admin/:id', getAdminCampaignById);
router.post('/', validate(createCampaignSchema), createCampaign);
router.patch('/:id', validate(updateCampaignSchema), updateCampaign);
router.patch('/:id/status', validate(updateCampaignStatusSchema), updateCampaignStatus);
router.post('/:id/duplicate', duplicateCampaign);
router.delete('/:id', deleteCampaign);

export default router;
