import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingBag, Heart, User, LogOut, Search, Menu, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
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
  const announcementText = useAdminMockStore((s) => s.storefrontCms.announcementText);
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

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
    `text-xs font-semibold uppercase tracking-[0.14em] transition ${
      isActive ? 'text-rose-brand' : 'text-ink-muted hover:text-ink'
    }`;

  return (
    <>
      {/* Editorial Announcement Strip */}
      <div className="bg-gradient-to-r from-ink via-[#3A1E27] to-ink px-4 py-2 text-center text-[11px] font-medium tracking-wider text-canvas">
        {announcementText}
      </div>

      <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand Logo */}
          <div className="flex items-center">
            <Link to="/" className="group flex items-center gap-2.5">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName || 'Store Logo'}
                  className="h-9 max-w-[140px] rounded-xl object-contain"
                />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-canvas shadow-sm transition group-hover:bg-rose-brand">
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
              )}
              <span className="font-serif text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                {storeName || 'Nakful House'}
              </span>
            </Link>
          </div>

          {/* Center: Desktop Nav */}
          <nav className="hidden items-center gap-7 md:flex">
            <NavLink to="/" className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/shop" className={navLinkClass}>
              Shop All
            </NavLink>
            <NavLink to="/category/electronics" className={navLinkClass}>
              Electronics
            </NavLink>
            <NavLink to="/category/fashion" className={navLinkClass}>
              Fashion
            </NavLink>
            <NavLink to="/category/accessories" className={navLinkClass}>
              Accessories
            </NavLink>
            <NavLink to="/campaigns" className={navLinkClass}>
              Campaigns
            </NavLink>
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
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
                <span>Sign In</span>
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
              <span>Bag</span>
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
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-rose-tint md:hidden"
            >
              <Menu strokeWidth={1.5} className="h-5 w-5" />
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
                  placeholder="Search headphones, watches, hoodies..."
                  className="w-full rounded-full border border-line bg-canvas py-2.5 pl-10 pr-4 text-sm text-ink outline-none transition focus:border-rose-brand"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-ink px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand"
              >
                Search
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Slide-Over Menu (Right Side) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex justify-end md:hidden">
          <div
            className="animate-backdrop-in fixed inset-0 bg-ink/45 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="animate-drawer-right relative ml-auto flex h-full w-72 max-w-[85vw] flex-col bg-canvas p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <span className="font-serif text-xl font-semibold text-ink">
                Maison <span className="italic text-rose-brand">Rose</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-rose-tint"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 flex flex-1 flex-col gap-1">
              {[
                { to: '/', label: 'Home' },
                { to: '/shop', label: 'Shop All' },
                { to: '/category/electronics', label: 'Electronics' },
                { to: '/category/fashion', label: 'Fashion' },
                { to: '/category/accessories', label: 'Accessories' },
                { to: '/category/home-living', label: 'Home & Living' },
                { to: '/campaigns', label: 'Campaigns & Offers' },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-3 text-sm font-semibold text-ink transition hover:bg-rose-tint hover:text-rose-brand"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="border-t border-line pt-4">
              {isAuthenticated ? (
                <div className="space-y-2">
                  <Link
                    to="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-white border border-line py-2.5 text-sm font-semibold text-ink"
                  >
                    <User className="h-4 w-4 text-rose-brand" />
                    {user?.name}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-ink py-2.5 text-sm font-semibold text-canvas"
                  >
                    <LogOut className="h-4 w-4" /> Logout
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-full border border-line bg-white py-2.5 text-center text-sm font-semibold text-ink"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-full bg-ink py-2.5 text-center text-sm font-semibold text-canvas"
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
