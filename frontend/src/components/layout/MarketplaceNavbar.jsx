import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ShoppingCart,
  Heart,
  User,
  LogOut,
  Search,
  Menu,
  X,
  Phone,
  LayoutGrid,
  ChevronDown,
  ChevronRight,
  Tag,
  Flame,
  PackageCheck,
  Store,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { categoryApi } from '../../api/category.api';
import { adminApi } from '../../api/admin.api';
import { useAuthStore } from '../../store/authStore';
import { firstAllowedAdminRoute, isBackofficeUser } from '../../utils/permissions';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { CustomSelect } from '../common/FormControls';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_MARKETPLACE_CONFIG } from '../../utils/siteThemeDefaults';
import { formatPrice } from '../../utils/formatPrice';
import { FALLBACK_CATEGORIES } from '../../utils/defaultImages';

export function MarketplaceNavbar() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const itemCount = useCartStore((s) => s.itemCount);
  const subtotal = useCartStore((s) => s.subtotal);
  const cartBumpKey = useCartStore((s) => s.cartBumpKey);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);

  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const tagline = useAdminMockStore((s) => s.generalSettings.tagline);
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const supportPhone = useAdminMockStore((s) => s.generalSettings.supportPhone);
  const announcementText = useAdminMockStore((s) => s.storefrontCms.announcementText);
  const mpRaw = useAdminMockStore((s) => s.siteThemeConfig?.marketplace);
  const mp = mpRaw || DEFAULT_MARKETPLACE_CONFIG;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState('');
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'navbar-mp'],
    queryFn: () => categoryApi.getCategories(),
  });

  const { data: cmsBootstrap } = useQuery({
    queryKey: ['cms', 'public', 'bootstrap'],
    queryFn: () => adminApi.getPublicCmsBootstrap(),
    staleTime: 60 * 1000,
  });
  const headerMenuItems = cmsBootstrap?.menus?.HEADER?.items || [];

  const catList = categories.length > 0 ? categories : FALLBACK_CATEGORIES;
  const keywords = (mp.popularKeywords || '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean)
    .slice(0, 6);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (selectedCat) {
      navigate(`/category/${selectedCat}${q ? `?q=${encodeURIComponent(q)}` : ''}`);
    } else {
      navigate(q ? `/shop?${params.toString()}` : '/shop');
    }
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const isBrandHeader = mp.headerStyle === 'brand';
  const isDarkHeader = mp.headerStyle === 'dark';

  const headerSurfaceStyle = isBrandHeader
    ? { backgroundColor: mp.primaryColor, color: '#FFFFFF' }
    : isDarkHeader
      ? { backgroundColor: '#0F172A', color: '#FFFFFF' }
      : { backgroundColor: '#FFFFFF', color: mp.inkColor };

  const containerClass =
    mp.containerWidth === 'wide' ? 'max-w-[1400px]' : 'max-w-7xl';

  return (
    <>
      {/* Top Utility Bar */}
      {mp.showTopUtilityBar !== false && (
        <div className="border-b border-black/10 bg-slate-900 px-4 py-1.5 text-[11px] text-slate-200">
          <div className={`mx-auto flex ${containerClass} flex-wrap items-center justify-between gap-2`}>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Phone className="h-3 w-3 text-amber-400" />
                <span>Hotline: {mp.hotlineText || supportPhone || '+880 1700-000000'}</span>
              </span>
              <span className="hidden text-slate-400 md:inline">|</span>
              <span className="hidden truncate text-slate-300 sm:inline">
                {mp.utilityPromoText || announcementText}
              </span>
            </div>

            <div className="flex items-center gap-3.5 font-medium">
              <Link to="/campaigns" className="inline-flex items-center gap-1 text-amber-300 hover:underline">
                <Flame className="h-3 w-3" /> Flash Deals
              </Link>
              <Link
                to={isAuthenticated ? '/account?tab=orders' : '/login'}
                className="hidden items-center gap-1 hover:text-white sm:inline-flex"
              >
                <PackageCheck className="h-3 w-3" /> Track Order
              </Link>
              {isBackofficeUser(user) && (
                <Link
                  to={firstAllowedAdminRoute(user)}
                  className="rounded bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-white/25"
                >
                  Admin Console
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Marketplace Header */}
      <header
        style={headerSurfaceStyle}
        className="sticky top-0 z-40 border-b border-line shadow-2xs transition-colors"
      >
        <div className={`mx-auto ${containerClass} px-4 py-3 sm:px-6 lg:px-8`}>
          <div className="flex items-center justify-between gap-3 lg:gap-6">
            {/* Brand Logo */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className={`flex h-10 w-10 items-center justify-center rounded-lg lg:hidden ${
                  isBrandHeader || isDarkHeader
                    ? 'bg-white/15 text-white'
                    : 'bg-canvas text-ink hover:bg-rose-tint'
                }`}
              >
                <Menu className="h-5 w-5" />
              </button>

              <Link to="/" className="flex items-center gap-2.5">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={storeName || 'Store Logo'}
                    className="h-10 max-w-[170px] object-contain"
                  />
                ) : (
                  <>
                    <span
                      style={
                        isBrandHeader
                          ? { backgroundColor: '#FFFFFF', color: mp.primaryColor }
                          : { backgroundColor: mp.primaryColor, color: '#FFFFFF' }
                      }
                      className="flex h-10 w-10 items-center justify-center rounded-xl font-bold shadow-xs"
                    >
                      <Store className="h-5 w-5" />
                    </span>
                    <div className="leading-tight">
                      <span className="block text-lg font-extrabold tracking-tight sm:text-xl">
                        {storeName || 'ShopBD Mart'}
                      </span>
                      <span
                        className={`hidden text-[10px] font-semibold uppercase tracking-widest sm:block ${
                          isBrandHeader || isDarkHeader ? 'text-white/75' : 'text-ink-muted'
                        }`}
                      >
                        {tagline || 'Verified Marketplace'}
                      </span>
                    </div>
                  </>
                )}
              </Link>
            </div>

            {/* Wide Marketplace Search Bar (Desktop) */}
            <div className="hidden flex-1 max-w-2xl md:block">
              <form
                onSubmit={handleSearch}
                className="flex h-11 w-full rounded-xl border-2 bg-white text-slate-900 shadow-2xs focus-within:ring-2"
                style={{
                  borderColor: isBrandHeader ? '#FFFFFF' : mp.primaryColor,
                }}
              >
                {mp.showSearchCategorySelect !== false && (
                  <CustomSelect
                    value={selectedCat}
                    onChange={(val) => setSelectedCat(val)}
                    className="hidden w-44 shrink-0 border-r border-slate-200 lg:block"
                    triggerClassName="h-full rounded-none rounded-l-[10px] border-0 bg-slate-50 px-3 text-xs font-semibold text-slate-700 focus:ring-0"
                    options={[
                      { value: '', label: 'All Categories' },
                      ...catList.map((cat) => ({ value: cat.slug, label: cat.name })),
                    ]}
                  />
                )}

                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={mp.searchPlaceholder || 'Search products, brands and categories...'}
                  className="w-full flex-1 bg-white px-3.5 text-sm text-slate-900 outline-none placeholder:text-slate-400"
                />

                <button
                  type="submit"
                  style={{
                    backgroundColor: isBrandHeader ? '#0F172A' : mp.primaryColor,
                    color: '#FFFFFF',
                  }}
                  className="flex items-center gap-1.5 px-5 text-xs font-bold uppercase tracking-wider transition hover:opacity-95"
                >
                  <Search className="h-4 w-4" />
                  <span className="hidden sm:inline">Search</span>
                </button>
              </form>

              {keywords.length > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className={isBrandHeader || isDarkHeader ? 'text-white/70' : 'text-ink-muted'}>
                    Popular:
                  </span>
                  {keywords.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => {
                        setSearchQuery(kw);
                        navigate(`/shop?q=${encodeURIComponent(kw)}`);
                      }}
                      className={`transition hover:underline ${
                        isBrandHeader || isDarkHeader ? 'text-white/90' : 'text-ink-muted hover:text-rose-brand'
                      }`}
                    >
                      {kw}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Action Widgets */}
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                to="/wishlist"
                aria-label="Wishlist"
                className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition ${
                  isBrandHeader || isDarkHeader
                    ? 'bg-white/10 text-white hover:bg-white/20'
                    : 'border border-line bg-canvas text-ink hover:border-rose-brand'
                }`}
              >
                <Heart className="h-4 w-4" />
                {wishlistCount > 0 && (
                  <span
                    style={{
                      backgroundColor: isBrandHeader ? '#0F172A' : mp.primaryColor,
                    }}
                    className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
                  >
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {isAuthenticated ? (
                <div className="hidden items-center gap-1.5 sm:flex">
                  <Link
                    to="/account"
                    className={`flex h-10 items-center gap-2 rounded-xl px-3 text-xs font-semibold transition ${
                      isBrandHeader || isDarkHeader
                        ? 'bg-white/10 text-white hover:bg-white/20'
                        : 'border border-line bg-canvas text-ink hover:border-rose-brand'
                    }`}
                  >
                    <User className="h-4 w-4" />
                    <span className="max-w-[90px] truncate">{user?.name}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Logout"
                    className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                      isBrandHeader || isDarkHeader
                        ? 'bg-white/10 text-white hover:bg-white/20'
                        : 'border border-line bg-canvas text-ink-muted hover:text-rose-brand'
                    }`}
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  className={`hidden h-10 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition sm:inline-flex ${
                    isBrandHeader || isDarkHeader
                      ? 'bg-white/15 text-white hover:bg-white/25'
                      : 'border border-line bg-canvas text-ink hover:border-rose-brand'
                  }`}
                >
                  <User className="h-4 w-4" />
                  <span>Sign In</span>
                </Link>
              )}

              {/* Desktop Marketplace Cart Trigger */}
              <button
                key={`mp-desktop-cart-${cartBumpKey}`}
                type="button"
                data-cart-target="true"
                onClick={openDrawer}
                aria-label="Open cart"
                style={
                  isBrandHeader
                    ? { backgroundColor: '#0F172A', color: '#FFFFFF' }
                    : { backgroundColor: mp.primaryColor, color: '#FFFFFF' }
                }
                className={`hidden h-10 items-center gap-2.5 rounded-xl px-3.5 text-xs font-bold shadow-xs transition hover:opacity-95 md:flex ${
                  cartBumpKey > 0 ? 'animate-cart-bump' : ''
                }`}
              >
                <div className="relative">
                  <ShoppingCart className="h-4 w-4" />
                  {itemCount > 0 && (
                    <span className="absolute -right-2 -top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-white px-1 text-[10px] font-extrabold text-slate-900">
                      {itemCount}
                    </span>
                  )}
                </div>
                <div className="text-left leading-none">
                  <span className="block text-[10px] font-medium opacity-80">My Cart</span>
                  <span className="block text-xs font-extrabold">{formatPrice(subtotal)}</span>
                </div>
              </button>
            </div>
          </div>

          {/* Mobile Integrated Search Bar */}
          <form onSubmit={handleSearch} className="mt-2.5 flex md:hidden">
            <div className="flex h-10 w-full overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xs">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={mp.searchPlaceholder || 'Search products, brands...'}
                className="flex-1 bg-transparent px-3.5 text-xs text-slate-900 outline-none"
              />
              <button
                type="submit"
                style={{ backgroundColor: isBrandHeader ? '#0F172A' : mp.primaryColor }}
                className="flex items-center justify-center px-4 text-white"
                aria-label="Search"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>

        {/* Desktop Secondary Category & Deals Strip */}
        <div className="hidden border-t border-black/5 bg-white text-slate-800 lg:block">
          <div className={`mx-auto flex h-11 ${containerClass} items-center justify-between gap-4 px-4 sm:px-6 lg:px-8`}>
            <div className="flex items-center gap-5">
              {/* All Categories Flyout */}
              {mp.showAllCategoriesMenu !== false && (
                <div
                  className="relative"
                  onMouseEnter={() => setCatMenuOpen(true)}
                  onMouseLeave={() => setCatMenuOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => setCatMenuOpen((prev) => !prev)}
                    style={{ backgroundColor: mp.primaryColor }}
                    className="flex h-8 items-center gap-2 rounded-lg px-3.5 text-xs font-bold text-white transition hover:opacity-95"
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span>All Categories</span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>

                  {catMenuOpen && (
                    <div className="absolute left-0 top-full z-50 pt-1.5">
                      <div className="w-64 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl">
                        {catList.map((cat) => (
                          <Link
                            key={cat._id || cat.slug}
                            to={`/category/${cat.slug}`}
                            onClick={() => setCatMenuOpen(false)}
                            className="flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-rose-brand"
                          >
                            <span>{cat.name}</span>
                            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <nav className="flex items-center gap-5 text-xs font-semibold">
                {headerMenuItems.length > 0 ? (
                  headerMenuItems.map((item) => (
                    <NavLink
                      key={item.id}
                      to={item.url}
                      end={item.url === '/'}
                      target={item.openInNewTab ? '_blank' : undefined}
                      className={({ isActive }) =>
                        `inline-flex items-center gap-1 ${
                          isActive ? 'font-bold text-rose-brand' : 'text-slate-700 hover:text-rose-brand'
                        }`
                      }
                    >
                      <span>{item.label}</span>
                      {item.badge && (
                        <span className="rounded bg-rose-brand px-1.5 py-0.5 text-[9px] font-bold text-white">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  ))
                ) : (
                  <>
                    <NavLink
                      to="/"
                      end
                      className={({ isActive }) =>
                        isActive ? 'font-bold text-rose-brand' : 'text-slate-700 hover:text-rose-brand'
                      }
                    >
                      Home
                    </NavLink>
                    <NavLink
                      to="/shop"
                      className={({ isActive }) =>
                        isActive ? 'font-bold text-rose-brand' : 'text-slate-700 hover:text-rose-brand'
                      }
                    >
                      All Products
                    </NavLink>
                    <NavLink
                      to="/campaigns"
                      className={({ isActive }) =>
                        `inline-flex items-center gap-1 ${
                          isActive ? 'font-bold text-rose-brand' : 'text-slate-700 hover:text-rose-brand'
                        }`
                      }
                    >
                      <Tag className="h-3.5 w-3.5 text-rose-brand" />
                      <span>Campaigns &amp; Deals</span>
                    </NavLink>
                  </>
                )}
                {catList.slice(0, 3).map((cat) => (
                  <NavLink
                    key={cat._id || cat.slug}
                    to={`/category/${cat.slug}`}
                    className={({ isActive }) =>
                      isActive ? 'font-bold text-rose-brand' : 'text-slate-600 hover:text-rose-brand'
                    }
                  >
                    {cat.name}
                  </NavLink>
                ))}
              </nav>
            </div>

            {mp.navRightBadgeText && (
              <span
                style={{ backgroundColor: mp.tintColor, color: mp.primaryColor }}
                className="rounded-full px-3 py-1 text-[11px] font-bold"
              >
                {mp.navRightBadgeText}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="animate-backdrop-in fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="animate-drawer-left relative flex h-full w-76 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div
              style={{ backgroundColor: mp.primaryColor }}
              className="flex items-center justify-between px-5 py-4 text-white"
            >
              <div>
                <p className="text-base font-extrabold">{storeName || 'ShopBD Mart'}</p>
                <p className="text-[11px] opacity-85">Browse Categories &amp; Deals</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="space-y-1">
                <p className="px-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Quick Navigation
                </p>
                {[
                  { to: '/', label: 'Marketplace Home' },
                  { to: '/shop', label: 'All Products' },
                  { to: '/campaigns', label: 'Flash Deals & Campaigns' },
                  { to: '/wishlist', label: 'Saved Wishlist' },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              <div className="space-y-1 border-t border-slate-100 pt-3">
                <p className="px-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Departments
                </p>
                {catList.map((cat) => (
                  <Link
                    key={cat._id || cat.slug}
                    to={`/category/${cat.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <span>{cat.name}</span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 p-4">
              {isAuthenticated ? (
                <div className="space-y-2">
                  {isBackofficeUser(user) && (
                    <Link
                      to={firstAllowedAdminRoute(user)}
                      onClick={() => setMobileMenuOpen(false)}
                      className="block w-full rounded-xl bg-indigo-50 py-2 text-center text-xs font-bold text-indigo-700"
                    >
                      Open Admin Suite
                    </Link>
                  )}
                  <Link
                    to="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-800"
                  >
                    <User className="h-4 w-4" /> {user?.name}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white"
                  >
                    <LogOut className="h-4 w-4" /> Sign Out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl border border-slate-200 py-2.5 text-center text-xs font-bold text-slate-800"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    style={{ backgroundColor: mp.primaryColor }}
                    className="rounded-xl py-2.5 text-center text-xs font-bold text-white"
                  >
                    Register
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
