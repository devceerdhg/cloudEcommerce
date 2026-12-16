export const ROLE_PRESET_LABELS = {
  MANAGER: 'Store Manager',
  ORDER_MANAGER: 'Order Manager',
  SUPPORT: 'Customer Support',
  CONTENT_EDITOR: 'Catalog Editor',
  MARKETER: 'Marketing Specialist',
  ACCOUNTANT: 'Accountant',
  VIEWER: 'Read-only Viewer',
  CUSTOM: 'Custom Role',
};

export const isBackofficeUser = (user) =>
  Boolean(user && ['ADMIN', 'STAFF'].includes(user.role));

export const isSuperAdmin = (user) => Boolean(user && user.role === 'ADMIN');

export const hasPermission = (user, permission) => {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (user.role !== 'STAFF') return false;
  const perms = user.permissions || [];
  return perms.includes('*') || perms.includes(permission);
};

export const hasAnyPermission = (user, permissions = []) => {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (user.role !== 'STAFF') return false;
  return permissions.some((p) => hasPermission(user, p));
};

const ROUTE_PRIORITY = [
  { path: '/admin/dashboard', any: ['dashboard.view', 'analytics.view'] },
  { path: '/admin/orders', any: ['orders.view'] },
  { path: '/admin/products', any: ['products.view'] },
  { path: '/admin/categories', any: ['categories.manage'] },
  { path: '/admin/media', any: ['media.manage'] },
  { path: '/admin/campaigns', any: ['campaigns.manage'] },
  { path: '/admin/coupons', any: ['coupons.manage'] },
  { path: '/admin/tracking', any: ['tracking.manage'] },
  { path: '/admin/users', any: ['customers.view'] },
  { path: '/admin/reviews', any: ['reviews.manage'] },
  { path: '/admin/finance', any: ['finance.view'] },
  { path: '/admin/staff', any: ['users.manage'] },
  { path: '/admin/activity', any: ['activity.view'] },
  { path: '/admin/settings', any: ['settings.manage'] },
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
