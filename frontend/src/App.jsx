import { Suspense, useEffect } from 'react';
import { lazyWithRetry } from './utils/lazyWithRetry';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RoseToaster } from './components/common/RoseToaster';
import { GlobalTooltip } from './components/common/GlobalTooltip';

import { useAuthStore } from './store/authStore';
import { useCartStore } from './store/cartStore';
import { useWishlistStore } from './store/wishlistStore';
import { useAdminMockStore } from './store/adminMockStore';
import { MainLayout } from './components/layout/MainLayout';
import { RouteProgressBar } from './components/common/PageLoader';
import { TrackingManager } from './components/common/TrackingManager';
import { SiteSeoHead } from './components/common/SiteSeoHead';
import { ConfirmProvider } from './components/common/ConfirmDialog';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { firstAllowedAdminRoute } from './utils/permissions';
import { HomePage } from './features/home/HomePage';

const ShopPage = lazyWithRetry(() =>
  import('./features/shop/ShopPage').then((m) => ({ default: m.ShopPage }))
);
const ProductDetailsPage = lazyWithRetry(() =>
  import('./features/product/ProductDetailsPage').then((m) => ({
    default: m.ProductDetailsPage,
  }))
);

const AccountPage = lazyWithRetry(() =>
  import('./features/account/AccountPage').then((m) => ({ default: m.AccountPage }))
);
const RegisterPage = lazyWithRetry(() =>
  import('./features/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const LoginPage = lazyWithRetry(() =>
  import('./features/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const ForgotPasswordPage = lazyWithRetry(() =>
  import('./features/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazyWithRetry(() =>
  import('./features/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const WishlistPage = lazyWithRetry(() =>
  import('./features/wishlist/WishlistPage').then((m) => ({ default: m.WishlistPage }))
);
const MockGatewayPage = lazyWithRetry(() =>
  import('./features/payment/MockGatewayPage').then((m) => ({ default: m.MockGatewayPage }))
);
const CheckoutPage = lazyWithRetry(() =>
  import('./features/checkout/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrderDetailsPage = lazyWithRetry(() =>
  import('./features/orders/OrderDetailsPage').then((m) => ({ default: m.OrderDetailsPage }))
);
const CartPage = lazyWithRetry(() =>
  import('./features/cart/CartPage').then((m) => ({ default: m.CartPage }))
);
const OrderSuccessPage = lazyWithRetry(() =>
  import('./features/orders/OrderSuccessPage').then((m) => ({ default: m.OrderSuccessPage }))
);
const TrackOrderPage = lazyWithRetry(() =>
  import('./features/orders/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage }))
);
const PaymentStatusPage = lazyWithRetry(() =>
  import('./features/payment/PaymentStatusPage').then((m) => ({ default: m.PaymentStatusPage }))
);
const CampaignsListPage = lazyWithRetry(() =>
  import('./features/campaign/CampaignsListPage').then((m) => ({ default: m.CampaignsListPage }))
);
const CampaignPage = lazyWithRetry(() =>
  import('./features/campaign/CampaignPage').then((m) => ({ default: m.CampaignPage }))
);
const FunnelLandingPage = lazyWithRetry(() => import('./features/funnel/FunnelLandingPage').then((m) => ({ default: m.FunnelLandingPage })));
const NotFoundPage = lazyWithRetry(() => import('./features/common/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const CmsPageView = lazyWithRetry(() => import('./features/cms/CmsPageView').then((m) => ({ default: m.CmsPageView })));
const CmsUpdatesPage = lazyWithRetry(() => import('./features/cms/CmsUpdatesPage').then((m) => ({ default: m.CmsUpdatesPage })));
const AdminFunnelsPage = lazyWithRetry(() => import('./features/admin/AdminFunnelsPage').then((m) => ({ default: m.AdminFunnelsPage })));
// Use import.meta.glob so frontend builds succeed cleanly even after
// setup purges frontend/src/features/install/ on installed production servers.
const installWizardModules = import.meta.glob('./features/install/InstallWizardPage.jsx');
const InstallWizardPage = installWizardModules['./features/install/InstallWizardPage.jsx']
  ? lazyWithRetry(() =>
      installWizardModules['./features/install/InstallWizardPage.jsx']().then((m) => ({
        default: m.InstallWizardPage,
      }))
    )
  : null;

function PageSuspense({ children }) {
  return (
    <Suspense
      fallback={
        <div className="animate-soft-fade flex min-h-[40vh] items-center justify-center">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-current border-t-transparent opacity-60" />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

const AdminLayout = lazyWithRetry(() =>
  import('./components/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminDashboardPage = lazyWithRetry(() =>
  import('./features/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminOrdersPage = lazyWithRetry(() =>
  import('./features/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminProductsPage = lazyWithRetry(() =>
  import('./features/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage }))
);
const AdminCategoriesPage = lazyWithRetry(() =>
  import('./features/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage }))
);
const AdminAttributesPage = lazyWithRetry(() =>
  import('./features/admin/AdminAttributesPage').then((m) => ({ default: m.AdminAttributesPage }))
);
const AdminCouponsPage = lazyWithRetry(() =>
  import('./features/admin/AdminCouponsPage').then((m) => ({ default: m.AdminCouponsPage }))
);
const AdminUsersPage = lazyWithRetry(() =>
  import('./features/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminInboxPage = lazyWithRetry(() =>
  import('./features/admin/AdminInboxPage').then((m) => ({ default: m.AdminInboxPage }))
);
const AdminAbandonedCartsPage = lazyWithRetry(() =>
  import('./features/admin/AdminAbandonedCartsPage').then((m) => ({
    default: m.AdminAbandonedCartsPage,
  }))
);
const AdminUpsellsPage = lazyWithRetry(() =>
  import('./features/admin/AdminUpsellsPage').then((m) => ({
    default: m.AdminUpsellsPage,
  }))
);
const AdminSmsAutomationPage = lazyWithRetry(() =>
  import('./features/admin/AdminSmsAutomationPage').then((m) => ({
    default: m.AdminSmsAutomationPage,
  }))
);
const AdminInboxSettingsPage = lazyWithRetry(() =>
  import('./features/admin/AdminInboxSettingsPage').then((m) => ({
    default: m.AdminInboxSettingsPage,
  }))
);
const AdminReviewsPage = lazyWithRetry(() =>
  import('./features/admin/AdminReviewsPage').then((m) => ({ default: m.AdminReviewsPage }))
);
const AdminAnalyticsPage = lazyWithRetry(() =>
  import('./features/admin/AdminAnalyticsPage').then((m) => ({ default: m.AdminAnalyticsPage }))
);
const AdminWebStatsPage = lazyWithRetry(() =>
  import('./features/admin/AdminWebStatsPage').then((m) => ({ default: m.AdminWebStatsPage }))
);
const AdminMediaPage = lazyWithRetry(() =>
  import('./features/admin/AdminMediaPage').then((m) => ({ default: m.AdminMediaPage }))
);
const AdminWpSyncPage = lazyWithRetry(() =>
  import('./features/admin/AdminWpSyncPage').then((m) => ({ default: m.AdminWpSyncPage }))
);
const AdminShippingPage = lazyWithRetry(() =>
  import('./features/admin/AdminShippingPage').then((m) => ({ default: m.AdminShippingPage }))
);
const AdminPaymentsPage = lazyWithRetry(() =>
  import('./features/admin/AdminPaymentsPage').then((m) => ({ default: m.AdminPaymentsPage }))
);
const AdminAppearancePage = lazyWithRetry(() =>
  import('./features/admin/AdminAppearancePage').then((m) => ({ default: m.AdminAppearancePage }))
);
const ThemeCustomizerPage = lazyWithRetry(() =>
  import('./features/admin/ThemeCustomizerPage').then((m) => ({ default: m.ThemeCustomizerPage }))
);
const AdminSettingsPage = lazyWithRetry(() =>
  import('./features/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);
const AdminUpdatesPage = lazyWithRetry(() =>
  import('./features/admin/AdminUpdatesPage').then((m) => ({ default: m.AdminUpdatesPage }))
);
const AdminModulesPage = lazyWithRetry(() =>
  import('./features/admin/AdminModulesPage').then((m) => ({ default: m.AdminModulesPage }))
);
const AdminWarehousesPage = lazyWithRetry(() =>
  import('./features/admin/AdminWarehousesPage').then((m) => ({ default: m.AdminWarehousesPage }))
);
const AdminReturnsPage = lazyWithRetry(() =>
  import('./features/admin/AdminReturnsPage').then((m) => ({ default: m.AdminReturnsPage }))
);
const AdminMarketingPage = lazyWithRetry(() =>
  import('./features/admin/AdminMarketingPage').then((m) => ({ default: m.AdminMarketingPage }))
);
const AdminCampaignBuilderPage = lazyWithRetry(() =>
  import('./features/admin/AdminCampaignBuilderPage').then((m) => ({
    default: m.AdminCampaignBuilderPage,
  }))
);
const AdminTrackingPage = lazyWithRetry(() =>
  import('./features/admin/AdminTrackingPage').then((m) => ({ default: m.AdminTrackingPage }))
);
const AdminMetaAdsPage = lazyWithRetry(() =>
  import('./features/admin/AdminMetaAdsPage').then((m) => ({ default: m.AdminMetaAdsPage }))
);
const AdminPrintStudioPage = lazyWithRetry(() =>
  import('./features/admin/AdminPrintStudioPage').then((m) => ({
    default: m.AdminPrintStudioPage,
  }))
);
const AdminCouriersPage = lazyWithRetry(() =>
  import('./features/admin/AdminCouriersPage').then((m) => ({
    default: m.AdminCouriersPage,
  }))
);
const AdminFinancePage = lazyWithRetry(() =>
  import('./features/admin/AdminFinancePage').then((m) => ({ default: m.AdminFinancePage }))
);
const AdminSecurityPage = lazyWithRetry(() =>
  import('./features/admin/AdminSecurityPage').then((m) => ({ default: m.AdminSecurityPage }))
);
const AdminStaffPage = lazyWithRetry(() =>
  import('./features/admin/AdminStaffPage').then((m) => ({ default: m.AdminStaffPage }))
);
const AdminStaffCommissionPage = lazyWithRetry(() =>
  import('./features/admin/AdminStaffCommissionPage').then((m) => ({
    default: m.AdminStaffCommissionPage,
  }))
);
const AdminSizeChartsPage = lazyWithRetry(() =>
  import('./features/admin/AdminSizeChartsPage').then((m) => ({
    default: m.AdminSizeChartsPage,
  }))
);
const AdminBillsTasksPage = lazyWithRetry(() =>
  import('./features/admin/AdminBillsTasksPage').then((m) => ({
    default: m.AdminBillsTasksPage,
  }))
);
const AdminActivityLogPage = lazyWithRetry(() =>
  import('./features/admin/AdminActivityLogPage').then((m) => ({ default: m.AdminActivityLogPage }))
);
const AdminCmsPage = lazyWithRetry(() =>
  import('./features/admin/AdminCmsPage').then((m) => ({ default: m.AdminCmsPage }))
);
const AdminPageBuilderPage = lazyWithRetry(() =>
  import('./features/admin/AdminPageBuilderPage').then((m) => ({
    default: m.AdminPageBuilderPage,
  }))
);
const AdminHtmlEditorPage = lazyWithRetry(() =>
  import('./features/admin/AdminHtmlEditorPage').then((m) => ({
    default: m.AdminHtmlEditorPage,
  }))
);
const AdminFormSubmissionsPage = lazyWithRetry(() =>
  import('./features/admin/AdminFormSubmissionsPage').then((m) => ({
    default: m.AdminFormSubmissionsPage,
  }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 60 * 1000,
      gcTime: 10 * 60 * 1000,
    },
  },
});

function AdminFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB]">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />
    </div>
  );
}

function InstallRouteGuard() {
  if (
    !InstallWizardPage ||
    (typeof window !== 'undefined' && sessionStorage.getItem('__app_installed') === '1')
  ) {
    return <Navigate to="/" replace />;
  }
  return (
    <PageSuspense>
      <InstallWizardPage />
    </PageSuspense>
  );
}

function AdminIndexRedirect() {
  const user = useAuthStore((s) => s.user);
  return <Navigate to={firstAllowedAdminRoute(user)} replace />;
}

/**
 * Checks once per session whether this deployment requires initial browser setup.
 * Normal installed sites return { setupRequired: false } and cache it in sessionStorage.
 */
function SetupModeGate() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.pathname === '/install') return;
    if (sessionStorage.getItem('__app_installed') === '1') return;

    let alive = true;
    fetch('/api/v1/install/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!alive || !json) return;
        if (json?.data?.setupRequired) {
          navigate('/install', { replace: true });
        } else {
          sessionStorage.setItem('__app_installed', '1');
        }
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, [location.pathname, navigate]);

  return null;
}

const permRoute = (el, perm, anyPerm) => (
  <ProtectedRoute requiredPermission={perm} anyPermission={anyPerm}>
    {el}
  </ProtectedRoute>
);

export default function App() {
  const fetchCurrentUser = useAuthStore((s) => s.fetchCurrentUser);
  const hydrateFromServer = useAdminMockStore((s) => s.hydrateFromServer);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const syncOnLogin = useCartStore((s) => s.syncOnLogin);
  const fetchWishlist = useWishlistStore((s) => s.fetchWishlist);

  useEffect(() => {
    fetchCurrentUser();
    hydrateFromServer();
  }, [fetchCurrentUser, hydrateFromServer]);

  // Live Theme Customizer preview bridge (same-origin iframe only)
  useEffect(() => {
    if (typeof window === 'undefined' || window.self === window.top) return;
    const onMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'THEME_CUSTOMIZER_PREVIEW' && event.data?.siteThemeConfig) {
        useAdminMockStore.setState({ siteThemeConfig: event.data.siteThemeConfig });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      syncOnLogin().catch(() => {});
      fetchWishlist();
    }
  }, [isAuthenticated, syncOnLogin, fetchWishlist]);

  return (
    <QueryClientProvider client={queryClient}>
      <ConfirmProvider>
        <BrowserRouter>
        <SetupModeGate />
        <SiteSeoHead />
        <TrackingManager />
        <RouteProgressBar />
        <Routes>
          <Route path="/install" element={<InstallRouteGuard />} />
          <Route path="/lp/:slug" element={<PageSuspense><FunnelLandingPage /></PageSuspense>} />
          <Route path="/page/:slug" element={<PageSuspense><CmsPageView /></PageSuspense>} />
          {/* Storefront */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<PageSuspense><ShopPage /></PageSuspense>} />
            <Route path="/category/:slug" element={<PageSuspense><ShopPage /></PageSuspense>} />
            <Route path="/product/:slug" element={<PageSuspense><ProductDetailsPage /></PageSuspense>} />
            <Route path="/campaigns" element={<PageSuspense><CampaignsListPage /></PageSuspense>} />
            <Route path="/campaign/:slug" element={<PageSuspense><CampaignPage /></PageSuspense>} />
            <Route path="/updates" element={<PageSuspense><CmsUpdatesPage /></PageSuspense>} />
            <Route path="/updates/:slug" element={<PageSuspense><CmsUpdatesPage /></PageSuspense>} />
            <Route path="/cart" element={<PageSuspense><CartPage /></PageSuspense>} />
            <Route path="/wishlist" element={<PageSuspense><WishlistPage /></PageSuspense>} />
            <Route path="/login" element={<PageSuspense><LoginPage /></PageSuspense>} />
            <Route path="/forgot-password" element={<PageSuspense><ForgotPasswordPage /></PageSuspense>} />
            <Route path="/reset-password" element={<PageSuspense><ResetPasswordPage /></PageSuspense>} />
            <Route path="/register" element={<PageSuspense><RegisterPage /></PageSuspense>} />
            <Route path="/payment/mock-gateway" element={<PageSuspense><MockGatewayPage /></PageSuspense>} />
            <Route path="/payment/status" element={<PageSuspense><PaymentStatusPage /></PageSuspense>} />
            <Route path="/checkout" element={<PageSuspense><CheckoutPage /></PageSuspense>} />
            <Route path="/order-success/:orderNumber" element={<PageSuspense><OrderSuccessPage /></PageSuspense>} />
            <Route path="/track-order" element={<PageSuspense><TrackOrderPage /></PageSuspense>} />

            <Route element={<ProtectedRoute />}>
              <Route path="/account" element={<PageSuspense><AccountPage /></PageSuspense>} />
              <Route path="/orders/:orderNumber" element={<PageSuspense><OrderDetailsPage /></PageSuspense>} />
            </Route>
            <Route path="*" element={<PageSuspense><NotFoundPage /></PageSuspense>} />
          </Route>

          {/* Code-split Admin Console */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'STAFF']} />}>
            <Route
              path="/admin/themes/customize/:themeId"
              element={permRoute(
                <Suspense fallback={<AdminFallback />}>
                  <ThemeCustomizerPage />
                </Suspense>,
                null,
                ['themes.customize_builder', 'themes.activate']
              )}
            />
            <Route
              path="/admin/pages/builder/:id"
              element={permRoute(
                <Suspense fallback={<AdminFallback />}>
                  <AdminPageBuilderPage mode="PAGE" />
                </Suspense>,
                'pages.manage'
              )}
            />
            <Route
              path="/admin/funnels/builder/:id"
              element={permRoute(
                <Suspense fallback={<AdminFallback />}>
                  <AdminPageBuilderPage mode="FUNNEL" />
                </Suspense>,
                'funnels.create_edit'
              )}
            />
            <Route
              path="/admin/pages/html-editor/:id"
              element={permRoute(
                <Suspense fallback={<AdminFallback />}>
                  <AdminHtmlEditorPage mode="PAGE" />
                </Suspense>,
                'pages.manage'
              )}
            />
            <Route
              path="/admin/funnels/html-editor/:id"
              element={permRoute(
                <Suspense fallback={<AdminFallback />}>
                  <AdminHtmlEditorPage mode="FUNNEL" />
                </Suspense>,
                'funnels.create_edit'
              )}
            />
            <Route
              path="/admin"
              element={
                <Suspense fallback={<AdminFallback />}>
                  <AdminLayout />
                </Suspense>
              }
            >
              <Route index element={<AdminIndexRedirect />} />
              <Route path="dashboard" element={permRoute(<AdminDashboardPage />, null, ['dashboard.view', 'dashboard.revenue_kpi', 'dashboard.profit_kpi'])} />
              <Route path="analytics" element={permRoute(<AdminAnalyticsPage />, null, ['analytics.view', 'analytics.geo_device', 'analytics.export'])} />
              <Route path="web-stats" element={permRoute(<AdminWebStatsPage />, 'web_stats.view')} />
              <Route path="orders" element={permRoute(<AdminOrdersPage />, 'orders.view')} />
              <Route
                path="abandoned-carts"
                element={permRoute(<AdminAbandonedCartsPage />, null, ['abandoned_carts.view', 'abandoned_carts.claim_assign', 'abandoned_carts.contact', 'abandoned_carts.convert', 'abandoned_carts.export_delete'])}
              />
              <Route
                path="upsells"
                element={permRoute(<AdminUpsellsPage />, 'upsells.manage')}
              />
              <Route
                path="sms-automation"
                element={permRoute(<AdminSmsAutomationPage />, null, ['sms_automation.templates', 'sms_automation.broadcast'])}
              />
              <Route path="couriers" element={permRoute(<AdminCouriersPage />, null, ['couriers.view', 'couriers.book', 'couriers.bulk_book', 'couriers.cancel_modify', 'couriers.cod_overview', 'couriers.api_config', 'couriers.accounts_manage'])} />
              <Route path="print-templates" element={permRoute(<AdminPrintStudioPage />, null, ['print.invoices_labels', 'print.templates_manage'])} />
              <Route path="products" element={permRoute(<AdminProductsPage />, null, ['products.view', 'inventory.view'])} />
              <Route path="categories" element={permRoute(<AdminCategoriesPage />, 'categories.manage')} />
              <Route path="attributes" element={permRoute(<AdminAttributesPage />, 'attributes.manage')} />
              <Route path="coupons" element={permRoute(<AdminCouponsPage />, 'coupons.manage')} />
              <Route path="media" element={permRoute(<AdminMediaPage />, null, ['media.view', 'media.upload', 'media.delete'])} />
              <Route path="wp-sync" element={permRoute(<AdminWpSyncPage />, 'products.bulk_import_export')} />
              <Route path="users" element={permRoute(<AdminUsersPage />, 'customers.view')} />
              <Route path="inbox" element={permRoute(<AdminInboxPage />, null, ['inbox.view', 'inbox.reply', 'inbox.assign_transfer', 'ai.toggle_handover'])} />
              <Route
                path="inbox/settings"
                element={permRoute(<AdminInboxSettingsPage />, null, ['inbox.channels_config', 'inbox.quick_replies_manage', 'settings.sms_email', 'ai.training_manage', 'ai.provider_config', 'pbx.config', 'pbx.recordings_listen', 'pbx.use_softphone'])}
              />
              <Route path="reviews" element={permRoute(<AdminReviewsPage />, null, ['reviews.view', 'reviews.moderate', 'reviews.delete'])} />
              <Route path="shipping" element={permRoute(<AdminShippingPage />, 'settings.shipping')} />
              <Route path="payments" element={permRoute(<AdminPaymentsPage />, 'settings.payments')} />
              <Route path="pages" element={permRoute(<AdminCmsPage defaultTab="pages" />, 'pages.manage')} />
              <Route path="posts" element={permRoute(<AdminCmsPage defaultTab="posts" />, 'posts.manage')} />
              <Route path="menus" element={permRoute(<AdminCmsPage defaultTab="menus" />, 'menus.manage')} />
              <Route path="form-submissions" element={permRoute(<AdminFormSubmissionsPage />, null, ['form_leads.view', 'form_leads.export_delete'])} />
              <Route path="appearance" element={permRoute(<AdminAppearancePage />, null, ['themes.view', 'themes.activate', 'themes.customize_builder'])} />
              <Route path="warehouses" element={permRoute(<AdminWarehousesPage />, null, ['inventory.view', 'inventory.adjust_stock', 'inventory.transfer', 'warehouses.manage'])} />
              <Route path="returns" element={permRoute(<AdminReturnsPage />, null, ['returns.view', 'returns.process', 'returns.refund_approve', 'fraud.check_score', 'fraud.blocklist_manage', 'fraud.rules_config'])} />
              <Route path="funnels" element={permRoute(<AdminFunnelsPage />, null, ['funnels.view', 'funnels.create_edit', 'funnels.ai_cloner', 'funnels.commerce_config', 'funnels.publish_delete'])} />
              <Route path="campaigns" element={permRoute(<AdminCampaignBuilderPage />, 'campaigns.manage')} />
              <Route path="tracking" element={permRoute(<AdminTrackingPage />, null, ['tracking.view', 'tracking.manage'])} />
              <Route path="meta-ads" element={permRoute(<AdminMetaAdsPage />, null, ['meta_ads.view', 'meta_ads.config'])} />
              <Route path="marketing" element={permRoute(<AdminMarketingPage />, 'loyalty_feeds.manage')} />
              <Route
                path="finance"
                element={permRoute(<AdminFinancePage />, null, [
                  'finance.pnl_view',
                  'finance.cashbook_view',
                  'finance.accounts_manage',
                  'finance.expenses_create',
                  'finance.expenses_approve',
                  'finance.settlements_view',
                  'finance.settlements_reconcile',
                  'finance.export',
                  'suppliers.view',
                  'suppliers.manage',
                  'purchase_orders.create',
                  'purchase_orders.approve',
                  'purchase_orders.receive',
                ])}
              />
              <Route path="staff" element={permRoute(<AdminStaffPage />, null, ['staff.view', 'staff.create_edit', 'staff.suspend_security', 'staff.delete', 'roles.view', 'roles.manage', 'hr.attendance_own', 'hr.attendance_manage', 'hr.payroll_view_own', 'hr.payroll_manage'])} />
              <Route
                path="staff-commissions"
                element={permRoute(<AdminStaffCommissionPage />, null, ['commissions.view_own', 'commissions.view_all', 'commissions.rules_manage'])}
              />
              <Route
                path="size-charts"
                element={permRoute(<AdminSizeChartsPage />, 'size_charts.manage')}
              />
              <Route
                path="bills-tasks"
                element={permRoute(<AdminBillsTasksPage />, null, ['tasks.own', 'tasks.manage_all', 'finance.due_bills_manage'])}
              />
              <Route path="activity" element={permRoute(<AdminActivityLogPage />, null, ['activity.view', 'activity.export'])} />
              <Route path="security" element={permRoute(<AdminSecurityPage />, 'security.manage')} />
              <Route path="settings" element={permRoute(<AdminSettingsPage />, null, ['settings.general', 'settings.checkout', 'settings.seo', 'settings.admin_theme', 'system.cache_clear', 'system.backup_updates'])} />
              <Route path="updates" element={permRoute(<AdminUpdatesPage />, 'system.backup_updates')} />
              <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                <Route path="modules" element={<AdminModulesPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </ConfirmProvider>
      <RoseToaster />
      <GlobalTooltip />
    </QueryClientProvider>
  );
}
