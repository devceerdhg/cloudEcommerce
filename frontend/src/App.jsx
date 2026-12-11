import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';

import { useAuthStore } from './store/authStore';
import { useCartStore } from './store/cartStore';
import { useWishlistStore } from './store/wishlistStore';
import { useAdminMockStore } from './store/adminMockStore';
import { MainLayout } from './components/layout/MainLayout';
import { RouteProgressBar, StorefrontBootstrapSkeleton } from './components/common/PageLoader';
import { ConfirmProvider } from './components/common/ConfirmDialog';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { HomePage } from './features/home/HomePage';
import { ShopPage } from './features/shop/ShopPage';
import { ProductDetailsPage } from './features/product/ProductDetailsPage';
import { CartPage } from './features/cart/CartPage';
import { WishlistPage } from './features/wishlist/WishlistPage';
import { CheckoutPage } from './features/checkout/CheckoutPage';
import { OrderSuccessPage } from './features/orders/OrderSuccessPage';
import { OrderDetailsPage } from './features/orders/OrderDetailsPage';
import { MockGatewayPage } from './features/payment/MockGatewayPage';
import { PaymentStatusPage } from './features/payment/PaymentStatusPage';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { AccountPage } from './features/account/AccountPage';

const AdminLayout = lazy(() =>
  import('./components/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminDashboardPage = lazy(() =>
  import('./features/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminOrdersPage = lazy(() =>
  import('./features/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminProductsPage = lazy(() =>
  import('./features/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('./features/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage }))
);
const AdminCouponsPage = lazy(() =>
  import('./features/admin/AdminCouponsPage').then((m) => ({ default: m.AdminCouponsPage }))
);
const AdminUsersPage = lazy(() =>
  import('./features/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminReviewsPage = lazy(() =>
  import('./features/admin/AdminReviewsPage').then((m) => ({ default: m.AdminReviewsPage }))
);
const AdminAnalyticsPage = lazy(() =>
  import('./features/admin/AdminAnalyticsPage').then((m) => ({ default: m.AdminAnalyticsPage }))
);
const AdminMediaPage = lazy(() =>
  import('./features/admin/AdminMediaPage').then((m) => ({ default: m.AdminMediaPage }))
);
const AdminWpSyncPage = lazy(() =>
  import('./features/admin/AdminWpSyncPage').then((m) => ({ default: m.AdminWpSyncPage }))
);
const AdminShippingPage = lazy(() =>
  import('./features/admin/AdminShippingPage').then((m) => ({ default: m.AdminShippingPage }))
);
const AdminPaymentsPage = lazy(() =>
  import('./features/admin/AdminPaymentsPage').then((m) => ({ default: m.AdminPaymentsPage }))
);
const AdminAppearancePage = lazy(() =>
  import('./features/admin/AdminAppearancePage').then((m) => ({ default: m.AdminAppearancePage }))
);
const AdminSettingsPage = lazy(() =>
  import('./features/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);
const AdminWarehousesPage = lazy(() =>
  import('./features/admin/AdminWarehousesPage').then((m) => ({ default: m.AdminWarehousesPage }))
);
const AdminReturnsPage = lazy(() =>
  import('./features/admin/AdminReturnsPage').then((m) => ({ default: m.AdminReturnsPage }))
);
const AdminMarketingPage = lazy(() =>
  import('./features/admin/AdminMarketingPage').then((m) => ({ default: m.AdminMarketingPage }))
);
const AdminFinancePage = lazy(() =>
  import('./features/admin/AdminFinancePage').then((m) => ({ default: m.AdminFinancePage }))
);
const AdminSecurityPage = lazy(() =>
  import('./features/admin/AdminSecurityPage').then((m) => ({ default: m.AdminSecurityPage }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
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

export default function App() {
  const fetchCurrentUser = useAuthStore((s) => s.fetchCurrentUser);
  const isInitializing = useAuthStore((s) => s.isInitializing);
  const hydrateFromServer = useAdminMockStore((s) => s.hydrateFromServer);
  const hydrated = useAdminMockStore((s) => s.hydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const syncOnLogin = useCartStore((s) => s.syncOnLogin);
  const fetchWishlist = useWishlistStore((s) => s.fetchWishlist);

  useEffect(() => {
    fetchCurrentUser();
    hydrateFromServer();
  }, [fetchCurrentUser, hydrateFromServer]);

  useEffect(() => {
    if (isAuthenticated) {
      syncOnLogin().catch(() => {});
      fetchWishlist();
    }
  }, [isAuthenticated, syncOnLogin, fetchWishlist]);

  if (!hydrated || isInitializing) {
    return <StorefrontBootstrapSkeleton />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ConfirmProvider>
        <BrowserRouter>
        <RouteProgressBar />
        <Routes>
          {/* Storefront */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/category/:slug" element={<ShopPage />} />
            <Route path="/product/:slug" element={<ProductDetailsPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/payment/mock-gateway" element={<MockGatewayPage />} />
            <Route path="/payment/status" element={<PaymentStatusPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-success/:orderNumber" element={<OrderSuccessPage />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/account" element={<AccountPage />} />
              <Route path="/orders/:orderNumber" element={<OrderDetailsPage />} />
            </Route>
          </Route>

          {/* Code-split Admin Console */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route
              path="/admin"
              element={
                <Suspense fallback={<AdminFallback />}>
                  <AdminLayout />
                </Suspense>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="products" element={<AdminProductsPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="coupons" element={<AdminCouponsPage />} />
              <Route path="media" element={<AdminMediaPage />} />
              <Route path="wp-sync" element={<AdminWpSyncPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="reviews" element={<AdminReviewsPage />} />
              <Route path="shipping" element={<AdminShippingPage />} />
              <Route path="payments" element={<AdminPaymentsPage />} />
              <Route path="appearance" element={<AdminAppearancePage />} />
              <Route path="warehouses" element={<AdminWarehousesPage />} />
              <Route path="returns" element={<AdminReturnsPage />} />
              <Route path="marketing" element={<AdminMarketingPage />} />
              <Route path="finance" element={<AdminFinancePage />} />
              <Route path="security" element={<AdminSecurityPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </ConfirmProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1F171A',
            color: '#FAF7F5',
            borderRadius: '9999px',
            fontSize: '13px',
          },
        }}
      />
    </QueryClientProvider>
  );
}
