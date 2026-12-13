import { apiClient } from './axios';

export const trackingApi = {
  getPublicConfig: async () => {
    const { data } = await apiClient.get('/tracking/public-config');
    return data.data.config;
  },

  relayEvent: async (payload) => {
    const { data } = await apiClient.post('/tracking/event', payload);
    return data.data;
  },

  getAdminConfig: async () => {
    const { data } = await apiClient.get('/tracking/admin/config');
    return data.data.config;
  },

  updateAdminConfig: async (payload) => {
    const { data } = await apiClient.put('/tracking/admin/config', payload);
    return data.data.config;
  },

  sendTestEvent: async (payload) => {
    const { data } = await apiClient.post('/tracking/admin/test-event', payload);
    return data;
  },

  getAdminAnalytics: async (days = 30) => {
    const { data } = await apiClient.get('/tracking/admin/analytics', { params: { days } });
    return data.data;
  },

  clearAdminLogs: async () => {
    const { data } = await apiClient.delete('/tracking/admin/logs');
    return data;
  },
};
