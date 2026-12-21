import { apiClient } from './axios';

export const courierApi = {
  getCouriers: async () => {
    const { data } = await apiClient.get('/couriers');
    return data.data.couriers;
  },
  createCourier: async (payload) => {
    const { data } = await apiClient.post('/couriers', payload);
    return data.data.courier;
  },
  updateCourier: async (providerId, payload) => {
    const { data } = await apiClient.patch(`/couriers/${providerId}`, payload);
    return data.data.courier;
  },
  deleteCourier: async (providerId) => {
    const { data } = await apiClient.delete(`/couriers/${providerId}`);
    return data;
  },
  checkBalance: async (providerId) => {
    const { data } = await apiClient.post(`/couriers/${providerId}/balance`);
    return data.data;
  },
  testConnection: async (providerId) => {
    const { data } = await apiClient.post(`/couriers/${providerId}/test`);
    return data.data;
  },
  dispatchOrders: async (payload) => {
    const { data } = await apiClient.post('/couriers/dispatch', payload);
    return data.data;
  },
  syncStatus: async (orderIds) => {
    const { data } = await apiClient.post('/couriers/sync-status', { orderIds });
    return data.data;
  },
  getLedger: async (params = {}) => {
    const { data } = await apiClient.get('/couriers/ledger', { params });
    return data.data;
  },
  markSettlements: async (payload) => {
    const { data } = await apiClient.post('/couriers/settlements/mark', payload);
    return data.data;
  },
};
