import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Zap,
  Cpu,
  Menu,
  X,
  ChevronDown,
  Phone,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { categoryApi } from '../../api/category.api';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_CIRCUITPRO_CONFIG } from '../../utils/siteThemeDefaults';
import { useScrollProgress } from '../../hooks/useCircuitScroll';

export function CircuitProNavbar() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const scrollPct = useScrollProgress();

  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'CircuitPro';
  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.circuitpro) || DEFAULT_CIRCUITPRO_CONFIG;
  const itemCount = useCartStore((s) => s.itemCount);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'nav-cp'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 60000,
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
    setMegaOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 shadow-[0_12px_32px_-20px_rgba(0,0,0,0.85)]">
      {/* Top Live Telemetry Strip */}
      <div className="border-b border-zinc-800/80 bg-[#050507] text-zinc-300">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-1.5 font-mono text-[10px] font-semibold tracking-wider sm:px-6">
          <div className="flex items-center gap-3 overflow-hidden">
            <span className="inline-flex shrink-0 items-center gap-1.5 text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 cp-led-green" />
              ONLINE
            </span>
            <span className="truncate text-zinc-400">{cfg.announcementText}</span>
          </div>
          <div className="hidden shrink-0 items-center gap-4 md:flex">
            <span className="inline-flex items-center gap-1 text-zinc-400">
              <Phone className="h-3 w-3 text-[#00D4FF]" /> {cfg.hotlineText}
            </span>
            <Link to="/track-order" className="text-zinc-300 transition hover:text-[#00D4FF]">
              TRACK_ORDER
            </Link>
            <Link to="/campaigns" className="inline-flex items-center gap-1 text-amber-400 transition hover:text-amber-300">
              <Zap className="h-3 w-3" /> FLASH_DROPS
            </Link>
          </div>
        </div>
      </div>

      {/* Main Obsidian Command Header */}
      <div className="relative border-b border-zinc-800 bg-[#09090B]/95 text-white backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-3 sm:gap-5 sm:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-200 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          {/* Logo Mark */}
          <Link to="/" className="group flex shrink-0 items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB] to-[#00D4FF] text-[#09090B] shadow-[0_0_20px_-4px_rgba(0,212,255,0.6)] transition group-hover:scale-105">
              <Cpu className="h-5 w-5" />
            </span>
            <div className="hidden sm:block">
              <span className="block font-mono text-sm font-black tracking-[0.08em] text-white">
                {storeName.toUpperCase()}
              </span>
              <span className="block font-mono text-[9px] font-bold tracking-[0.22em] text-[#00D4FF]">
                HARDWARE STUDIO
              </span>
            </div>
          </Link>

          {/* Glowing Command Search */}
          <form onSubmit={handleSearch} className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={cfg.searchPlaceholder}
              className="h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900/90 pl-10 pr-24 font-mono text-xs text-white placeholder:text-zinc-500 outline-none transition focus:border-[#00D4FF] focus:shadow-[0_0_0_3px_rgba(0,212,255,0.16)] sm:text-[13px]"
            />
            <button
              type="submit"
              className="absolute right-1 top-1 h-8 rounded-md bg-gradient-to-r from-[#2563EB] to-[#00D4FF] px-3 font-mono text-[10px] font-black uppercase tracking-wider text-[#09090B] transition hover:brightness-110"
            >
              Search
            </button>
          </form>

          {/* Action Controls */}
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/wishlist"
              aria-label="Saved wishlist"
              className="relative hidden h-10 w-10 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-[#00D4FF] hover:text-[#00D4FF] sm:flex"
            >
              <Heart className="h-4.5 w-4.5" />
              {wishlistCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded bg-[#00D4FF] px-1 font-mono text-[9px] font-black text-[#09090B]">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to={isAuthenticated ? '/account' : '/login'}
              className="hidden h-10 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 text-xs font-bold text-zinc-200 transition hover:border-[#00D4FF] hover:text-white md:flex"
            >
              <User className="h-4 w-4 text-[#00D4FF]" />
              <span>{isAuthenticated ? user?.name?.split(' ')[0] || 'Console' : 'Sign In'}</span>
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              className="group relative flex h-10 items-center gap-2 rounded-lg bg-[#2563EB] px-3.5 text-xs font-bold text-white shadow-[0_0_20px_-8px_rgba(37,99,235,0.85)] transition hover:bg-[#1D4ED8]"
            >
              <ShoppingBag className="h-4 w-4 text-[#00D4FF]" />
              <span className="hidden font-mono sm:inline">CART</span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded bg-[#09090B] px-1 font-mono text-[10px] font-black text-[#00D4FF]">
                {itemCount}
              </span>
            </button>
          </div>
        </div>

        {/* Sub Navigation Rail + Mega Category Toggle */}
        <nav className="border-t border-zinc-800/80 bg-[#111318]">
          <div className="mx-auto flex max-w-[1400px] items-center gap-1 overflow-x-auto px-4 py-1.5 font-mono text-[11px] font-semibold text-zinc-300 sm:px-6">
            <button
              type="button"
              onClick={() => setMegaOpen((v) => !v)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1 transition ${
                megaOpen ? 'bg-[#00D4FF] text-[#09090B]' : 'bg-zinc-800/80 text-white hover:bg-zinc-700'
              }`}
            >
              <span>ALL HARDWARE</span>
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${megaOpen ? 'rotate-180' : ''}`} />
            </button>
            <Link
              to="/shop"
              className="shrink-0 rounded-md px-3 py-1 text-[#00D4FF] transition hover:bg-zinc-800"
            >
              CATALOG
            </Link>
            <Link
              to="/campaigns"
              className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-500/15 px-3 py-1 text-amber-400 transition hover:bg-amber-500/25"
            >
              <Zap className="h-3 w-3" /> DROPS
            </Link>
            {categories.slice(0, 7).map((cat) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                className="shrink-0 rounded-md px-3 py-1 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
              >
                {cat.name.toUpperCase()}
              </Link>
            ))}
            <span className="ml-auto hidden shrink-0 items-center gap-2 text-[10px] text-zinc-400 xl:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> SEALED WARRANTY
              <Truck className="ml-2 h-3.5 w-3.5 text-[#00D4FF]" /> EXPRESS COD
            </span>
          </div>
        </nav>

        {/* Scroll Progress Telemetry Bar */}
        <div className="h-[2px] w-full bg-zinc-900">
          <div
            style={{ transform: `scaleX(${scrollPct})`, transformOrigin: 'left center' }}
            className="h-full w-full bg-gradient-to-r from-[#2563EB] via-[#00D4FF] to-emerald-400 transition-transform duration-75"
          />
        </div>

        {/* Desktop Mega Category Drawer */}
        {megaOpen && (
          <div className="border-t border-zinc-800 bg-[#09090B] shadow-2xl">
            <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-3 px-6 py-6 sm:grid-cols-3 lg:grid-cols-5">
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  onClick={() => setMegaOpen(false)}
                  className="group flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 transition hover:border-[#00D4FF]"
                >
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-zinc-800">
                    {cat.image && (
                      <img src={cat.image} alt={cat.name} className="h-full w-full object-cover transition group-hover:scale-110" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white group-hover:text-[#00D4FF]">
                      {cat.name}
                    </p>
                    <p className="font-mono text-[10px] text-zinc-500">EXPLORE →</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Slide-Down Drawer */}
      {mobileOpen && (
        <div className="border-b border-zinc-800 bg-[#09090B] p-4 text-zinc-200 lg:hidden">
          <div className="grid grid-cols-2 gap-2 font-mono text-xs font-bold">
            <Link to="/shop" onClick={() => setMobileOpen(false)} className="rounded-lg bg-[#2563EB] px-3 py-2.5 text-center text-white">
              ALL GEAR
            </Link>
            <Link to="/campaigns" onClick={() => setMobileOpen(false)} className="rounded-lg bg-amber-500/20 px-3 py-2.5 text-center text-amber-400">
              FLASH DROPS
            </Link>
            <Link to="/account" onClick={() => setMobileOpen(false)} className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-center">
              MY CONSOLE
            </Link>
            <Link to="/track-order" onClick={() => setMobileOpen(false)} className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-center">
              TRACK ORDER
            </Link>
            {categories.slice(0, 6).map((cat) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg border border-zinc-800 px-3 py-2 text-zinc-300"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
