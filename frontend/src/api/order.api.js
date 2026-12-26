import { apiClient } from './axios';

function resolveOrderToken(orderNumber, token = '') {
  if (token) return token;
  try {
    return sessionStorage.getItem(`order_token_${orderNumber}`) || '';
  } catch {
    return '';
  }
}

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
    const resolvedToken = resolveOrderToken(orderNumber, token);
    const { data } = await apiClient.get(`/orders/${orderNumber}`, {
      params: resolvedToken ? { token: resolvedToken } : undefined,
      headers: resolvedToken ? { 'x-order-token': resolvedToken } : undefined,
    });
    return data.data;
  },
  cancelOrder: async (orderId) => {
    const { data } = await apiClient.patch(`/orders/${orderId}/cancel`);
    return data.data;
  },
  verifyFraudOtp: async (orderNumber, otp, token = '') => {
    const resolvedToken = resolveOrderToken(orderNumber, token);
    const { data } = await apiClient.post(
      `/orders/${orderNumber}/verify-fraud-otp`,
      { otp },
      resolvedToken ? { headers: { 'x-order-token': resolvedToken } } : undefined
    );
    return data.data;
  },
  resendFraudOtp: async (orderNumber, token = '') => {
    const resolvedToken = resolveOrderToken(orderNumber, token);
    const { data } = await apiClient.post(
      `/orders/${orderNumber}/resend-fraud-otp`,
      {},
      resolvedToken ? { headers: { 'x-order-token': resolvedToken } } : undefined
    );
    return data.data;
  },
};
