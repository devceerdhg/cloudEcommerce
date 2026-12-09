import { apiClient } from './axios';

export const cartApi = {
  getCart: async () => {
    const { data } = await apiClient.get('/cart');
    return data.data;
  },
  addItem: async (payload) => {
    const { data } = await apiClient.post('/cart/items', payload);
    return data.data;
  },
  updateItem: async (itemId, quantity) => {
    const { data } = await apiClient.patch(`/cart/items/${itemId}`, { quantity });
    return data.data;
  },
  removeItem: async (itemId) => {
    const { data } = await apiClient.delete(`/cart/items/${itemId}`);
    return data.data;
  },
  clearCart: async () => {
    const { data } = await apiClient.delete('/cart');
    return data.data;
  },
  mergeCart: async (items) => {
    const { data } = await apiClient.post('/cart/merge', { items });
    return data.data;
  },
  applyCoupon: async (code) => {
    const { data } = await apiClient.post('/cart/coupon', { code });
    return data.data;
  },
  removeCoupon: async () => {
    const { data } = await apiClient.delete('/cart/coupon');
    return data.data;
  },
};
