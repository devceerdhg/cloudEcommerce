/**
 * Enterprise RBAC 2.0 Permission Catalog & Policy Engine
 *
 * - Role "ADMIN"    = Super Admin: implicitly holds every permission & unrestricted policies.
 * - Role "STAFF"    = Back-office user whose effective access is:
 *                     (Role base permissions ∪ overrides.grant) \ overrides.deny
 * - Role "CUSTOMER" = Storefront customer (no admin access).
 *
 * Backward Compatibility:
 * Legacy 23 flat keys (e.g. "orders.edit", "settings.manage") remain accepted by
 * expandPermissions() and hasPermission() via LEGACY_PERMISSION_MAP so existing
 * staff accounts and routes never lose access during phased migration.
 */

export const PERMISSION_GROUPS = [
  {
    key: 'overview',
    label: 'Dashboard & Analytics',
    description: 'Dashboard KPIs, revenue vs net profit visibility, geo/device analytics & web stats',
    permissions: [
      { key: 'dashboard.view', label: 'View dashboard overview' },
      { key: 'dashboard.revenue_kpi', label: 'View gross revenue / sales KPIs' },
      { key: 'dashboard.profit_kpi', label: 'View net profit, COGS & margin KPIs', sensitive: true },
      { key: 'analytics.view', label: 'View sales & product analytics' },
      { key: 'analytics.geo_device', label: 'View geo & device analytics' },
      { key: 'analytics.export', label: 'Export analytics reports (CSV/PDF)' },
      { key: 'web_stats.view', label: 'View web statistics & traffic logs' },
    ],
  },
  {
    key: 'orders',
    label: 'Orders & Lifecycle',
    description: 'Order queue, manual orders, pricing edits, per-stage status transitions & exports',
    permissions: [
      { key: 'orders.view', label: 'View orders & order details' },
      { key: 'orders.view_customer_phone', label: 'View unmasked customer phone number in orders', sensitive: true },
      { key: 'orders.create_manual', label: 'Create manual / phone / POS orders' },
      { key: 'orders.edit_customer', label: 'Edit customer name, phone, address & zone' },
      { key: 'orders.edit_items', label: 'Edit order items, variants & quantities' },
      { key: 'orders.edit_pricing', label: 'Apply manual discount or shipping override', sensitive: true },
      { key: 'orders.edit_locked', label: 'Edit shipped, delivered or settled orders', sensitive: true },
      { key: 'orders.status_confirm', label: 'Confirm / process / hold orders' },
      { key: 'orders.status_dispatch', label: 'Mark orders packed / ready / shipped' },
      { key: 'orders.status_complete', label: 'Manually mark delivered or returned', sensitive: true },
      { key: 'orders.status_cancel', label: 'Cancel orders (with reason)' },
      { key: 'orders.notes_manage', label: 'Add & edit internal order notes' },
      { key: 'orders.assign', label: 'Assign or re-assign orders to agents' },
      { key: 'orders.claim', label: 'Claim unassigned orders from queue' },
      { key: 'orders.payment_status', label: 'Verify payment status & TrxID', sensitive: true },
      { key: 'orders.bulk_action', label: 'Bulk status update & bulk assign' },
      { key: 'orders.export', label: 'Export orders to CSV / Excel', sensitive: true },
      { key: 'orders.delete', label: 'Delete orders', sensitive: true },
    ],
  },
  {
    key: 'abandoned_carts',
    label: 'Abandoned Carts & Recovery',
    description: 'Incomplete checkout leads, follow-up contact & order conversion',
    permissions: [
      { key: 'abandoned_carts.view', label: 'View abandoned carts & checkout leads' },
      { key: 'abandoned_carts.claim_assign', label: 'Claim or assign abandoned leads' },
      { key: 'abandoned_carts.contact', label: 'Send recovery call / WhatsApp / SMS notes' },
      { key: 'abandoned_carts.convert', label: 'Convert abandoned cart to real order' },
      { key: 'abandoned_carts.export_delete', label: 'Export or delete abandoned cart leads', sensitive: true },
    ],
  },
  {
    key: 'couriers',
    label: 'Couriers, COD & Print Studio',
    description: 'Parcel booking, Steadfast/Pathao/RedX API keys, invoices & thermal labels',
    permissions: [
      { key: 'couriers.view', label: 'View courier shipments & live tracking' },
      { key: 'couriers.book', label: 'Book single parcel with courier' },
      { key: 'couriers.bulk_book', label: 'Bulk courier booking & manifests' },
      { key: 'couriers.cancel_modify', label: 'Cancel booking or modify COD amount', sensitive: true },
      { key: 'couriers.cod_overview', label: 'View pending COD balances & ratios' },
      { key: 'couriers.accounts_manage', label: 'Manage courier merchant accounts' },
      { key: 'couriers.api_config', label: 'Configure Courier API keys & webhooks', sensitive: true },
      { key: 'print.invoices_labels', label: 'Print invoices, labels & picklists' },
      { key: 'print.templates_manage', label: 'Edit Print Studio templates & layout' },
    ],
  },
  {
    key: 'returns_fraud',
    label: 'Returns (RMA) & Fraud',
    description: 'Return requests, refund approvals, fraud score checks & blocklist management',
    permissions: [
      { key: 'returns.view', label: 'View return & exchange (RMA) requests' },
      { key: 'returns.process', label: 'Process QC & restock returned items' },
      { key: 'returns.refund_approve', label: 'Approve refunds & exchanges', sensitive: true },
      { key: 'fraud.check_score', label: 'View customer fraud score & courier history' },
      { key: 'fraud.blocklist_manage', label: 'Block / unblock phone, IP or device' },
      { key: 'fraud.rules_config', label: 'Configure fraud rules, VPN & OTP gates', sensitive: true },
    ],
  },
  {
    key: 'catalog',
    label: 'Catalog & Products',
    description: 'Products, variants, cost price (COGS), pricing, categories & WooCommerce sync',
    permissions: [
      { key: 'products.view', label: 'View products, SKUs & variants' },
      { key: 'products.view_cost', label: 'View Cost Price (COGS) & profit margin', sensitive: true },
      { key: 'products.create', label: 'Create new products' },
      { key: 'products.edit_content', label: 'Edit title, description, images & SEO' },
      { key: 'products.edit_pricing', label: 'Edit regular & sale selling prices', sensitive: true },
      { key: 'products.edit_cost', label: 'Edit Cost Price (COGS)', sensitive: true },
      { key: 'products.publish_toggle', label: 'Publish, draft or hide products' },
      { key: 'products.bulk_import_export', label: 'Bulk CSV import/export & WC Sync', sensitive: true },
      { key: 'products.delete', label: 'Delete or archive products', sensitive: true },
      { key: 'categories.manage', label: 'Manage categories & subcategories' },
      { key: 'attributes.manage', label: 'Manage attributes (size, color, material)' },
      { key: 'size_charts.manage', label: 'Manage size guides & charts' },
    ],
  },
  {
    key: 'inventory',
    label: 'Inventory, Warehouses & POs',
    description: 'Multi-warehouse stock adjustments, transfers, suppliers & purchase orders',
    permissions: [
      { key: 'inventory.view', label: 'View warehouse stock & low-stock alerts' },
      { key: 'inventory.adjust_stock', label: 'Manually adjust / damage-writeoff stock', sensitive: true },
      { key: 'inventory.transfer', label: 'Transfer stock between warehouses' },
      { key: 'warehouses.manage', label: 'Create & manage warehouses' },
      { key: 'suppliers.view', label: 'View suppliers / vendors list' },
      { key: 'suppliers.manage', label: 'Create, edit suppliers & view ledgers', sensitive: true },
      { key: 'purchase_orders.create', label: 'Create & submit Purchase Orders (PO)' },
      { key: 'purchase_orders.approve', label: 'Approve Purchase Orders', sensitive: true },
      { key: 'purchase_orders.receive', label: 'Receive goods (GRN) into inventory' },
    ],
  },
  {
    key: 'media',
    label: 'Media Library',
    description: 'Image browsing, uploads & asset deletion',
    permissions: [
      { key: 'media.view', label: 'Browse & select media files' },
      { key: 'media.upload', label: 'Upload new images & assets' },
      { key: 'media.delete', label: 'Delete media files & cleanup unused assets', sensitive: true },
    ],
  },
  {
    key: 'customers',
    label: 'Customers CRM & Reviews',
    description: 'Customer 360, PII unmasking, loyalty/store credit & review moderation',
    permissions: [
      { key: 'customers.view', label: 'View customers list & 360 profile' },
      { key: 'customers.view_unmasked_pii', label: 'View unmasked customer phone & email', sensitive: true },
      { key: 'customers.edit', label: 'Edit customer profile, tags & notes' },
      { key: 'customers.wallet_adjust', label: 'Adjust loyalty points & store credit', sensitive: true },
      { key: 'customers.status_manage', label: 'Suspend or activate customer accounts' },
      { key: 'customers.export_delete', label: 'Export or delete customer records', sensitive: true },
      { key: 'reviews.view', label: 'View product reviews' },
      { key: 'reviews.moderate', label: 'Approve, hide & reply to reviews' },
      { key: 'reviews.delete', label: 'Delete product reviews' },
    ],
  },
  {
    key: 'inbox_ai_pbx',
    label: 'Unified Inbox, AI & Call Center',
    description: 'Live chat, WhatsApp, Messenger, AI assistant & PBX SIP softphone',
    permissions: [
      { key: 'inbox.view', label: 'View Unified Inbox conversations' },
      { key: 'inbox.reply', label: 'Reply to chats & send product cards' },
      { key: 'inbox.assign_transfer', label: 'Assign or transfer chat threads' },
      { key: 'inbox.quick_replies_manage', label: 'Manage quick replies & templates' },
      { key: 'inbox.channels_config', label: 'Configure WhatsApp / Messenger API webhooks', sensitive: true },
      { key: 'ai.toggle_handover', label: 'Pause AI & take over customer chat' },
      { key: 'ai.training_manage', label: 'Edit AI prompts & knowledge base' },
      { key: 'ai.provider_config', label: 'Configure Gemini / Groq API keys', sensitive: true },
      { key: 'pbx.use_softphone', label: 'Make & receive SIP softphone calls' },
      { key: 'pbx.recordings_listen', label: 'Listen to call recordings & QA logs', sensitive: true },
      { key: 'pbx.config', label: 'Configure PBX / SIP server credentials', sensitive: true },
    ],
  },
  {
    key: 'marketing',
    label: 'Funnels & Marketing Growth',
    description: 'Landing pages, AI cloner, campaigns, coupons, upsells & SMS automation',
    permissions: [
      { key: 'funnels.view', label: 'View funnels & conversion stats' },
      { key: 'funnels.create_edit', label: 'Create & design funnel pages (Builder/HTML)' },
      { key: 'funnels.ai_cloner', label: 'Use AI Page Cloner', sensitive: true },
      { key: 'funnels.commerce_config', label: 'Configure funnel pricing & shipping zone' },
      { key: 'funnels.publish_delete', label: 'Publish, unpublish or delete funnels' },
      { key: 'campaigns.manage', label: 'Manage promo campaigns, BOGO & flash sales' },
      { key: 'coupons.manage', label: 'Manage coupons & discount vouchers' },
      { key: 'upsells.manage', label: 'Manage upsells & cross-sell offers' },
      { key: 'loyalty_feeds.manage', label: 'Manage loyalty rules, alerts & XML feeds' },
      { key: 'sms_automation.templates', label: 'Manage auto-SMS order status templates' },
      { key: 'sms_automation.broadcast', label: 'Send promotional bulk SMS campaigns', sensitive: true },
    ],
  },
  {
    key: 'ads_tracking',
    label: 'Paid Ads & Pixel Tracking',
    description: 'Meta Ads ROAS, Facebook Pixel/CAPI, GA4, TikTok & GTM',
    permissions: [
      { key: 'meta_ads.view', label: 'View Meta Ads spend & ROAS reports' },
      { key: 'meta_ads.config', label: 'Connect Meta Ad accounts & tokens', sensitive: true },
      { key: 'tracking.view', label: 'View pixel event diagnostics & logs' },
      { key: 'tracking.manage', label: 'Configure FB Pixel, CAPI, GA4, TikTok & GTM', sensitive: true },
    ],
  },
  {
    key: 'storefront',
    label: 'Storefront, Themes & CMS',
    description: 'Store themes, visual builder, custom pages, blog, menus & form leads',
    permissions: [
      { key: 'themes.view', label: 'View store themes & previews' },
      { key: 'themes.activate', label: 'Activate / switch live store theme', sensitive: true },
      { key: 'themes.customize_builder', label: 'Customize theme with Visual Builder' },
      { key: 'pages.manage', label: 'Manage custom CMS pages' },
      { key: 'posts.manage', label: 'Manage blog posts & updates' },
      { key: 'menus.manage', label: 'Manage header & footer navigation menus' },
      { key: 'form_leads.view', label: 'View contact & custom form leads' },
      { key: 'form_leads.export_delete', label: 'Export or delete form leads', sensitive: true },
    ],
  },
  {
    key: 'finance',
    label: 'Finance & Accounting',
    description: 'P&L, cashbook, expenses, due bills & courier/gateway settlements',
    permissions: [
      { key: 'finance.pnl_view', label: 'View Profit & Loss (P&L) statement', sensitive: true },
      { key: 'finance.cashbook_view', label: 'View cashbook & bank/MFS balances' },
      { key: 'finance.accounts_manage', label: 'Manage accounts & fund transfers', sensitive: true },
      { key: 'finance.expenses_create', label: 'Create expense entries / vouchers' },
      { key: 'finance.expenses_approve', label: 'Approve, edit or delete expenses', sensitive: true },
      { key: 'finance.due_bills_manage', label: 'Manage due bills & vendor payments' },
      { key: 'finance.settlements_view', label: 'View courier & gateway settlements' },
      { key: 'finance.settlements_reconcile', label: 'Reconcile payouts & mark settled', sensitive: true },
      { key: 'finance.export', label: 'Export financial ledgers & statements', sensitive: true },
    ],
  },
  {
    key: 'team_hr',
    label: 'Team, Roles, HR & Payroll',
    description: 'Staff accounts, RBAC matrix, commissions, attendance, payroll & team tasks',
    permissions: [
      { key: 'staff.view', label: 'View staff directory & profiles' },
      { key: 'staff.create_edit', label: 'Create & edit staff accounts', sensitive: true },
      { key: 'staff.suspend_security', label: 'Suspend, revoke sessions & reset 2FA', sensitive: true },
      { key: 'staff.delete', label: 'Remove staff access / delete account', sensitive: true },
      { key: 'roles.view', label: 'View roles & permission matrix' },
      { key: 'roles.manage', label: 'Create, edit & delete roles', sensitive: true },
      { key: 'commissions.view_own', label: 'View own commission & stats' },
      { key: 'commissions.view_all', label: 'View all agents commissions & leaderboard' },
      { key: 'commissions.rules_manage', label: 'Manage round-robin & commission rules', sensitive: true },
      { key: 'hr.attendance_own', label: 'Own check-in/out & leave requests' },
      { key: 'hr.attendance_manage', label: 'Manage team attendance & leave approvals' },
      { key: 'hr.payroll_view_own', label: 'View own salary slip' },
      { key: 'hr.payroll_manage', label: 'Manage staff salaries & payroll payouts', sensitive: true },
      { key: 'tasks.own', label: 'View & complete own tasks' },
      { key: 'tasks.manage_all', label: 'Create, assign & manage all team tasks' },
    ],
  },
  {
    key: 'settings_system',
    label: 'Settings, Security & System',
    description: 'Store config, payments, shipping, SEO, audit logs, cache & updates',
    permissions: [
      { key: 'settings.general', label: 'Manage general store settings' },
      { key: 'settings.checkout', label: 'Manage checkout rules & order statuses' },
      { key: 'settings.shipping', label: 'Manage shipping zones & delivery rates' },
      { key: 'settings.payments', label: 'Manage payment gateways & API keys', sensitive: true },
      { key: 'settings.sms_email', label: 'Manage SMS gateway & SMTP email config', sensitive: true },
      { key: 'settings.seo', label: 'Manage global SEO defaults & robots.txt' },
      { key: 'settings.admin_theme', label: 'Configure default admin theme' },
      { key: 'security.manage', label: 'Manage 2FA policies & security rules', sensitive: true },
      { key: 'activity.view', label: 'View activity / audit logs' },
      { key: 'activity.export', label: 'Export audit logs', sensitive: true },
      { key: 'system.cache_clear', label: 'Clear server & storefront cache' },
      { key: 'system.backup_updates', label: 'Backups, resets & app updates', sensitive: true },
    ],
  },
];

export const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap((g) => g.permissions.map((p) => p.key));

/**
 * Maps legacy 23 flat keys to their equivalent granular v2 keys.
 * Used when migrating existing roles and evaluating legacy route checks.
 */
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

/** Reverse map: v2 key -> legacy key(s) that grant it (for smooth transition checks). */
export const V2_TO_LEGACY_MAP = (() => {
  const map = new Map();
  for (const [legacyKey, v2Keys] of Object.entries(LEGACY_PERMISSION_MAP)) {
    // Skip dual keys that are also valid v2 permissions, otherwise granting a v2
    // permission like `orders.view` or `products.view` leaks all its siblings.
    if (ALL_PERMISSIONS.includes(legacyKey)) continue;
    for (const k of v2Keys) {
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(legacyKey);
    }
  }
  return map;
})();

export const DEFAULT_ROLE_POLICIES = {
  scopes: {
    orders: 'ALL', // ALL | ASSIGNED_ONLY | OWN_CREATED
    abandonedCarts: 'ALL', // ALL | ASSIGNED_ONLY
    inbox: 'ALL', // ALL | ASSIGNED_OR_UNASSIGNED
    warehouses: ['ALL'],
    orderHistoryDays: null, // null = unlimited
  },
  masking: {
    hideProductCostAndProfit: false,
    maskCustomerPhoneAfterDispatch: false,
    hideGatewayAndApiSecrets: true,
    hideStaffSalaries: true,
  },
  limits: {
    maxManualDiscountPercent: null, // null = unlimited
    maxManualDiscountAmount: null,
    allowFreeShippingOverride: true,
    maxRefundApprovalAmount: null,
    maxExpenseApprovalAmount: null,
    maxPoApprovalAmount: null,
  },
  accessRules: {
    require2FA: false,
    allowedIpRanges: [],
    shiftWindow: { enabled: false, start: '09:00', end: '22:00' },
  },
};

export const UNRESTRICTED_POLICIES = {
  scopes: {
    orders: 'ALL',
    abandonedCarts: 'ALL',
    inbox: 'ALL',
    warehouses: ['ALL'],
    orderHistoryDays: null,
  },
  masking: {
    hideProductCostAndProfit: false,
    maskCustomerPhoneAfterDispatch: false,
    hideGatewayAndApiSecrets: false,
    hideStaffSalaries: false,
  },
  limits: {
    maxManualDiscountPercent: null,
    maxManualDiscountAmount: null,
    allowFreeShippingOverride: true,
    maxRefundApprovalAmount: null,
    maxExpenseApprovalAmount: null,
    maxPoApprovalAmount: null,
  },
  accessRules: {
    require2FA: false,
    allowedIpRanges: [],
    shiftWindow: { enabled: false, start: '00:00', end: '23:59' },
  },
};

const toNumOrNull = (val) => {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

export const sanitizePolicies = (raw) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  const sc = src.scopes && typeof src.scopes === 'object' ? src.scopes : {};
  const mk = src.masking && typeof src.masking === 'object' ? src.masking : {};
  const lm = src.limits && typeof src.limits === 'object' ? src.limits : {};
  const ar = src.accessRules && typeof src.accessRules === 'object' ? src.accessRules : {};
  const sw = ar.shiftWindow && typeof ar.shiftWindow === 'object' ? ar.shiftWindow : {};

  const orderScope = ['ALL', 'ASSIGNED_ONLY', 'OWN_CREATED'].includes(sc.orders) ? sc.orders : 'ALL';
  const abandonedScope = ['ALL', 'ASSIGNED_ONLY'].includes(sc.abandonedCarts) ? sc.abandonedCarts : 'ALL';
  const inboxScope = ['ALL', 'ASSIGNED_OR_UNASSIGNED'].includes(sc.inbox) ? sc.inbox : 'ALL';
  const warehouses =
    Array.isArray(sc.warehouses) && sc.warehouses.length > 0
      ? [...new Set(sc.warehouses.map((w) => String(w || '').trim()).filter(Boolean))]
      : ['ALL'];

  const timeRx = /^([01]\d|2[0-3]):([0-5]\d)$/;

  return {
    scopes: {
      orders: orderScope,
      abandonedCarts: abandonedScope,
      inbox: inboxScope,
      warehouses,
      orderHistoryDays: toNumOrNull(sc.orderHistoryDays),
    },
    masking: {
      hideProductCostAndProfit: Boolean(mk.hideProductCostAndProfit ?? false),
      maskCustomerPhoneAfterDispatch: Boolean(mk.maskCustomerPhoneAfterDispatch ?? false),
      hideGatewayAndApiSecrets: Boolean(mk.hideGatewayAndApiSecrets ?? true),
      hideStaffSalaries: Boolean(mk.hideStaffSalaries ?? true),
    },
    limits: {
      maxManualDiscountPercent:
        toNumOrNull(lm.maxManualDiscountPercent) !== null
          ? Math.min(100, toNumOrNull(lm.maxManualDiscountPercent))
          : null,
      maxManualDiscountAmount: toNumOrNull(lm.maxManualDiscountAmount),
      allowFreeShippingOverride: Boolean(lm.allowFreeShippingOverride ?? true),
      maxRefundApprovalAmount: toNumOrNull(lm.maxRefundApprovalAmount),
      maxExpenseApprovalAmount: toNumOrNull(lm.maxExpenseApprovalAmount),
      maxPoApprovalAmount: toNumOrNull(lm.maxPoApprovalAmount),
    },
    accessRules: {
      require2FA: Boolean(ar.require2FA ?? false),
      allowedIpRanges: Array.isArray(ar.allowedIpRanges)
        ? [...new Set(ar.allowedIpRanges.map((ip) => String(ip || '').trim()).filter(Boolean))].slice(0, 50)
        : [],
      shiftWindow: {
        enabled: Boolean(sw.enabled ?? false),
        start: timeRx.test(String(sw.start || '')) ? String(sw.start) : '09:00',
        end: timeRx.test(String(sw.end || '')) ? String(sw.end) : '22:00',
      },
    },
  };
};

const pick = (...keys) => keys;

/**
 * Ready-made industry-standard Role Presets (11 Staff templates + built-in Super Admin).
 */
export const ROLE_PRESETS = {
  MANAGER: {
    label: 'Store Manager',
    description: 'Runs day-to-day store operations. Everything except payment secrets, payroll & system resets.',
    color: 'indigo',
    permissions: ALL_PERMISSIONS.filter(
      (p) =>
        ![
          'roles.manage',
          'staff.delete',
          'hr.payroll_manage',
          'settings.payments',
          'security.manage',
          'system.backup_updates',
        ].includes(p)
    ),
    policies: sanitizePolicies({
      masking: { hideGatewayAndApiSecrets: true, hideStaffSalaries: true, hideProductCostAndProfit: false },
      limits: { maxManualDiscountPercent: 25, maxRefundApprovalAmount: 10000, maxExpenseApprovalAmount: 25000 },
    }),
  },
  OPERATIONS_LEAD: {
    label: 'Operations Team Lead',
    description: 'Supervises all orders, assigns agents, monitors call recordings, returns & commissions.',
    color: 'emerald',
    permissions: pick(
      'dashboard.view',
      'dashboard.revenue_kpi',
      'analytics.view',
      'orders.view',
      'orders.create_manual',
      'orders.edit_customer',
      'orders.edit_items',
      'orders.edit_pricing',
      'orders.status_confirm',
      'orders.status_dispatch',
      'orders.status_complete',
      'orders.status_cancel',
      'orders.notes_manage',
      'orders.assign',
      'orders.claim',
      'orders.payment_status',
      'orders.bulk_action',
      'abandoned_carts.view',
      'abandoned_carts.claim_assign',
      'abandoned_carts.contact',
      'abandoned_carts.convert',
      'couriers.view',
      'couriers.book',
      'couriers.bulk_book',
      'couriers.cancel_modify',
      'couriers.cod_overview',
      'print.invoices_labels',
      'returns.view',
      'returns.process',
      'fraud.check_score',
      'fraud.blocklist_manage',
      'products.view',
      'inventory.view',
      'customers.view',
      'customers.view_unmasked_pii',
      'inbox.view',
      'inbox.assign_transfer',
      'pbx.recordings_listen',
      'commissions.view_all',
      'tasks.manage_all',
      'hr.attendance_own'
    ),
    policies: sanitizePolicies({
      masking: { hideProductCostAndProfit: true, hideGatewayAndApiSecrets: true, hideStaffSalaries: true },
      limits: { maxManualDiscountPercent: 15, maxManualDiscountAmount: 500, maxRefundApprovalAmount: 3000 },
    }),
  },
  CALL_CENTER_AGENT: {
    label: 'Order Confirmation Agent',
    description: 'Handles only assigned orders & abandoned carts, calls customers, confirms/cancels orders.',
    color: 'sky',
    permissions: pick(
      'dashboard.view',
      'orders.view',
      'orders.view_customer_phone',
      'orders.create_manual',
      'orders.edit_customer',
      'orders.edit_items',
      'orders.edit_pricing',
      'orders.status_confirm',
      'orders.status_cancel',
      'orders.notes_manage',
      'orders.claim',
      'abandoned_carts.view',
      'abandoned_carts.claim_assign',
      'abandoned_carts.contact',
      'abandoned_carts.convert',
      'fraud.check_score',
      'products.view',
      'inventory.view',
      'customers.view',
      'customers.view_unmasked_pii',
      'pbx.use_softphone',
      'commissions.view_own',
      'hr.attendance_own',
      'hr.payroll_view_own',
      'tasks.own'
    ),
    policies: sanitizePolicies({
      scopes: { orders: 'ASSIGNED_ONLY', abandonedCarts: 'ASSIGNED_ONLY', orderHistoryDays: 14 },
      masking: { hideProductCostAndProfit: true, maskCustomerPhoneAfterDispatch: false, hideGatewayAndApiSecrets: true },
      limits: { maxManualDiscountPercent: 10, maxManualDiscountAmount: 200, allowFreeShippingOverride: false, maxRefundApprovalAmount: 0 },
    }),
  },
  DISPATCH_EXEC: {
    label: 'Fulfillment & Dispatch',
    description: 'Packs confirmed orders, books couriers (Steadfast/Pathao/RedX), prints labels & invoices.',
    color: 'emerald',
    permissions: pick(
      'dashboard.view',
      'orders.view',
      'orders.view_customer_phone',
      'orders.status_dispatch',
      'orders.notes_manage',
      'couriers.view',
      'couriers.book',
      'couriers.bulk_book',
      'print.invoices_labels',
      'returns.view',
      'returns.process',
      'products.view',
      'inventory.view',
      'customers.view_unmasked_pii',
      'hr.attendance_own',
      'hr.payroll_view_own',
      'tasks.own'
    ),
    policies: sanitizePolicies({
      masking: { hideProductCostAndProfit: true, maskCustomerPhoneAfterDispatch: false, hideGatewayAndApiSecrets: true },
      limits: { maxManualDiscountPercent: 0, maxManualDiscountAmount: 0, allowFreeShippingOverride: false },
    }),
  },
  SUPPORT: {
    label: 'Customer Support & Chat',
    description: 'Replies to Unified Inbox (WhatsApp/Messenger/Chat), moderates reviews & tracks orders.',
    color: 'sky',
    permissions: pick(
      'dashboard.view',
      'orders.view',
      'orders.notes_manage',
      'couriers.view',
      'returns.view',
      'fraud.check_score',
      'products.view',
      'customers.view',
      'customers.view_unmasked_pii',
      'customers.edit',
      'reviews.view',
      'reviews.moderate',
      'inbox.view',
      'inbox.reply',
      'inbox.assign_transfer',
      'ai.toggle_handover',
      'pbx.use_softphone',
      'commissions.view_own',
      'hr.attendance_own',
      'hr.payroll_view_own',
      'tasks.own'
    ),
    policies: sanitizePolicies({
      scopes: { orders: 'ALL', inbox: 'ASSIGNED_OR_UNASSIGNED', orderHistoryDays: 30 },
      masking: { hideProductCostAndProfit: true, hideGatewayAndApiSecrets: true },
    }),
  },
  CONTENT_EDITOR: {
    label: 'Catalog & Content Editor',
    description: 'Manages products, descriptions, images, categories, size charts & blog posts. No cost price access.',
    color: 'purple',
    permissions: pick(
      'dashboard.view',
      'products.view',
      'products.create',
      'products.edit_content',
      'products.publish_toggle',
      'categories.manage',
      'attributes.manage',
      'size_charts.manage',
      'media.view',
      'media.upload',
      'posts.manage',
      'reviews.view',
      'hr.attendance_own',
      'hr.payroll_view_own',
      'tasks.own'
    ),
    policies: sanitizePolicies({
      masking: { hideProductCostAndProfit: true, hideGatewayAndApiSecrets: true },
    }),
  },
  INVENTORY_MANAGER: {
    label: 'Inventory & Procurement',
    description: 'Controls warehouse stock adjustments, transfers, suppliers & Purchase Orders (POs).',
    color: 'amber',
    permissions: pick(
      'dashboard.view',
      'products.view',
      'products.view_cost',
      'products.edit_cost',
      'inventory.view',
      'inventory.adjust_stock',
      'inventory.transfer',
      'warehouses.manage',
      'suppliers.view',
      'suppliers.manage',
      'purchase_orders.create',
      'purchase_orders.receive',
      'returns.view',
      'returns.process',
      'hr.attendance_own',
      'hr.payroll_view_own',
      'tasks.own'
    ),
    policies: sanitizePolicies({
      masking: { hideProductCostAndProfit: false, hideGatewayAndApiSecrets: true },
      limits: { maxPoApprovalAmount: 50000 },
    }),
  },
  MARKETER: {
    label: 'Growth Marketer & Funnels',
    description: 'Runs funnels, AI cloner, campaigns, coupons, upsells, Meta Ads & Pixel/CAPI tracking.',
    color: 'rose',
    permissions: pick(
      'dashboard.view',
      'dashboard.revenue_kpi',
      'analytics.view',
      'analytics.geo_device',
      'web_stats.view',
      'products.view',
      'media.view',
      'media.upload',
      'funnels.view',
      'funnels.create_edit',
      'funnels.ai_cloner',
      'funnels.commerce_config',
      'funnels.publish_delete',
      'campaigns.manage',
      'coupons.manage',
      'upsells.manage',
      'loyalty_feeds.manage',
      'sms_automation.templates',
      'meta_ads.view',
      'meta_ads.config',
      'tracking.view',
      'tracking.manage',
      'settings.seo',
      'form_leads.view',
      'hr.attendance_own',
      'hr.payroll_view_own',
      'tasks.own'
    ),
    policies: sanitizePolicies({
      masking: { hideProductCostAndProfit: true, hideGatewayAndApiSecrets: true },
    }),
  },
  UI_DESIGNER: {
    label: 'Storefront & Theme Designer',
    description: 'Customizes Store Themes, Visual Builder, pages, menus & media. No customer or payment access.',
    color: 'purple',
    permissions: pick(
      'dashboard.view',
      'themes.view',
      'themes.customize_builder',
      'pages.manage',
      'posts.manage',
      'menus.manage',
      'media.view',
      'media.upload',
      'print.templates_manage',
      'funnels.view',
      'funnels.create_edit',
      'hr.attendance_own',
      'hr.payroll_view_own',
      'tasks.own'
    ),
    policies: sanitizePolicies({
      masking: { hideProductCostAndProfit: true, hideGatewayAndApiSecrets: true },
    }),
  },
  ACCOUNTANT: {
    label: 'Accountant & Finance',
    description: 'Manages cashbook, expenses, vendor due bills, COD settlements & financial reports.',
    color: 'amber',
    permissions: pick(
      'dashboard.view',
      'dashboard.revenue_kpi',
      'dashboard.profit_kpi',
      'analytics.view',
      'orders.view',
      'orders.payment_status',
      'orders.export',
      'couriers.view',
      'couriers.cod_overview',
      'products.view',
      'products.view_cost',
      'suppliers.view',
      'finance.pnl_view',
      'finance.cashbook_view',
      'finance.accounts_manage',
      'finance.expenses_create',
      'finance.due_bills_manage',
      'finance.settlements_view',
      'finance.settlements_reconcile',
      'finance.export',
      'hr.attendance_own',
      'hr.payroll_view_own',
      'tasks.own'
    ),
    policies: sanitizePolicies({
      masking: { hideProductCostAndProfit: false, hideGatewayAndApiSecrets: true, hideStaffSalaries: true },
      limits: { maxExpenseApprovalAmount: 10000 },
    }),
  },
  VIEWER: {
    label: 'Read-Only Auditor',
    description: 'Can inspect dashboards, orders, inventory, finance & audit logs without modifying anything.',
    color: 'slate',
    permissions: pick(
      'dashboard.view',
      'dashboard.revenue_kpi',
      'analytics.view',
      'orders.view',
      'couriers.view',
      'products.view',
      'inventory.view',
      'customers.view',
      'finance.cashbook_view',
      'finance.settlements_view',
      'activity.view',
      'hr.attendance_own',
      'hr.payroll_view_own'
    ),
    policies: sanitizePolicies({
      masking: { hideProductCostAndProfit: true, maskCustomerPhoneAfterDispatch: true, hideGatewayAndApiSecrets: true, hideStaffSalaries: true },
    }),
  },
};

export const STAFF_ROLE_KEYS = [...Object.keys(ROLE_PRESETS), 'CUSTOM'];

/**
 * Sanitizes a permission list. Expands legacy flat keys to v2 granular keys
 * while dropping unknown keys.
 */
export const sanitizePermissions = (list, { expandLegacy = true } = {}) => {
  const arr = Array.isArray(list) ? list : [];
  const out = new Set();
  for (const raw of arr) {
    const key = String(raw || '').trim();
    if (!key) continue;
    if (ALL_PERMISSIONS.includes(key)) {
      out.add(key);
    } else if (expandLegacy && LEGACY_PERMISSION_MAP[key]) {
      for (const mapped of LEGACY_PERMISSION_MAP[key]) {
        if (ALL_PERMISSIONS.includes(mapped)) out.add(mapped);
      }
    }
  }
  return [...out];
};

export const sanitizeOverrides = (raw) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  const grant = sanitizePermissions(src.grant, { expandLegacy: true });
  const deny = sanitizePermissions(src.deny, { expandLegacy: true }).filter((k) => !grant.includes(k));
  return { grant, deny };
};

/** Computes final effective permissions applying base role perms + grant − deny. */
export const computeEffectivePermissions = (basePermissions = [], overrides = null) => {
  const baseSet = new Set(sanitizePermissions(basePermissions, { expandLegacy: true }));
  if (overrides && typeof overrides === 'object') {
    for (const g of sanitizePermissions(overrides.grant, { expandLegacy: true })) {
      baseSet.add(g);
    }
    for (const d of sanitizePermissions(overrides.deny, { expandLegacy: true })) {
      baseSet.delete(d);
    }
  }
  return [...baseSet];
};

/** Effective permission list for any user (ADMIN => wildcard). */
export const getEffectivePermissions = (user) => {
  if (!user) return [];
  if (user.role === 'ADMIN') return ['*'];
  if (user.role !== 'STAFF') return [];
  return computeEffectivePermissions(user.permissions, user.permissionOverrides);
};

/** Effective policy object for any user (ADMIN => unrestricted). */
export const getEffectivePolicies = (user) => {
  if (!user) return sanitizePolicies({});
  if (user.role === 'ADMIN') return UNRESTRICTED_POLICIES;
  return sanitizePolicies(user.rolePolicies);
};

/**
 * Checks if a user holds a permission key.
 * - Passes if user holds the key directly (or via grant override) and it is not explicitly denied.
 * - Also passes if the user still has an unmigrated legacy key that maps to this v2 key.
 */
export const hasPermission = (user, permission) => {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (user.role !== 'STAFF') return false;

  const rawPerms = Array.isArray(user.permissions) ? user.permissions : [];
  if (rawPerms.includes('*')) return true;

  // Respect explicit deny overrides first
  const denied = Array.isArray(user.permissionOverrides?.deny) ? user.permissionOverrides.deny : [];
  if (denied.includes(permission)) return false;

  if (rawPerms.includes(permission)) return true;

  // Explicit grant overrides
  const granted = Array.isArray(user.permissionOverrides?.grant) ? user.permissionOverrides.grant : [];
  if (granted.includes(permission)) return true;

  // If caller asked for a v2 key, check if user still has an unmigrated legacy key that grants it
  const legacyParents = V2_TO_LEGACY_MAP.get(permission);
  if (legacyParents && legacyParents.some((lp) => rawPerms.includes(lp) && !denied.includes(lp))) {
    return true;
  }

  return false;
};

export const hasAnyPermission = (user, permissions = []) =>
  permissions.some((p) => hasPermission(user, p));
