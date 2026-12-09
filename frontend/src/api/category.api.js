import { apiClient } from './axios';

export const categoryApi = {
  getCategories: async ({ tree = false } = {}) => {
    const { data } = await apiClient.get('/categories', {
      params: { tree: tree ? 'true' : undefined },
    });
    return data.data.categories;
  },
  getCategoryBySlug: async (slug) => {
    const { data } = await apiClient.get(`/categories/${slug}`);
    return data.data;
  },
};
