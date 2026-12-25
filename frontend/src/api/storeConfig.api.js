import { apiClient } from './axios';

export const storeConfigApi = {
  getConfig: async () => {
    const { data } = await apiClient.get('/store-config');
    return data.data.config || {};
  },
  getAdminConfig: async () => {
    const { data } = await apiClient.get('/store-config/admin');
    return data.data.config || {};
  },
  updateConfig: async (patch) => {
    const { data } = await apiClient.put('/store-config', patch);
    return data.data.config || {};
  },
  resetConfig: async () => {
    const { data } = await apiClient.delete('/store-config');
    return data.data.config || {};
  },
};
