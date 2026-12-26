import { apiClient } from './axios';

function resolveOrderToken(orderNumber, token = '') {
  if (token) return token;
  try {
    return sessionStorage.getItem(`order_token_${orderNumber}`) || '';
  } catch {
    return '';
  }
}

function tokenHeaders(orderNumber, token = '') {
  const t = resolveOrderToken(orderNumber, token);
  return t ? { headers: { 'x-order-token': t } } : undefined;
}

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
  initSSLCommerz: async (orderNumber, token = '') => {
    const { data } = await apiClient.post(
      '/payments/sslcommerz/init',
      { orderNumber },
      tokenHeaders(orderNumber, token)
    );
    return data.data;
  },
  initBkash: async (orderNumber, token = '') => {
    const { data } = await apiClient.post(
      '/payments/bkash/init',
      { orderNumber },
      tokenHeaders(orderNumber, token)
    );
    return data.data;
  },
  initNagad: async (orderNumber, token = '') => {
    const { data } = await apiClient.post(
      '/payments/nagad/init',
      { orderNumber },
      tokenHeaders(orderNumber, token)
    );
    return data.data;
  },
};
