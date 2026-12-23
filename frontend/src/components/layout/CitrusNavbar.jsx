import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Heart,
  Leaf,
  LogOut,
  Menu,
  Phone,
  Search,
  ShoppingBasket,
  Sun,
  User,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { categoryApi } from '../../api/category.api';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_CITRUS_CONFIG } from '../../utils/siteThemeDefaults';
import { firstAllowedAdminRoute, isBackofficeUser } from '../../utils/permissions';

export function CitrusNavbar() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const logout = useAuthStore((s) => s.logout);
  const itemCount = useCartStore((s) => s.itemCount);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const ctr = useAdminMockStore((s) => s.siteThemeConfig?.citrus) || DEFAULT_CITRUS_CONFIG;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const { data: catData } = useQuery({
    queryKey: ['citrus-nav-categories'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const categories = (Array.isArray(catData?.categories)
    ? catData.categories
    : Array.isArray(catData)
    ? catData
    : []
  ).slice(0, 7);

  const primary = ctr.primaryColor || '#5F9C3F';
  const secondary = ctr.secondaryColor || '#7BB662';
  const accent = ctr.accentColor || '#F5BD1E';
  const sun = ctr.sunColor || '#FFE134';
  const tint = ctr.tintColor || '#EFF5E8';
  const line = ctr.lineColor || '#D6E4C9';
  const ink = ctr.inkColor || '#1F3314';
  const muted = ctr.mutedColor || '#4E6542';
  const showAnnouncementBar = ctr.showAnnouncementBar !== false;
  const showHotline = ctr.showHotline !== false;
  const showCategoryStrip = ctr.showCategoryStrip !== false;
  const showBrandTextWithLogo = ctr.showBrandTextWithLogo !== false;
  const brandSubtitle = ctr.brandSubtitle ?? 'Fresh Organic Market';
  const headerCtaLabel = ctr.headerCtaLabel ?? 'Honey Deals';
  const headerCtaUrl = ctr.headerCtaUrl || '/campaigns';
  const logoMaxHeight = Number(ctr.logoMaxHeight) || 36;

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
    setMobileMenuOpen(false);
  };

  return (
    <>
      {/* Top Leaf-Green & Citrus Announcement Strip */}
      {showAnnouncementBar && (
        <div
          style={{ background: `linear-gradient(90deg, ${primary} 0%, ${secondary} 100%)` }}
          className="px-4 py-2 text-white"
        >
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
            <div className="flex items-center gap-2">
              <Sun className="h-3.5 w-3.5 shrink-0" style={{ color: sun }} />
              <span className="tracking-wide">
                {ctr.announcementText || DEFAULT_CITRUS_CONFIG.announcementText}
              </span>
            </div>
            {showHotline && ctr.hotlineText && (
              <a
                href={`tel:${ctr.hotlineText.replace(/\s+/g, '')}`}
                className="hidden items-center gap-1.5 font-bold text-white sm:inline-flex"
              >
                <Phone className="h-3.5 w-3.5" style={{ color: sun }} />
                <span>{ctr.hotlineText}</span>
              </a>
            )}
          </div>
        </div>
      )}

      {/* Main Crisp White Sticky Header */}
      <header
        style={{ borderColor: line }}
        className="sticky top-0 z-40 border-b bg-white/98 backdrop-blur-md shadow-[0_3px_14px_-8px_rgba(95,156,63,0.22)]"
      >
        <div className="mx-auto flex h-[70px] max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Mobile Menu + Brand */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border md:hidden"
              style={{ borderColor: line, color: ink }}
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link to="/" className="flex items-center gap-2.5">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName || 'Citrus Meadow'}
                  style={{ maxHeight: `${logoMaxHeight}px` }}
                  className="w-auto max-w-[180px] object-contain"
                />
              ) : (
                <>
                  <span
                    style={{ background: `linear-gradient(135deg, ${primary}, ${secondary})` }}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm"
                  >
                    <Leaf className="h-5 w-5" style={{ color: sun }} />
                  </span>
                  <div className="flex flex-col leading-tight">
                    <span
                      style={{ color: primary }}
                      className="font-serif text-lg font-bold tracking-tight sm:text-xl"
                    >
                      {storeName || 'Citrus Meadow'}
                    </span>
                    {brandSubtitle && (
                      <span
                        style={{ color: muted }}
                        className="hidden text-[10px] font-bold uppercase tracking-[0.14em] sm:block"
                      >
                        {brandSubtitle}
                      </span>
                    )}
                  </div>
                </>
              )}
            </Link>
          </div>

          {/* Center: Bright Honey-Button Pill Search */}
          <form onSubmit={handleSearch} className="hidden max-w-xl flex-1 items-center md:flex">
            <div
              style={{ borderColor: secondary, backgroundColor: '#FAFBF2' }}
              className="flex w-full items-center overflow-hidden rounded-full border-2 pl-4 pr-1 transition focus-within:bg-white"
            >
              <Search className="h-4 w-4 shrink-0" style={{ color: primary }} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={ctr.searchPlaceholder || DEFAULT_CITRUS_CONFIG.searchPlaceholder}
                style={{ color: ink }}
                className="h-10 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-slate-400"
              />
              <button
                type="submit"
                style={{ backgroundColor: accent, color: ink }}
                className="h-8 rounded-full px-5 text-xs font-extrabold transition hover:brightness-95"
              >
                Search
              </button>
            </div>
          </form>

          {/* Right: Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              to="/wishlist"
              className="relative hidden h-10 w-10 items-center justify-center rounded-full border bg-white transition hover:bg-black/5 sm:flex"
              style={{ borderColor: line, color: ink }}
              aria-label="Wishlist"
            >
              <Heart className="h-4 w-4" />
              {wishlistCount > 0 && (
                <span
                  style={{ backgroundColor: accent, color: ink }}
                  className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-extrabold"
                >
                  {wishlistCount}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <>
                {isBackofficeUser(user) && (
                  <Link
                    to={firstAllowedAdminRoute(user)}
                    style={{ backgroundColor: tint, color: primary, borderColor: line }}
                    className="hidden rounded-full border px-3 py-1.5 text-xs font-bold transition hover:opacity-85 lg:inline-flex"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  to="/account"
                  className="hidden h-10 w-10 items-center justify-center rounded-full border bg-white transition hover:bg-black/5 sm:flex"
                  style={{ borderColor: line, color: ink }}
                  aria-label="Account"
                >
                  <User className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="hidden h-10 w-10 items-center justify-center rounded-full transition hover:bg-black/5 lg:flex"
                  style={{ color: muted }}
                  aria-label="Logout"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <Link
                to="/login"
                style={{ borderColor: line, color: ink }}
                className="hidden h-10 items-center gap-1.5 rounded-full border bg-white px-4 text-xs font-bold transition hover:bg-black/5 sm:inline-flex"
              >
                <User className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </Link>
            )}

            <button
              type="button"
              onClick={openDrawer}
              style={{ backgroundColor: primary }}
              className="inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-bold text-white shadow-sm transition hover:opacity-90"
              aria-label="Basket"
            >
              <ShoppingBasket className="h-4 w-4" />
              <span className="hidden sm:inline">Basket</span>
              <span
                style={{ backgroundColor: sun, color: ink }}
                className="flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold"
              >
                {itemCount}
              </span>
            </button>
          </div>
        </div>

        {/* Desktop Live Category Strip */}
        {showCategoryStrip && (
          <div style={{ backgroundColor: tint, borderColor: line }} className="hidden border-t md:block">
            <nav className="mx-auto flex max-w-[1400px] items-center gap-6 overflow-x-auto px-4 py-2.5 sm:px-6 lg:px-8">
              <NavLink
                to="/shop"
                className="shrink-0 text-xs font-extrabold transition hover:opacity-75"
                style={({ isActive }) => ({ color: isActive ? primary : ink })}
              >
                {ctr.archiveTitle || 'All Fresh Items'}
              </NavLink>
              {categories.map((cat) => (
                <NavLink
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  className="shrink-0 text-xs font-semibold transition hover:opacity-75"
                  style={({ isActive }) => ({ color: isActive ? primary : muted })}
                >
                  {cat.name}
                </NavLink>
              ))}
              {headerCtaLabel && (
                <NavLink
                  to={headerCtaUrl}
                  style={{ backgroundColor: accent, color: ink }}
                  className="ml-auto shrink-0 rounded-full px-3.5 py-0.5 text-[11px] font-extrabold transition hover:brightness-95"
                >
                  {headerCtaLabel}
                </NavLink>
              )}
            </nav>
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div style={{ borderColor: line }} className="border-t bg-white px-4 py-4 md:hidden">
            <form onSubmit={handleSearch} className="mb-4 flex items-center gap-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search organic products..."
                style={{ borderColor: secondary }}
                className="h-10 flex-1 rounded-full border-2 px-4 text-sm outline-none"
              />
              <button
                type="submit"
                style={{ backgroundColor: accent, color: ink }}
                className="h-10 rounded-full px-4 text-xs font-extrabold"
              >
                Go
              </button>
            </form>
            <nav className="flex flex-col space-y-2">
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-1.5 text-sm font-bold" style={{ color: ink }}>Home</Link>
              <Link to="/shop" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-1.5 text-sm font-bold" style={{ color: ink }}>All Products</Link>
              <Link to="/campaigns" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-2 py-1.5 text-sm font-extrabold" style={{ color: primary }}>Honey Deals</Link>
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-2 py-1 text-sm"
                  style={{ color: muted }}
                >
                  {cat.name}
                </Link>
              ))}
              <Link
                to={isAuthenticated ? '/account' : '/login'}
                onClick={() => setMobileMenuOpen(false)}
                className="mt-1 rounded-lg px-2 py-1.5 text-sm font-bold"
                style={{ color: primary }}
              >
                {isAuthenticated ? 'My Account' : 'Sign In'}
              </Link>
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
