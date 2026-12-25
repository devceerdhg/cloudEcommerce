import { apiClient } from './axios';

export const upsellApi = {
  // Public storefront
  getOrderUpsells: async (orderNumber, token = '') => {
    const { data } = await apiClient.get(`/upsells/order/${encodeURIComponent(orderNumber)}`, {
      headers: token ? { 'x-order-token': token } : undefined,
    });
    return data.data;
  },

  recordImpressions: async (orderNumber, upsellIds = [], token = '') => {
    const { data } = await apiClient.post(
      `/upsells/order/${encodeURIComponent(orderNumber)}/impressions`,
      { upsellIds },
      { headers: token ? { 'x-order-token': token } : undefined }
    );
    return data.data;
  },

  acceptUpsell: async (orderNumber, upsellId, { quantity = 1, variantId = null, token = '' } = {}) => {
    const { data } = await apiClient.post(
      `/upsells/order/${encodeURIComponent(orderNumber)}/accept/${encodeURIComponent(upsellId)}`,
      { quantity, variantId },
      { headers: token ? { 'x-order-token': token } : undefined }
    );
    return data.data;
  },

  declineUpsell: async (orderNumber, upsellId, token = '') => {
    const { data } = await apiClient.post(
      `/upsells/order/${encodeURIComponent(orderNumber)}/decline/${encodeURIComponent(upsellId)}`,
      {},
      { headers: token ? { 'x-order-token': token } : undefined }
    );
    return data.data;
  },

  // Admin
  listOffers: async () => {
    const { data } = await apiClient.get('/upsells');
    return data.data.items || [];
  },

  getConfig: async () => {
    const { data } = await apiClient.get('/upsells/config');
    return data.data.config;
  },

  updateConfig: async (payload) => {
    const { data } = await apiClient.patch('/upsells/config', payload);
    return data.data.config;
  },

  getAnalytics: async () => {
    const { data } = await apiClient.get('/upsells/analytics');
    return data.data;
  },

  createOffer: async (payload) => {
    const { data } = await apiClient.post('/upsells', payload);
    return data.data.item;
  },

  updateOffer: async (id, payload) => {
    const { data } = await apiClient.patch(`/upsells/${id}`, payload);
    return data.data.item;
  },

  deleteOffer: async (id) => {
    const { data } = await apiClient.delete(`/upsells/${id}`);
    return data.data;
  },
};
