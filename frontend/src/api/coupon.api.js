import { apiClient } from './axios';

export const couponApi = {
  validateCoupon: async (code, subtotal) => {
    const { data } = await apiClient.post('/coupons/validate', { code, subtotal });
    return data.data;
  },
};
