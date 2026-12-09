import { apiClient } from './axios';

export const wishlistApi = {
  getWishlist: async () => {
    const { data } = await apiClient.get('/wishlist');
    return data.data.products;
  },
  toggleWishlist: async (productId) => {
    const { data } = await apiClient.post('/wishlist/toggle', { productId });
    return data.data;
  },
};
