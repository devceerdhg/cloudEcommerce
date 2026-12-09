import { apiClient } from './axios';

export const paymentApi = {
  initSSLCommerz: async (orderNumber) => {
    const { data } = await apiClient.post('/payments/sslcommerz/init', { orderNumber });
    return data.data;
  },
};
