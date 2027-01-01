import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { SoftphoneWidget } from '../../features/admin/components/SoftphoneWidget';
import { WpSyncFloatingStatus } from './WpSyncFloatingStatus';
import { ImpersonationBanner } from './ImpersonationBanner';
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
  PackagePlus,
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
  Paintbrush,
  Blocks,
  Settings,
  SlidersHorizontal,
  PlugZap,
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
  KeyRound,
  CalendarCheck,
  Banknote,
  CheckSquare,
  TrendingUp,
  BookOpen,
  Wallet,
  Bot,
  PhoneCall,
  Mail,
  Globe,
  ChevronDown,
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
  Activity,
  ArrowUpCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Layers,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  ADMIN_FONT_OPTIONS,
  ADMIN_PREMADE_THEMES,
  ADMIN_RADIUS_OPTIONS,
  ADMIN_WIDTH_OPTIONS,
  mergeAdminThemeConfig,
  normalizeAdminGlassMode,
} from '../../utils/adminThemeDefaults';
import { clearAppCache } from '../../utils/clearCache';
import { syncAdminPushSubscription } from '../../utils/pushNotifications';
import { useAuthStore } from '../../store/authStore';
import { useLiveOrdersStore } from '../../store/liveOrdersStore';
import { useLiveOrdersStream } from '../../hooks/useLiveOrdersStream';
import { useAdminMockStore } from '../../store/adminMockStore';
import { adminApi } from '../../api/admin.api';
import { metaAdsApi } from '../../api/metaAds.api';
import { moduleManagerApi } from '../../api/moduleManager.api';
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
      {
        to: '/admin/dashboard',
        label: 'Dashboard',
        keywords: 'home kpi summary revenue overview',
        icon: LayoutDashboard,
        anyPerm: ['dashboard.view', 'dashboard.revenue_kpi', 'dashboard.profit_kpi'],
      },
      {
        to: '/admin/analytics',
        label: 'Analytics',
        keywords: 'reports revenue profit margin funnel conversion',
        icon: BarChart3,
        anyPerm: ['analytics.view', 'analytics.geo_device', 'analytics.export'],
      },
      {
        to: '/admin/web-stats',
        label: 'Web Statistics',
        keywords: 'requests traffic bandwidth visitors cache origin dns latency security cloudflare',
        icon: Activity,
        perm: 'web_stats.view',
      },
    ],
  },
  {
    group: 'Orders',
    items: [
      {
        to: '/admin/orders',
        label: 'All Orders',
        keywords: 'sales orders pending dispatch invoice',
        icon: ShoppingCart,
        badgeKey: 'pendingOrders',
        perm: 'orders.view',
      },
      {
        to: '/admin/abandoned-carts',
        label: 'Abandoned Carts',
        keywords: 'incomplete checkout recovery reminder',
        icon: ShoppingBag,
        anyPerm: ['abandoned_carts.view', 'abandoned_carts.claim_assign', 'abandoned_carts.contact', 'abandoned_carts.convert', 'abandoned_carts.export_delete'],
      },
      {
        to: '/admin/couriers',
        label: 'Couriers & COD',
        keywords: 'steadfast pathao redx parcel tracking shipment',
        icon: Truck,
        anyPerm: ['couriers.view', 'couriers.book', 'couriers.bulk_book', 'couriers.cancel_modify', 'couriers.cod_overview'],
        moduleKey: 'couriers',
        isDefaultTab: true,
        matchTabs: ['shipments', 'accounts'],
      },
      {
        to: '/admin/couriers?tab=providers',
        label: 'Courier API',
        keywords: 'steadfast pathao redx api key webhook courier config',
        icon: PlugZap,
        anyPerm: ['couriers.api_config', 'couriers.accounts_manage'],
        moduleKey: 'couriers',
        matchTabs: ['providers'],
      },
      {
        to: '/admin/returns',
        label: 'Returns & Fraud',
        keywords: 'rma refund exchange fake order otp blocklist',
        icon: RotateCcw,
        anyPerm: ['returns.view', 'returns.process', 'returns.refund_approve', 'fraud.check_score', 'fraud.blocklist_manage', 'fraud.rules_config'],
        moduleKey: 'rma_returns',
      },
      {
        to: '/admin/print-templates',
        label: 'Invoices & Slips',
        keywords: 'print thermal label picklist invoice studio',
        icon: Printer,
        perm: 'print.templates_manage',
        moduleKey: 'print_studio',
      },
    ],
  },
  {
    group: 'Catalog',
    items: [
      {
        to: '/admin/products',
        label: 'Products',
        keywords: 'items sku variants stock price inventory',
        icon: Package,
        badgeKey: 'lowStock',
        anyPerm: ['products.view', 'inventory.view'],
      },
      {
        to: '/admin/categories',
        label: 'Categories',
        keywords: 'collections department tree hierarchy',
        icon: FolderTree,
        perm: 'categories.manage',
      },
      {
        to: '/admin/attributes',
        label: 'Attributes',
        keywords: 'material color filter taxonomy gold silver diamond',
        icon: Tag,
        perm: 'attributes.manage',
      },
      {
        to: '/admin/size-charts',
        label: 'Size Guides',
        keywords: 'measurements chart apparel fitting',
        icon: Ruler,
        perm: 'size_charts.manage',
      },
      {
        to: '/admin/warehouses',
        label: 'Warehouses',
        keywords: 'depot fulfillment hub inventory transfer',
        icon: Warehouse,
        anyPerm: ['inventory.view', 'inventory.adjust_stock', 'inventory.transfer', 'warehouses.manage'],
        moduleKey: 'warehouses_po',
      },
      {
        to: '/admin/finance?tab=suppliers',
        label: 'Suppliers & POs',
        keywords: 'vendor restock purchase order wholesale procurement',
        icon: PackagePlus,
        anyPerm: ['suppliers.view', 'suppliers.manage', 'purchase_orders.create', 'purchase_orders.approve', 'purchase_orders.receive'],
        moduleKey: 'warehouses_po',
        matchTabs: ['suppliers'],
      },
      {
        to: '/admin/media',
        label: 'Media Library',
        keywords: 'images upload webp s3 gallery assets',
        icon: ImageIcon,
        anyPerm: ['media.view', 'media.upload', 'media.delete'],
      },
      {
        to: '/admin/wp-sync',
        label: 'WC Import',
        keywords: 'wordpress migration product sync import',
        icon: CloudDownload,
        perm: 'products.bulk_import_export',
        moduleKey: 'wp_sync',
      },
    ],
  },
  {
    group: 'Customers & Chat',
    items: [
      {
        to: '/admin/users',
        label: 'Customers',
        keywords: 'buyers client 360 profile segment',
        icon: Users,
        perm: 'customers.view',
      },
      {
        to: '/admin/inbox',
        label: 'Unified Inbox',
        keywords: 'whatsapp messenger live chat messages support',
        icon: MessageCircle,
        anyPerm: ['inbox.view', 'inbox.reply', 'inbox.assign_transfer', 'ai.toggle_handover'],
        moduleKey: 'omnichannel_inbox',
      },
      {
        to: '/admin/inbox/settings?tab=ai',
        label: 'AI & Channels',
        keywords: 'gemini groq ai training whatsapp messenger webhook quick replies',
        icon: Bot,
        anyPerm: ['ai.training_manage', 'ai.provider_config', 'inbox.channels_config', 'inbox.quick_replies_manage'],
        moduleKey: 'ai_support_bot',
        isDefaultTab: true,
        matchTabs: ['channels', 'ai', 'ai-training', 'templates', 'quick'],
      },
      {
        to: '/admin/inbox/settings?tab=pbx',
        label: 'Call Center',
        keywords: 'softphone sip voip freepbx phone call',
        icon: PhoneCall,
        anyPerm: ['pbx.config', 'pbx.recordings_listen', 'pbx.use_softphone'],
        moduleKey: 'pbx_softphone',
        matchTabs: ['pbx'],
      },
      {
        to: '/admin/reviews',
        label: 'Reviews',
        keywords: 'ratings feedback moderation testimonials',
        icon: MessageSquare,
        anyPerm: ['reviews.view', 'reviews.moderate', 'reviews.delete'],
      },
    ],
  },
  {
    group: 'Marketing',
    items: [
      {
        to: '/admin/funnels',
        label: 'Funnels & Pages',
        keywords: 'single product lp cloner sales funnel',
        icon: LayoutTemplate,
        anyPerm: ['funnels.view', 'funnels.create_edit', 'funnels.ai_cloner', 'funnels.commerce_config', 'funnels.publish_delete'],
        moduleKey: 'funnels',
      },
      {
        to: '/admin/campaigns',
        label: 'Campaigns',
        keywords: 'promo bogo bundle cart discount',
        icon: Tag,
        perm: 'campaigns.manage',
        moduleKey: 'campaigns_coupons',
      },
      {
        to: '/admin/coupons',
        label: 'Coupons',
        keywords: 'voucher discount code',
        icon: Ticket,
        perm: 'coupons.manage',
        moduleKey: 'campaigns_coupons',
      },
      {
        to: '/admin/upsells',
        label: 'Upsells',
        keywords: 'one click thank you page offer cross sell',
        icon: BadgePercent,
        perm: 'upsells.manage',
        moduleKey: 'upsells',
      },
      {
        to: '/admin/marketing',
        label: 'Loyalty & Feeds',
        keywords: 'flash sale points store credit back in stock alert google facebook catalog feed sitemap',
        icon: Zap,
        perm: 'loyalty_feeds.manage',
        moduleKey: 'campaigns_coupons',
      },
      {
        to: '/admin/meta-ads',
        label: 'Meta Ads',
        keywords: 'facebook instagram ads roas spend adsets',
        icon: Megaphone,
        anyPerm: ['meta_ads.view', 'meta_ads.config'],
        moduleKey: 'meta_ads_tracking',
      },
      {
        to: '/admin/tracking',
        label: 'Pixel Tracking',
        keywords: 'facebook pixel capi ga4 tiktok gtm events',
        icon: Radio,
        anyPerm: ['tracking.view', 'tracking.manage'],
        moduleKey: 'meta_ads_tracking',
      },
      {
        to: '/admin/sms-automation',
        label: 'SMS Automation',
        keywords: 'auto sms order confirmation status template',
        icon: MessageSquareText,
        anyPerm: ['sms_automation.templates', 'sms_automation.broadcast'],
      },
    ],
  },
  {
    group: 'Storefront',
    items: [
      {
        to: '/admin/appearance',
        label: 'Store Themes',
        keywords: 'design template color preset homepage layout',
        icon: Palette,
        anyPerm: ['themes.view', 'themes.activate', 'themes.customize_builder'],
      },
      {
        to: '/admin/pages',
        label: 'Custom Pages',
        keywords: 'cms page builder about policy terms',
        icon: FileText,
        perm: 'pages.manage',
      },
      {
        to: '/admin/posts',
        label: 'Blog & Updates',
        keywords: 'articles news stories content',
        icon: Newspaper,
        perm: 'posts.manage',
      },
      {
        to: '/admin/menus',
        label: 'Menus',
        keywords: 'header footer links navbar menu',
        icon: ListTree,
        perm: 'menus.manage',
      },
      {
        to: '/admin/form-submissions',
        label: 'Form Leads',
        keywords: 'contact leads inquiries',
        icon: Inbox,
        anyPerm: ['form_leads.view', 'form_leads.export_delete'],
      },
    ],
  },
  {
    group: 'Finance',
    items: [
      {
        to: '/admin/finance',
        label: 'Profit & Loss',
        keywords: 'net profit margin revenue cogs statement',
        icon: TrendingUp,
        perm: 'finance.pnl_view',
        moduleKey: 'finance_pro',
        isDefaultTab: true,
        matchTabs: ['pnl'],
      },
      {
        to: '/admin/finance?tab=cashbook',
        label: 'Cashbook',
        keywords: 'bank mfs bkash nagad balance ledger transfer',
        icon: BookOpen,
        anyPerm: ['finance.cashbook_view', 'finance.accounts_manage'],
        moduleKey: 'finance_pro',
        matchTabs: ['cashbook', 'accounts'],
      },
      {
        to: '/admin/finance?tab=expenses',
        label: 'Expenses',
        keywords: 'bills cost spending entry voucher',
        icon: Wallet,
        anyPerm: ['finance.expenses_create', 'finance.expenses_approve'],
        moduleKey: 'finance_pro',
        matchTabs: ['expenses'],
      },
      {
        to: '/admin/bills-tasks',
        label: 'Due Bills',
        keywords: 'payable due statement vendor payment',
        icon: Receipt,
        perm: 'finance.due_bills_manage',
        moduleKey: 'finance_pro',
        isDefaultTab: true,
        matchTabs: ['bills'],
      },
      {
        to: '/admin/finance?tab=reconciliation',
        label: 'Settlements',
        keywords: 'courier payout sslcommerz settlement reconciliation',
        icon: Landmark,
        anyPerm: ['finance.settlements_view', 'finance.settlements_reconcile'],
        moduleKey: 'finance_pro',
        matchTabs: ['reconciliation'],
      },
    ],
  },
  {
    group: 'Team & HR',
    items: [
      {
        to: '/admin/staff',
        label: 'Staff',
        keywords: 'employees team members backoffice users',
        icon: UserCog,
        anyPerm: ['staff.view', 'staff.create_edit', 'staff.suspend_security', 'staff.delete'],
        isDefaultTab: true,
        matchTabs: ['members'],
      },
      {
        to: '/admin/staff?tab=roles',
        label: 'Roles & Access',
        keywords: 'rbac access control security matrix',
        icon: KeyRound,
        anyPerm: ['roles.view', 'roles.manage'],
        matchTabs: ['roles'],
      },
      {
        to: '/admin/staff-commissions',
        label: 'Commissions',
        keywords: 'round robin auto order assignment agent bonus',
        icon: Award,
        anyPerm: ['commissions.view_own', 'commissions.view_all', 'commissions.rules_manage'],
      },
      {
        to: '/admin/staff?tab=attendance',
        label: 'Attendance',
        keywords: 'hr check in holiday time off leave request',
        icon: CalendarCheck,
        anyPerm: ['hr.attendance_own', 'hr.attendance_manage'],
        moduleKey: 'hr_payroll',
        matchTabs: ['attendance', 'leaves'],
      },
      {
        to: '/admin/staff?tab=payroll',
        label: 'Payroll',
        keywords: 'hr salary slip advance bonus payout',
        icon: Banknote,
        anyPerm: ['hr.payroll_view_own', 'hr.payroll_manage'],
        moduleKey: 'hr_payroll',
        matchTabs: ['payroll'],
      },
      {
        to: '/admin/bills-tasks?tab=tasks',
        label: 'Team Tasks',
        keywords: 'todo checklist work assignment deadline',
        icon: CheckSquare,
        anyPerm: ['tasks.own', 'tasks.manage_all'],
        matchTabs: ['tasks'],
      },
    ],
  },
  {
    group: 'Settings',
    items: [
      {
        to: '/admin/settings',
        label: 'General',
        keywords: 'store name logo favicon phone contact cache reset',
        icon: Settings,
        anyPerm: ['settings.general', 'system.cache_clear', 'system.backup_updates'],
        isDefaultTab: true,
        matchTabs: ['general', 'cache'],
      },
      {
        to: '/admin/settings?tab=checkout',
        label: 'Checkout Rules',
        keywords: 'shipping fields guest login custom checkout',
        icon: SlidersHorizontal,
        perm: 'settings.checkout',
        matchTabs: ['checkout'],
      },
      {
        to: '/admin/shipping',
        label: 'Shipping',
        keywords: 'zones dhaka delivery charge rates methods',
        icon: Truck,
        perm: 'settings.shipping',
      },
      {
        to: '/admin/payments',
        label: 'Payments',
        keywords: 'bkash nagad sslcommerz cod online payment api setup',
        icon: CreditCard,
        perm: 'settings.payments',
      },
      {
        to: '/admin/inbox/settings?tab=sms',
        label: 'SMS & Email',
        keywords: 'bulksmsbd smtp mail server sender id',
        icon: Mail,
        perm: 'settings.sms_email',
        matchTabs: ['sms', 'email'],
      },
      {
        to: '/admin/settings?tab=seo',
        label: 'SEO Defaults',
        keywords: 'meta title description canonical robots og image',
        icon: Globe,
        perm: 'settings.seo',
        matchTabs: ['seo'],
      },
      {
        to: '/admin/settings?tab=theme',
        label: 'Admin Theme',
        keywords: 'dark mode light sidebar color font radius',
        icon: Paintbrush,
        perm: 'settings.admin_theme',
        matchTabs: ['theme'],
      },
      {
        to: '/admin/security',
        label: 'Security & 2FA',
        keywords: 'two factor authenticator totp backup codes automation rules',
        icon: ShieldCheck,
        perm: 'security.manage',
      },
      {
        to: '/admin/activity',
        label: 'Activity Log',
        keywords: 'history trail changes staff actions',
        icon: History,
        anyPerm: ['activity.view', 'activity.export'],
      },
      {
        to: '/admin/modules',
        label: 'Modules',
        keywords: 'marketplace plugins addons license cloud e hub install',
        icon: Blocks,
        adminOnly: true,
      },
      {
        to: '/admin/updates',
        label: 'Updates',
        keywords: 'update version release upgrade',
        icon: ArrowUpCircle,
        badgeKey: 'appUpdates',
        perm: 'system.backup_updates',
      },
    ],
  },
];

const COLLAPSED_STORAGE_KEY = 'maison_admin_collapsed_groups_v2';

const DEFAULT_COLLAPSED_GROUPS = {
  'Marketing & Growth': true,
  'Storefront & CMS': true,
  'Finance & Accounting': true,
  'Team & HR': true,
  'Settings & System': true,
};

const readCollapsedGroups = () => {
  try {
    const raw = localStorage.getItem(COLLAPSED_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? parsed : DEFAULT_COLLAPSED_GROUPS;
  } catch {
    return DEFAULT_COLLAPSED_GROUPS;
  }
};

const isNavItemActive = (item, location) => {
  const [itemPath, itemQuery = ''] = item.to.split('?');
  if (location.pathname !== itemPath) {
    return !itemQuery && location.pathname.startsWith(`${itemPath}/`) && itemPath !== '/admin/inbox';
  }
  if (!item.matchTabs && !itemQuery) return true;
  const currentTab = new URLSearchParams(location.search).get('tab');
  if (!currentTab) return Boolean(item.isDefaultTab);
  if (Array.isArray(item.matchTabs)) return item.matchTabs.includes(currentTab);
  return new URLSearchParams(itemQuery).get('tab') === currentTab;
};

const canSeeItem = (user, item, enabledModulesSet = null) => {
  if (item.moduleKey && enabledModulesSet && !enabledModulesSet.has(item.moduleKey)) {
    return false;
  }
  if (item.adminOnly) return user?.role === 'ADMIN';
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
  const [hoveredTip, setHoveredTip] = useState(null);
  const [tipVisible, setTipVisible] = useState(false);
  const tipHideTimerRef = useRef(null);
  const asideRef = useRef(null);
  const waveMeasureRef = useRef(null);
  const [sidebarHeight, setSidebarHeight] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight : 1000
  );
  const [measuredWaveW, setMeasuredWaveW] = useState(140);
  const [waveAnim, setWaveAnim] = useState({ y: 200, extent: 0 });
  const waveAnimRef = useRef({ y: 200, extent: 0 });
  const waveTargetRef = useRef({ y: 200, extent: 0 });
  const waveRafRef = useRef(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('shopbd_admin_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const toggleSidebarCollapsed = () => {
    if (tipHideTimerRef.current) clearTimeout(tipHideTimerRef.current);
    if (waveRafRef.current) {
      cancelAnimationFrame(waveRafRef.current);
      waveRafRef.current = null;
    }
    waveAnimRef.current = { y: 200, extent: 0 };
    waveTargetRef.current = { y: 200, extent: 0 };
    setWaveAnim({ y: 200, extent: 0 });
    setTipVisible(false);
    setHoveredTip(null);
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('shopbd_admin_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };
  const showCollapsedTip = (e, label, meta = {}) => {
    if (tipHideTimerRef.current) {
      clearTimeout(tipHideTimerRef.current);
      tipHideTimerRef.current = null;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const aside = asideRef.current || e.currentTarget.closest('aside');
    const asideTop = aside ? aside.getBoundingClientRect().top : 0;
    const relTop = rect.top - asideTop + rect.height / 2;
    setHoveredTip({
      label,
      Icon: meta.Icon || null,
      isActive: Boolean(meta.isActive),
      badgeVal: meta.badgeVal || 0,
      isWarning: Boolean(meta.isWarning),
      isUpdate: Boolean(meta.isUpdate),
      hasLiveDot: Boolean(meta.hasLiveDot),
      top: relTop,
    });
    setTipVisible(true);
  };
  const hideCollapsedTip = () => {
    if (tipHideTimerRef.current) clearTimeout(tipHideTimerRef.current);
    tipHideTimerRef.current = setTimeout(() => {
      setTipVisible(false);
    }, 65);
  };
  const hideCollapsedTipNow = () => {
    if (tipHideTimerRef.current) clearTimeout(tipHideTimerRef.current);
    setTipVisible(false);
  };

  useEffect(() => {
    if (!sidebarCollapsed) return undefined;
    const updateH = () => {
      const h = asideRef.current?.clientHeight || window.innerHeight || 1000;
      setSidebarHeight(h);
    };
    updateH();
    let ro;
    if (typeof ResizeObserver !== 'undefined' && asideRef.current) {
      ro = new ResizeObserver(updateH);
      ro.observe(asideRef.current);
    }
    window.addEventListener('resize', updateH);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateH);
    };
  }, [sidebarCollapsed]);

  useLayoutEffect(() => {
    if (!sidebarCollapsed || !hoveredTip || !waveMeasureRef.current) return;
    const w = Math.max(76, Math.ceil(waveMeasureRef.current.getBoundingClientRect().width));
    setMeasuredWaveW(w);
  }, [sidebarCollapsed, hoveredTip?.label, hoveredTip?.badgeVal, hoveredTip?.hasLiveDot]);

  useEffect(() => {
    if (!sidebarCollapsed) return undefined;
    const targetExtent = tipVisible && hoveredTip ? measuredWaveW : 0;
    const targetY = hoveredTip ? hoveredTip.top : waveAnimRef.current.y;
    if (waveAnimRef.current.extent < 1 && targetExtent > 0 && hoveredTip) {
      waveAnimRef.current.y = hoveredTip.top;
    }
    waveTargetRef.current = { y: targetY, extent: targetExtent };

    let lastTs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const cur = waveAnimRef.current;
      const tgt = waveTargetRef.current;
      const yFactor = 1 - Math.exp(-22 * dt);
      const extFactor = 1 - Math.exp(-24 * dt);
      const nextY = cur.y + (tgt.y - cur.y) * yFactor;
      const nextExt = cur.extent + (tgt.extent - cur.extent) * extFactor;
      const done =
        Math.abs(tgt.y - nextY) < 0.25 && Math.abs(tgt.extent - nextExt) < 0.35;
      const finalY = done ? tgt.y : nextY;
      const finalExt = done ? tgt.extent : Math.max(0, nextExt);
      waveAnimRef.current = { y: finalY, extent: finalExt };
      setWaveAnim({ y: finalY, extent: finalExt });
      if (!done) {
        waveRafRef.current = requestAnimationFrame(tick);
      } else {
        waveRafRef.current = null;
      }
    };

    if (!waveRafRef.current) {
      lastTs = performance.now();
      waveRafRef.current = requestAnimationFrame(tick);
    }
    return () => {
      if (waveRafRef.current) {
        cancelAnimationFrame(waveRafRef.current);
        waveRafRef.current = null;
      }
    };
  }, [sidebarCollapsed, tipVisible, hoveredTip, measuredWaveW]);
  const [commandOpen, setCommandOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [sidebarFilter, setSidebarFilter] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState(() => readCollapsedGroups());
  const [clearingCache, setClearingCache] = useState(false);
  const notifRef = useRef(null);
  const quickMenuRef = useRef(null);

  const [isDesktopViewport, setIsDesktopViewport] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e) => setIsDesktopViewport(e.matches);
    setIsDesktopViewport(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const adminThemeRaw = useAdminMockStore((s) => s.adminThemeConfig);
  const storeName = useAdminMockStore((s) => s.generalSettings?.storeName || 'Maison Rose');
  const updateAdminThemeConfig = useAdminMockStore((s) => s.updateAdminThemeConfig);
  const adminTheme = mergeAdminThemeConfig(adminThemeRaw);
  const glassMode = normalizeAdminGlassMode(adminTheme.glassmorphism);
  const effectiveGlassOn = glassMode === 'all' || (glassMode === 'desktop' && isDesktopViewport);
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

  const toggleGlassmorphism = () => {
    if (effectiveGlassOn) {
      updateAdminThemeConfig({ glassmorphism: 'off' });
    } else {
      updateAdminThemeConfig({ glassmorphism: isDesktopViewport ? 'desktop' : 'all' });
    }
  };

  const canViewOrders = hasPermission(user, 'orders.view');
  const toggleSoftphone = useSoftphoneStore((s) => s.toggleOpen);
  const softphoneCallState = useSoftphoneStore((s) => s.callState);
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

  useEffect(() => {
    if (!quickMenuOpen) return undefined;
    const onOutsideClick = (e) => {
      if (quickMenuRef.current && !quickMenuRef.current.contains(e.target)) {
        setQuickMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setQuickMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [quickMenuOpen]);

  // Keep this device's push subscription healthy (self-heal expired/rotated/removed subscriptions).
  useEffect(() => {
    if (!user?._id && !user?.id) return undefined;
    let lastRun = 0;
    const run = () => {
      const now = Date.now();
      if (now - lastRun < 5 * 60 * 1000) return;
      lastRun = now;
      syncAdminPushSubscription().catch(() => {});
    };
    run();
    const onVisible = () => {
      if (document.visibilityState === 'visible') run();
    };
    const onSwMessage = (e) => {
      if (e?.data?.type === 'PUSH_SUBSCRIPTION_CHANGED') {
        lastRun = 0;
        run();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', run);
    navigator.serviceWorker?.addEventListener?.('message', onSwMessage);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', run);
      navigator.serviceWorker?.removeEventListener?.('message', onSwMessage);
    };
  }, [user?._id, user?.id]);

  const handleClearCache = async () => {
    setClearingCache(true);
    try {
      await clearAppCache(queryClient);
      await useAdminMockStore.getState().hydrateFromServer();
      await useAdminMockStore.getState().hydrateAdminConfig();
      toast.success('Cache cleared & data refreshed');
    } finally {
      setClearingCache(false);
    }
  };

  const canReadAnalytics = hasAnyPermission(user, ['dashboard.view', 'dashboard.revenue_kpi', 'dashboard.profit_kpi', 'analytics.view']);
  const canViewInventory = hasAnyPermission(user, ['products.view', 'inventory.view']);
  const canUseSoftphone = hasPermission(user, 'pbx.use_softphone');
  const canEditAdminTheme = hasPermission(user, 'settings.admin_theme');
  const canClearCache = hasPermission(user, 'system.cache_clear');
  const canManageUpdates = hasPermission(user, 'system.backup_updates');
  const { data: analytics } = useQuery({
    queryKey: ['admin', 'analytics', '7d'],
    queryFn: () => adminApi.getAnalytics('7d'),
    enabled: canReadAnalytics,
    staleTime: 2 * 60_000,
  });

  const { data: moduleStatusData } = useQuery({
    queryKey: ['admin-modules-status'],
    queryFn: moduleManagerApi.getStatus,
    staleTime: 60 * 1000,
    retry: false,
  });
  const enabledModulesSet = Array.isArray(moduleStatusData?.enabledModules)
    ? new Set(moduleStatusData.enabledModules)
    : null;

  const canViewMetaAds = hasAnyPermission(user, ['meta_ads.view', 'meta_ads.config']);
  const { data: metaActiveStatus } = useQuery({
    queryKey: ['admin', 'meta-ads', 'active-status'],
    queryFn: metaAdsApi.getActiveStatus,
    enabled: Boolean(canViewMetaAds && (!enabledModulesSet || enabledModulesSet.has('meta_ads_tracking'))),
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
  const alertCount =
    (canViewOrders && pendingOrders > 0 ? 1 : 0) +
    (canViewInventory && lowStockCount > 0 ? 1 : 0);

  const isSuperAdmin = user?.role === 'ADMIN';
  const { data: headerUpdateStatus } = useQuery({
    queryKey: ['app', 'header-update-check'],
    queryFn: () => adminApi.getAppUpdateStatus({ force: false }),
    enabled: canManageUpdates,
    staleTime: 10 * 60_000,
    refetchInterval: 10 * 60_000,
    refetchIntervalInBackground: false,
    retry: false,
  });
  const hasAppUpdate = Boolean(canManageUpdates && headerUpdateStatus?.hasUpdate);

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

  const toggleGroupCollapse = (groupName) => {
    setCollapsedGroups((prev) => {
      const next = { ...prev, [groupName]: !prev[groupName] };
      try {
        localStorage.setItem(COLLAPSED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const getNavLinkClass = (isActive) =>
    `group flex min-h-[40px] items-center justify-between px-3 py-2 text-[13.5px] font-medium transition lg:min-h-0 ${
      isActive
        ? 'text-white shadow-xs'
        : isDarkSidebar
          ? 'hover:bg-white/10 hover:text-white'
          : 'hover:bg-black/5'
    }`;

  const matchesSearch = (item, groupName, q) => {
    if (!q) return true;
    const haystack = `${item.label} ${groupName} ${item.keywords || ''}`.toLowerCase();
    return q
      .toLowerCase()
      .split(/\s+/)
      .every((word) => haystack.includes(word));
  };

  const visibleGroups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items
      .filter((item) => canSeeItem(user, item, enabledModulesSet))
      .map((item) => ({ ...item, group: g.group })),
  })).filter((g) => g.items.length > 0);

  const filterTerm = sidebarFilter.trim();
  const sidebarGroups = filterTerm
    ? visibleGroups
        .map((g) => ({
          ...g,
          items: g.items.filter((item) => matchesSearch(item, g.group, filterTerm)),
        }))
        .filter((g) => g.items.length > 0)
    : visibleGroups;

  const visibleNavItems = visibleGroups.flatMap((g) => g.items);
  const activeNavItem = visibleNavItems.find((it) => isNavItemActive(it, location));
  const anyGroupCollapsed = visibleGroups.some((g) => Boolean(collapsedGroups[g.group]));

  const toggleAllGroups = () => {
    const next = anyGroupCollapsed
      ? {}
      : Object.fromEntries(
          visibleGroups
            .filter((g) => g.group !== 'Overview')
            .map((g) => [g.group, true])
        );
    setCollapsedGroups(next);
    try {
      localStorage.setItem(COLLAPSED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const mobileQuickTabs = [
    {
      to: '/admin/dashboard',
      label: 'Home',
      icon: LayoutDashboard,
      anyPerm: ['dashboard.view', 'dashboard.revenue_kpi', 'dashboard.profit_kpi'],
    },
    {
      to: '/admin/orders',
      label: 'Orders',
      icon: ShoppingCart,
      badge: pendingOrders,
      perm: 'orders.view',
    },
    {
      to: '/admin/inbox',
      label: 'Inbox',
      icon: MessageCircle,
      anyPerm: ['inbox.view', 'inbox.reply', 'inbox.assign_transfer', 'ai.toggle_handover'],
      moduleKey: 'omnichannel_inbox',
    },
    {
      to: '/admin/products',
      label: 'Products',
      icon: Package,
      dot: lowStockCount > 0,
      anyPerm: ['products.view', 'inventory.view'],
    },
  ].filter((tab) => canSeeItem(user, tab, enabledModulesSet));

  const filteredCommands = visibleNavItems.filter((item) =>
    matchesSearch(item, item.group, commandQuery.trim())
  );

  const initials = (user?.name || 'AD')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderSidebar = (isCompact = false) => (
    <div
      data-compact={isCompact ? 'true' : undefined}
      className={`admin-sidebar relative z-10 flex h-full flex-col ${isCompact ? '' : 'border-r'}`}
      style={{
        backgroundColor: isCompact ? 'transparent' : admColors.sidebarColor,
        color: admColors.sidebarTextColor,
      }}
    >
      <div
        className={`flex h-14 items-center border-b ${isCompact ? 'justify-center px-2' : 'justify-between px-4'}`}
        style={{ borderColor: isDarkSidebar ? 'rgba(255,255,255,0.08)' : admColors.borderColor }}
      >
        <Link
          to={firstAllowedAdminRoute(user)}
          title={isCompact ? storeName : undefined}
          className="flex items-center gap-2.5"
        >
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
            style={{ backgroundColor: admColors.primaryColor }}
          >
            MR
          </span>
          {!isCompact && (
            <div className="leading-tight">
              <span
                className="block truncate text-sm font-semibold tracking-tight"
                style={{ color: isDarkSidebar ? '#F8FAFC' : admColors.textColor }}
              >
                {storeName}
              </span>
              <span
                className="block text-[10px] font-medium uppercase tracking-wider opacity-65"
              >
                Admin
              </span>
            </div>
          )}
        </Link>

        {!isCompact && (
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            title="Hide sidebar"
            aria-label="Hide sidebar"
            className={`hidden rounded-lg p-1.5 transition lg:inline-flex ${
              isDarkSidebar
                ? 'text-slate-300 hover:bg-white/10 hover:text-white'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
            }`}
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close menu"
          className={`flex h-10 w-10 items-center justify-center rounded-lg transition lg:hidden ${
            isDarkSidebar
              ? 'text-slate-300 hover:bg-white/10 hover:text-white'
              : 'text-slate-500 hover:bg-slate-100'
          }`}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {!isCompact && (
        <div
          className="px-3 pt-2.5 pb-1.5"
          style={{ borderColor: isDarkSidebar ? 'rgba(255,255,255,0.08)' : admColors.borderColor }}
        >
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Search
                className={`pointer-events-none absolute left-2.5 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 ${
                  isDarkSidebar ? 'text-slate-300/80' : 'text-slate-500'
                }`}
              />
              <input
                type="text"
                value={sidebarFilter}
                onChange={(e) => setSidebarFilter(e.target.value)}
                placeholder="Filter menu..."
                className={`min-h-[36px] w-full rounded-lg border py-1.5 pl-8 pr-8 text-xs outline-none transition ${
                  isDarkSidebar
                    ? 'border-white/15 bg-white/10 text-white placeholder:text-slate-300/70 focus:border-white/30'
                    : 'border-slate-200/80 bg-white/60 text-slate-800 placeholder:text-slate-500 focus:border-indigo-400/60 focus:bg-white/85'
                }`}
              />
              {sidebarFilter && (
                <button
                  type="button"
                  onClick={() => setSidebarFilter('')}
                  className="absolute right-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded opacity-65 hover:opacity-100"
                  aria-label="Clear filter"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={toggleAllGroups}
              title={anyGroupCollapsed ? 'Expand all menu groups' : 'Compact view'}
              className={`min-h-[36px] shrink-0 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                isDarkSidebar
                  ? 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                  : 'border-slate-200 bg-slate-50/80 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {anyGroupCollapsed ? 'All' : 'Compact'}
            </button>
          </div>
        </div>
      )}

      <nav
        onScroll={isCompact ? hideCollapsedTipNow : undefined}
        onMouseLeave={isCompact ? hideCollapsedTip : undefined}
        className={`flex-1 overflow-y-auto py-2 ${isCompact ? 'space-y-2 px-2' : 'space-y-3.5 px-3'}`}
      >
        {sidebarGroups.length === 0 && !isCompact && (
          <p className="px-3 py-6 text-center text-xs opacity-60">No matching menu items</p>
        )}
        {sidebarGroups.map((section) => {
          const hasActiveChild = section.items.some((it) => isNavItemActive(it, location));
          const isCollapsed =
            !isCompact && !filterTerm && !hasActiveChild && Boolean(collapsedGroups[section.group]);

          return (
            <div key={section.group} className="space-y-0.5">
              {!isCompact ? (
                <button
                  type="button"
                  onClick={() => toggleGroupCollapse(section.group)}
                  className="flex min-h-[36px] w-full items-center justify-between gap-2 rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 transition hover:text-slate-500 lg:min-h-0"
                >
                  <span className="truncate whitespace-nowrap">{section.group}</span>
                  <ChevronDown
                    className={`h-3 w-3 transition-transform duration-150 ${
                      isCollapsed ? '-rotate-90 opacity-60' : 'rotate-0 opacity-80'
                    }`}
                  />
                </button>
              ) : (
                <div
                  className="mx-2 my-1 border-t"
                  style={{ borderColor: isDarkSidebar ? 'rgba(255,255,255,0.08)' : admColors.borderColor }}
                />
              )}

              {!isCollapsed &&
                section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = isNavItemActive(item, location);
                  const badgeVal =
                    item.badgeKey === 'pendingOrders'
                      ? pendingOrders
                      : item.badgeKey === 'lowStock'
                        ? lowStockCount
                        : item.badgeKey === 'appUpdates'
                          ? (hasAppUpdate ? 1 : 0)
                          : 0;
                  const isWarningBadge = item.badgeKey === 'lowStock';
                  const isUpdateBadge = item.badgeKey === 'appUpdates';

                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      aria-label={item.label}
                      onMouseEnter={
                        isCompact
                          ? (e) =>
                              showCollapsedTip(e, item.label, {
                                Icon,
                                isActive,
                                badgeVal,
                                isWarning: isWarningBadge,
                                isUpdate: isUpdateBadge,
                                hasLiveDot: item.to === '/admin/meta-ads' && hasActiveMetaAds,
                              })
                          : undefined
                      }
                      onMouseLeave={isCompact ? hideCollapsedTip : undefined}
                      onFocus={
                        isCompact
                          ? (e) =>
                              showCollapsedTip(e, item.label, {
                                Icon,
                                isActive,
                                badgeVal,
                                isWarning: isWarningBadge,
                                isUpdate: isUpdateBadge,
                                hasLiveDot: item.to === '/admin/meta-ads' && hasActiveMetaAds,
                              })
                          : undefined
                      }
                      onBlur={isCompact ? hideCollapsedTip : undefined}
                      onClick={() => {
                        setSidebarOpen(false);
                        hideCollapsedTip();
                      }}
                      className={
                        isCompact
                          ? `group relative mx-auto flex h-10 w-10 items-center justify-center transition-all duration-200 hover:scale-110 ${
                              isActive
                                ? 'text-white shadow-sm'
                                : isDarkSidebar
                                  ? 'hover:bg-white/15 hover:text-white'
                                  : 'hover:bg-black/5 hover:text-slate-900'
                            }`
                          : getNavLinkClass(isActive)
                      }
                      style={{
                        borderRadius: admRadiusPx,
                        ...(isActive
                          ? { backgroundColor: admColors.primaryColor, color: '#FFFFFF' }
                          : { color: admColors.sidebarTextColor }),
                      }}
                    >
                      {isCompact ? (
                        <>
                          <Icon className="h-4 w-4 shrink-0" />
                          {badgeVal > 0 && (
                            <span
                              className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full ring-2 ring-white ${
                                isUpdateBadge
                                  ? 'bg-emerald-500'
                                  : isWarningBadge
                                    ? 'bg-amber-500'
                                    : 'bg-indigo-500'
                              }`}
                            />
                          )}
                          {item.to === '/admin/meta-ads' && hasActiveMetaAds && (
                            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white" />
                          )}
                        </>
                      ) : (
                        <>
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="truncate whitespace-nowrap">{item.label}</span>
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
                                  : isUpdateBadge
                                    ? 'bg-emerald-500 text-white'
                                    : isWarningBadge
                                      ? 'bg-amber-50 text-amber-700'
                                      : 'bg-indigo-50 text-indigo-600'
                              }`}
                            >
                              {badgeVal}
                            </span>
                          )}
                        </>
                      )}
                    </Link>
                  );
                })}
            </div>
          );
        })}
      </nav>

      <div className={`border-t border-slate-100 ${isCompact ? 'p-2' : 'p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] lg:pb-2.5'}`}>
        {isCompact ? (
          <button
            type="button"
            onClick={() => {
              hideCollapsedTip();
              handleLogout();
            }}
            onMouseEnter={(e) =>
              showCollapsedTip(e, `Logout · ${user?.name || 'Admin'}`, { Icon: LogOut })
            }
            onMouseLeave={hideCollapsedTip}
            aria-label="Logout"
            className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4" />
          </button>
        ) : (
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
              aria-label="Logout"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 lg:h-8 lg:w-8"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div
      data-admin-mode={adminTheme.mode}
      data-admin-glass={effectiveGlassOn ? 'on' : 'off'}
      className="admin-shell flex min-h-dvh"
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
      <aside
        ref={asideRef}
        className={`relative hidden shrink-0 transition-[width] duration-200 lg:sticky lg:top-0 lg:z-40 lg:block lg:h-screen ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[268px]'
        }`}
      >
        {/* Unified Single-Surface Frosted Glass / Solid Backdrop + Continuous Wave Border for Collapsed Sidebar */}
        {sidebarCollapsed && (() => {
          const glassOn = effectiveGlassOn;
          const S = 72;
          const H = Math.max(240, sidebarHeight);
          const P = waveAnim.extent;
          const surfaceW = Math.max(S + 8, Math.ceil(S + Math.max(P, measuredWaveW) + 28));
          const tabText = isDarkSidebar ? '#F8FAFC' : admColors.sidebarTextColor || '#0F172A';
          const edgeBorder = glassOn
            ? isDarkSidebar
              ? 'rgba(255, 255, 255, 0.14)'
              : 'rgba(255, 255, 255, 0.85)'
            : isDarkSidebar
              ? 'rgba(255, 255, 255, 0.10)'
              : admColors.borderColor || '#E2E8F0';

          let fillPath;
          let strokePath;
          const Sb = S - 0.5;
          if (P < 0.6) {
            fillPath = `M 0,0 L ${S},0 L ${S},${H} L 0,${H} Z`;
            strokePath = `M ${Sb},0 L ${Sb},${H}`;
          } else {
            const t = Math.min(1, P / 40);
            const hh = Math.min(20, P * 0.5);
            const r = hh;
            const avail = Math.max(0, P - r);
            const fh = 20 * t;
            const filletRun = Math.min(24 * t, avail);
            const fx = S + filletRun;
            const cx = S + filletRun * 0.42;
            const rx = S + avail;
            const yc = Math.max(hh + fh + 2, Math.min(H - hh - fh - 2, waveAnim.y));
            const y0 = yc - hh - fh;
            const y1 = yc - hh;
            const y2 = yc + hh;
            const y3 = yc + hh + fh;

            fillPath = [
              `M 0,0`,
              `L ${S},0`,
              `L ${S},${y0.toFixed(2)}`,
              `C ${S},${(y0 + fh * 0.55).toFixed(2)} ${cx.toFixed(2)},${y1.toFixed(2)} ${fx.toFixed(2)},${y1.toFixed(2)}`,
              `L ${rx.toFixed(2)},${y1.toFixed(2)}`,
              `A ${r.toFixed(2)},${r.toFixed(2)} 0 0 1 ${rx.toFixed(2)},${y2.toFixed(2)}`,
              `L ${fx.toFixed(2)},${y2.toFixed(2)}`,
              `C ${cx.toFixed(2)},${y2.toFixed(2)} ${S},${(y3 - fh * 0.55).toFixed(2)} ${S},${y3.toFixed(2)}`,
              `L ${S},${H}`,
              `L 0,${H} Z`,
            ].join(' ');

            const rs = Math.max(0.5, hh - 0.5);
            const y1s = yc - rs;
            const y2s = yc + rs;
            const rxs = Math.max(Sb, S + P - 0.5 - rs);
            const fxs = Math.min(rxs, Sb + filletRun);
            const cxs = Sb + (fxs - Sb) * 0.42;

            strokePath = [
              `M ${Sb},0`,
              `L ${Sb},${y0.toFixed(2)}`,
              `C ${Sb},${(y0 + fh * 0.55).toFixed(2)} ${cxs.toFixed(2)},${y1s.toFixed(2)} ${fxs.toFixed(2)},${y1s.toFixed(2)}`,
              `L ${rxs.toFixed(2)},${y1s.toFixed(2)}`,
              `A ${rs.toFixed(2)},${rs.toFixed(2)} 0 0 1 ${rxs.toFixed(2)},${y2s.toFixed(2)}`,
              `L ${fxs.toFixed(2)},${y2s.toFixed(2)}`,
              `C ${cxs.toFixed(2)},${y2s.toFixed(2)} ${Sb},${(y3 - fh * 0.55).toFixed(2)} ${Sb},${y3.toFixed(2)}`,
              `L ${Sb},${H}`,
            ].join(' ');
          }

          const labelOpacity =
            measuredWaveW > 0
              ? Math.max(0, Math.min(1, (P - measuredWaveW * 0.35) / (measuredWaveW * 0.5)))
              : 0;

          return (
            <>
              <div
                aria-hidden="true"
                className="admin-sidebar-surface pointer-events-none absolute top-0 left-0 z-0 h-full"
                style={{
                  width: `${surfaceW}px`,
                  backgroundColor: admColors.sidebarColor,
                  clipPath: `path('${fillPath}')`,
                  WebkitClipPath: `path('${fillPath}')`,
                }}
              />
              <svg
                aria-hidden="true"
                width={surfaceW}
                height={H}
                viewBox={`0 0 ${surfaceW} ${H}`}
                className="pointer-events-none absolute top-0 left-0 z-20"
              >
                <path
                  d={strokePath}
                  fill="none"
                  stroke={isDarkSidebar ? 'rgba(0, 0, 0, 0.28)' : 'rgba(15, 23, 42, 0.055)'}
                  strokeWidth="3"
                />
                <path d={strokePath} fill="none" stroke={edgeBorder} strokeWidth="1" />
              </svg>

              {/* Offscreen width measurer */}
              {hoveredTip && (
                <div
                  ref={waveMeasureRef}
                  aria-hidden="true"
                  className="pointer-events-none invisible fixed -top-96 -left-96 flex h-10 items-center gap-2 pl-3 pr-4.5"
                >
                  <span className="whitespace-nowrap text-[13px] font-medium tracking-tight">
                    {hoveredTip.label}
                  </span>
                  {hoveredTip.hasLiveDot && <span className="h-2 w-2 rounded-full" />}
                  {hoveredTip.badgeVal > 0 && (
                    <span className="rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                      {hoveredTip.badgeVal}
                    </span>
                  )}
                </div>
              )}

              {/* Seamless floating text inside the unified glass wave */}
              {hoveredTip && P > 6 && (
                <div
                  className="pointer-events-none absolute z-20 flex h-10 items-center gap-2 pl-3 pr-4.5"
                  style={{
                    left: `${S}px`,
                    top: `${waveAnim.y}px`,
                    color: tabText,
                    opacity: labelOpacity,
                    transform: `translate3d(${(1 - labelOpacity) * -6}px, -50%, 0)`,
                  }}
                >
                  <span className="whitespace-nowrap text-[13px] font-medium tracking-tight">
                    {hoveredTip.label}
                  </span>
                  {hoveredTip.hasLiveDot && (
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  )}
                  {hoveredTip.badgeVal > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        hoveredTip.isUpdate
                          ? 'bg-emerald-500 text-white'
                          : hoveredTip.isWarning
                            ? isDarkSidebar
                              ? 'bg-amber-400 text-slate-900'
                              : 'bg-amber-100 text-amber-800'
                            : isDarkSidebar
                              ? 'bg-white/20 text-white'
                              : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      {hoveredTip.badgeVal}
                    </span>
                  )}
                </div>
              )}
            </>
          );
        })()}

        {renderSidebar(sidebarCollapsed)}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="animate-backdrop-in fixed inset-0 bg-slate-900/40" onClick={() => setSidebarOpen(false)} />
          <div className="animate-drawer-left relative h-full w-64 max-w-[85vw]">{renderSidebar(false)}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="admin-header sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b px-3 sm:gap-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Hide sidebar'}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Hide sidebar'}
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 lg:flex"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            {activeNavItem && (
              <div className="min-w-0 md:hidden">
                <p className="truncate whitespace-nowrap text-xs font-bold text-slate-900">{activeNavItem.label}</p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Search or jump"
              className="hidden items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-xs text-slate-500 transition hover:border-slate-300 hover:bg-white sm:flex sm:w-64 md:w-72"
            >
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <span className="flex-1 text-left">Search or jump to...</span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Compact Search Icon on Mobile */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Quick search"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 sm:hidden"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Update Available Pill (Super Admin only) */}
            {hasAppUpdate && (
              <Link
                to="/admin/updates"
                title={`New version v${headerUpdateStatus?.latestVersion} available`}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 sm:h-9"
              >
                <ArrowUpCircle className="h-3.5 w-3.5 animate-pulse text-emerald-600" />
                <span className="hidden sm:inline">Update v{headerUpdateStatus?.latestVersion}</span>
              </Link>
            )}

            {/* Live New Order Alert Pill in Header */}
            {canViewOrders && unreadOrders.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const latest = unreadOrders[0];
                  markOrderRead(latest._id);
                  navigate(`/admin/orders?inspect=${encodeURIComponent(latest.orderNumber)}`);
                }}
                className="animate-new-order-pill inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-300 border-l-4 border-l-amber-500 bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 px-2.5 text-xs font-semibold text-amber-950 shadow-xs transition hover:from-amber-100 hover:to-orange-100 sm:h-9 sm:px-3"
              >
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-500 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-600" />
                </span>
                <ShoppingBag className="hidden h-3.5 w-3.5 shrink-0 text-orange-600 sm:inline" />
                <span>{unreadOrders.length} New</span>
                <span className="hidden font-mono text-[11px] text-orange-800 md:inline">
                  {unreadOrders[0].orderNumber} · {formatPrice(unreadOrders[0].totalAmount)}
                </span>
              </button>
            )}

            {/* Softphone Dialpad Toggle */}
            {canUseSoftphone && (!enabledModulesSet || enabledModulesSet.has('pbx_softphone')) && (
              <button
                type="button"
                onClick={toggleSoftphone}
                title="Open Call Center Softphone"
                aria-label="Open Call Center Softphone"
                className={`flex h-10 w-10 items-center justify-center rounded-xl border transition sm:h-9 sm:w-9 ${
                  softphoneCallState !== 'IDLE'
                    ? 'animate-pulse border-emerald-300 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <PhoneCall className="h-4 w-4" />
              </button>
            )}

            {/* Sound Mute / Unmute Toggle (sm+) */}
            {canViewOrders && (
              <button
                type="button"
                onClick={toggleSound}
                title={soundEnabled ? 'Order alert sound: ON (click to mute)' : 'Order alert sound: MUTED (click to unmute)'}
                className={`hidden h-9 w-9 items-center justify-center rounded-xl border transition sm:flex ${
                  soundEnabled
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100'
                    : 'border-slate-200 bg-white text-slate-400 hover:bg-slate-50 hover:text-slate-600'
                }`}
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
            )}

            {/* View Storefront Icon Link */}
            <Link
              to="/"
              aria-label="View Storefront"
              data-tooltip="View Storefront"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 active:scale-95 sm:h-9 sm:w-9"
            >
              <Globe className="h-4 w-4" />
            </Link>

            {/* Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setQuickMenuOpen(false);
                  setNotifOpen((prev) => !prev);
                }}
                aria-label="Notifications"
                className={`relative flex h-10 w-10 items-center justify-center rounded-xl border transition sm:h-9 sm:w-9 ${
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
                <div className="animate-dropdown-down fixed inset-x-3 top-15 z-50 w-auto max-w-sm rounded-2xl border border-slate-200 bg-white p-3 shadow-xl sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-96 sm:max-w-none">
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
                    {canViewOrders && (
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
                    )}
                    {canViewInventory && (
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
                    )}
                    {!canViewOrders && !canViewInventory && unreadOrders.length === 0 && (
                      <p className="py-3 text-center text-[11px] text-slate-400">
                        No notifications available.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Unified Display & Utilities Popover */}
            {(canEditAdminTheme || canClearCache) && (
              <div ref={quickMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    setQuickMenuOpen((prev) => !prev);
                  }}
                  aria-label="Display & Utilities"
                  aria-expanded={quickMenuOpen}
                  aria-haspopup="menu"
                  data-tooltip="Display & Utilities"
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 active:scale-95 sm:h-9 sm:w-9 ${
                    quickMenuOpen
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>

                {quickMenuOpen && (
                  <div
                    role="menu"
                    style={{
                      backgroundColor:
                        adminTheme.mode === 'dark'
                          ? 'rgba(15, 23, 42, 0.90)'
                          : 'rgba(255, 255, 255, 0.88)',
                      backdropFilter: 'blur(24px) saturate(180%)',
                      WebkitBackdropFilter: 'blur(24px) saturate(180%)',
                    }}
                    className="animate-dropdown-down absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-slate-200/80 p-2 shadow-xl backdrop-blur-2xl"
                  >
                    <p className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Display & Utilities
                    </p>

                    {canEditAdminTheme && (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={effectiveGlassOn}
                        onClick={toggleGlassmorphism}
                        className="flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40"
                      >
                        <span className="flex items-center gap-2.5">
                          <Layers
                            className={`h-4 w-4 shrink-0 ${
                              effectiveGlassOn ? 'text-indigo-500' : 'text-slate-400'
                            }`}
                          />
                          <span>Glassmorphism</span>
                        </span>
                        <span
                          className={`relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                            effectiveGlassOn
                              ? 'bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 shadow-inner'
                              : 'bg-slate-300'
                          }`}
                        >
                          <span
                            data-switch-thumb="true"
                            className={`admin-switch-thumb h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                              effectiveGlassOn ? 'translate-x-3.5' : 'translate-x-0'
                            }`}
                          />
                        </span>
                      </button>
                    )}

                    {canEditAdminTheme && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={cycleAdminMode}
                        className="flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40"
                      >
                        <span className="flex items-center gap-2.5">
                          {adminTheme.mode === 'dark' ? (
                            <Moon className="h-4 w-4 shrink-0 text-slate-500" />
                          ) : adminTheme.mode === 'semi-dark' ? (
                            <Contrast className="h-4 w-4 shrink-0 text-slate-500" />
                          ) : (
                            <Sun className="h-4 w-4 shrink-0 text-amber-500" />
                          )}
                          <span>Theme Mode</span>
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold capitalize text-slate-600">
                          {adminTheme.mode}
                        </span>
                      </button>
                    )}

                    {canClearCache && (
                      <div className={canEditAdminTheme ? 'mt-1 border-t border-slate-100 pt-1' : ''}>
                        <button
                          type="button"
                          role="menuitem"
                          disabled={clearingCache}
                          onClick={handleClearCache}
                          className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-indigo-50/70 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 disabled:opacity-50"
                        >
                          <RefreshCw className={`h-4 w-4 shrink-0 ${clearingCache ? 'animate-spin' : ''}`} />
                          <span>{clearingCache ? 'Clearing...' : 'Clear Cache'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className={`admin-main mx-auto w-full flex-1 px-4 pt-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-5 lg:px-8 lg:pb-8 ${admWidthClass}`}>
          <div key={location.pathname} className="animate-page-enter">
            <ImpersonationBanner />
            {moduleStatusData?.connected &&
              (!moduleStatusData?.tokenValid || moduleStatusData?.status === 'SUSPENDED') && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                  <span>
                    {moduleStatusData.status === 'SUSPENDED'
                      ? 'Your Cloud E Store license is suspended. Licensed modules are currently locked.'
                      : 'Your Cloud E Store license has expired or needs syncing with Cloud E Hub.'}
                  </span>
                  {isSuperAdmin && (
                    <Link
                      to="/admin/modules"
                      className="rounded-lg bg-rose-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
                    >
                      Manage License
                    </Link>
                  )}
                </div>
              )}
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Bottom Quick-Access Bar (lg:hidden) for 1-tap everyday operations */}
      <div
        className="admin-mobile-bar fixed inset-x-0 bottom-0 z-30 border-t pb-[env(safe-area-inset-bottom)] lg:hidden"
        style={{
          backgroundColor: admColors.surfaceColor,
          borderColor: admColors.borderColor,
        }}
      >
        <nav className="mx-auto flex h-14 max-w-lg items-center justify-around px-1">
          {mobileQuickTabs.map((tab) => {
            const Icon = tab.icon;
            const active = location.pathname === tab.to;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className="relative flex min-h-[46px] flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold transition"
                style={{
                  color: active ? admColors.primaryColor : admColors.mutedTextColor,
                }}
              >
                <div className="relative">
                  <Icon className="h-4.5 w-4.5" strokeWidth={active ? 2 : 1.6} />
                  {tab.badge > 0 && (
                    <span
                      className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold text-white"
                      style={{ backgroundColor: admColors.primaryColor }}
                    >
                      {tab.badge > 99 ? '99+' : tab.badge}
                    </span>
                  )}
                  {tab.dot && !tab.badge && (
                    <span className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-amber-500" />
                  )}
                </div>
                <span>{tab.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="flex min-h-[46px] flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold transition"
            style={{
              color: sidebarOpen ? admColors.primaryColor : admColors.mutedTextColor,
            }}
          >
            <Menu className="h-4.5 w-4.5" strokeWidth={1.6} />
            <span>More</span>
          </button>
        </nav>
      </div>

      {/* Quick Command Palette */}
      {commandOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 px-4 pt-3 sm:pt-24 lg:backdrop-blur-xs">
          <div className="animate-backdrop-in fixed inset-0" onClick={() => setCommandOpen(false)} />
          <div className="admin-command-palette animate-modal-pop relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-slate-500" />
              <input
                type="text"
                autoFocus
                data-bare-input="true"
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                placeholder="Jump to admin section..."
                className="min-w-0 flex-1 border-0 bg-transparent py-0.5 text-sm text-slate-900 shadow-none outline-none ring-0 placeholder:text-slate-400 focus:border-0 focus:shadow-none focus:outline-none focus:ring-0"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                className="admin-cmd-kbd min-h-[36px] shrink-0 rounded-md bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-200 hover:text-slate-800"
              >
                ESC
              </button>
            </div>
            <div className="max-h-[min(18rem,calc(100dvh-6.5rem))] overflow-y-auto p-2">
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
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="admin-cmd-badge shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                      {item.group}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Global Call Center Softphone Dock */}
      {canUseSoftphone && (!enabledModulesSet || enabledModulesSet.has('pbx_softphone')) && <SoftphoneWidget />}
      <WpSyncFloatingStatus />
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
