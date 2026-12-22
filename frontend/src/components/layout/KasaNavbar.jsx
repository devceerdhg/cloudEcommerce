import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, ShoppingBag, Heart, User, Menu, X, ArrowRight } from 'lucide-react';
import { categoryApi } from '../../api/category.api';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_KASA_CONFIG } from '../../utils/siteThemeDefaults';
import { useKasaScrollProgress } from '../../hooks/useKasaMotion';

export function KasaNavbar() {
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const progress = useKasaScrollProgress();

  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'KASA Atelier';
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.kasa) || DEFAULT_KASA_CONFIG;
  const itemCount = useCartStore((s) => s.itemCount);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'nav-kasa'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 60000,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
    setSearchOpen(false);
    setQuery('');
  };

  const brandWord = storeName.trim().split(/\s+/)[0].toUpperCase();

  return (
    <header className="sticky top-0 z-40">
      {/* Slim Architectural Announcement Strip */}
      <div className="bg-[#231F1B] text-[#E8DFD3]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-1.5 text-[10px] font-medium uppercase tracking-[0.22em] sm:px-8">
          <span className="truncate">{cfg.announcementText}</span>
          <div className="hidden shrink-0 items-center gap-5 md:flex">
            <Link to="/track-order" className="transition hover:text-[#C49B63]">
              Track Order
            </Link>
            <Link to="/campaigns" className="text-[#C49B63] transition hover:text-[#FFFDF9]">
              Seasonal Edits
            </Link>
          </div>
        </div>
      </div>

      {/* Main Split Editorial Header */}
      <div
        className={`relative border-b transition-all duration-300 ${
          scrolled
            ? 'border-[#E5DDD2] bg-[#F7F3ED]/95 shadow-[0_10px_30px_-24px_rgba(42,36,30,0.35)] backdrop-blur-md'
            : 'border-[#E5DDD2]/80 bg-[#F7F3ED]'
        }`}
      >
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-4 py-3.5 sm:px-8 lg:grid lg:grid-cols-3 lg:py-4.5">
          {/* Left: Split Nav Links / Mobile Menu */}
          <div className="flex shrink-0 items-center gap-6">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 items-center justify-center text-[#2A241E] transition hover:text-[#B85D3B] lg:hidden"
            >
              <Menu className="h-5 w-5" strokeWidth={1.5} />
            </button>
            <nav className="hidden items-center gap-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#4E443A] lg:flex">
              <Link to="/shop" className="kasa-link-underline transition hover:text-[#B85D3B]">
                All Pieces
              </Link>
              {categories.slice(0, 2).map((cat) => (
                <Link
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  className="kasa-link-underline truncate transition hover:text-[#B85D3B]"
                >
                  {cat.name}
                </Link>
              ))}
            </nav>
          </div>

          {/* Center: Iconic Wide-Tracked Serif Wordmark */}
          <div className="flex min-w-0 flex-1 justify-center lg:flex-none">
            <Link to="/" className="group flex max-w-full flex-col items-center leading-none">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName}
                  className="h-9 max-w-[160px] object-contain sm:h-11"
                />
              ) : (
                <>
                  <span className="kasa-serif max-w-full truncate text-xl font-semibold tracking-[0.14em] text-[#2A241E] transition-colors group-hover:text-[#B85D3B] sm:text-[28px] sm:tracking-[0.22em] lg:text-[32px] lg:tracking-[0.24em]">
                    {brandWord}
                  </span>
                  <span className="mt-0.5 truncate text-[8.5px] font-medium uppercase tracking-[0.3em] text-[#766A5E] sm:tracking-[0.42em]">
                    Living Atelier
                  </span>
                </>
              )}
            </Link>
          </div>

          {/* Right: Editorial Links + Minimal Outline Icons */}
          <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-5">
            <nav className="hidden items-center gap-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#4E443A] xl:flex">
              <Link to="/campaigns" className="kasa-link-underline transition hover:text-[#B85D3B]">
                Edits
              </Link>
              <Link to="/track-order" className="kasa-link-underline transition hover:text-[#B85D3B]">
                Care
              </Link>
            </nav>
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search"
              className="inline-flex h-9 w-9 items-center justify-center text-[#2A241E] transition hover:text-[#B85D3B]"
            >
              {searchOpen ? <X className="h-[19px] w-[19px]" strokeWidth={1.5} /> : <Search className="h-[19px] w-[19px]" strokeWidth={1.5} />}
            </button>
            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative hidden h-9 w-9 items-center justify-center text-[#2A241E] transition hover:text-[#B85D3B] sm:inline-flex"
            >
              <Heart className="h-[19px] w-[19px]" strokeWidth={1.5} />
              {wishlistCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B85D3B] px-1 text-[9px] font-bold text-[#FFFDF9]">
                  {wishlistCount}
                </span>
              )}
            </Link>
            <Link
              to={isAuthenticated ? '/account' : '/login'}
              aria-label="Account"
              className="hidden h-9 w-9 items-center justify-center text-[#2A241E] transition hover:text-[#B85D3B] sm:inline-flex"
            >
              <User className="h-[19px] w-[19px]" strokeWidth={1.5} />
            </Link>
            <button
              type="button"
              onClick={openDrawer}
              data-cart-target="true"
              aria-label="Open selection bag"
              className="relative inline-flex h-9 items-center gap-1.5 px-1 text-[#2A241E] transition hover:text-[#B85D3B]"
            >
              <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={1.5} />
              <span className="text-[11px] font-semibold tracking-wider">({itemCount})</span>
            </button>
          </div>
        </div>

        {/* Terracotta Scroll Reading Hairline (0..1) */}
        <div className="h-[2px] w-full bg-transparent">
          <div
            className="h-full origin-left bg-[#B85D3B] transition-transform duration-150"
            style={{ transform: `scaleX(${Math.max(0, Math.min(1, progress))})` }}
          />
        </div>

        {/* Slide-Down Editorial Search Panel */}
        {searchOpen && (
          <div className="kasa-panel-in absolute left-0 right-0 top-full border-b border-[#E5DDD2] bg-[#FFFDF9] px-4 py-8 shadow-[0_24px_48px_-24px_rgba(42,36,30,0.28)] sm:px-8">
            <div className="mx-auto max-w-3xl space-y-5">
              <form onSubmit={handleSearch} className="flex items-center border-b border-[#2A241E] pb-2">
                <Search className="mr-3 h-5 w-5 shrink-0 text-[#B85D3B]" strokeWidth={1.5} />
                <input
                  autoFocus
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search chairs, ceramics, lamps, linens..."
                  className="kasa-serif w-full bg-transparent text-2xl text-[#2A241E] placeholder:text-[#A49788] outline-none sm:text-3xl"
                />
                <button
                  type="submit"
                  className="ml-3 inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B85D3B] transition hover:text-[#2A241E]"
                >
                  Search <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>
              {categories.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="mr-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#766A5E]">
                    Rooms:
                  </span>
                  {categories.slice(0, 7).map((cat) => (
                    <Link
                      key={cat._id}
                      to={`/category/${cat.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="rounded-[2px] border border-[#E5DDD2] px-3 py-1 text-[11px] font-medium tracking-wider text-[#4E443A] transition hover:border-[#B85D3B] hover:text-[#B85D3B]"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Architectural Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-[#231F1B]/55 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex h-full w-80 max-w-[85vw] flex-col bg-[#F7F3ED] text-[#2A241E] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5DDD2] px-6 py-5">
              <span className="kasa-serif text-2xl font-semibold tracking-[0.2em]">{brandWord}</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="flex h-8 w-8 items-center justify-center border border-[#D8CEC0] text-[#2A241E]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#B85D3B]">
                Collections
              </p>
              <div className="mt-3 space-y-2.5 border-b border-[#E5DDD2] pb-6">
                <Link to="/shop" onClick={() => setMobileOpen(false)} className="kasa-serif block text-2xl hover:text-[#B85D3B]">
                  All Pieces
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/category/${cat.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="kasa-serif block text-xl text-[#4E443A] hover:text-[#B85D3B]"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
              <div className="mt-6 space-y-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#5C5146]">
                <Link to="/campaigns" onClick={() => setMobileOpen(false)} className="block hover:text-[#B85D3B]">
                  Seasonal Edits
                </Link>
                <Link to="/wishlist" onClick={() => setMobileOpen(false)} className="block hover:text-[#B85D3B]">
                  Saved Pieces ({wishlistCount})
                </Link>
                <Link to="/track-order" onClick={() => setMobileOpen(false)} className="block hover:text-[#B85D3B]">
                  Track Order
                </Link>
                <Link to={isAuthenticated ? '/account' : '/login'} onClick={() => setMobileOpen(false)} className="block hover:text-[#B85D3B]">
                  {isAuthenticated ? 'Client Profile' : 'Sign In'}
                </Link>
              </div>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
