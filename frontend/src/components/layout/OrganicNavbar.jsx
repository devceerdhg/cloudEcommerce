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
  User,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { categoryApi } from '../../api/category.api';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_ORGANIC_CONFIG } from '../../utils/siteThemeDefaults';
import { firstAllowedAdminRoute, isBackofficeUser } from '../../utils/permissions';

export function OrganicNavbar() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const logout = useAuthStore((s) => s.logout);
  const itemCount = useCartStore((s) => s.itemCount);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const org = useAdminMockStore((s) => s.siteThemeConfig?.organic) || DEFAULT_ORGANIC_CONFIG;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const { data: catData } = useQuery({
    queryKey: ['organic-nav-categories'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const categories = (Array.isArray(catData?.categories)
    ? catData.categories
    : Array.isArray(catData)
    ? catData
    : []
  ).slice(0, 7);

  const primary = org.primaryColor || '#1B4332';
  const accent = org.accentColor || '#D97706';
  const tint = org.tintColor || '#EEF5F0';
  const line = org.lineColor || '#E2E6DE';
  const ink = org.inkColor || '#1B2A22';
  const muted = org.mutedColor || '#56675D';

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
      {/* Top Purity & Hotline Strip */}
      <div style={{ backgroundColor: primary }} className="px-4 py-2 text-white">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 text-[11px] font-medium">
          <div className="flex items-center gap-2">
            <Leaf className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
            <span className="tracking-wide">
              {org.announcementText || DEFAULT_ORGANIC_CONFIG.announcementText}
            </span>
          </div>
          {org.hotlineText && (
            <a
              href={`tel:${org.hotlineText.replace(/\s+/g, '')}`}
              className="hidden items-center gap-1.5 font-semibold text-white/95 hover:text-white sm:inline-flex"
            >
              <Phone className="h-3.5 w-3.5" style={{ color: accent }} />
              <span>{org.hotlineText}</span>
            </a>
          )}
        </div>
      </div>

      {/* Main Sticky Header */}
      <header
        style={{ borderColor: line }}
        className="sticky top-0 z-40 border-b bg-white/98 backdrop-blur-md shadow-[0_2px_12px_-6px_rgba(27,67,50,0.12)]"
      >
        <div className="mx-auto flex h-[68px] max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Mobile Menu + Brand */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border md:hidden"
              style={{ borderColor: line, color: ink }}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link to="/" className="flex items-center gap-2.5">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName || 'Organic Store'}
                  className="h-9 max-w-[160px] object-contain sm:h-10"
                />
              ) : (
                <>
                  <span
                    style={{ backgroundColor: primary }}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm"
                  >
                    <Leaf className="h-5 w-5" style={{ color: '#FDE68A' }} />
                  </span>
                  <div className="flex flex-col leading-tight">
                    <span
                      style={{ color: primary }}
                      className="font-serif text-lg font-bold tracking-tight sm:text-xl"
                    >
                      {storeName || 'Pure Harvest'}
                    </span>
                    <span
                      style={{ color: muted }}
                      className="hidden text-[10px] font-semibold uppercase tracking-[0.14em] sm:block"
                    >
                      100% Organic &amp; Pure
                    </span>
                  </div>
                </>
              )}
            </Link>
          </div>

          {/* Center: Prominent Pill Search Bar */}
          <form
            onSubmit={handleSearch}
            className="hidden max-w-xl flex-1 items-center md:flex"
          >
            <div
              style={{ borderColor: line, backgroundColor: '#FAF8F3' }}
              className="flex w-full items-center overflow-hidden rounded-full border pl-4 pr-1 transition focus-within:border-[#1B4332] focus-within:bg-white"
            >
              <Search className="h-4 w-4 shrink-0" style={{ color: muted }} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={org.searchPlaceholder || DEFAULT_ORGANIC_CONFIG.searchPlaceholder}
                style={{ color: ink }}
                className="h-10 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-slate-400"
              />
              <button
                type="submit"
                style={{ backgroundColor: accent }}
                className="h-8 rounded-full px-5 text-xs font-bold text-white transition hover:opacity-90"
              >
                Search
              </button>
            </div>
          </form>

          {/* Right: Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              to="/wishlist"
              className="relative hidden h-10 w-10 items-center justify-center rounded-full transition hover:bg-black/5 sm:flex"
              style={{ color: ink }}
              aria-label="Wishlist"
            >
              <Heart className="h-[19px] w-[19px]" />
              {wishlistCount > 0 && (
                <span
                  style={{ backgroundColor: accent }}
                  className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold text-white"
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
                    style={{ backgroundColor: tint, color: primary }}
                    className="hidden rounded-full px-3 py-1.5 text-xs font-bold transition hover:opacity-85 lg:inline-flex"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  to="/account"
                  className="hidden h-10 w-10 items-center justify-center rounded-full transition hover:bg-black/5 sm:flex"
                  style={{ color: ink }}
                  aria-label="Account"
                >
                  <User className="h-[19px] w-[19px]" />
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
                className="hidden items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition hover:bg-black/5 sm:inline-flex"
                style={{ borderColor: line, color: ink }}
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
              aria-label="Cart"
            >
              <ShoppingBasket className="h-4 w-4" />
              <span className="hidden sm:inline">Basket</span>
              <span
                style={{ backgroundColor: accent }}
                className="flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold text-white"
              >
                {itemCount}
              </span>
            </button>
          </div>
        </div>

        {/* Desktop Secondary Category Strip */}
        <div style={{ backgroundColor: tint, borderColor: line }} className="hidden border-t md:block">
          <nav className="mx-auto flex max-w-[1400px] items-center gap-6 overflow-x-auto px-4 py-2.5 sm:px-6 lg:px-8">
            <NavLink
              to="/shop"
              className="shrink-0 text-xs font-bold transition hover:opacity-75"
              style={({ isActive }) => ({ color: isActive ? accent : primary })}
            >
              All Products
            </NavLink>
            {categories.map((cat) => (
              <NavLink
                key={cat._id}
                to={`/category/${cat.slug}`}
                className="shrink-0 text-xs font-semibold transition hover:opacity-75"
                style={({ isActive }) => ({ color: isActive ? accent : ink })}
              >
                {cat.name}
              </NavLink>
            ))}
            <NavLink
              to="/campaigns"
              className="ml-auto shrink-0 rounded-full px-3 py-0.5 text-[11px] font-bold text-white transition hover:opacity-90"
              style={{ backgroundColor: accent }}
            >
              Combo Offers
            </NavLink>
          </nav>
        </div>

        {/* Mobile Search & Menu Drawer */}
        {mobileMenuOpen && (
          <div style={{ borderColor: line }} className="border-t bg-white px-4 py-4 md:hidden">
            <form onSubmit={handleSearch} className="mb-4 flex items-center gap-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pure foods..."
                style={{ borderColor: line }}
                className="h-10 flex-1 rounded-full border px-4 text-sm outline-none"
              />
              <button
                type="submit"
                style={{ backgroundColor: primary }}
                className="h-10 rounded-full px-4 text-xs font-bold text-white"
              >
                Go
              </button>
            </form>
            <nav className="flex flex-col space-y-2.5">
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="text-sm font-semibold" style={{ color: ink }}>Home</Link>
              <Link to="/shop" onClick={() => setMobileMenuOpen(false)} className="text-sm font-semibold" style={{ color: ink }}>All Products</Link>
              <Link to="/campaigns" onClick={() => setMobileMenuOpen(false)} className="text-sm font-semibold" style={{ color: accent }}>Combo Offers</Link>
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-sm text-slate-600"
                >
                  {cat.name}
                </Link>
              ))}
              <Link to="/wishlist" onClick={() => setMobileMenuOpen(false)} className="pt-2 text-sm font-semibold" style={{ color: ink }}>
                Wishlist ({wishlistCount})
              </Link>
              <Link
                to={isAuthenticated ? '/account' : '/login'}
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-semibold"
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
