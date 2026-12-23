import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  ShoppingBag,
  User,
  Heart,
  Cpu,
  ShieldCheck,
  Menu,
  X,
  Zap,
} from 'lucide-react';
import { categoryApi } from '../../api/category.api';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_TECHMALL_CONFIG } from '../../utils/siteThemeDefaults';

export function TechMallNavbar() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'NexTech';
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.techmall) || DEFAULT_TECHMALL_CONFIG;
  const itemCount = useCartStore((s) => s.itemCount);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'nav-tm'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 60000,
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <header className="sticky top-0 z-40 shadow-md">
      {/* Slim Cyan-accented Tech Utility Strip */}
      <div className="bg-[#020617] text-slate-300">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-cyan-400">
            <ShieldCheck className="h-3 w-3" /> {cfg.announcementText}
          </span>
          <div className="hidden items-center gap-4 md:flex">
            <Link to="/track-order" className="hover:text-white">Track Order</Link>
            <Link to="/campaigns" className="hover:text-cyan-400">Tech Drops</Link>
          </div>
        </div>
      </div>

      {/* Main Obsidian Navy Command Bar */}
      <div className="border-b border-slate-800 bg-[#0F172A] text-white">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:flex-nowrap sm:gap-5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 text-slate-200 lg:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link to="/" className="flex min-w-0 items-center gap-2">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName}
                  className="h-8 max-w-[160px] rounded-lg bg-white/95 object-contain px-1.5 py-0.5 shadow-xs sm:h-9"
                />
              ) : (
                <>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB] to-[#06B6D4] text-white shadow-xs">
                    <Cpu className="h-4.5 w-4.5" />
                  </span>
                  <span className="truncate font-mono text-sm font-bold tracking-tight text-white sm:text-base">
                    {storeName}
                  </span>
                </>
              )}
            </Link>
          </div>

          {/* Command Search */}
          <form onSubmit={handleSearch} className="relative order-3 w-full min-w-0 sm:order-none sm:flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={cfg.searchPlaceholder}
              className="h-10 w-full rounded-lg border border-slate-700 bg-slate-900/90 pl-10 pr-20 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#06B6D4] sm:text-sm"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1.5 h-7 rounded-md bg-[#2563EB] px-3 text-[11px] font-bold text-white transition hover:bg-[#1D4ED8]"
            >
              Search
            </button>
          </form>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/wishlist"
              className="relative hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-700 text-slate-200 transition hover:border-cyan-400 hover:text-cyan-400 sm:flex"
              aria-label="Wishlist"
            >
              <Heart className="h-4 w-4" />
              {wishlistCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-cyan-400 px-1 text-[9px] font-black text-slate-950">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to={isAuthenticated ? '/account' : '/login'}
              className="hidden items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400 hover:text-white md:flex"
            >
              <User className="h-4 w-4 text-cyan-400" />
              <span>{isAuthenticated ? user?.name?.split(' ')[0] || 'Account' : 'Sign In'}</span>
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              className="flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-3.5 text-xs font-bold text-white transition hover:bg-[#1D4ED8]"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="rounded bg-slate-950/35 px-1.5 py-0.5 font-mono text-[10px]">
                {itemCount}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Crisp Technical Category Strip */}
      <nav className="border-b border-slate-300 bg-[#1E293B] text-slate-200">
        <div className="mx-auto flex max-w-[1400px] items-center gap-1 overflow-x-auto px-4 py-1.5 text-xs font-semibold sm:px-6">
          <Link to="/shop" className="shrink-0 rounded-md px-2.5 py-1 text-cyan-400 hover:bg-slate-800">
            All Catalog
          </Link>
          <Link to="/campaigns" className="inline-flex shrink-0 items-center gap-1 rounded-md bg-blue-600/25 px-2.5 py-1 text-blue-300">
            <Zap className="h-3 w-3" /> Deals
          </Link>
          {categories.slice(0, 9).map((cat) => (
            <Link
              key={cat._id}
              to={`/category/${cat.slug}`}
              className="shrink-0 rounded-md px-2.5 py-1 transition hover:bg-slate-800 hover:text-cyan-400"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </nav>

      {menuOpen && (
        <div className="border-b border-slate-700 bg-[#0F172A] p-4 text-slate-200 lg:hidden">
          <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
            <Link to="/shop" onClick={() => setMenuOpen(false)} className="rounded-lg bg-[#2563EB] px-3 py-2 text-white">All Catalog</Link>
            <Link to="/campaigns" onClick={() => setMenuOpen(false)} className="rounded-lg bg-slate-800 px-3 py-2 text-cyan-400">Tech Drops</Link>
            <Link to="/account" onClick={() => setMenuOpen(false)} className="rounded-lg bg-slate-800 px-3 py-2">My Account</Link>
            <Link to="/track-order" onClick={() => setMenuOpen(false)} className="rounded-lg bg-slate-800 px-3 py-2">Track Order</Link>
            {categories.slice(0, 8).map((cat) => (
              <Link key={cat._id} to={`/category/${cat.slug}`} onClick={() => setMenuOpen(false)} className="rounded-lg border border-slate-700 px-3 py-2">
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
