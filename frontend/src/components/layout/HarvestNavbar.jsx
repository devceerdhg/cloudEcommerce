import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Heart,
  LogOut,
  Menu,
  Phone,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { categoryApi } from '../../api/category.api';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_HARVEST_CONFIG } from '../../utils/siteThemeDefaults';
import { firstAllowedAdminRoute, isBackofficeUser } from '../../utils/permissions';

export function HarvestNavbar() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const logout = useAuthStore((s) => s.logout);
  const itemCount = useCartStore((s) => s.itemCount);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const hrv = useAdminMockStore((s) => s.siteThemeConfig?.harvest) || DEFAULT_HARVEST_CONFIG;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const { data: catData } = useQuery({
    queryKey: ['harvest-nav-categories'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const categories = (Array.isArray(catData?.categories)
    ? catData.categories
    : Array.isArray(catData)
    ? catData
    : []
  ).slice(0, 7);

  const primary = hrv.primaryColor || '#059669';
  const secondary = hrv.secondaryColor || '#0D9488';
  const accent = hrv.accentColor || '#F59E0B';
  const coral = hrv.coralColor || '#F43F5E';
  const ink = hrv.inkColor || '#1E1B2E';
  const muted = hrv.mutedColor || '#5B566E';
  const line = hrv.lineColor || '#E6E2DC';

  const brandGrad = `linear-gradient(90deg, ${primary} 0%, ${secondary} 36%, ${accent} 72%, ${coral} 100%)`;
  const ctaGrad = `linear-gradient(120deg, ${primary} 0%, ${secondary} 55%, ${accent} 100%)`;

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
      {/* Colorful Gradient Announcement Bar */}
      <div style={{ background: brandGrad }} className="px-4 py-2 text-white">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1.5 tracking-wide drop-shadow-xs">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            {hrv.announcementText || DEFAULT_HARVEST_CONFIG.announcementText}
          </span>
          {hrv.hotlineText && (
            <a
              href={`tel:${hrv.hotlineText.replace(/\s+/g, '')}`}
              className="hidden items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-xs sm:inline-flex"
            >
              <Phone className="h-3 w-3" />
              {hrv.hotlineText}
            </a>
          )}
        </div>
      </div>

      {/* Frosted Sticky Header */}
      <header
        style={{ borderColor: line }}
        className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur-xl shadow-[0_6px_24px_-16px_rgba(13,148,136,0.3)]"
      >
        <div className="mx-auto flex h-[72px] max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Mobile Menu + Gradient Logo */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border md:hidden"
              style={{ borderColor: line, color: ink }}
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link to="/" className="flex items-center gap-2.5">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName || 'Harvest'}
                  className="h-9 max-w-[160px] object-contain sm:h-10"
                />
              ) : (
                <>
                  <span
                    style={{ background: brandGrad }}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-md"
                  >
                    <Sparkles className="h-5 w-5" />
                  </span>
                  <div className="flex flex-col leading-tight">
                    <span
                      style={{
                        backgroundImage: `linear-gradient(90deg, ${primary}, ${secondary}, ${coral})`,
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                      }}
                      className="font-serif text-xl font-bold tracking-tight sm:text-2xl"
                    >
                      {storeName || 'Mango Berry'}
                    </span>
                    <span className="hidden text-[10px] font-bold uppercase tracking-[0.16em] sm:block" style={{ color: muted }}>
                      Colorful Organic Market
                    </span>
                  </div>
                </>
              )}
            </Link>
          </div>

          {/* Center: Gradient-Border Pill Search */}
          <form onSubmit={handleSearch} className="hidden max-w-xl flex-1 items-center md:flex">
            <div
              style={{ background: brandGrad }}
              className="w-full rounded-full p-[2px] shadow-xs"
            >
              <div className="flex items-center rounded-full bg-white pl-4 pr-1">
                <Search className="h-4 w-4 shrink-0" style={{ color: primary }} />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search organic honey, oils, combos, superfoods..."
                  style={{ color: ink }}
                  className="h-9 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  style={{ background: `linear-gradient(90deg, ${accent}, ${coral})` }}
                  className="h-7 rounded-full px-5 text-xs font-extrabold text-white transition hover:opacity-90"
                >
                  Search
                </button>
              </div>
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
                  style={{ backgroundColor: coral }}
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
                    style={{ background: `linear-gradient(90deg, ${primary}18, ${accent}22)`, color: primary, borderColor: line }}
                    className="hidden rounded-full border px-3 py-1.5 text-xs font-bold lg:inline-flex"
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
              style={{ background: ctaGrad }}
              className="inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-extrabold text-white shadow-md transition hover:opacity-92"
              aria-label="Bag"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Bag</span>
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white px-1.5 text-[10px] font-extrabold text-slate-900">
                {itemCount}
              </span>
            </button>
          </div>
        </div>

        {/* Colorful Category Bar */}
        <div
          style={{
            background: `linear-gradient(90deg, ${primary}0D 0%, ${accent}12 50%, ${coral}0E 100%)`,
            borderColor: line,
          }}
          className="hidden border-t md:block"
        >
          <nav className="mx-auto flex max-w-[1400px] items-center gap-5 overflow-x-auto px-4 py-2.5 sm:px-6 lg:px-8">
            <NavLink
              to="/shop"
              className="shrink-0 text-xs font-extrabold transition hover:opacity-75"
              style={({ isActive }) => ({ color: isActive ? coral : primary })}
            >
              All Harvest
            </NavLink>
            {categories.map((cat) => (
              <NavLink
                key={cat._id}
                to={`/category/${cat.slug}`}
                className="shrink-0 text-xs font-semibold transition hover:opacity-75"
                style={({ isActive }) => ({ color: isActive ? coral : ink })}
              >
                {cat.name}
              </NavLink>
            ))}
            <NavLink
              to="/campaigns"
              style={{ background: `linear-gradient(90deg, ${accent}, ${coral})` }}
              className="ml-auto shrink-0 rounded-full px-3.5 py-0.5 text-[11px] font-extrabold text-white shadow-2xs transition hover:opacity-90"
            >
              Combo Offers
            </NavLink>
          </nav>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div style={{ borderColor: line }} className="border-t bg-white px-4 py-4 md:hidden">
            <form onSubmit={handleSearch} className="mb-4 flex items-center gap-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search harvest..."
                style={{ borderColor: secondary }}
                className="h-10 flex-1 rounded-full border-2 px-4 text-sm outline-none"
              />
              <button
                type="submit"
                style={{ background: brandGrad }}
                className="h-10 rounded-full px-4 text-xs font-extrabold text-white"
              >
                Go
              </button>
            </form>
            <nav className="flex flex-col space-y-2">
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-2 py-1.5 text-sm font-bold" style={{ color: ink }}>Home</Link>
              <Link to="/shop" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-2 py-1.5 text-sm font-bold" style={{ color: ink }}>All Harvest</Link>
              <Link to="/campaigns" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-2 py-1.5 text-sm font-extrabold" style={{ color: coral }}>Combo Offers</Link>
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
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
