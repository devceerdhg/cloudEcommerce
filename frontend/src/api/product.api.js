import { apiClient } from './axios';

export const productApi = {
  getProducts: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/products', { params: cleanParams });
    return data.data;
  },
  getProductBySlug: async (slug) => {
    const { data } = await apiClient.get(`/products/${encodeURIComponent(slug)}`);
    return data.data;
  },
};
