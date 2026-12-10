import { apiClient } from './axios';

export const reviewApi = {
  getProductReviews: async (productId, page = 1) => {
    const { data } = await apiClient.get(`/products/${productId}/reviews`, {
      params: { page, limit: 8 },
    });
    return data.data;
  },
  submitReview: async (productId, payload) => {
    const { data } = await apiClient.post(`/products/${productId}/reviews`, payload);
    return data.data;
  },
  deleteReview: async (reviewId) => {
    const { data } = await apiClient.delete(`/reviews/${reviewId}`);
    return data;
  },
  getMyReviews: async () => {
    const { data } = await apiClient.get('/reviews/my-reviews');
    return data.data;
  },
};
