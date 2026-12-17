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
import { protect, requirePermission } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect);
router.use(requirePermission('campaigns.manage'));

router.get('/config', getMetaAdsConfig);
router.put('/config', saveMetaAdsConfig);
router.post('/test-connection', testMetaAdsConnection);
router.get('/ad-accounts', getAccessibleAdAccounts);
router.get('/active-status', getMetaActiveStatus);
router.post('/switch-account', switchAdAccount);
router.post('/refresh', refreshMetaAdsCache);

router.get('/overview', getOverview);
router.get('/campaigns', getCampaigns);
router.get('/adsets', getAdSets);
router.get('/ads', getAds);

router.get('/entity/:entityId/details', getEntityDetails);
router.patch('/entity/:entityId', patchEntity);
router.patch('/entity/:entityId/status', patchEntityStatus);
router.patch('/entity/:entityId/budget', patchEntityBudget);
router.post('/campaigns/quick-create', createCampaign);

export default router;
