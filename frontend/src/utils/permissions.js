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

export const hasPermission = (user, permission) => {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (user.role !== 'STAFF') return false;
  const denied = user.permissionOverrides?.deny || [];
  if (denied.includes(permission)) return false;
  const perms = user.permissions || [];
  if (perms.includes('*') || perms.includes(permission)) return true;
  const granted = user.permissionOverrides?.grant || [];
  return granted.includes(permission);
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
