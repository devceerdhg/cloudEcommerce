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
  'orders.delete': ['orders.delete', 'orders.edit_locked'],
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

const LEGACY_ONLY_KEYS = new Set([
  'orders.edit',
  'orders.status',
  'products.edit',
  'customers.manage',
  'reviews.manage',
  'media.manage',
  'finance.view',
  'finance.manage',
  'users.manage',
  'settings.manage',
]);

const V2_TO_LEGACY_MAP = (() => {
  const rev = {};
  for (const [legacyKey, v2List] of Object.entries(LEGACY_PERMISSION_MAP)) {
    if (!LEGACY_ONLY_KEYS.has(legacyKey)) continue;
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
  let cur = user.rolePolicies || user.policies;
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
  { path: '/admin/dashboard', any: ['dashboard.view', 'dashboard.revenue_kpi', 'dashboard.profit_kpi'] },
  { path: '/admin/analytics', any: ['analytics.view', 'analytics.geo_device', 'analytics.export'] },
  { path: '/admin/web-stats', any: ['web_stats.view'] },
  { path: '/admin/orders', any: ['orders.view'] },
  { path: '/admin/abandoned-carts', any: ['abandoned_carts.view', 'abandoned_carts.claim_assign', 'abandoned_carts.contact', 'abandoned_carts.convert', 'abandoned_carts.export_delete'] },
  { path: '/admin/couriers', any: ['couriers.view', 'couriers.book', 'couriers.bulk_book', 'couriers.cancel_modify', 'couriers.cod_overview'] },
  { path: '/admin/couriers?tab=providers', any: ['couriers.api_config', 'couriers.accounts_manage'] },
  { path: '/admin/returns', any: ['returns.view', 'returns.process', 'returns.refund_approve', 'fraud.check_score', 'fraud.blocklist_manage', 'fraud.rules_config'] },
  { path: '/admin/print-templates', any: ['print.templates_manage'] },
  { path: '/admin/products', any: ['products.view', 'inventory.view'] },
  { path: '/admin/categories', any: ['categories.manage'] },
  { path: '/admin/attributes', any: ['attributes.manage'] },
  { path: '/admin/size-charts', any: ['size_charts.manage'] },
  { path: '/admin/warehouses', any: ['warehouses.manage', 'inventory.adjust_stock', 'inventory.transfer'] },
  { path: '/admin/finance?tab=suppliers', any: ['suppliers.view', 'suppliers.manage', 'purchase_orders.create', 'purchase_orders.approve', 'purchase_orders.receive'] },
  { path: '/admin/media', any: ['media.view', 'media.upload', 'media.delete'] },
  { path: '/admin/wp-sync', any: ['products.bulk_import_export'] },
  { path: '/admin/users', any: ['customers.view'] },
  { path: '/admin/inbox', any: ['inbox.view', 'inbox.reply', 'inbox.assign_transfer', 'ai.toggle_handover'] },
  { path: '/admin/inbox/settings?tab=ai', any: ['ai.training_manage', 'ai.provider_config', 'inbox.channels_config', 'inbox.quick_replies_manage'] },
  { path: '/admin/inbox/settings?tab=pbx', any: ['pbx.config', 'pbx.recordings_listen', 'pbx.use_softphone'] },
  { path: '/admin/reviews', any: ['reviews.view', 'reviews.moderate', 'reviews.delete'] },
  { path: '/admin/funnels', any: ['funnels.view', 'funnels.create_edit', 'funnels.ai_cloner', 'funnels.commerce_config', 'funnels.publish_delete'] },
  { path: '/admin/campaigns', any: ['campaigns.manage'] },
  { path: '/admin/coupons', any: ['coupons.manage'] },
  { path: '/admin/upsells', any: ['upsells.manage'] },
  { path: '/admin/marketing', any: ['loyalty_feeds.manage'] },
  { path: '/admin/meta-ads', any: ['meta_ads.view', 'meta_ads.config'] },
  { path: '/admin/tracking', any: ['tracking.view', 'tracking.manage'] },
  { path: '/admin/sms-automation', any: ['sms_automation.templates', 'sms_automation.broadcast'] },
  { path: '/admin/appearance', any: ['themes.view', 'themes.activate', 'themes.customize_builder'] },
  { path: '/admin/pages', any: ['pages.manage'] },
  { path: '/admin/posts', any: ['posts.manage'] },
  { path: '/admin/menus', any: ['menus.manage'] },
  { path: '/admin/form-submissions', any: ['form_leads.view', 'form_leads.export_delete'] },
  { path: '/admin/finance', any: ['finance.pnl_view', 'finance.cashbook_view', 'finance.accounts_manage', 'finance.expenses_create', 'finance.expenses_approve', 'finance.settlements_view', 'finance.settlements_reconcile', 'finance.export'] },
  { path: '/admin/bills-tasks', any: ['finance.due_bills_manage', 'tasks.own', 'tasks.manage_all'] },
  { path: '/admin/staff', any: ['staff.view', 'staff.create_edit', 'staff.suspend_security', 'staff.delete', 'roles.view', 'roles.manage', 'hr.attendance_own', 'hr.attendance_manage', 'hr.payroll_view_own', 'hr.payroll_manage'] },
  { path: '/admin/staff-commissions', any: ['commissions.view_own', 'commissions.view_all', 'commissions.rules_manage'] },
  { path: '/admin/settings', any: ['settings.general', 'settings.checkout', 'settings.seo', 'settings.admin_theme', 'system.cache_clear', 'system.backup_updates'] },
  { path: '/admin/shipping', any: ['settings.shipping'] },
  { path: '/admin/payments', any: ['settings.payments'] },
  { path: '/admin/inbox/settings?tab=sms', any: ['settings.sms_email'] },
  { path: '/admin/security', any: ['security.manage'] },
  { path: '/admin/activity', any: ['activity.view', 'activity.export'] },
  { path: '/admin/updates', any: ['system.backup_updates'] },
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
