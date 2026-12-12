import { apiClient } from './axios';

export const campaignApi = {
  // Public
  getActiveCampaigns: async () => {
    const { data } = await apiClient.get('/campaigns/active');
    return data.data.campaigns || [];
  },

  getCampaignBySlug: async (slug) => {
    const { data } = await apiClient.get(`/campaigns/slug/${encodeURIComponent(slug)}`);
    return data.data;
  },

  evaluateCart: async ({ items = [], paymentMethod = null, campaignSlug = null } = {}) => {
    const { data } = await apiClient.post('/campaigns/evaluate', {
      items,
      paymentMethod,
      campaignSlug,
    });
    return data.data;
  },

  // Admin
  getAdminCampaigns: async () => {
    const { data } = await apiClient.get('/campaigns/admin/all');
    return data.data;
  },

  getAdminCampaignById: async (id) => {
    const { data } = await apiClient.get(`/campaigns/admin/${id}`);
    return data.data.campaign;
  },

  createCampaign: async (payload) => {
    const { data } = await apiClient.post('/campaigns', payload);
    return data.data.campaign;
  },

  updateCampaign: async (id, payload) => {
    const { data } = await apiClient.patch(`/campaigns/${id}`, payload);
    return data.data.campaign;
  },

  updateStatus: async (id, status) => {
    const { data } = await apiClient.patch(`/campaigns/${id}/status`, { status });
    return data.data.campaign;
  },

  duplicateCampaign: async (id) => {
    const { data } = await apiClient.post(`/campaigns/${id}/duplicate`);
    return data.data.campaign;
  },

  deleteCampaign: async (id) => {
    const { data } = await apiClient.delete(`/campaigns/${id}`);
    return data;
  },
};
