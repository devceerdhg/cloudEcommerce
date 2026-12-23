import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Heart,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
  Sprout,
  User,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_MINT_CONFIG } from '../../utils/siteThemeDefaults';
import { firstAllowedAdminRoute, isBackofficeUser } from '../../utils/permissions';

export function MintNavbar() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const logout = useAuthStore((s) => s.logout);
  const itemCount = useCartStore((s) => s.itemCount);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const mnt = useAdminMockStore((s) => s.siteThemeConfig?.mint) || DEFAULT_MINT_CONFIG;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const canvas = mnt.canvasColor || '#F1F7F4';
  const tint = mnt.tintColor || '#DCEEE6';
  const primary = mnt.primaryColor || '#1C5B47';
  const accent = mnt.accentColor || '#2B9D77';
  const line = mnt.lineColor || '#CBE0D5';
  const ink = mnt.inkColor || '#132A22';
  const muted = mnt.mutedColor || '#4A685D';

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

  const pillCls = ({ isActive }) =>
    `rounded-full px-4 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
      isActive ? 'text-white shadow-2xs' : 'hover:bg-black/5'
    }`;

  return (
    <>
      {/* Soft Sage-Mint Announcement Bar */}
      <div
        style={{ backgroundColor: tint, borderColor: line, color: primary }}
        className="border-b px-4 py-2 text-center text-[11px] font-semibold tracking-wide"
      >
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3 w-3" style={{ color: accent }} />
          <span>{mnt.announcementText || DEFAULT_MINT_CONFIG.announcementText}</span>
        </span>
      </div>

      {/* Airy Mint Glass Header */}
      <header
        style={{ backgroundColor: `${canvas}EB`, borderColor: line }}
        className="sticky top-0 z-40 border-b backdrop-blur-lg"
      >
        <div className="mx-auto flex h-[70px] max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand + Mobile Menu */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border bg-white md:hidden"
              style={{ borderColor: line, color: ink }}
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link to="/" className="flex items-center gap-2.5">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName || 'Botanica'}
                  className="h-9 max-w-[160px] object-contain sm:h-10"
                />
              ) : (
                <>
                  <span
                    style={{ backgroundColor: tint, borderColor: line, color: primary }}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl border"
                  >
                    <Sprout className="h-5 w-5" style={{ color: accent }} />
                  </span>
                  <span
                    style={{ color: ink }}
                    className="font-serif text-xl font-semibold tracking-tight sm:text-2xl"
                  >
                    {storeName || 'Botanica'}
                  </span>
                </>
              )}
            </Link>
          </div>

          {/* Center: Floating White Pill Navigation */}
          <nav
            style={{ borderColor: line }}
            className="hidden items-center gap-1 rounded-full border bg-white/90 p-1 shadow-[0_6px_20px_-10px_rgba(28,91,71,0.16)] md:flex"
          >
            {[
              { to: '/', label: 'Home' },
              { to: '/shop', label: 'Shop' },
              { to: '/shop?sort=newest', label: 'New In' },
              { to: '/campaigns', label: 'Offers' },
              { to: '/updates', label: 'Journal' },
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={pillCls}
                style={({ isActive }) =>
                  isActive
                    ? { backgroundColor: primary, color: '#ffffff' }
                    : { color: muted }
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right: Crisp Rounded Icon Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              style={{ borderColor: line, color: ink }}
              className="flex h-10 w-10 items-center justify-center rounded-full border bg-white transition hover:bg-black/5"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>

            <Link
              to="/wishlist"
              style={{ borderColor: line, color: ink }}
              className="relative hidden h-10 w-10 items-center justify-center rounded-full border bg-white transition hover:bg-black/5 sm:flex"
              aria-label="Wishlist"
            >
              <Heart className="h-4 w-4" />
              {wishlistCount > 0 && (
                <span
                  style={{ backgroundColor: accent }}
                  className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold text-white"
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
                  style={{ borderColor: line, color: ink }}
                  className="hidden h-10 w-10 items-center justify-center rounded-full border bg-white transition hover:bg-black/5 sm:flex"
                  aria-label="Account"
                >
                  <User className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  style={{ color: muted }}
                  className="hidden h-10 w-10 items-center justify-center rounded-full transition hover:bg-black/5 lg:flex"
                  aria-label="Logout"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <Link
                to="/login"
                style={{ borderColor: line, color: ink }}
                className="hidden h-10 items-center gap-1.5 rounded-full border bg-white px-4 text-xs font-semibold transition hover:bg-black/5 sm:inline-flex"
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
              aria-label="Bag"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Bag</span>
              <span
                style={{ backgroundColor: accent }}
                className="flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold text-white"
              >
                {itemCount}
              </span>
            </button>
          </div>
        </div>

        {/* Inline Rounded Search Bar */}
        {searchOpen && (
          <div style={{ borderColor: line, backgroundColor: canvas }} className="border-t px-4 py-3">
            <form onSubmit={handleSearch} className="mx-auto flex max-w-2xl items-center gap-2">
              <div
                style={{ borderColor: line }}
                className="flex flex-1 items-center rounded-full border bg-white px-4 shadow-2xs"
              >
                <Search className="h-4 w-4 shrink-0" style={{ color: muted }} />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, categories, essentials..."
                  style={{ color: ink }}
                  className="h-10 flex-1 bg-transparent px-3 text-sm outline-none"
                />
              </div>
              <button
                type="submit"
                style={{ backgroundColor: primary }}
                className="h-10 rounded-full px-5 text-xs font-bold text-white"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-full p-2 hover:bg-black/5"
                style={{ color: muted }}
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div style={{ borderColor: line }} className="border-t bg-white px-5 py-5 md:hidden">
            <nav className="flex flex-col space-y-2">
              {[
                { to: '/', label: 'Home' },
                { to: '/shop', label: 'Shop Catalog' },
                { to: '/shop?sort=newest', label: 'New Arrivals' },
                { to: '/campaigns', label: 'Bundle Offers' },
                { to: '/updates', label: 'Journal' },
                { to: '/wishlist', label: `Wishlist (${wishlistCount})` },
                { to: isAuthenticated ? '/account' : '/login', label: isAuthenticated ? 'My Account' : 'Sign In' },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  style={{ color: ink }}
                  className="rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-black/5"
                >
                  {item.label}
                </Link>
              ))}
              {isAuthenticated && isBackofficeUser(user) && (
                <Link
                  to={firstAllowedAdminRoute(user)}
                  onClick={() => setMobileMenuOpen(false)}
                  style={{ backgroundColor: tint, color: primary }}
                  className="mt-1 rounded-xl px-3 py-2.5 text-sm font-bold"
                >
                  Admin Panel
                </Link>
              )}
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
