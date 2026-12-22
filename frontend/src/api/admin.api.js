import { apiClient } from './axios';

export const adminApi = {
  getAnalytics: async (range = '7d') => {
    const { data } = await apiClient.get('/admin/analytics', { params: { range } });
    return data.data;
  },
  getWebStats: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/admin/web-stats', { params: clean });
    return data.data;
  },

  // Orders
  getOrders: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/orders/admin/all', { params: clean });
    return data.data;
  },
  updateOrderStatus: async (orderId, payload) => {
    const { data } = await apiClient.patch(`/orders/${orderId}/status`, payload);
    return data.data;
  },
  updateOrderDetails: async (orderId, payload) => {
    const { data } = await apiClient.patch(`/orders/${orderId}/details`, payload);
    return data.data;
  },
  editOrder: async (orderId, payload) => {
    const { data } = await apiClient.patch(`/orders/${orderId}/edit`, payload);
    return data.data;
  },
  deleteOrder: async (orderId) => {
    const { data } = await apiClient.delete(`/orders/${orderId}`);
    return data;
  },

  // Products
  getProducts: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/admin/products', { params: clean });
    return data.data;
  },
  createProduct: async (payload) => {
    const { data } = await apiClient.post('/products', payload);
    return data.data;
  },
  updateProduct: async (id, payload) => {
    const { data } = await apiClient.patch(`/products/${id}`, payload);
    return data.data;
  },
  deleteProduct: async (id) => {
    const { data } = await apiClient.delete(`/products/${id}`);
    return data;
  },
  bulkProducts: async (payload) => {
    const { data } = await apiClient.post('/admin/products/bulk', payload);
    return data.data;
  },
  duplicateProduct: async (id) => {
    const { data } = await apiClient.post(`/admin/products/${id}/duplicate`);
    return data.data;
  },
  uploadImages: async (files, options = {}) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));
    if (options.preset) formData.append('preset', options.preset);
    if (options.quality) formData.append('quality', String(options.quality));
    if (options.fit) formData.append('fit', options.fit);
    const { data } = await apiClient.post('/upload/images', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data.files;
  },
  getMediaFiles: async () => {
    const { data } = await apiClient.get('/upload/media');
    return data.data.files;
  },
  deleteMediaFile: async (filename) => {
    const { data } = await apiClient.delete(`/upload/media/${encodeURIComponent(filename)}`);
    return data;
  },
  bulkDeleteMediaFiles: async (filenames = []) => {
    const { data } = await apiClient.post('/upload/media/bulk-delete', { filenames });
    return data.data;
  },
  convertExternalImage: async (payload) => {
    const { data } = await apiClient.post('/upload/external-helper', payload);
    return data.data;
  },
  previewWpSync: async (payload) => {
    const { data } = await apiClient.post('/admin/wp-sync/preview', payload);
    return data.data;
  },
  getAllWpProductIds: async (payload) => {
    const { data } = await apiClient.post('/admin/wp-sync/all-product-ids', payload);
    return data.data;
  },
  importWpSelected: async (payload) => {
    const { data } = await apiClient.post('/admin/wp-sync/import', payload);
    return data.data;
  },

  // Categories
  getCategories: async () => {
    const { data } = await apiClient.get('/admin/categories');
    return data.data.categories;
  },
  createCategory: async (payload) => {
    const { data } = await apiClient.post('/categories', payload);
    return data.data;
  },
  updateCategory: async (id, payload) => {
    const { data } = await apiClient.patch(`/categories/${id}`, payload);
    return data.data;
  },
  deleteCategory: async (id) => {
    const { data } = await apiClient.delete(`/categories/${id}`);
    return data;
  },

  // Coupons
  getCoupons: async () => {
    const { data } = await apiClient.get('/coupons');
    return data.data.coupons;
  },
  getCouponsWithStats: async () => {
    const { data } = await apiClient.get('/coupons');
    return data.data;
  },
  createCoupon: async (payload) => {
    const { data } = await apiClient.post('/coupons', payload);
    return data.data;
  },
  updateCoupon: async (id, payload) => {
    const { data } = await apiClient.patch(`/coupons/${id}`, payload);
    return data.data;
  },
  duplicateCoupon: async (id) => {
    const { data } = await apiClient.post(`/coupons/${id}/duplicate`);
    return data.data;
  },
  deleteCoupon: async (id) => {
    const { data } = await apiClient.delete(`/coupons/${id}`);
    return data;
  },

  // Users & Reviews
  getUsers: async (params = {}) => {
    const { data } = await apiClient.get('/admin/users', { params });
    return data.data.users;
  },
  updateUser: async (id, payload) => {
    const { data } = await apiClient.patch(`/admin/users/${id}`, payload);
    return data.data;
  },

  // Unified CRM
  getCrmCustomers: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/crm/customers', { params: clean });
    return data.data;
  },
  getCrmCustomer360: async (customerKey) => {
    const { data } = await apiClient.get(`/crm/customers/${encodeURIComponent(customerKey)}`);
    return data.data;
  },
  updateCrmCustomer: async (customerKey, payload) => {
    const { data } = await apiClient.patch(
      `/crm/customers/${encodeURIComponent(customerKey)}`,
      payload
    );
    return data.data;
  },
  addCrmNote: async (customerKey, payload) => {
    const { data } = await apiClient.post(
      `/crm/customers/${encodeURIComponent(customerKey)}/notes`,
      payload
    );
    return data.data;
  },
  deleteCrmNote: async (customerKey, noteId) => {
    const { data } = await apiClient.delete(
      `/crm/customers/${encodeURIComponent(customerKey)}/notes/${noteId}`
    );
    return data.data;
  },
  createCrmVipCoupon: async (customerKey, payload) => {
    const { data } = await apiClient.post(
      `/crm/customers/${encodeURIComponent(customerKey)}/vip-coupon`,
      payload
    );
    return data.data;
  },
  bulkTagCrmCustomers: async (payload) => {
    const { data } = await apiClient.post('/crm/customers/bulk-tag', payload);
    return data.data;
  },

  // Omnichannel Inbox (WhatsApp & Messenger)
  getInboxConversations: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/inbox/conversations', { params: clean });
    return data.data;
  },
  getInboxMessages: async (conversationId) => {
    const { data } = await apiClient.get(`/inbox/conversations/${conversationId}/messages`);
    return data.data;
  },
  replyToInbox: async (conversationId, payload) => {
    const { data } = await apiClient.post(`/inbox/conversations/${conversationId}/reply`, payload);
    return data.data;
  },
  updateInboxConversation: async (conversationId, payload) => {
    const { data } = await apiClient.patch(`/inbox/conversations/${conversationId}`, payload);
    return data.data;
  },
  simulateInboxInbound: async (payload) => {
    const { data } = await apiClient.post('/inbox/simulate-inbound', payload);
    return data.data;
  },
  getInboxSettings: async () => {
    const { data } = await apiClient.get('/inbox/settings');
    return data.data.config;
  },
  updateInboxSettings: async (payload) => {
    const { data } = await apiClient.patch('/inbox/settings', payload);
    return data.data.config;
  },
  testInboxSms: async (payload) => {
    const { data } = await apiClient.post('/inbox/settings/test-sms', payload);
    return data.data;
  },
  testInboxEmail: async (payload) => {
    const { data } = await apiClient.post('/inbox/settings/test-email', payload);
    return data.data;
  },
  testInboxAi: async (payload) => {
    const { data } = await apiClient.post('/inbox/settings/test-ai', payload);
    return data.data;
  },
  getAiUsage: async () => {
    const { data } = await apiClient.get('/inbox/settings/ai-usage');
    return data.data.usage;
  },
  resetAiUsage: async (provider = 'all') => {
    const { data } = await apiClient.post('/inbox/settings/ai-usage/reset', { provider });
    return data.data;
  },
  trainInboxAi: async (payload) => {
    const { data } = await apiClient.post('/inbox/settings/train-chat', payload);
    return data.data;
  },
  getSoftphoneCredentials: async () => {
    const { data } = await apiClient.get('/inbox/softphone/credentials');
    return data.data;
  },
  getCallLogs: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/inbox/calls', { params: clean });
    return data.data.calls;
  },
  createCallLog: async (payload) => {
    const { data } = await apiClient.post('/inbox/calls', payload);
    return data.data;
  },
  updateCallLog: async (id, payload) => {
    const { data } = await apiClient.patch(`/inbox/calls/${id}`, payload);
    return data.data.call;
  },

  // Finance & Accounting (Phase 1)
  getFinanceAccounts: async () => {
    const { data } = await apiClient.get('/finance/accounts');
    return data.data.accounts;
  },
  createFinanceAccount: async (payload) => {
    const { data } = await apiClient.post('/finance/accounts', payload);
    return data.data.account;
  },
  updateFinanceAccount: async (id, payload) => {
    const { data } = await apiClient.patch(`/finance/accounts/${id}`, payload);
    return data.data.account;
  },
  transferFinanceFunds: async (payload) => {
    const { data } = await apiClient.post('/finance/transfers', payload);
    return data.data;
  },
  getFinanceTransactions: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/finance/transactions', { params: clean });
    return data.data.transactions;
  },
  getFinanceExpenses: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/finance/expenses', { params: clean });
    return data.data;
  },
  createFinanceExpense: async (payload) => {
    const { data } = await apiClient.post('/finance/expenses', payload);
    return data.data.expense;
  },
  updateFinanceExpenseStatus: async (id, status) => {
    const { data } = await apiClient.patch(`/finance/expenses/${id}/status`, { status });
    return data.data.expense;
  },
  deleteFinanceExpense: async (id) => {
    const { data } = await apiClient.delete(`/finance/expenses/${id}`);
    return data.data;
  },
  getFinancePnl: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/finance/pnl', { params: clean });
    return data.data.pnl;
  },

  // Staff HR, Attendance, Leaves & Payroll (Phase 2)
  getMyTodayAttendance: async () => {
    const { data } = await apiClient.get('/hr/my-today');
    return data.data;
  },
  hrCheckIn: async (payload = {}) => {
    const { data } = await apiClient.post('/hr/attendance/check-in', payload);
    return data.data.record;
  },
  hrCheckOut: async (payload = {}) => {
    const { data } = await apiClient.post('/hr/attendance/check-out', payload);
    return data.data.record;
  },
  getHrAttendance: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/hr/attendance', { params: clean });
    return data.data;
  },
  markHrAttendance: async (payload) => {
    const { data } = await apiClient.post('/hr/attendance/mark', payload);
    return data.data.record;
  },
  getHrLeaves: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/hr/leaves', { params: clean });
    return data.data.leaves;
  },
  createHrLeave: async (payload) => {
    const { data } = await apiClient.post('/hr/leaves', payload);
    return data.data.leave;
  },
  reviewHrLeave: async (id, payload) => {
    const { data } = await apiClient.patch(`/hr/leaves/${id}`, payload);
    return data.data.leave;
  },
  getHrSalaryProfiles: async () => {
    const { data } = await apiClient.get('/hr/salary-profiles');
    return data.data.staff;
  },
  upsertHrSalaryProfile: async (staffId, payload) => {
    const { data } = await apiClient.put(`/hr/salary-profiles/${staffId}`, payload);
    return data.data.profile;
  },
  getHrPayrolls: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/hr/payrolls', { params: clean });
    return data.data.payrolls;
  },
  generateHrPayrolls: async (payload) => {
    const { data } = await apiClient.post('/hr/payrolls/generate', payload);
    return data.data;
  },
  updateHrPayroll: async (id, payload) => {
    const { data } = await apiClient.patch(`/hr/payrolls/${id}`, payload);
    return data.data.payroll;
  },
  payHrPayroll: async (id, payload) => {
    const { data } = await apiClient.post(`/hr/payrolls/${id}/pay`, payload);
    return data.data.payroll;
  },

  // Suppliers & Purchase Orders (Phase 3)
  getSuppliers: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/purchases/suppliers', { params: clean });
    return data.data;
  },
  createSupplier: async (payload) => {
    const { data } = await apiClient.post('/purchases/suppliers', payload);
    return data.data.supplier;
  },
  updateSupplier: async (id, payload) => {
    const { data } = await apiClient.patch(`/purchases/suppliers/${id}`, payload);
    return data.data.supplier;
  },
  getPurchases: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/purchases', { params: clean });
    return data.data.purchases;
  },
  createPurchase: async (payload) => {
    const { data } = await apiClient.post('/purchases', payload);
    return data.data.purchase;
  },
  payPurchaseDue: async (id, payload) => {
    const { data } = await apiClient.post(`/purchases/${id}/pay`, payload);
    return data.data.purchase;
  },

  // CMS: Pages, Posts/Updates & Navigation Menus
  getPublicCmsBootstrap: async () => {
    const { data } = await apiClient.get('/cms/public/bootstrap');
    return data.data;
  },
  getPublicCmsHomepage: async () => {
    const { data } = await apiClient.get('/cms/public/homepage');
    return data.data.page;
  },
  getPublicCmsGlobalKit: async () => {
    const { data } = await apiClient.get('/cms/public/global-kit');
    return data.data.globalKit;
  },
  submitPublicCmsForm: async (payload) => {
    const { data } = await apiClient.post('/cms/public/forms/submit', payload);
    return data.data.submission;
  },
  getPublicCmsPage: async (slug) => {
    const { data } = await apiClient.get(`/cms/public/pages/${slug}`);
    return data.data.page;
  },
  getPublicCmsPosts: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/cms/public/posts', { params: clean });
    return data.data.posts;
  },
  getPublicCmsPost: async (slug) => {
    const { data } = await apiClient.get(`/cms/public/posts/${slug}`);
    return data.data.post;
  },
  getAdminCmsPages: async (params = {}) => {
    const { data } = await apiClient.get('/cms/admin/pages', { params });
    return data.data.pages;
  },
  createAdminCmsPage: async (payload) => {
    const { data } = await apiClient.post('/cms/admin/pages', payload);
    return data.data.page;
  },
  updateAdminCmsPage: async (id, payload) => {
    const { data } = await apiClient.patch(`/cms/admin/pages/${id}`, payload);
    return data.data.page;
  },
  restoreCmsPageRevision: async (id, revId) => {
    const { data } = await apiClient.post(`/cms/admin/pages/${id}/revisions/${revId}/restore`);
    return data.data.page;
  },
  applyCmsTemplateToPage: async (id, payload) => {
    const { data } = await apiClient.post(`/cms/admin/pages/${id}/apply-template`, payload);
    return data.data.page;
  },
  generateBuilderPageWithAi: async (payload) => {
    const { data } = await apiClient.post('/cms/admin/ai/generate-page', payload, {
      timeout: 90000,
    });
    return data.data;
  },
  editBuilderElementWithAi: async (payload) => {
    const { data } = await apiClient.post('/cms/admin/ai/edit-element', payload, {
      timeout: 60000,
    });
    return data.data;
  },
  deleteAdminCmsPage: async (id) => {
    const { data } = await apiClient.delete(`/cms/admin/pages/${id}`);
    return data.data;
  },
  getAdminCmsTemplates: async (params = {}) => {
    const { data } = await apiClient.get('/cms/admin/templates', { params });
    return data.data.templates;
  },
  createAdminCmsTemplate: async (payload) => {
    const { data } = await apiClient.post('/cms/admin/templates', payload);
    return data.data.template;
  },
  updateAdminCmsTemplate: async (id, payload) => {
    const { data } = await apiClient.patch(`/cms/admin/templates/${id}`, payload);
    return data.data.template;
  },
  deleteAdminCmsTemplate: async (id) => {
    const { data } = await apiClient.delete(`/cms/admin/templates/${id}`);
    return data.data;
  },
  getAdminCmsGlobalKit: async () => {
    const { data } = await apiClient.get('/cms/admin/global-kit');
    return data.data.globalKit;
  },
  saveAdminCmsGlobalKit: async (payload) => {
    const { data } = await apiClient.put('/cms/admin/global-kit', payload);
    return data.data.globalKit;
  },
  getAdminCmsFormSubmissions: async (params = {}) => {
    const { data } = await apiClient.get('/cms/admin/form-submissions', { params });
    return data.data.submissions;
  },
  updateAdminCmsFormSubmission: async (id, payload) => {
    const { data } = await apiClient.patch(`/cms/admin/form-submissions/${id}`, payload);
    return data.data.submission;
  },
  deleteAdminCmsFormSubmission: async (id) => {
    const { data } = await apiClient.delete(`/cms/admin/form-submissions/${id}`);
    return data.data;
  },
  getAdminCmsPosts: async (params = {}) => {
    const { data } = await apiClient.get('/cms/admin/posts', { params });
    return data.data.posts;
  },
  createAdminCmsPost: async (payload) => {
    const { data } = await apiClient.post('/cms/admin/posts', payload);
    return data.data.post;
  },
  updateAdminCmsPost: async (id, payload) => {
    const { data } = await apiClient.patch(`/cms/admin/posts/${id}`, payload);
    return data.data.post;
  },
  deleteAdminCmsPost: async (id) => {
    const { data } = await apiClient.delete(`/cms/admin/posts/${id}`);
    return data.data;
  },
  getAdminCmsMenus: async () => {
    const { data } = await apiClient.get('/cms/admin/menus');
    return data.data.menus;
  },
  saveAdminCmsMenu: async (location, payload) => {
    const { data } = await apiClient.put(`/cms/admin/menus/${location}`, payload);
    return data.data.menu;
  },
  getReviews: async () => {
    const { data } = await apiClient.get('/admin/reviews');
    return data.data.reviews;
  },
  deleteReview: async (id) => {
    const { data } = await apiClient.delete(`/reviews/${id}`);
    return data;
  },

  // Staff & Granular RBAC
  getStaffMeta: async () => {
    const { data } = await apiClient.get('/admin/staff/meta');
    return data.data;
  },
  getStaff: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/admin/staff', { params: clean });
    return data.data.staff;
  },
  createStaff: async (payload) => {
    const { data } = await apiClient.post('/admin/staff', payload);
    return data.data.staff;
  },
  updateStaff: async (id, payload) => {
    const { data } = await apiClient.patch(`/admin/staff/${id}`, payload);
    return data.data.staff;
  },
  resetStaffPassword: async (id, password) => {
    const { data } = await apiClient.post(`/admin/staff/${id}/reset-password`, { password });
    return data;
  },
  revokeStaffSessions: async (id) => {
    const { data } = await apiClient.post(`/admin/staff/${id}/revoke-sessions`);
    return data;
  },
  removeStaffAccess: async (id) => {
    const { data } = await apiClient.delete(`/admin/staff/${id}`);
    return data;
  },

  // User Roles & Permissions CRUD
  getRoles: async () => {
    const { data } = await apiClient.get('/admin/roles');
    return data.data;
  },
  createRole: async (payload) => {
    const { data } = await apiClient.post('/admin/roles', payload);
    return data.data.role;
  },
  updateRole: async (id, payload) => {
    const { data } = await apiClient.patch(`/admin/roles/${id}`, payload);
    return data.data;
  },
  deleteRole: async (id, reassignRoleId = '') => {
    const { data } = await apiClient.delete(`/admin/roles/${id}`, {
      params: reassignRoleId ? { reassignRoleId } : undefined,
    });
    return data;
  },

  // Site-Wide & Entity Activity Audit Log + WordPress-style Order Notes
  getActivity: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/admin/activity', { params: clean });
    return data.data;
  },
  getActivityStats: async (days = 7) => {
    const { data } = await apiClient.get('/admin/activity/stats', { params: { days } });
    return data.data;
  },
  exportActivityCsv: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const res = await apiClient.get('/admin/activity/export', {
      params: clean,
      responseType: 'blob',
    });
    return res.data;
  },
  getEntityActivity: async (entityType, entityId) => {
    const { data } = await apiClient.get(`/admin/activity/entity/${entityType}/${entityId}`);
    return data.data.logs;
  },
  addOrderNote: async (orderId, payload) => {
    const { data } = await apiClient.post(`/admin/orders/${orderId}/notes`, payload);
    return data.data;
  },

  // Fraud Shield & OTP Verification
  getFraudAlerts: async (params = {}) => {
    const { data } = await apiClient.get('/admin/fraud/alerts', { params });
    return data.data;
  },
  resolveFraudAlert: async (orderId, payload) => {
    const { data } = await apiClient.patch(`/admin/fraud/alerts/${orderId}`, payload);
    return data.data;
  },
  getFraudConfig: async () => {
    const { data } = await apiClient.get('/admin/fraud/config');
    return data.data.config;
  },
  updateFraudConfig: async (payload) => {
    const { data } = await apiClient.put('/admin/fraud/config', payload);
    return data.data.config;
  },

  // Returns & Exchange (RMA)
  getRmaRequests: async (params = {}) => {
    const { data } = await apiClient.get('/rma/admin/all', { params });
    return data.data;
  },
  createRmaRequest: async (payload) => {
    const { data } = await apiClient.post('/rma/admin', payload);
    return data.data.rma;
  },
  updateRmaRequest: async (id, payload) => {
    const { data } = await apiClient.patch(`/rma/admin/${id}`, payload);
    return data.data.rma;
  },
  updateRmaConfig: async (payload) => {
    const { data } = await apiClient.put('/rma/admin/config', payload);
    return data.data.config;
  },

  // Abandoned Carts & Checkout Recovery
  getAbandonedCarts: async (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await apiClient.get('/abandoned-carts', { params: clean });
    return data.data;
  },
  getAbandonedCartConfig: async () => {
    const { data } = await apiClient.get('/abandoned-carts/config');
    return data.data.config;
  },
  updateAbandonedCartConfig: async (payload) => {
    const { data } = await apiClient.patch('/abandoned-carts/config', payload);
    return data.data.config;
  },
  runAbandonedCartSweep: async () => {
    const { data } = await apiClient.post('/abandoned-carts/run-sweep');
    return data.data;
  },
  sendAbandonedCartRecovery: async (id, payload) => {
    const { data } = await apiClient.post(`/abandoned-carts/${id}/send`, payload);
    return data.data;
  },
  updateAbandonedCart: async (id, payload) => {
    const { data } = await apiClient.patch(`/abandoned-carts/${id}`, payload);
    return data.data;
  },
  deleteAbandonedCart: async (id) => {
    const { data } = await apiClient.delete(`/abandoned-carts/${id}`);
    return data;
  },

  // System Updates & Multi-Site Migration (Super Admin only)
  getSystemHealth: async () => {
    const { data } = await apiClient.get('/system/health-info');
    return data.data;
  },
  getSystemUpdateStatus: async ({ force = false } = {}) => {
    const { data } = await apiClient.get('/system/update-status', {
      params: force ? { force: '1' } : {},
      timeout: 35000,
    });
    return data.data;
  },
  getSystemUpdateProgress: async () => {
    const { data } = await apiClient.get('/system/update-progress');
    return data.data;
  },
  applySystemUpdate: async (payload = {}) => {
    const { data } = await apiClient.post('/system/apply-update', payload, {
      timeout: 30000,
    });
    return data.data;
  },
  downloadSystemBackup: async ({ includeOrders = true, includeCustomers = true, includeLogs = false } = {}) => {
    const response = await apiClient.get('/system/migration/export', {
      params: { includeOrders, includeCustomers, includeLogs },
      responseType: 'blob',
      timeout: 180000,
    });
    const cd = response.headers?.['content-disposition'] || '';
    const match = cd.match(/filename="?([^";]+)"?/i);
    return {
      blob: response.data,
      filename: match?.[1] || `site-backup-${new Date().toISOString().slice(0, 10)}.json.gz`,
    };
  },
  downloadUploadsArchive: async () => {
    const response = await apiClient.get('/system/migration/uploads-archive', {
      responseType: 'blob',
      timeout: 300000,
    });
    const cd = response.headers?.['content-disposition'] || '';
    const match = cd.match(/filename="?([^";]+)"?/i);
    return {
      blob: response.data,
      filename: match?.[1] || `site-uploads-${new Date().toISOString().slice(0, 10)}.tar.gz`,
    };
  },
  importSystemBackup: async ({ file, mode = 'MERGE', oldDomain = '', newDomain = '' }) => {
    const form = new FormData();
    form.append('file', file);
    form.append('mode', mode);
    if (oldDomain) form.append('oldDomain', oldDomain);
    if (newDomain) form.append('newDomain', newDomain);
    const { data } = await apiClient.post('/system/migration/import', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 300000,
    });
    return data.data;
  },
  importUploadsArchive: async (file) => {
    const form = new FormData();
    form.append('file', file);
    const { data } = await apiClient.post('/system/migration/import-uploads', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 300000,
    });
    return data.data;
  },
  generateNewSiteBundle: async (payload) => {
    const { data } = await apiClient.post('/system/migration/generate-bundle', payload);
    return data.data;
  },
};
