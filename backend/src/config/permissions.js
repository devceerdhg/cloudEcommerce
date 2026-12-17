/**
 * Granular permission catalog for staff accounts.
 * - Role "ADMIN"  = Super Admin: implicitly holds every permission (cannot be restricted).
 * - Role "STAFF"  = Back-office user whose access is the union of their permission list.
 * - Role "CUSTOMER" = storefront customer (no admin access).
 */
export const PERMISSION_GROUPS = [
  {
    key: 'overview',
    label: 'Overview',
    permissions: [
      { key: 'dashboard.view', label: 'View dashboard' },
      { key: 'analytics.view', label: 'View analytics & profit reports' },
    ],
  },
  {
    key: 'orders',
    label: 'Orders & Fulfillment',
    permissions: [
      { key: 'orders.view', label: 'View orders' },
      { key: 'orders.status', label: 'Change order status' },
      { key: 'orders.edit', label: 'Edit order details, items, notes & couriers' },
      { key: 'orders.delete', label: 'Delete orders' },
      { key: 'orders.export', label: 'Export / print invoices' },
    ],
  },
  {
    key: 'catalog',
    label: 'Catalog',
    permissions: [
      { key: 'products.view', label: 'View products' },
      { key: 'products.edit', label: 'Create & edit products' },
      { key: 'products.delete', label: 'Delete products' },
      { key: 'categories.manage', label: 'Manage categories' },
      { key: 'media.manage', label: 'Manage media library' },
    ],
  },
  {
    key: 'customers',
    label: 'Customers & Reviews',
    permissions: [
      { key: 'customers.view', label: 'View customers' },
      { key: 'customers.manage', label: 'Suspend / activate customers' },
      { key: 'reviews.manage', label: 'Moderate reviews' },
    ],
  },
  {
    key: 'marketing',
    label: 'Marketing & Growth',
    permissions: [
      { key: 'coupons.manage', label: 'Manage coupons' },
      { key: 'campaigns.manage', label: 'Manage campaigns & funnels' },
      { key: 'tracking.manage', label: 'Manage pixels & conversion tracking' },
    ],
  },
  {
    key: 'system',
    label: 'Store & System',
    permissions: [
      { key: 'finance.view', label: 'View finance & payouts' },
      { key: 'finance.manage', label: 'Manage expenses, accounts, transfers & P&L' },
      { key: 'settings.manage', label: 'Manage store settings, shipping, payments & appearance' },
      { key: 'users.manage', label: 'Manage staff accounts & permissions' },
      { key: 'activity.view', label: 'View activity log' },
    ],
  },
];

export const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap((g) => g.permissions.map((p) => p.key));

const pick = (...keys) => keys;

/**
 * Ready-made role presets. Admins can still tick individual permissions after choosing a preset
 * (the account then becomes a "CUSTOM" role).
 */
export const ROLE_PRESETS = {
  MANAGER: {
    label: 'Store Manager',
    description: 'Runs the store day-to-day. Everything except staff management & system settings.',
    permissions: ALL_PERMISSIONS.filter((p) => !['users.manage', 'settings.manage'].includes(p)),
  },
  ORDER_MANAGER: {
    label: 'Order Manager',
    description: 'Processes and ships orders, prints invoices.',
    permissions: pick(
      'dashboard.view',
      'orders.view',
      'orders.status',
      'orders.edit',
      'orders.export',
      'customers.view',
      'products.view'
    ),
  },
  SUPPORT: {
    label: 'Customer Support',
    description: 'Helps customers: read-only orders, notes and review moderation.',
    permissions: pick(
      'dashboard.view',
      'orders.view',
      'orders.edit',
      'customers.view',
      'reviews.manage',
      'products.view'
    ),
  },
  CONTENT_EDITOR: {
    label: 'Catalog Editor',
    description: 'Maintains products, categories and media.',
    permissions: pick(
      'dashboard.view',
      'products.view',
      'products.edit',
      'categories.manage',
      'media.manage'
    ),
  },
  MARKETER: {
    label: 'Marketing Specialist',
    description: 'Runs campaigns, coupons, funnels and ad tracking.',
    permissions: pick(
      'dashboard.view',
      'analytics.view',
      'coupons.manage',
      'campaigns.manage',
      'tracking.manage',
      'products.view',
      'media.manage'
    ),
  },
  ACCOUNTANT: {
    label: 'Accountant',
    description: 'Read-only access to finance, analytics and orders.',
    permissions: pick('dashboard.view', 'analytics.view', 'finance.view', 'orders.view', 'orders.export'),
  },
  VIEWER: {
    label: 'Read-only Viewer',
    description: 'Can look around the dashboard, orders and products but change nothing.',
    permissions: pick('dashboard.view', 'orders.view', 'products.view', 'customers.view'),
  },
};

export const STAFF_ROLE_KEYS = [...Object.keys(ROLE_PRESETS), 'CUSTOM'];

export const sanitizePermissions = (list) =>
  [...new Set((Array.isArray(list) ? list : []).filter((p) => ALL_PERMISSIONS.includes(p)))];

/** Effective permission list for any user (ADMIN => wildcard). */
export const getEffectivePermissions = (user) => {
  if (!user) return [];
  if (user.role === 'ADMIN') return ['*'];
  if (user.role !== 'STAFF') return [];
  return sanitizePermissions(user.permissions);
};

export const hasPermission = (user, permission) => {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (user.role !== 'STAFF') return false;
  return Array.isArray(user.permissions) && user.permissions.includes(permission);
};
