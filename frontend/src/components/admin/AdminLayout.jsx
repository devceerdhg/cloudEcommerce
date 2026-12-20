import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { SoftphoneWidget } from '../../features/admin/components/SoftphoneWidget';
import { lazyWithRetry } from '../../utils/lazyWithRetry';
import { useSoftphoneStore } from '../../store/softphoneStore';

const Customer360Drawer = lazyWithRetry(() =>
  import('../../features/admin/components/Customer360Drawer').then((m) => ({
    default: m.Customer360Drawer,
  }))
);
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  ShoppingCart,
  ShoppingBag,
  Package,
  FolderTree,
  Ticket,
  Users,
  MessageCircle,
  MessageSquare,
  ArrowUpRight,
  LogOut,
  Menu,
  X,
  Search,
  Bell,
  Volume2,
  VolumeX,
  BarChart3,
  Image as ImageIcon,
  Truck,
  CreditCard,
  Palette,
  Settings,
  Warehouse,
  RotateCcw,
  Zap,
  Landmark,
  ShieldCheck,
  RefreshCw,
  CloudDownload,
  Tag,
  FileText,
  Newspaper,
  ListTree,
  Radio,
  Printer,
  LayoutTemplate,
  Inbox,
  UserCog,
  History,
  Sun,
  Moon,
  Contrast,
  Megaphone,
  BadgePercent,
  MessageSquareText,
  Award,
  Ruler,
  Receipt,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  ADMIN_FONT_OPTIONS,
  ADMIN_PREMADE_THEMES,
  ADMIN_RADIUS_OPTIONS,
  ADMIN_WIDTH_OPTIONS,
  mergeAdminThemeConfig,
} from '../../utils/adminThemeDefaults';
import { clearAppCache } from '../../utils/clearCache';
import { useAuthStore } from '../../store/authStore';
import { useLiveOrdersStore } from '../../store/liveOrdersStore';
import { useLiveOrdersStream } from '../../hooks/useLiveOrdersStream';
import { useAdminMockStore } from '../../store/adminMockStore';
import { adminApi } from '../../api/admin.api';
import { metaAdsApi } from '../../api/metaAds.api';
import { formatPrice } from '../../utils/formatPrice';
import { playNewOrderSound } from '../../utils/orderSound';
import {
  firstAllowedAdminRoute,
  getRoleBadgeLabel,
  hasAnyPermission,
  hasPermission,
} from '../../utils/permissions';

const NAV_GROUPS = [
  {
    group: 'Overview',
    items: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, anyPerm: ['dashboard.view', 'analytics.view'] },
      { to: '/admin/analytics', label: 'Analytics & Profit', icon: BarChart3, perm: 'analytics.view' },
    ],
  },
  {
    group: 'Commerce & Fulfillment',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: ShoppingCart, badgeKey: 'pendingOrders', perm: 'orders.view' },
      { to: '/admin/abandoned-carts', label: 'Abandoned Carts', icon: RotateCcw, anyPerm: ['orders.view', 'campaigns.manage'] },
      { to: '/admin/couriers', label: 'Couriers & COD', icon: Truck, perm: 'orders.view' },
      { to: '/admin/print-templates', label: 'Invoices & Print', icon: Printer, perm: 'orders.view' },
      { to: '/admin/returns', label: 'Returns & Fraud', icon: RotateCcw, perm: 'orders.view' },
      { to: '/admin/products', label: 'Products', icon: Package, perm: 'products.view' },
      { to: '/admin/warehouses', label: 'Warehouses', icon: Warehouse, perm: 'products.view' },
      { to: '/admin/categories', label: 'Categories', icon: FolderTree, anyPerm: ['products.view', 'categories.manage'] },
      { to: '/admin/size-charts', label: 'Size Charts', icon: Ruler, anyPerm: ['products.view', 'products.edit', 'settings.manage'] },
      { to: '/admin/media', label: 'Media & WebP', icon: ImageIcon, anyPerm: ['media.manage', 'products.edit'] },
      { to: '/admin/wp-sync', label: 'WordPress Sync', icon: CloudDownload, perm: 'products.edit' },
    ],
  },
  {
    group: 'Growth & CRM',
    items: [
      { to: '/admin/funnels', label: 'Landing & Funnels', icon: LayoutTemplate, perm: 'campaigns.manage' },
      { to: '/admin/campaigns', label: 'Campaign Builder', icon: Tag, perm: 'campaigns.manage' },
      { to: '/admin/upsells', label: 'Post-Order Upsells', icon: BadgePercent, anyPerm: ['campaigns.manage', 'orders.view', 'settings.manage'] },
      { to: '/admin/sms-automation', label: 'SMS Automation', icon: MessageSquareText, anyPerm: ['settings.manage', 'campaigns.manage', 'orders.view'] },
      { to: '/admin/tracking', label: 'Pixels & Tracking', icon: Radio, perm: 'tracking.manage' },
      { to: '/admin/meta-ads', label: 'Meta Ads Manager', icon: Megaphone, perm: 'campaigns.manage' },
      { to: '/admin/coupons', label: 'Coupons', icon: Ticket, perm: 'coupons.manage' },
      { to: '/admin/marketing', label: 'Flash Sales & Loyalty', icon: Zap, anyPerm: ['campaigns.manage', 'coupons.manage'] },
      { to: '/admin/users', label: 'Customers (CRM)', icon: Users, perm: 'customers.view' },
      { to: '/admin/inbox', label: 'WhatsApp & Messenger', icon: MessageCircle, perm: 'customers.view' },
      { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare, perm: 'reviews.manage' },
    ],
  },
  {
    group: 'CMS & Content',
    items: [
      { to: '/admin/pages', label: 'Pages', icon: FileText, perm: 'settings.manage' },
      { to: '/admin/posts', label: 'Posts & Updates', icon: Newspaper, perm: 'settings.manage' },
      { to: '/admin/menus', label: 'Navigation Menus', icon: ListTree, perm: 'settings.manage' },
      { to: '/admin/theme-builder', label: 'Theme Builder', icon: LayoutTemplate, perm: 'settings.manage' },
      { to: '/admin/form-submissions', label: 'Form Submissions', icon: Inbox, perm: 'settings.manage' },
      { to: '/admin/appearance', label: 'Themes & Appearance', icon: Palette, perm: 'settings.manage' },
    ],
  },
  {
    group: 'Finance & System',
    items: [
      { to: '/admin/finance', label: 'Finance & Payouts', icon: Landmark, perm: 'finance.view' },
      { to: '/admin/staff', label: 'Team & Staff', icon: UserCog, perm: 'users.manage' },
      { to: '/admin/staff-commissions', label: 'Assign & Commission', icon: Award, anyPerm: ['users.manage', 'analytics.view', 'orders.view'] },
      { to: '/admin/bills-tasks', label: 'Due Bills & Tasks', icon: Receipt, anyPerm: ['finance.view', 'users.manage', 'orders.view'] },
      { to: '/admin/activity', label: 'Activity Log', icon: History, perm: 'activity.view' },
      { to: '/admin/shipping', label: 'Shipping Zones', icon: Truck, perm: 'settings.manage' },
      { to: '/admin/payments', label: 'Payment Gateways', icon: CreditCard, perm: 'settings.manage' },
      { to: '/admin/security', label: 'Security & Automation', icon: ShieldCheck, perm: 'settings.manage' },
      { to: '/admin/settings', label: 'Settings', icon: Settings, perm: 'settings.manage' },
    ],
  },
];

const canSeeItem = (user, item) => {
  if (item.perm) return hasPermission(user, item.perm);
  if (item.anyPerm) return hasAnyPermission(user, item.anyPerm);
  return true;
};

export function AdminLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [clearingCache, setClearingCache] = useState(false);
  const notifRef = useRef(null);

  const adminThemeRaw = useAdminMockStore((s) => s.adminThemeConfig);
  const updateAdminThemeConfig = useAdminMockStore((s) => s.updateAdminThemeConfig);
  const adminTheme = mergeAdminThemeConfig(adminThemeRaw);
  const admColors = adminTheme.colors;
  const admFontStack =
    ADMIN_FONT_OPTIONS.find((f) => f.id === adminTheme.fontId)?.stack ||
    ADMIN_FONT_OPTIONS[0].stack;
  const admRadiusPx =
    ADMIN_RADIUS_OPTIONS.find((r) => r.id === adminTheme.radiusId)?.px || '10px';
  const admWidthClass =
    ADMIN_WIDTH_OPTIONS.find((w) => w.id === adminTheme.contentWidth)?.className ||
    'max-w-[1920px]';

  const cycleAdminMode = () => {
    const order = ['light', 'semi-dark', 'dark'];
    const nextMode = order[(order.indexOf(adminTheme.mode) + 1) % order.length];
    const matchingPreset =
      ADMIN_PREMADE_THEMES.find((t) => t.mode === nextMode) || ADMIN_PREMADE_THEMES[0];
    updateAdminThemeConfig({
      presetId: matchingPreset.id,
      mode: matchingPreset.mode,
      colors: { ...matchingPreset.colors },
    });
  };

  const canViewOrders = hasPermission(user, 'orders.view');
  useLiveOrdersStream(canViewOrders);

  const {
    connected: liveConnected,
    soundEnabled,
    toggleSound,
    unreadOrders,
    lastAlertAt,
    markOrderRead,
    markAllRead,
  } = useLiveOrdersStore();

  useEffect(() => {
    if (!notifOpen) return undefined;
    const onOutsideClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, [notifOpen]);

  const handleClearCache = async () => {
    setClearingCache(true);
    try {
      await clearAppCache(queryClient);
      await useAdminMockStore.getState().hydrateFromServer();
      toast.success('Cache cleared & data refreshed');
    } finally {
      setClearingCache(false);
    }
  };

  const canReadAnalytics = hasAnyPermission(user, ['dashboard.view', 'analytics.view']);
  const { data: analytics } = useQuery({
    queryKey: ['admin', 'analytics', '7d'],
    queryFn: () => adminApi.getAnalytics('7d'),
    enabled: canReadAnalytics,
    staleTime: 2 * 60_000,
  });

  const canManageCampaigns = hasPermission(user, 'campaigns.manage');
  const { data: metaActiveStatus } = useQuery({
    queryKey: ['admin', 'meta-ads', 'active-status'],
    queryFn: metaAdsApi.getActiveStatus,
    enabled: canManageCampaigns,
    staleTime: 5 * 60_000,
    refetchInterval: 5 * 60_000,
    refetchIntervalInBackground: false,
    retry: false,
  });
  const hasActiveMetaAds = Boolean(metaActiveStatus?.hasActiveAds);
  const activeMetaAccountsTitle = (metaActiveStatus?.activeAccounts || [])
    .map((a) => a.name)
    .join(', ');

  const pendingOrders = analytics?.kpis?.pendingOrders || 0;
  const lowStockCount = analytics?.lowStockProducts?.length || 0;
  const alertCount = (pendingOrders > 0 ? 1 : 0) + (lowStockCount > 0 ? 1 : 0);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setCommandOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out of Admin Console');
    navigate('/login');
  };

  const isDarkSidebar = adminTheme.mode === 'semi-dark' || adminTheme.mode === 'dark';

  const navLinkClass = ({ isActive }) =>
    `group flex items-center justify-between px-3 py-2 text-[13px] font-medium transition ${
      isActive
        ? 'text-white shadow-xs'
        : isDarkSidebar
          ? 'hover:bg-white/10 hover:text-white'
          : 'hover:bg-black/5'
    }`;

  const visibleGroups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((item) => canSeeItem(user, item)),
  })).filter((g) => g.items.length > 0);

  const visibleNavItems = visibleGroups.flatMap((g) => g.items);

  const filteredCommands = visibleNavItems.filter((item) =>
    item.label.toLowerCase().includes(commandQuery.trim().toLowerCase())
  );

  const initials = (user?.name || 'AD')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const SidebarContent = (
    <div
      className="admin-sidebar flex h-full flex-col border-r"
      style={{
        backgroundColor: admColors.sidebarColor,
        color: admColors.sidebarTextColor,
      }}
    >
      <div
        className="flex h-14 items-center justify-between border-b px-4"
        style={{ borderColor: isDarkSidebar ? 'rgba(255,255,255,0.08)' : admColors.borderColor }}
      >
        <Link to={firstAllowedAdminRoute(user)} className="flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white"
            style={{ backgroundColor: admColors.primaryColor }}
          >
            MR
          </span>
          <div className="leading-tight">
            <span
              className="block text-sm font-semibold tracking-tight"
              style={{ color: isDarkSidebar ? '#F8FAFC' : admColors.textColor }}
            >
              Maison Rose
            </span>
            <span
              className="block text-[10px] font-medium uppercase tracking-wider opacity-65"
            >
              Admin
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto p-3.5">
        {visibleGroups.map((section) => (
          <div key={section.group} className="space-y-1">
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {section.group}
            </p>
            {section.items.map((item) => {
              const Icon = item.icon;
              const badgeVal = item.badgeKey === 'pendingOrders' ? pendingOrders : 0;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={navLinkClass}
                  style={({ isActive }) => ({
                    borderRadius: admRadiusPx,
                    ...(isActive
                      ? { backgroundColor: admColors.primaryColor, color: '#FFFFFF' }
                      : { color: admColors.sidebarTextColor }),
                  })}
                >
                  {({ isActive }) => (
                    <>
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {item.to === '/admin/meta-ads' && hasActiveMetaAds && (
                        <span
                          title={`Active ads running${activeMetaAccountsTitle ? `: ${activeMetaAccountsTitle}` : ''}`}
                          className="relative flex h-2.5 w-2.5 shrink-0"
                        >
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                          <span
                            className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                              isActive ? 'bg-emerald-300 ring-2 ring-white/50' : 'bg-emerald-500'
                            }`}
                          />
                        </span>
                      )}
                      {badgeVal > 0 && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-indigo-50 text-indigo-600'
                          }`}
                        >
                          {badgeVal}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-3.5 space-y-2.5">
        <Link
          to="/"
          className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
        >
          <span>View Storefront</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
        </Link>

        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-900">{user?.name}</p>
              <p className="truncate text-[11px] text-slate-500">{getRoleBadgeLabel(user)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div
      data-admin-mode={adminTheme.mode}
      className="admin-shell flex min-h-screen antialiased"
      style={{
        '--adm-bg': admColors.bgColor,
        '--adm-surface': admColors.surfaceColor,
        '--adm-sidebar': admColors.sidebarColor,
        '--adm-sidebar-text': admColors.sidebarTextColor,
        '--adm-text': admColors.textColor,
        '--adm-muted': admColors.mutedTextColor,
        '--adm-border': admColors.borderColor,
        '--adm-primary': admColors.primaryColor,
        '--adm-radius': admRadiusPx,
        '--adm-font': admFontStack,
      }}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="animate-backdrop-in fixed inset-0 bg-slate-900/40" onClick={() => setSidebarOpen(false)} />
          <div className="animate-drawer-left relative h-full w-64 max-w-[85vw]">{SidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="admin-header sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-xs text-slate-500 transition hover:border-slate-300 hover:bg-white sm:w-72"
            >
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <span className="flex-1 text-left">Search or jump to...</span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Live New Order Alert Pill in Header */}
            {canViewOrders && unreadOrders.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const latest = unreadOrders[0];
                  markOrderRead(latest._id);
                  navigate(`/admin/orders?inspect=${encodeURIComponent(latest.orderNumber)}`);
                }}
                className="animate-new-order-pill inline-flex h-9 items-center gap-2 rounded-xl border border-amber-300 border-l-4 border-l-amber-500 bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 px-2.5 text-xs font-semibold text-amber-950 shadow-xs transition hover:from-amber-100 hover:to-orange-100 sm:px-3"
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-500 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-600" />
                </span>
                <ShoppingBag className="h-3.5 w-3.5 shrink-0 text-orange-600" />
                <span>{unreadOrders.length} New</span>
                <span className="hidden font-mono text-[11px] text-orange-800 md:inline">
                  {unreadOrders[0].orderNumber} · {formatPrice(unreadOrders[0].totalAmount)}
                </span>
              </button>
            )}

            {/* Sound Mute / Unmute Toggle */}
            {canViewOrders && (
              <button
                type="button"
                onClick={toggleSound}
                title={soundEnabled ? 'Order alert sound: ON (click to mute)' : 'Order alert sound: MUTED (click to unmute)'}
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                  soundEnabled
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100'
                    : 'border-slate-200 bg-white text-slate-400 hover:bg-slate-50 hover:text-slate-600'
                }`}
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
            )}

            {/* Quick Light / Semi-Dark / Dark Mode Switch */}
            <button
              type="button"
              onClick={cycleAdminMode}
              title={`Mode: ${adminTheme.mode} (click to switch)`}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              {adminTheme.mode === 'dark' ? (
                <Moon className="h-3.5 w-3.5" />
              ) : adminTheme.mode === 'semi-dark' ? (
                <Contrast className="h-3.5 w-3.5" />
              ) : (
                <Sun className="h-3.5 w-3.5" />
              )}
              <span className="hidden capitalize md:inline">{adminTheme.mode}</span>
            </button>

            {/* Quick Clear Cache */}
            <button
              type="button"
              disabled={clearingCache}
              onClick={handleClearCache}
              title="Clear API & browser cache"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 disabled:opacity-50 sm:px-3"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${clearingCache ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Clear Cache</span>
            </button>

            {/* Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                  unreadOrders.length > 0
                    ? 'border-rose-200 bg-rose-50/60 text-rose-700 hover:bg-rose-100/60'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Bell key={lastAlertAt} className={`h-4 w-4 ${lastAlertAt ? 'animate-bell-ring' : ''}`} />
                {unreadOrders.length > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                    {unreadOrders.length > 9 ? '9+' : unreadOrders.length}
                  </span>
                ) : (
                  alertCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
                  )
                )}
              </button>

              {notifOpen && (
                <div className="animate-dropdown-down absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl sm:w-96">
                  <div className="flex items-center justify-between gap-2 px-1 pb-2">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold text-slate-900">Notifications</p>
                      {canViewOrders && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                            liveConnected
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              liveConnected ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                          />
                          {liveConnected ? 'Live' : 'Sync'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {canViewOrders && (
                        <button
                          type="button"
                          onClick={playNewOrderSound}
                          className="text-[11px] font-semibold text-indigo-600 hover:underline"
                        >
                          Test sound
                        </button>
                      )}
                      {unreadOrders.length > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-[11px] font-semibold text-slate-500 hover:text-slate-900"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  {unreadOrders.length > 0 && (
                    <div className="mb-2 max-h-56 space-y-1.5 overflow-y-auto border-b border-slate-100 pb-2 text-xs">
                      {unreadOrders.map((ord) => (
                        <button
                          key={ord._id}
                          type="button"
                          onClick={() => {
                            markOrderRead(ord._id);
                            setNotifOpen(false);
                            navigate(
                              `/admin/orders?inspect=${encodeURIComponent(ord.orderNumber)}`
                            );
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-xl border border-amber-200 border-l-4 border-l-amber-500 bg-gradient-to-r from-amber-50/90 via-orange-50/80 to-rose-50/70 p-2.5 text-left transition hover:from-amber-100 hover:to-orange-100/90"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-mono text-[11px] font-bold text-amber-950">
                              New Order · {ord.orderNumber}
                            </p>
                            <p className="truncate text-[11px] text-slate-600">
                              {ord.shippingAddress?.fullName || 'Customer'} ·{' '}
                              {ord.itemsCount ?? ord.items?.length ?? 1} item(s)
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-bold text-slate-900 tabular-nums">
                              {formatPrice(ord.totalAmount)}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {new Date(ord.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1.5 text-xs">
                    <Link
                      to="/admin/orders"
                      onClick={() => setNotifOpen(false)}
                      className="block rounded-xl bg-slate-50 p-2.5 hover:bg-indigo-50"
                    >
                      <p className="font-semibold text-slate-900">
                        {pendingOrders} pending order(s)
                      </p>
                      <p className="text-[11px] text-slate-500">Awaiting processing or dispatch</p>
                    </Link>
                    <Link
                      to="/admin/products"
                      onClick={() => setNotifOpen(false)}
                      className="block rounded-xl bg-slate-50 p-2.5 hover:bg-amber-50"
                    >
                      <p className="font-semibold text-slate-900">
                        {lowStockCount} low stock item(s)
                      </p>
                      <p className="text-[11px] text-slate-500">Inventory at or below 8 units</p>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 sm:flex">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">
                {initials}
              </span>
              <span className="text-xs font-semibold text-slate-700">{user?.name}</span>
            </div>
          </div>
        </header>

        <main className={`admin-main mx-auto w-full flex-1 px-4 py-5 sm:px-6 lg:px-8 ${admWidthClass}`}>
          <div key={location.pathname} className="animate-page-enter">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Quick Command Palette */}
      {commandOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 px-4 pt-24 backdrop-blur-xs">
          <div className="animate-backdrop-in fixed inset-0" onClick={() => setCommandOpen(false)} />
          <div className="animate-modal-pop relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3.5">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                placeholder="Jump to admin section..."
                className="flex-1 text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500"
              >
                ESC
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2">
              {filteredCommands.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => {
                      navigate(item.to);
                      setCommandOpen(false);
                      setCommandQuery('');
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Global Call Center Softphone Dock */}
      <SoftphoneWidget />
      <GlobalIncomingCustomer360 />
    </div>
  );
}

function GlobalIncomingCustomer360() {
  const autoCustomerKey = useSoftphoneStore((s) => s.autoCustomerKey);
  const setAutoCustomerKey = useSoftphoneStore((s) => s.setAutoCustomerKey);
  if (!autoCustomerKey) return null;
  return (
    <Suspense fallback={null}>
      <Customer360Drawer
        customerKey={autoCustomerKey}
        onClose={() => setAutoCustomerKey(null)}
      />
    </Suspense>
  );
}
