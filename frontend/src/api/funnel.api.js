import { apiClient } from './axios';

export const funnelApi = {
  getFunnelBySlug: async (slug, params = {}) => {
    const { data } = await apiClient.get(`/funnels/slug/${slug}`, { params });
    return data.data;
  },

  placeFunnelOrder: async (slug, payload) => {
    const { data } = await apiClient.post(`/funnels/slug/${slug}/order`, payload);
    return data.data;
  },

  getAdminFunnels: async (params = {}) => {
    const { data } = await apiClient.get('/funnels/admin', { params });
    return data.data;
  },

  getAdminFunnelById: async (id) => {
    const { data } = await apiClient.get(`/funnels/admin/${id}`);
    return data.data;
  },

  createFunnel: async (payload) => {
    const { data } = await apiClient.post('/funnels/admin', payload);
    return data.data;
  },

  updateFunnel: async (id, payload) => {
    const { data } = await apiClient.patch(`/funnels/admin/${id}`, payload);
    return data.data;
  },

  updateFunnelStatus: async (id, status) => {
    const { data } = await apiClient.patch(`/funnels/admin/${id}/status`, { status });
    return data.data;
  },

  duplicateFunnel: async (id) => {
    const { data } = await apiClient.post(`/funnels/admin/${id}/duplicate`);
    return data.data;
  },

  deleteFunnel: async (id) => {
    const { data } = await apiClient.delete(`/funnels/admin/${id}`);
    return data.data;
  },

  aiCloneFunnel: async (formDataOrPayload) => {
    const isFormData = formDataOrPayload instanceof FormData;
    const { data } = await apiClient.post('/funnels/admin/ai-clone', formDataOrPayload, {
      timeout: 120000,
      ...(isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : {}),
    });
    return data.data;
  },

  startAiCloneJob: async (formDataOrPayload) => {
    const isFormData = formDataOrPayload instanceof FormData;
    const { data } = await apiClient.post('/funnels/admin/ai-clone/start', formDataOrPayload, {
      timeout: 30000,
      ...(isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : {}),
    });
    return data.data;
  },

  getAiCloneJob: async (jobId) => {
    const { data } = await apiClient.get(`/funnels/admin/ai-clone/jobs/${jobId}`, {
      timeout: 15000,
    });
    return data.data.job;
  },

  aiEditHtml: async (payload) => {
    const { data } = await apiClient.post('/funnels/admin/ai-edit-html', payload, {
      timeout: 90000,
    });
    return data.data;
  },
};
