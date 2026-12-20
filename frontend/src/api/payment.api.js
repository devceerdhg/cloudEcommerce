import { apiClient } from './axios';

export const paymentApi = {
  getAvailableMethods: async () => {
    const { data } = await apiClient.get('/payments/methods');
    return data.data;
  },
  getAdminConfigs: async () => {
    const { data } = await apiClient.get('/payments/admin/config');
    return data.data;
  },
  saveAdminConfig: async (gateway, payload) => {
    const { data } = await apiClient.put(`/payments/admin/config/${gateway}`, payload);
    return data;
  },
  testAdminConfig: async (gateway) => {
    const { data } = await apiClient.post(`/payments/admin/config/${gateway}/test`);
    return data;
  },
  initSSLCommerz: async (orderNumber) => {
    const { data } = await apiClient.post('/payments/sslcommerz/init', { orderNumber });
    return data.data;
  },
  initBkash: async (orderNumber) => {
    const { data } = await apiClient.post('/payments/bkash/init', { orderNumber });
    return data.data;
  },
  initNagad: async (orderNumber) => {
    const { data } = await apiClient.post('/payments/nagad/init', { orderNumber });
    return data.data;
  },
};
