import { apiClient } from './axios';

export const metaAdsApi = {
  getConfig: async () => {
    const { data } = await apiClient.get('/meta-ads/config');
    return data.data.config;
  },

  updateConfig: async (payload) => {
    const { data } = await apiClient.put('/meta-ads/config', payload);
    return data.data.config;
  },

  testConnection: async () => {
    const { data } = await apiClient.post('/meta-ads/test-connection');
    return data.data;
  },

  getAdAccounts: async () => {
    const { data } = await apiClient.get('/meta-ads/ad-accounts');
    return data.data;
  },

  getActiveStatus: async () => {
    const { data } = await apiClient.get('/meta-ads/active-status');
    return data.data;
  },

  switchAdAccount: async (adAccountId) => {
    const { data } = await apiClient.post('/meta-ads/switch-account', { adAccountId });
    return data.data.config;
  },

  refreshCache: async () => {
    const { data } = await apiClient.post('/meta-ads/refresh');
    return data.data;
  },

  getOverview: async (params = {}) => {
    const { data } = await apiClient.get('/meta-ads/overview', { params });
    return data.data;
  },

  getCampaigns: async (params = {}) => {
    const { data } = await apiClient.get('/meta-ads/campaigns', { params });
    return data.data.campaigns;
  },

  getAdSets: async (params = {}) => {
    const { data } = await apiClient.get('/meta-ads/adsets', { params });
    return data.data.adSets;
  },

  getAds: async (params = {}) => {
    const { data } = await apiClient.get('/meta-ads/ads', { params });
    return data.data.ads;
  },

  updateStatus: async (entityId, status) => {
    const { data } = await apiClient.patch(`/meta-ads/entity/${entityId}/status`, { status });
    return data.data;
  },

  updateBudget: async (entityId, payload) => {
    const { data } = await apiClient.patch(`/meta-ads/entity/${entityId}/budget`, payload);
    return data.data;
  },

  getEntityDetails: async (entityId, params = {}) => {
    const { data } = await apiClient.get(`/meta-ads/entity/${entityId}/details`, { params });
    return data.data.details;
  },

  updateEntity: async (entityId, payload) => {
    const { data } = await apiClient.patch(`/meta-ads/entity/${entityId}`, payload);
    return data.data;
  },

  quickCreateCampaign: async (payload) => {
    const { data } = await apiClient.post('/meta-ads/campaigns/quick-create', payload);
    return data.data;
  },
};
