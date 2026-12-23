import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ShoppingBag,
  Heart,
  User,
  LogOut,
  Search,
  Menu,
  X,
  PackageCheck,
  LayoutDashboard,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { categoryApi } from '../../api/category.api';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useTranslation } from '../../store/i18nStore';
import { firstAllowedAdminRoute, isBackofficeUser } from '../../utils/permissions';
import { LanguageSwitcher } from '../common/LanguageSwitcher';

export function Navbar({ onOpenSearch }) {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const logout = useAuthStore((s) => s.logout);
  const itemCount = useCartStore((s) => s.itemCount);
  const cartBumpKey = useCartStore((s) => s.cartBumpKey);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const cmsAnnouncementText = useAdminMockStore((s) => s.storefrontCms.announcementText);
  const roseAnnouncement = useAdminMockStore((s) => s.siteThemeConfig?.default?.announcementText);
  const announcementText =
    roseAnnouncement &&
    roseAnnouncement !== 'Free delivery over ৳2,500 · Cash on Delivery nationwide · Code ROSE10'
      ? roseAnnouncement
      : cmsAnnouncementText;
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const { t } = useTranslation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 5 * 60_000,
  });

  const topCategories = categories
    .filter((c) => !c.parent && c.isActive !== false && c.slug)
    .slice(0, 4);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : '/shop');
    setSearchOpen(false);
    setMobileMenuOpen(false);
  };

  const navLinkClass = ({ isActive }) =>
    `text-xs font-semibold uppercase tracking-[0.13em] transition ${
      isActive ? 'text-rose-brand' : 'text-ink-muted hover:text-ink'
    }`;

  return (
    <>
      {announcementText && (
        <div className="bg-gradient-to-r from-ink via-[#3A1E27] to-ink px-4 py-1.5 text-center text-[11px] font-medium tracking-wider text-canvas">
          {announcementText}
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur-md">
        <div className="mx-auto flex h-15 max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
          {/* Left: Brand Logo */}
          <div className="flex min-w-0 items-center">
            <Link to="/" className="group flex min-w-0 items-center gap-2.5">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName || 'Store Logo'}
                  className="h-9 max-w-[160px] object-contain sm:h-10"
                />
              ) : (
                <>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-canvas shadow-sm transition group-hover:bg-rose-brand">
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M6.5 9.5L12 4.5L17.5 9.5V18.5C17.5 19.05 17.05 19.5 16.5 19.5H7.5C6.95 19.5 6.5 19.05 6.5 18.5V9.5Z"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M9.5 14C9.5 12.62 10.62 11.5 12 11.5C13.38 11.5 14.5 12.62 14.5 14C14.5 15.38 13.38 16.5 12 16.5C10.62 16.5 9.5 15.38 9.5 14Z"
                        fill="#C25972"
                        className="transition group-hover:fill-[#FAF7F5]"
                      />
                    </svg>
                  </span>
                  <span className="truncate font-serif text-lg font-semibold tracking-tight text-ink sm:text-2xl">
                    {storeName || 'Maison Rose'}
                  </span>
                </>
              )}
            </Link>
          </div>

          {/* Center: Desktop Nav */}
          <nav className="hidden items-center gap-6 lg:flex">
            <NavLink to="/" end className={navLinkClass}>
              {t('nav.home', 'Home')}
            </NavLink>
            <NavLink to="/shop" className={navLinkClass}>
              {t('nav.shop', 'Shop')}
            </NavLink>
            {topCategories.slice(0, 3).map((cat) => (
              <NavLink
                key={cat._id || cat.slug}
                to={`/category/${cat.slug}`}
                className={navLinkClass}
              >
                {cat.name}
              </NavLink>
            ))}
            <NavLink to="/campaigns" className={navLinkClass}>
              {t('nav.campaigns', 'Offers')}
            </NavLink>
            <NavLink to="/track-order" className={navLinkClass}>
              {t('nav.trackOrder', 'Track Order')}
            </NavLink>
          </nav>

          {/* Right: Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <LanguageSwitcher className="hidden sm:inline-flex" />

            <button
              type="button"
              onClick={() => {
                if (onOpenSearch) onOpenSearch();
                setSearchOpen((prev) => !prev);
              }}
              aria-label="Search products"
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-rose-tint hover:text-rose-brand"
            >
              {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </button>

            {isAuthenticated ? (
              <div className="hidden items-center gap-1.5 md:flex">
                {isBackofficeUser(user) && (
                  <Link
                    to={firstAllowedAdminRoute(user)}
                    className="flex h-10 items-center rounded-full bg-rose-tint px-3.5 text-xs font-semibold text-rose-deep transition hover:bg-rose-brand hover:text-white"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  to="/account"
                  className="flex h-10 items-center gap-2 rounded-full border border-line bg-white px-3.5 text-xs font-semibold text-ink transition hover:border-rose-brand"
                >
                  <User className="h-3.5 w-3.5 text-rose-brand" />
                  <span className="max-w-[96px] truncate">{user?.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Logout"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition hover:bg-rose-tint hover:text-rose-brand"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden h-10 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-xs font-semibold text-ink transition hover:border-ink md:inline-flex"
              >
                <User className="h-3.5 w-3.5" />
                <span>{t('nav.signIn', 'Sign In')}</span>
              </Link>
            )}

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative hidden h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-rose-tint hover:text-rose-brand sm:flex"
            >
              <Heart className="h-4 w-4" />
              {wishlistCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-brand px-1 text-[10px] font-bold text-white">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <button
              key={`desktop-bag-${cartBumpKey}`}
              type="button"
              data-cart-target="true"
              onClick={openDrawer}
              aria-label="Open bag"
              className={`relative hidden h-10 items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-brand to-rose-deep px-4 text-xs font-semibold text-white shadow-xs transition hover:from-rose-deep hover:to-ink md:flex ${
                cartBumpKey > 0 ? 'animate-cart-bump' : ''
              }`}
            >
              <ShoppingBag strokeWidth={1.5} className="h-4 w-4" />
              <span>{t('nav.cart', 'Bag')}</span>
              {itemCount > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-ink px-1.5 text-[10px] font-bold text-white">
                  {itemCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-rose-tint lg:hidden"
            >
              <Menu strokeWidth={1.6} className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="animate-dropdown-down border-t border-line bg-white px-4 py-3 sm:px-6">
            <form onSubmit={handleSearch} className="mx-auto flex max-w-2xl items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('nav.search', 'Search products...')}
                  className="min-h-[44px] w-full rounded-full border border-line bg-canvas py-2 pl-10 pr-4 text-sm text-ink outline-none transition focus:border-rose-brand"
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] rounded-full bg-ink px-5 text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand"
              >
                Search
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Slide-Over Menu (Right Side) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden">
          <div
            className="animate-backdrop-in fixed inset-0 bg-ink/45 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="animate-drawer-right relative ml-auto flex h-full w-80 max-w-[88vw] flex-col bg-canvas p-5 shadow-2xl">
            <div className="flex items-center justify-between gap-2 border-b border-line pb-3.5">
              <span className="truncate font-serif text-lg font-semibold text-ink">
                {storeName || 'Maison Rose'}
              </span>
              <div className="flex items-center gap-1.5">
                <LanguageSwitcher />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-rose-tint"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Inline Quick Search inside Mobile Menu */}
            <form onSubmit={handleSearch} className="mt-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('nav.search', 'Search products...')}
                  className="min-h-[44px] w-full rounded-2xl border border-line bg-white pl-10 pr-4 text-sm text-ink outline-none focus:border-rose-brand"
                />
              </div>
            </form>

            <div className="mt-4 flex flex-1 flex-col gap-1 overflow-y-auto">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-semibold text-ink transition hover:bg-rose-tint hover:text-rose-brand"
              >
                {t('nav.home', 'Home')}
              </Link>
              <Link
                to="/shop"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-semibold text-ink transition hover:bg-rose-tint hover:text-rose-brand"
              >
                {t('nav.shop', 'Shop')}
              </Link>

              {topCategories.map((cat) => (
                <Link
                  key={cat._id || cat.slug}
                  to={`/category/${cat.slug}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[42px] items-center rounded-xl px-3.5 pl-6 text-sm font-medium text-ink-muted transition hover:bg-rose-tint hover:text-rose-brand"
                >
                  {cat.name}
                </Link>
              ))}

              <Link
                to="/campaigns"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-semibold text-ink transition hover:bg-rose-tint hover:text-rose-brand"
              >
                {t('nav.campaigns', 'Offers')}
              </Link>

              <Link
                to="/track-order"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-sm font-semibold text-ink transition hover:bg-rose-tint hover:text-rose-brand"
              >
                <PackageCheck className="h-4 w-4 text-rose-brand" />
                <span>{t('nav.trackOrder', 'Track Order')}</span>
              </Link>

              <Link
                to="/wishlist"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-sm font-semibold text-ink transition hover:bg-rose-tint hover:text-rose-brand"
              >
                <span className="flex items-center gap-2">
                  <Heart className="h-4 w-4 text-rose-brand" />
                  {t('nav.wishlist', 'Wishlist')}
                </span>
                {wishlistCount > 0 && (
                  <span className="rounded-full bg-rose-tint px-2 py-0.5 text-xs font-bold text-rose-brand">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {isBackofficeUser(user) && (
                <Link
                  to={firstAllowedAdminRoute(user)}
                  onClick={() => setMobileMenuOpen(false)}
                  className="mt-2 flex min-h-[44px] items-center gap-2 rounded-xl bg-rose-tint px-3.5 text-sm font-bold text-rose-deep transition hover:bg-rose-brand hover:text-white"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Admin Console</span>
                </Link>
              )}
            </div>

            <div className="border-t border-line pt-4">
              {isAuthenticated ? (
                <div className="space-y-2">
                  <Link
                    to="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-line bg-white text-sm font-semibold text-ink"
                  >
                    <User className="h-4 w-4 text-rose-brand" />
                    <span className="max-w-[180px] truncate">{user?.name}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-semibold text-canvas"
                  >
                    <LogOut className="h-4 w-4" /> {t('nav.signOut', 'Sign Out')}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center justify-center rounded-full border border-line bg-white text-sm font-semibold text-ink"
                  >
                    {t('nav.signIn', 'Sign In')}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center justify-center rounded-full bg-ink text-sm font-semibold text-canvas"
                  >
                    Join
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
