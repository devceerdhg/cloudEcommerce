import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Package,
  MapPin,
  Heart,
  MessageSquare,
  ShieldCheck,
  LogOut,
  ShoppingBag,
  ShoppingCart,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { getThemePageMeta } from '../../utils/themePageStyles';
import { firstAllowedAdminRoute, isBackofficeUser } from '../../utils/permissions';
import { useWishlistStore } from '../../store/wishlistStore';
import { orderApi } from '../../api/order.api';
import { formatPrice } from '../../utils/formatPrice';
import { ProductCard } from '../../components/shop/ProductCard';
import { AccountOverviewTab } from './components/AccountOverviewTab';
import { AccountOrdersTab } from './components/AccountOrdersTab';
import { AccountAddressesTab } from './components/AccountAddressesTab';
import { AccountReviewsTab } from './components/AccountReviewsTab';
import { AccountSecurityTab } from './components/AccountSecurityTab';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: Package },
  { id: 'addresses', label: 'Addresses', icon: MapPin },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'reviews', label: 'My Reviews', icon: MessageSquare },
  { id: 'security', label: 'Profile & Security', icon: ShieldCheck },
];

export function AccountPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const wishlistItems = useWishlistStore((s) => s.items);
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const meta = getThemePageMeta(activeTheme);
  const isLightHero = activeTheme === 'default' || activeTheme === 'mint';
  const isFashion = activeTheme === 'fashion';

  const [ordersPage, setOrdersPage] = useState(1);

  const tabParam = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.id === tabParam) ? tabParam : 'overview';

  const setActiveTab = (tabId) => {
    setSearchParams({ tab: tabId }, { replace: true });
  };

  const { data, isLoading } = useQuery({
    queryKey: ['my-orders', ordersPage],
    queryFn: () => orderApi.getMyOrders(ordersPage),
  });

  const orders = data?.orders || [];
  const pagination = data?.pagination;

  const totalOrdersCount = pagination?.total ?? orders.length;
  const totalSpent = orders
    .filter((o) => o.orderStatus !== 'CANCELLED')
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const activeOrdersCount = orders.filter((o) =>
    ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED'].includes(o.orderStatus)
  ).length;

  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/');
  };

  return (
    <div className="mx-auto min-w-0 max-w-6xl space-y-5 overflow-x-hidden pb-24 sm:space-y-6 md:pb-8">
      {/* Profile Hero Header — Distinct per theme */}
      <div className={`min-w-0 ${meta.heroHeaderClass}`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
            <div
              className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden font-serif text-xl font-semibold sm:h-20 sm:w-20 sm:text-2xl ${meta.avatarClass}`}
            >
              {user?.avatar ? (
                <img
                  loading="lazy"
                  decoding="async"
                  src={user.avatar}
                  alt={user.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0">
              <p className={meta.heroEyebrowClass}>
                {meta.brandLabel} · Member Account
              </p>
              <h1 className={`mt-1 truncate ${meta.heroTitleClass}`}>
                {user?.name}
              </h1>
              <p className={`truncate text-xs sm:text-sm ${meta.heroMetaClass}`}>
                {user?.email}
                {user?.createdAt
                  ? ` · Member since ${new Date(user.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      year: 'numeric',
                    })}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isBackofficeUser(user) && (
              <Link
                to={firstAllowedAdminRoute(user)}
                className={`inline-flex min-h-[44px] items-center gap-2 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                  isLightHero
                    ? meta.buttonPrimary
                    : isFashion
                    ? 'rounded-none border border-white/40 bg-white text-ink hover:bg-rose-tint'
                    : 'rounded-full bg-white text-ink hover:opacity-90'
                }`}
              >
                Admin Console &rarr;
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className={`inline-flex min-h-[44px] items-center gap-2 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                isLightHero
                  ? meta.buttonSecondary
                  : isFashion
                  ? 'rounded-none border border-white/30 bg-transparent text-white hover:bg-white/10'
                  : 'rounded-full border border-white/35 bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`p-4 text-left transition hover:opacity-90 ${meta.kpiCardClass}`}
          >
            <p className={`text-[10px] font-bold uppercase tracking-wider ${isLightHero ? 'text-ink-muted' : 'opacity-80'}`}>
              Total Orders
            </p>
            <p className={`mt-1 ${meta.kpiValueClass}`}>{totalOrdersCount}</p>
          </button>
          <div className={`p-4 ${meta.kpiCardClass}`}>
            <p className={`text-[10px] font-bold uppercase tracking-wider ${isLightHero ? 'text-ink-muted' : 'opacity-80'}`}>
              Active Orders
            </p>
            <p className={`mt-1 ${meta.kpiValueClass} ${isLightHero ? 'text-rose-brand' : ''}`}>
              {activeOrdersCount}
            </p>
          </div>
          <div className={`p-3.5 sm:p-4 ${meta.kpiCardClass}`}>
            <p className={`text-[10px] font-bold uppercase tracking-wider ${isLightHero ? 'text-ink-muted' : 'opacity-80'}`}>
              Total Spent
            </p>
            <p className={`mt-1 truncate text-xl sm:text-2xl ${meta.kpiValueClass}`}>
              {formatPrice(totalSpent)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('wishlist')}
            className={`p-4 text-left transition hover:opacity-90 ${meta.kpiCardClass}`}
          >
            <p className={`text-[10px] font-bold uppercase tracking-wider ${isLightHero ? 'text-ink-muted' : 'opacity-80'}`}>
              Saved Wishlist
            </p>
            <p className={`mt-1 ${meta.kpiValueClass}`}>
              {wishlistItems.length}
            </p>
          </button>
        </div>
      </div>

      {/* Responsive Navigation + Content Layout */}
      <div className="grid min-w-0 gap-5 lg:grid-cols-12 lg:gap-6">
        {/* Sidebar (Desktop) / Horizontal Scroll Tabs (Mobile) */}
        <aside className="min-w-0 lg:col-span-3">
          <nav aria-label="Account sections" className={meta.tabWrapClass}>
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex min-h-[44px] shrink-0 items-center gap-2.5 px-4 py-2.5 text-xs font-semibold transition lg:w-full ${
                    isActive ? meta.tabActiveClass : meta.tabInactiveClass
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                  {tab.id === 'wishlist' && wishlistItems.length > 0 && (
                    <span
                      className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isActive ? 'bg-white/25 text-white' : meta.badgeClass
                      }`}
                    >
                      {wishlistItems.length}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="hidden border-t border-line pt-3 lg:block">
              <Link
                to="/shop"
                className={`flex min-h-[44px] items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-rose-brand transition hover:bg-rose-tint ${isFashion ? 'rounded-none' : 'rounded-2xl'}`}
              >
                <ShoppingBag className="h-4 w-4" /> Continue Shopping
              </Link>
              <Link
                to="/cart"
                className={`flex min-h-[44px] items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-ink-muted transition hover:bg-canvas hover:text-ink ${isFashion ? 'rounded-none' : 'rounded-2xl'}`}
              >
                <ShoppingCart className="h-4 w-4 text-rose-brand" /> View Bag
              </Link>
            </div>
          </nav>
        </aside>

        {/* Active Tab Content */}
        <main className="min-w-0 lg:col-span-9">
          {activeTab === 'overview' && (
            <AccountOverviewTab
              user={user}
              orders={orders}
              wishlistItems={wishlistItems}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'orders' && (
            <AccountOrdersTab
              orders={orders}
              pagination={pagination}
              page={ordersPage}
              onPageChange={setOrdersPage}
              isLoading={isLoading}
            />
          )}

          {activeTab === 'addresses' && <AccountAddressesTab />}

          {activeTab === 'wishlist' && (
            <div className={`p-5 sm:p-7 ${meta.cardClass}`}>
              <div className="flex items-center justify-between border-b border-line pb-4">
                <div className="flex items-center gap-2.5">
                  <Heart className="h-5 w-5 text-rose-brand" />
                  <div>
                    <h3 className={`text-xl sm:text-2xl ${meta.headingClass}`}>
                      Saved Wishlist ({wishlistItems.length})
                    </h3>
                    <p className="text-xs text-ink-muted">Pieces you&apos;ve saved for later.</p>
                  </div>
                </div>
                <Link
                  to="/shop"
                  className="text-xs font-semibold uppercase tracking-wider text-rose-brand hover:underline"
                >
                  Explore Shop
                </Link>
              </div>

              {wishlistItems.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm text-ink-muted">Your wishlist is currently empty.</p>
                  <Link
                    to="/shop"
                    className={`mt-4 inline-flex min-h-[44px] items-center px-6 py-2.5 text-xs font-semibold uppercase tracking-wider transition ${meta.buttonPrimary}`}
                  >
                    Browse Catalog
                  </Link>
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-3">
                  {wishlistItems.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'reviews' && <AccountReviewsTab />}

          {activeTab === 'security' && <AccountSecurityTab />}
        </main>
      </div>
    </div>
  );
}
