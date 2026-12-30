export const ROLE_PRESET_LABELS = {
  MANAGER: 'Store Manager',
  OPERATIONS_LEAD: 'Operations Team Lead',
  CALL_CENTER_AGENT: 'Order Confirmation Agent',
  DISPATCH_EXEC: 'Fulfillment & Dispatch',
  ORDER_MANAGER: 'Order Manager',
  SUPPORT: 'Customer Support & Chat',
  CONTENT_EDITOR: 'Catalog & Content Editor',
  INVENTORY_MANAGER: 'Inventory & Procurement',
  MARKETER: 'Growth Marketer & Funnels',
  UI_DESIGNER: 'Storefront & Theme Designer',
  ACCOUNTANT: 'Accountant & Finance',
  VIEWER: 'Read-Only Auditor',
  CUSTOM: 'Custom Role',
};

export const isBackofficeUser = (user) =>
  Boolean(user && ['ADMIN', 'STAFF'].includes(user.role));

export const isSuperAdmin = (user) => Boolean(user && user.role === 'ADMIN');

export const LEGACY_PERMISSION_MAP = {
  'dashboard.view': ['dashboard.view', 'dashboard.revenue_kpi'],
  'analytics.view': ['analytics.view', 'analytics.geo_device', 'web_stats.view', 'dashboard.profit_kpi'],
  'orders.view': [
    'orders.view',
    'abandoned_carts.view',
    'couriers.view',
    'couriers.cod_overview',
    'print.invoices_labels',
    'returns.view',
    'fraud.check_score',
  ],
  'orders.status': [
    'orders.status_confirm',
    'orders.status_dispatch',
    'orders.status_complete',
    'orders.status_cancel',
    'orders.bulk_action',
  ],
  'orders.edit': [
    'orders.create_manual',
    'orders.edit_customer',
    'orders.edit_items',
    'orders.edit_pricing',
    'orders.notes_manage',
    'orders.assign',
    'orders.claim',
    'orders.payment_status',
    'couriers.book',
    'couriers.bulk_book',
    'returns.process',
    'abandoned_carts.claim_assign',
    'abandoned_carts.contact',
    'abandoned_carts.convert',
  ],
  'orders.delete': ['orders.delete'],
  'orders.export': ['orders.export', 'print.invoices_labels'],
  'products.view': ['products.view', 'inventory.view', 'size_charts.manage'],
  'products.edit': [
    'products.create',
    'products.edit_content',
    'products.edit_pricing',
    'products.publish_toggle',
    'products.bulk_import_export',
    'inventory.adjust_stock',
    'inventory.transfer',
  ],
  'products.delete': ['products.delete'],
  'categories.manage': ['categories.manage', 'attributes.manage'],
  'media.manage': ['media.view', 'media.upload', 'media.delete'],
  'customers.view': ['customers.view', 'customers.view_unmasked_pii', 'inbox.view', 'inbox.reply', 'reviews.view'],
  'customers.manage': ['customers.edit', 'customers.status_manage', 'customers.wallet_adjust'],
  'reviews.manage': ['reviews.view', 'reviews.moderate', 'reviews.delete'],
  'coupons.manage': ['coupons.manage', 'loyalty_feeds.manage'],
  'campaigns.manage': [
    'campaigns.manage',
    'funnels.view',
    'funnels.create_edit',
    'funnels.ai_cloner',
    'funnels.commerce_config',
    'funnels.publish_delete',
    'upsells.manage',
    'meta_ads.view',
    'sms_automation.templates',
  ],
  'tracking.manage': ['tracking.view', 'tracking.manage'],
  'finance.view': [
    'finance.pnl_view',
    'finance.cashbook_view',
    'finance.due_bills_manage',
    'finance.settlements_view',
    'suppliers.view',
  ],
  'finance.manage': [
    'finance.accounts_manage',
    'finance.expenses_create',
    'finance.expenses_approve',
    'finance.due_bills_manage',
    'finance.settlements_reconcile',
    'finance.export',
    'suppliers.manage',
    'purchase_orders.create',
    'purchase_orders.approve',
    'purchase_orders.receive',
  ],
  'settings.manage': [
    'settings.general',
    'settings.checkout',
    'settings.shipping',
    'settings.payments',
    'settings.sms_email',
    'settings.seo',
    'settings.admin_theme',
    'security.manage',
    'themes.view',
    'themes.activate',
    'themes.customize_builder',
    'pages.manage',
    'posts.manage',
    'menus.manage',
    'form_leads.view',
    'form_leads.export_delete',
    'couriers.accounts_manage',
    'couriers.api_config',
    'print.templates_manage',
    'fraud.blocklist_manage',
    'fraud.rules_config',
    'inbox.channels_config',
    'inbox.quick_replies_manage',
    'ai.toggle_handover',
    'ai.training_manage',
    'ai.provider_config',
    'pbx.use_softphone',
    'pbx.recordings_listen',
    'pbx.config',
  ],
  'users.manage': [
    'staff.view',
    'staff.create_edit',
    'staff.suspend_security',
    'staff.delete',
    'roles.view',
    'roles.manage',
    'commissions.view_own',
    'commissions.view_all',
    'commissions.rules_manage',
    'hr.attendance_own',
    'hr.attendance_manage',
    'hr.payroll_view_own',
    'hr.payroll_manage',
    'tasks.own',
    'tasks.manage_all',
  ],
  'activity.view': ['activity.view', 'activity.export'],
};

const V2_TO_LEGACY_MAP = (() => {
  const rev = {};
  for (const [legacyKey, v2List] of Object.entries(LEGACY_PERMISSION_MAP)) {
    for (const v2Key of v2List) {
      if (!rev[v2Key]) rev[v2Key] = [];
      if (!rev[v2Key].includes(legacyKey)) rev[v2Key].push(legacyKey);
    }
  }
  return rev;
})();

export const hasPermission = (user, permission) => {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (user.role !== 'STAFF') return false;
  if (!permission) return false;

  const denied = new Set(user.permissionOverrides?.deny || []);
  if (denied.has(permission)) return false;

  const granted = new Set([
    ...(user.permissions || []),
    ...(user.permissionOverrides?.grant || []),
  ]);
  if (granted.has('*') || granted.has(permission)) return true;

  // Legacy flat check -> satisfied if ANY mapped granular v2 key is granted (and not denied)
  const mappedV2 = LEGACY_PERMISSION_MAP[permission];
  if (mappedV2 && mappedV2.some((k) => granted.has(k) && !denied.has(k))) {
    return true;
  }

  // Granular v2 check -> satisfied if parent legacy key is granted (and not denied)
  const parentLegacy = V2_TO_LEGACY_MAP[permission];
  if (parentLegacy && parentLegacy.some((k) => granted.has(k) && !denied.has(k))) {
    return true;
  }

  return false;
};

export const hasAnyPermission = (user, permissions = []) => {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (user.role !== 'STAFF') return false;
  return permissions.some((p) => hasPermission(user, p));
};

export const getPolicy = (user, path, fallback = null) => {
  if (!user) return fallback;
  if (user.role === 'ADMIN') return fallback;
  const parts = String(path || '').split('.');
  let cur = user.policies;
  for (const part of parts) {
    if (cur && typeof cur === 'object' && part in cur) {
      cur = cur[part];
    } else {
      return fallback;
    }
  }
  return cur === undefined ? fallback : cur;
};

const ROUTE_PRIORITY = [
  { path: '/admin/dashboard', any: ['dashboard.view', 'analytics.view'] },
  { path: '/admin/orders', any: ['orders.view'] },
  { path: '/admin/abandoned-carts', any: ['abandoned_carts.view'] },
  { path: '/admin/couriers', any: ['couriers.view', 'couriers.book'] },
  { path: '/admin/products', any: ['products.view', 'inventory.view'] },
  { path: '/admin/categories', any: ['categories.manage'] },
  { path: '/admin/media', any: ['media.view', 'media.manage'] },
  { path: '/admin/inbox', any: ['inbox.view'] },
  { path: '/admin/funnels', any: ['funnels.view', 'campaigns.manage'] },
  { path: '/admin/campaigns', any: ['campaigns.manage'] },
  { path: '/admin/coupons', any: ['coupons.manage'] },
  { path: '/admin/tracking', any: ['tracking.view', 'tracking.manage'] },
  { path: '/admin/appearance', any: ['themes.view', 'themes.customize_builder'] },
  { path: '/admin/users', any: ['customers.view'] },
  { path: '/admin/reviews', any: ['reviews.view', 'reviews.moderate', 'reviews.manage'] },
  { path: '/admin/finance', any: ['finance.pnl_view', 'finance.cashbook_view', 'finance.view'] },
  { path: '/admin/staff', any: ['staff.view', 'roles.view', 'users.manage'] },
  { path: '/admin/activity', any: ['activity.view'] },
  { path: '/admin/settings', any: ['settings.general', 'settings.manage'] },
];

export const firstAllowedAdminRoute = (user) => {
  if (!user) return '/login';
  if (user.role === 'ADMIN') return '/admin/dashboard';
  for (const r of ROUTE_PRIORITY) {
    if (hasAnyPermission(user, r.any)) return r.path;
  }
  return '/';
};

export const getRoleBadgeLabel = (user) => {
  if (!user) return '';
  if (user.role === 'ADMIN') return 'Super Admin';
  if (user.role === 'STAFF') {
    return user.staffRoleName || ROLE_PRESET_LABELS[user.staffRole] || 'Staff';
  }
  return 'Customer';
};
