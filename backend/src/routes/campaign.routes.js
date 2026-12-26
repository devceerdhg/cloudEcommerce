import { Router } from 'express';
import { publicCache } from '../utils/memoryCache.js';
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
import { requirePermission, optionalProtect, protect } from '../middlewares/auth.middleware.js';
import { requireModule, softModuleGate } from '../middlewares/moduleGate.middleware.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  createCampaignSchema,
  evaluateCartCampaignSchema,
  updateCampaignSchema,
  updateCampaignStatusSchema,
} from '../validators/campaign.validator.js';

const router = Router();

// Public storefront endpoints (soft-gated so disabled module never shows 403 error to shoppers)
router.get(
  '/active',
  softModuleGate('campaigns_coupons', (_req, res) =>
    res.status(200).json(new ApiResponse(200, { campaigns: [] }, 'No active campaigns'))
  ),
  publicCache(30),
  getPublicActiveCampaigns
);
router.get(
  '/slug/:slug',
  softModuleGate('campaigns_coupons', (_req, _res, next) => next(new ApiError(404, 'Campaign not found'))),
  publicCache(30),
  getCampaignBySlug
);
router.post(
  '/evaluate',
  softModuleGate('campaigns_coupons', (_req, res) =>
    res.status(200).json(
      new ApiResponse(
        200,
        {
          appliedCampaigns: [],
          campaignDiscountAmount: 0,
          freeShippingUnlocked: false,
          giftItems: [],
          bogoDiscounts: [],
          checkoutBlockers: [],
        },
        'OK'
      )
    )
  ),
  optionalProtect,
  validate(evaluateCartCampaignSchema),
  evaluateCartCampaigns
);

// Admin endpoints
router.use(protect, requireModule('campaigns_coupons'), requirePermission('campaigns.manage'));
router.get('/admin/all', getAdminCampaigns);
router.get('/admin/:id', getAdminCampaignById);
router.post('/', validate(createCampaignSchema), createCampaign);
router.patch('/:id', validate(updateCampaignSchema), updateCampaign);
router.patch('/:id/status', validate(updateCampaignStatusSchema), updateCampaignStatus);
router.post('/:id/duplicate', duplicateCampaign);
router.delete('/:id', deleteCampaign);

export default router;
