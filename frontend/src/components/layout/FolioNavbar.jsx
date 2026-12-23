import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  BookOpen,
  Bookmark,
  User,
  ShoppingBag,
  Menu,
  X,
  ChevronDown,
  Feather,
  Truck,
} from 'lucide-react';
import { categoryApi } from '../../api/category.api';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_FOLIO_CONFIG } from '../../utils/siteThemeDefaults';
import { useFolioScrollProgress } from '../../hooks/useFolioMotion';

export function FolioNavbar() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [genresOpen, setGenresOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const progress = useFolioScrollProgress();

  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'Folio & Quill';
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.folio) || DEFAULT_FOLIO_CONFIG;
  const itemCount = useCartStore((s) => s.itemCount);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'nav-folio'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 60000,
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
    setGenresOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FBF9F4] shadow-[0_6px_22px_-16px_rgba(20,43,36,0.3)]">
      {/* Top Bookcloth Forest Ex-Libris Ribbon */}
      <div className="bg-[#1E3F35] text-[#FBF9F4]">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-1.5 text-[11px] tracking-wide sm:px-6">
          <span className="inline-flex items-center gap-2 truncate text-[#E6C380]">
            <Feather className="h-3 w-3 shrink-0" />
            <span className="truncate font-medium">{cfg.announcementText}</span>
          </span>
          <div className="hidden shrink-0 items-center gap-5 md:flex">
            <Link to="/track-order" className="inline-flex items-center gap-1.5 text-[#DFD4BC] transition hover:text-[#FBF9F4]">
              <Truck className="h-3 w-3" /> Track Parcel
            </Link>
            <Link to="/campaigns" className="text-[#E6C380] transition hover:text-[#FBF9F4]">
              Book Club Offers
            </Link>
          </div>
        </div>
      </div>

      {/* Main Cream Rag-Paper Header */}
      <div className="border-b border-[#DFD9CC] bg-[#FBF9F4]">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:py-4">
          {/* Crest + Serif Wordmark */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-[#DFD9CC] text-[#1E3F35] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="group flex items-center gap-3">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName}
                  className="h-10 max-w-[170px] object-contain"
                />
              ) : (
                <>
                  <span className="hidden h-10 w-10 items-center justify-center rounded-[2px] border border-[#B8863B] bg-[#1E3F35] text-[#E6C380] sm:inline-flex">
                    <BookOpen className="h-5 w-5" strokeWidth={1.6} />
                  </span>
                  <div className="leading-none">
                    <span className="folio-serif block text-[22px] font-bold tracking-tight text-[#1E3F35] transition group-hover:text-[#9B2C2C] sm:text-[26px]">
                      {storeName}
                    </span>
                    <span className="mt-0.5 hidden text-[9px] font-semibold uppercase tracking-[0.28em] text-[#B8863B] sm:block">
                      Bookshop &amp; Fine Paper
                    </span>
                  </div>
                </>
              )}
            </Link>
          </div>

          {/* Ruled Catalog Search Bar */}
          <form
            onSubmit={handleSearch}
            className="hidden max-w-xl flex-1 items-center overflow-hidden rounded-[2px] border border-[#1E3F35]/35 bg-white transition focus-within:border-[#1E3F35] lg:flex"
          >
            <Search className="ml-4 h-4 w-4 shrink-0 text-[#666B66]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, author, ISBN, notebook or pen..."
              className="h-10.5 flex-1 bg-transparent px-3 text-[13px] text-[#1C2321] placeholder:text-[#8D918D] outline-none"
            />
            <button
              type="submit"
              className="h-10.5 shrink-0 bg-[#1E3F35] px-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FBF9F4] transition hover:bg-[#9B2C2C]"
            >
              Find
            </button>
          </form>

          {/* Right Reader Icons */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <Link
              to="/wishlist"
              className="group relative flex items-center gap-1.5 rounded-[2px] px-2 py-1.5 text-[#1E3F35] transition hover:bg-[#F3EDE0]"
            >
              <Bookmark className="h-5 w-5" strokeWidth={1.6} />
              <span className="hidden text-[11px] font-semibold uppercase tracking-[0.14em] xl:inline">
                Reading List
              </span>
              {wishlistCount > 0 && (
                <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#9B2C2C] px-1 text-[9px] font-bold text-white">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to={isAuthenticated ? '/account' : '/login'}
              className="hidden items-center gap-1.5 rounded-[2px] px-2 py-1.5 text-[#1E3F35] transition hover:bg-[#F3EDE0] sm:flex"
            >
              <User className="h-5 w-5" strokeWidth={1.6} />
              <span className="hidden text-[11px] font-semibold uppercase tracking-[0.14em] xl:inline">
                {isAuthenticated ? 'Member' : 'Sign In'}
              </span>
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              data-cart-target="true"
              className="relative inline-flex items-center gap-2 rounded-[2px] border border-[#1E3F35] bg-[#1E3F35] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FBF9F4] transition hover:border-[#9B2C2C] hover:bg-[#9B2C2C]"
            >
              <ShoppingBag className="h-4 w-4" strokeWidth={1.7} />
              <span className="hidden sm:inline">Stack</span>
              <span className="rounded-[2px] bg-[#B8863B] px-1.5 py-0.5 text-[10px] font-bold leading-none text-[#142B24]">
                {itemCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="px-4 pb-3 lg:hidden">
          <form onSubmit={handleSearch} className="flex items-center overflow-hidden rounded-[2px] border border-[#1E3F35]/40 bg-white">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search books, authors, stationery..."
              className="h-9.5 flex-1 px-3 text-xs text-[#1C2321] outline-none"
            />
            <button type="submit" aria-label="Search" className="inline-flex h-9.5 w-11 items-center justify-center bg-[#1E3F35] text-[#FBF9F4]">
              <Search className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Sub-Navigation Library Index Bar */}
      <div className="hidden border-b border-[#B8863B]/45 bg-[#F6F1E5] lg:block">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6">
          <nav className="flex items-center gap-7 py-2.5 text-[11.5px] font-bold uppercase tracking-[0.18em] text-[#1E3F35]">
            <Link to="/shop" className="transition hover:text-[#9B2C2C]">All Titles</Link>
            <div className="relative">
              <button
                type="button"
                onClick={() => setGenresOpen((v) => !v)}
                className="inline-flex items-center gap-1 transition hover:text-[#9B2C2C]"
              >
                Genres &amp; Shelves
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${genresOpen ? 'rotate-180' : ''}`} />
              </button>
              {genresOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setGenresOpen(false)} />
                  <div className="absolute left-0 top-full z-20 mt-2.5 w-64 rounded-[3px] border border-[#B8863B] bg-[#FBF9F4] p-2 shadow-[0_20px_42px_-16px_rgba(20,43,36,0.3)]">
                    <div className="divide-y divide-[#E6DFD0]">
                      {categories.map((cat) => (
                        <Link
                          key={cat._id}
                          to={`/category/${cat.slug}`}
                          onClick={() => setGenresOpen(false)}
                          className="block px-3 py-2 text-[12px] font-medium normal-case tracking-normal text-[#1C2321] transition hover:bg-[#EFE8D8] hover:font-semibold hover:text-[#1E3F35]"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
            <Link to="/shop?sort=newest" className="transition hover:text-[#9B2C2C]">New Releases</Link>
            <Link to="/shop?sort=popular" className="transition hover:text-[#9B2C2C]">Bestsellers</Link>
            <Link to="/shop?sort=rating" className="transition hover:text-[#9B2C2C]">Reader Favorites</Link>
            <Link to="/campaigns" className="text-[#9B2C2C] transition hover:opacity-75">Book Club</Link>
          </nav>

          <span className="text-[11px] font-medium italic text-[#666B66]">
            &ldquo;A room without books is like a body without a soul.&rdquo;
          </span>
        </div>
      </div>

      {/* Live Burgundy Bookmark Scroll Reading Progress Bar (0..1) */}
      <div className="h-[2.5px] w-full bg-[#DFD9CC]/60">
        <div
          className="h-full origin-left bg-[#9B2C2C] transition-transform duration-150"
          style={{ transform: `scaleX(${Math.max(0, Math.min(1, progress))})` }}
        />
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-[#142B24]/60 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex h-full w-80 max-w-[85vw] flex-col bg-[#FBF9F4] shadow-2xl">
            <div className="flex items-center justify-between border-b-2 border-[#B8863B] bg-[#1E3F35] px-5 py-4 text-[#FBF9F4]">
              <span className="folio-serif text-xl font-bold">{storeName}</span>
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu" className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#B8863B]/50">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <div className="space-y-2 border-b border-[#DFD9CC] pb-4 text-sm font-semibold text-[#1E3F35]">
                <Link to="/shop" onClick={() => setMobileOpen(false)} className="block py-1 hover:text-[#9B2C2C]">All Titles</Link>
                <Link to="/shop?sort=newest" onClick={() => setMobileOpen(false)} className="block py-1 hover:text-[#9B2C2C]">New Releases</Link>
                <Link to="/shop?sort=popular" onClick={() => setMobileOpen(false)} className="block py-1 hover:text-[#9B2C2C]">Bestsellers</Link>
                <Link to="/campaigns" onClick={() => setMobileOpen(false)} className="block py-1 text-[#9B2C2C]">Book Club Offers</Link>
                <Link to="/wishlist" onClick={() => setMobileOpen(false)} className="block py-1 hover:text-[#9B2C2C]">Reading List ({wishlistCount})</Link>
                <Link to="/account" onClick={() => setMobileOpen(false)} className="block py-1 hover:text-[#9B2C2C]">Member Card</Link>
              </div>
              <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.22em] text-[#B8863B]">Shelves &amp; Genres</p>
              <div className="mt-2 divide-y divide-[#EAE4D6]">
                {categories.map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/category/${cat.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="block py-2 text-sm text-[#1C2321] hover:text-[#9B2C2C]"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
