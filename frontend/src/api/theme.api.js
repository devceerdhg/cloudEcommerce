import { apiClient } from './axios';

export const themeApi = {
  getInstalled: async () => {
    const { data } = await apiClient.get('/themes/installed');
    return data?.data || { activeTheme: 'default', themes: [] };
  },
  getMarketplace: async () => {
    const { data } = await apiClient.get('/themes/marketplace');
    return data?.data || { activeTheme: 'default', source: 'local', portalUrl: '', themes: [] };
  },
  activate: async (themeId) => {
    const { data } = await apiClient.post(`/themes/${encodeURIComponent(themeId)}/activate`);
    return data?.data;
  },
  install: async (themeId) => {
    const { data } = await apiClient.post('/themes/install', { themeId }, { timeout: 210000 });
    return data?.data;
  },
  uninstall: async (themeId) => {
    const { data } = await apiClient.delete(`/themes/${encodeURIComponent(themeId)}`, { timeout: 210000 });
    return data?.data;
  },
  getPortalConfig: async () => {
    const { data } = await apiClient.get('/themes/portal');
    return data?.data || { portalUrl: '', source: 'local' };
  },
  updatePortalConfig: async (portalUrl) => {
    const { data } = await apiClient.put('/themes/portal', { portalUrl });
    return data?.data;
  },
};
