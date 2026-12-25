import { Router } from 'express';
import {
  createCampaign,
  getAccessibleAdAccounts,
  getAdSets,
  getAds,
  getCampaigns,
  getEntityDetails,
  getMetaActiveStatus,
  getMetaAdsConfig,
  getOverview,
  patchEntity,
  patchEntityBudget,
  patchEntityStatus,
  refreshMetaAdsCache,
  saveMetaAdsConfig,
  switchAdAccount,
  testMetaAdsConnection,
} from '../controllers/metaAds.controller.js';
import { protect, requireAnyPermission, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

router.get('/config', requireAnyPermission('meta_ads.view', 'meta_ads.config'), getMetaAdsConfig);
router.put('/config', requirePermission('meta_ads.config'), saveMetaAdsConfig);
router.post('/test-connection', requirePermission('meta_ads.config'), testMetaAdsConnection);
router.get('/ad-accounts', requireAnyPermission('meta_ads.view', 'meta_ads.config'), getAccessibleAdAccounts);
router.get('/active-status', requireAnyPermission('meta_ads.view', 'meta_ads.config'), getMetaActiveStatus);
router.post('/switch-account', requirePermission('meta_ads.config'), switchAdAccount);
router.post('/refresh', requirePermission('meta_ads.config'), refreshMetaAdsCache);

router.get('/overview', requireAnyPermission('meta_ads.view', 'meta_ads.config'), getOverview);
router.get('/campaigns', requireAnyPermission('meta_ads.view', 'meta_ads.config'), getCampaigns);
router.get('/adsets', requireAnyPermission('meta_ads.view', 'meta_ads.config'), getAdSets);
router.get('/ads', requireAnyPermission('meta_ads.view', 'meta_ads.config'), getAds);

router.get('/entity/:entityId/details', requireAnyPermission('meta_ads.view', 'meta_ads.config'), getEntityDetails);
router.patch('/entity/:entityId', requirePermission('meta_ads.config'), patchEntity);
router.patch('/entity/:entityId/status', requirePermission('meta_ads.config'), patchEntityStatus);
router.patch('/entity/:entityId/budget', requirePermission('meta_ads.config'), patchEntityBudget);
router.post('/campaigns/quick-create', requirePermission('meta_ads.config'), createCampaign);

export default router;
