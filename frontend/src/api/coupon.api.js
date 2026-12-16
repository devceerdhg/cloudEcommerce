import { apiClient } from './axios';

export const couponApi = {
  validateCoupon: async (code, subtotal, context = {}) => {
    const { data } = await apiClient.post('/coupons/validate', {
      code,
      subtotal,
      ...context,
    });
    return data.data;
  },
  getPublicCoupons: async () => {
    const { data } = await apiClient.get('/coupons/public');
    return data.data.coupons || [];
  },
};
