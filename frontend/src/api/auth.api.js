import { apiClient } from './axios';

export const authApi = {
  register: async (payload) => {
    const { data } = await apiClient.post('/auth/register', payload);
    return data.data;
  },
  login: async (payload) => {
    const { data } = await apiClient.post('/auth/login', payload);
    return data.data;
  },
  logout: async () => {
    const { data } = await apiClient.post('/auth/logout');
    return data;
  },
  getMe: async () => {
    const { data } = await apiClient.get('/auth/me');
    return data.data;
  },
};
