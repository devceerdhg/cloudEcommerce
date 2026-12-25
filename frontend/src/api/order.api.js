import { apiClient } from './axios';

export const orderApi = {
  createOrder: async (payload) => {
    const { data } = await apiClient.post('/orders', payload);
    return data.data;
  },
  getMyOrders: async (page = 1) => {
    const { data } = await apiClient.get('/orders/my-orders', {
      params: { page, limit: 10 },
    });
    return data.data;
  },
  getOrderByNumber: async (orderNumber, token = '') => {
    const { data } = await apiClient.get(`/orders/${orderNumber}`, {
      params: token ? { token } : undefined,
      headers: token ? { 'x-order-token': token } : undefined,
    });
    return data.data;
  },
  cancelOrder: async (orderId) => {
    const { data } = await apiClient.patch(`/orders/${orderId}/cancel`);
    return data.data;
  },
  verifyFraudOtp: async (orderNumber, otp) => {
    const { data } = await apiClient.post(`/orders/${orderNumber}/verify-fraud-otp`, { otp });
    return data.data;
  },
  resendFraudOtp: async (orderNumber) => {
    const { data } = await apiClient.post(`/orders/${orderNumber}/resend-fraud-otp`);
    return data.data;
  },
};
