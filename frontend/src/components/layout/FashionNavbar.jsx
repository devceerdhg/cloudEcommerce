import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Heart, LogOut, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_FASHION_CONFIG } from '../../utils/siteThemeDefaults';
import { firstAllowedAdminRoute, isBackofficeUser } from '../../utils/permissions';

export function FashionNavbar() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const logout = useAuthStore((s) => s.logout);
  const itemCount = useCartStore((s) => s.itemCount);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const announcementText = useAdminMockStore((s) => s.storefrontCms.announcementText);
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const fsh = useAdminMockStore((s) => s.siteThemeConfig?.fashion) || DEFAULT_FASHION_CONFIG;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const canvas = fsh.canvasColor || '#FAF8F5';
  const ink = fsh.inkColor || '#141414';
  const accent = fsh.accentColor || '#9C7A54';
  const line = fsh.lineColor || '#E5E0D8';
  const muted = fsh.mutedColor || '#66635E';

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

  const navLinkStyle = ({ isActive }) => ({
    color: isActive ? ink : muted,
    borderBottomColor: isActive ? accent : 'transparent',
  });

  const navLinkCls =
    'border-b-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.2em] transition hover:opacity-80 whitespace-nowrap';

  return (
    <>
      {/* Minimal Monochrome Announcement Strip */}
      <div
        style={{ backgroundColor: ink, color: canvas }}
        className="px-4 py-2 text-center text-[10px] font-semibold uppercase tracking-[0.24em]"
      >
        {announcementText || 'COMPLIMENTARY DELIVERY · CASH ON DELIVERY NATIONWIDE'}
      </div>

      {/* Editorial Atelier Header */}
      <header
        style={{
          backgroundColor: canvas,
          borderColor: line,
          color: ink,
        }}
        className="sticky top-0 z-40 border-b backdrop-blur-md"
      >
        <div className="mx-auto grid h-[68px] max-w-[1400px] grid-cols-12 items-center gap-2 px-4 sm:px-6 lg:px-10">
          {/* Left: Desktop Nav / Mobile Menu Toggle */}
          <div className="col-span-3 flex items-center md:col-span-4">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center md:hidden"
              style={{ color: ink }}
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <nav className="hidden items-center gap-6 md:flex">
              <NavLink to="/shop" className={navLinkCls} style={navLinkStyle}>
                Shop
              </NavLink>
              <NavLink to="/shop?sort=newest" className={navLinkCls} style={navLinkStyle}>
                New In
              </NavLink>
              <NavLink to="/campaigns" className={navLinkCls} style={navLinkStyle}>
                Edit
              </NavLink>
              <NavLink to="/updates" className={navLinkCls} style={navLinkStyle}>
                Journal
              </NavLink>
            </nav>
          </div>

          {/* Center: Editorial Brand Wordmark */}
          <div className="col-span-6 flex min-w-0 items-center justify-center md:col-span-4">
            <Link to="/" className="flex max-w-full items-center gap-2.5 text-center">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName || 'Atelier'}
                  className="h-9 max-w-[140px] object-contain"
                />
              ) : (
                <span
                  style={{ color: ink }}
                  className="max-w-full truncate font-serif text-base font-medium uppercase tracking-[0.14em] sm:text-2xl sm:tracking-[0.22em]"
                >
                  {storeName || 'ATELIER'}
                </span>
              )}
            </Link>
          </div>

          {/* Right: Minimal Utility Actions */}
          <div className="col-span-3 flex items-center justify-end gap-1 sm:gap-2.5 md:col-span-4">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center transition hover:opacity-70"
              style={{ color: ink }}
              aria-label="Search"
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={1.6} />
            </button>

            <Link
              to="/wishlist"
              className="relative hidden h-9 w-9 items-center justify-center transition hover:opacity-70 sm:flex"
              style={{ color: ink }}
              aria-label="Wishlist"
            >
              <Heart className="h-[18px] w-[18px]" strokeWidth={1.6} />
              {wishlistCount > 0 && (
                <span
                  style={{ backgroundColor: accent }}
                  className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center px-1 text-[9px] font-bold text-white"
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
                    style={{ borderColor: line, color: ink }}
                    className="hidden border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] transition hover:opacity-75 lg:inline-flex"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  to="/account"
                  className="hidden h-9 w-9 items-center justify-center transition hover:opacity-70 sm:flex"
                  style={{ color: ink }}
                  aria-label="Account"
                >
                  <User className="h-[18px] w-[18px]" strokeWidth={1.6} />
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="hidden h-9 w-9 items-center justify-center transition hover:opacity-70 lg:flex"
                  style={{ color: muted }}
                  aria-label="Logout"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="hidden h-9 w-9 items-center justify-center transition hover:opacity-70 sm:flex"
                style={{ color: ink }}
                aria-label="Sign In"
              >
                <User className="h-[18px] w-[18px]" strokeWidth={1.6} />
              </Link>
            )}

            <button
              type="button"
              onClick={openDrawer}
              className="relative flex h-9 items-center gap-1.5 px-1.5 transition hover:opacity-75"
              style={{ color: ink }}
              aria-label="Shopping Bag"
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.6} />
              <span
                style={{ backgroundColor: itemCount > 0 ? ink : 'transparent', color: itemCount > 0 ? '#ffffff' : ink }}
                className={`flex h-5 min-w-[20px] items-center justify-center px-1 text-[10px] font-semibold ${
                  itemCount > 0 ? '' : 'border'
                }`}
              >
                {itemCount}
              </span>
            </button>
          </div>
        </div>

        {/* Inline Editorial Search Drawer */}
        {searchOpen && (
          <div style={{ borderColor: line, backgroundColor: canvas }} className="border-t px-4 py-4">
            <form onSubmit={handleSearch} className="mx-auto flex max-w-2xl items-center gap-3">
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search silhouettes, fabrics, collections..."
                style={{ borderColor: line, color: ink }}
                className="h-11 flex-1 border-b bg-transparent px-1 text-sm outline-none placeholder:opacity-50"
              />
              <button
                type="submit"
                style={{ backgroundColor: ink, color: '#ffffff' }}
                className="h-10 px-6 text-[11px] font-semibold uppercase tracking-[0.18em] transition hover:opacity-90"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-2"
                style={{ color: muted }}
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}

        {/* Mobile Editorial Navigation Drawer */}
        {mobileMenuOpen && (
          <div
            style={{ borderColor: line, backgroundColor: canvas }}
            className="border-t px-6 py-6 md:hidden"
          >
            <nav className="flex flex-col space-y-4">
              {[
                { to: '/', label: 'Home' },
                { to: '/shop', label: 'Shop All' },
                { to: '/shop?sort=newest', label: 'New Arrivals' },
                { to: '/campaigns', label: 'Seasonal Edit' },
                { to: '/updates', label: 'Journal' },
                { to: '/wishlist', label: `Wishlist (${wishlistCount})` },
                { to: isAuthenticated ? '/account' : '/login', label: isAuthenticated ? 'My Account' : 'Sign In' },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  style={{ borderColor: line, color: ink }}
                  className="border-b pb-3 text-xs font-semibold uppercase tracking-[0.22em]"
                >
                  {item.label}
                </Link>
              ))}
              {isAuthenticated && isBackofficeUser(user) && (
                <Link
                  to={firstAllowedAdminRoute(user)}
                  onClick={() => setMobileMenuOpen(false)}
                  style={{ color: accent }}
                  className="pt-1 text-xs font-bold uppercase tracking-[0.2em]"
                >
                  Admin Dashboard
                </Link>
              )}
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={handleLogout}
                  style={{ color: muted }}
                  className="pt-1 text-left text-xs font-semibold uppercase tracking-[0.2em]"
                >
                  Sign Out
                </button>
              )}
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
