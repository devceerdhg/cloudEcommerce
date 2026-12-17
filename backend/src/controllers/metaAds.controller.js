import {
  clearMetaAdsCache,
  createQuickMetaCampaign,
  getActiveAdsIndicator,
  getMetaAdsOverview,
  getMetaEntityDetails,
  getOrCreateMetaAdsConfig,
  listAccessibleAdAccounts,
  listMetaAdSets,
  listMetaAds,
  listMetaCampaigns,
  sanitizeConfigForClient,
  switchActiveAdAccount,
  testAndDiscoverMetaAssets,
  updateMetaAdsConfig,
  updateMetaEntity,
  updateMetaEntityBudget,
  updateMetaEntityStatus,
} from '../services/metaAds.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getMetaAdsConfig = asyncHandler(async (_req, res) => {
  const doc = await getOrCreateMetaAdsConfig();
  return res.status(200).json(
    new ApiResponse(200, { config: sanitizeConfigForClient(doc) }, 'Meta Ads config fetched')
  );
});

export const saveMetaAdsConfig = asyncHandler(async (req, res) => {
  const doc = await updateMetaAdsConfig(req.body || {});
  return res.status(200).json(
    new ApiResponse(200, { config: sanitizeConfigForClient(doc) }, 'Meta Ads config updated')
  );
});

export const testMetaAdsConnection = asyncHandler(async (_req, res) => {
  const result = await testAndDiscoverMetaAssets();
  return res.status(200).json(
    new ApiResponse(200, result, 'Connected to Meta Marketing API')
  );
});

export const getAccessibleAdAccounts = asyncHandler(async (_req, res) => {
  const result = await listAccessibleAdAccounts();
  return res.status(200).json(
    new ApiResponse(200, result, 'Accessible Meta Ad Accounts fetched')
  );
});

export const getMetaActiveStatus = asyncHandler(async (_req, res) => {
  const result = await getActiveAdsIndicator();
  return res.status(200).json(
    new ApiResponse(200, result, 'Meta active ads status fetched')
  );
});

export const switchAdAccount = asyncHandler(async (req, res) => {
  const config = await switchActiveAdAccount(req.body?.adAccountId);
  return res.status(200).json(
    new ApiResponse(200, { config }, `Switched to ${config.accountName || config.adAccountId}`)
  );
});

export const getOverview = asyncHandler(async (req, res) => {
  const { datePreset = 'last_7d', since = '', until = '' } = req.query;
  const overview = await getMetaAdsOverview({ datePreset, since, until });
  return res.status(200).json(new ApiResponse(200, overview, 'Meta Ads overview fetched'));
});

export const getCampaigns = asyncHandler(async (req, res) => {
  const { datePreset = 'last_7d', since = '', until = '' } = req.query;
  const campaigns = await listMetaCampaigns({ datePreset, since, until });
  return res.status(200).json(new ApiResponse(200, { campaigns }, 'Meta campaigns fetched'));
});

export const getAdSets = asyncHandler(async (req, res) => {
  const { campaignId = '', datePreset = 'last_7d', since = '', until = '' } = req.query;
  const adSets = await listMetaAdSets({ campaignId, datePreset, since, until });
  return res.status(200).json(new ApiResponse(200, { adSets }, 'Meta ad sets fetched'));
});

export const getAds = asyncHandler(async (req, res) => {
  const { campaignId = '', adSetId = '', datePreset = 'last_7d', since = '', until = '' } = req.query;
  const ads = await listMetaAds({ campaignId, adSetId, datePreset, since, until });
  return res.status(200).json(new ApiResponse(200, { ads }, 'Meta ads fetched'));
});

export const patchEntityStatus = asyncHandler(async (req, res) => {
  const { entityId } = req.params;
  const { status } = req.body || {};
  const result = await updateMetaEntityStatus(entityId, status);
  return res.status(200).json(new ApiResponse(200, { result }, 'Meta entity status updated'));
});

export const patchEntityBudget = asyncHandler(async (req, res) => {
  const { entityId } = req.params;
  const result = await updateMetaEntityBudget(entityId, req.body || {});
  return res.status(200).json(new ApiResponse(200, { result }, 'Meta entity budget updated'));
});

export const getEntityDetails = asyncHandler(async (req, res) => {
  const { entityId } = req.params;
  const { entityType = 'campaigns', datePreset = 'last_7d', since = '', until = '' } = req.query;
  const details = await getMetaEntityDetails(entityId, { entityType, datePreset, since, until });
  return res.status(200).json(new ApiResponse(200, { details }, 'Meta entity details fetched'));
});

export const patchEntity = asyncHandler(async (req, res) => {
  const { entityId } = req.params;
  const result = await updateMetaEntity(entityId, req.body || {});
  return res.status(200).json(new ApiResponse(200, { result }, 'Meta entity updated'));
});

export const createCampaign = asyncHandler(async (req, res) => {
  const result = await createQuickMetaCampaign(req.body || {});
  return res.status(201).json(new ApiResponse(201, result, 'Meta campaign created'));
});

export const refreshMetaAdsCache = asyncHandler(async (_req, res) => {
  clearMetaAdsCache();
  return res.status(200).json(new ApiResponse(200, { cleared: true }, 'Meta Ads cache refreshed'));
});
