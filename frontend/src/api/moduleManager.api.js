import { apiClient } from './axios';

export const moduleManagerApi = {
  getStatus: async () => {
    const { data } = await apiClient.get('/admin/modules/status');
    return data.data;
  },
  getMarketplace: async () => {
    const { data } = await apiClient.get('/admin/modules/marketplace');
    return data.data;
  },
  connectHub: async ({ hubUrl, licenseKey }) => {
    const { data } = await apiClient.post('/admin/modules/hub/connect', { hubUrl, licenseKey });
    return data.data;
  },
  syncHub: async () => {
    const { data } = await apiClient.post('/admin/modules/hub/sync');
    return data.data;
  },
  disconnectHub: async () => {
    const { data } = await apiClient.post('/admin/modules/hub/disconnect');
    return data.data;
  },
  installModule: async (moduleKey) => {
    const { data } = await apiClient.post(`/admin/modules/${encodeURIComponent(moduleKey)}/install`);
    return data.data;
  },
  uninstallModule: async (moduleKey) => {
    const { data } = await apiClient.delete(`/admin/modules/${encodeURIComponent(moduleKey)}`);
    return data.data;
  },
};
