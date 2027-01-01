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
  verifyTwoFactorLogin: async (payload) => {
    const { data } = await apiClient.post('/auth/login/2fa', payload);
    return data.data;
  },
  logout: async () => {
    const { data } = await apiClient.post('/auth/logout');
    return data;
  },
  stopImpersonation: async () => {
    const { data } = await apiClient.post('/auth/impersonate/stop');
    return data.data;
  },
  getMe: async () => {
    const { data } = await apiClient.get('/auth/me');
    return data.data;
  },
  forgotPassword: async (identifier) => {
    const { data } = await apiClient.post('/auth/forgot-password', { identifier });
    return data;
  },
  resetPassword: async (payload) => {
    const { data } = await apiClient.post('/auth/reset-password', payload);
    return data;
  },
  requestPhoneOtp: async (phone) => {
    const { data } = await apiClient.post('/auth/otp/request', { phone });
    return data;
  },
  verifyPhoneOtp: async (payload) => {
    const { data } = await apiClient.post('/auth/otp/verify', payload);
    return data.data;
  },
  getTwoFactorStatus: async () => {
    const { data } = await apiClient.get('/auth/2fa');
    return data.data;
  },
  setupTwoFactor: async () => {
    const { data } = await apiClient.post('/auth/2fa/setup');
    return data.data;
  },
  enableTwoFactor: async (code) => {
    const { data } = await apiClient.post('/auth/2fa/enable', { code });
    return data.data;
  },
  disableTwoFactor: async (payload) => {
    const { data } = await apiClient.post('/auth/2fa/disable', payload);
    return data.data;
  },
  regenerateBackupCodes: async (payload) => {
    const { data } = await apiClient.post('/auth/2fa/backup-codes', payload);
    return data.data;
  },
};
