import { apiClient } from './axios';

export const userApi = {
  updateProfile: async (payload) => {
    const { data } = await apiClient.patch('/users/profile', payload);
    return data.data;
  },
  uploadAvatar: async (file) => {
    const formData = new FormData();
    formData.append('avatar', file);
    const { data } = await apiClient.post('/users/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },
  changePassword: async (payload) => {
    const { data } = await apiClient.patch('/users/password', payload);
    return data;
  },
  addAddress: async (payload) => {
    const { data } = await apiClient.post('/users/addresses', payload);
    return data.data;
  },
  updateAddress: async (addressId, payload) => {
    const { data } = await apiClient.patch(`/users/addresses/${addressId}`, payload);
    return data.data;
  },
  setDefaultAddress: async (addressId) => {
    const { data } = await apiClient.patch(`/users/addresses/${addressId}/default`);
    return data.data;
  },
  deleteAddress: async (addressId) => {
    const { data } = await apiClient.delete(`/users/addresses/${addressId}`);
    return data.data;
  },
};
