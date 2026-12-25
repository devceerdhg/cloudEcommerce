import { apiClient } from './axios';

export const attributeApi = {
  getPublicAttributes: async (params = {}) => {
    const { data } = await apiClient.get('/attributes', { params });
    return data?.attributes || [];
  },

  getAdminAttributes: async () => {
    const { data } = await apiClient.get('/attributes/admin');
    return data?.attributes || [];
  },

  createAttribute: async (payload) => {
    const { data } = await apiClient.post('/attributes', payload);
    return data?.attribute;
  },

  updateAttribute: async (id, payload) => {
    const { data } = await apiClient.patch(`/attributes/${id}`, payload);
    return data?.attribute;
  },

  deleteAttribute: async (id) => {
    const { data } = await apiClient.delete(`/attributes/${id}`);
    return data;
  },
};
