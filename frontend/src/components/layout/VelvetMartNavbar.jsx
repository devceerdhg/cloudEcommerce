import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Crown,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { categoryApi } from '../../api/category.api';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_VELVETMART_CONFIG } from '../../utils/siteThemeDefaults';

export function VelvetMartNavbar() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'VelvetMart';
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.velvetmart) || DEFAULT_VELVETMART_CONFIG;
  const itemCount = useCartStore((s) => s.itemCount);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'nav-vm'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 60000,
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <header className="sticky top-0 z-40">
      {/* Royal Indigo Membership Strip */}
      <div className="bg-gradient-to-r from-[#312E81] via-[#3730A3] to-[#4F46E5] text-white">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-1.5 text-[11px] font-semibold sm:px-6">
          <span className="inline-flex items-center gap-1.5">
            <Crown className="h-3.5 w-3.5 text-[#FCD34D]" />
            <span>{cfg.announcementText}</span>
          </span>
          <div className="hidden items-center gap-4 md:flex">
            <Link to="/track-order" className="text-indigo-100 hover:text-white">Track Order</Link>
            <Link to="/campaigns" className="text-[#FCD34D] hover:underline">Prime Exclusives</Link>
          </div>
        </div>
      </div>

      {/* Airy Pearl White Header */}
      <div className="border-b border-indigo-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:flex-nowrap sm:gap-6 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-indigo-100 text-[#3730A3] lg:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link to="/" className="flex min-w-0 items-center gap-2">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName}
                  className="h-9 max-w-[160px] object-contain sm:h-10"
                />
              ) : (
                <>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3730A3] to-[#6366F1] text-white shadow-sm">
                    <Crown className="h-4.5 w-4.5 text-[#FCD34D]" />
                  </span>
                  <span className="truncate font-serif text-lg font-bold tracking-tight text-[#18181B] sm:text-xl">
                    {storeName}
                  </span>
                </>
              )}
            </Link>
          </div>

          {/* Pill Search */}
          <form onSubmit={handleSearch} className="relative order-3 w-full min-w-0 sm:order-none sm:flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={cfg.searchPlaceholder}
              className="h-11 w-full rounded-full border border-indigo-100 bg-[#F8F9FC] pl-11 pr-24 text-xs text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-[#4F46E5] focus:bg-white sm:text-sm"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1.5 h-8 rounded-full bg-[#3730A3] px-4 text-xs font-bold text-white transition hover:bg-[#312E81]"
            >
              Search
            </button>
          </form>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/wishlist"
              className="relative hidden h-10 w-10 items-center justify-center rounded-full border border-indigo-100 bg-[#F8F9FC] text-[#3730A3] transition hover:bg-[#EEF2FF] sm:flex"
              aria-label="Wishlist"
            >
              <Heart className="h-4.5 w-4.5" />
              {wishlistCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#D97706] px-1 text-[9px] font-extrabold text-white">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to={isAuthenticated ? '/account' : '/login'}
              className="hidden items-center gap-2 rounded-full border border-indigo-100 bg-[#F8F9FC] px-4 py-2 text-xs font-bold text-[#18181B] transition hover:border-[#3730A3] hover:text-[#3730A3] md:flex"
            >
              <User className="h-4 w-4 text-[#3730A3]" />
              <span>{isAuthenticated ? user?.name?.split(' ')[0] || 'Prime' : 'Sign In'}</span>
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              className="flex h-10 items-center gap-2 rounded-full bg-[#3730A3] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#312E81]"
            >
              <ShoppingBag className="h-4 w-4 text-[#FCD34D]" />
              <span className="hidden sm:inline">Bag</span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D97706] px-1 text-[10px] font-extrabold text-white">
                {itemCount}
              </span>
            </button>
          </div>
        </div>

        {/* Soft Department Pills */}
        <nav className="border-t border-indigo-50 bg-[#F8F9FC]/90">
          <div className="mx-auto flex max-w-[1400px] items-center gap-1.5 overflow-x-auto px-4 py-2 text-xs font-semibold text-zinc-600 sm:px-6">
            <Link to="/shop" className="shrink-0 rounded-full bg-[#3730A3] px-3.5 py-1 text-white">
              All Departments
            </Link>
            <Link to="/campaigns" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FEF3C7] px-3 py-1 font-bold text-[#92400E]">
              <Sparkles className="h-3 w-3" /> Prime Deals
            </Link>
            {categories.slice(0, 8).map((cat) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                className="shrink-0 rounded-full bg-white px-3 py-1 border border-zinc-200/80 transition hover:border-[#6366F1] hover:text-[#3730A3]"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </nav>
      </div>

      {menuOpen && (
        <div className="border-b border-indigo-100 bg-white p-4 shadow-lg lg:hidden">
          <div className="grid grid-cols-2 gap-2 text-xs font-bold">
            <Link to="/shop" onClick={() => setMenuOpen(false)} className="rounded-full bg-[#3730A3] px-3 py-2 text-center text-white">All Departments</Link>
            <Link to="/campaigns" onClick={() => setMenuOpen(false)} className="rounded-full bg-[#FEF3C7] px-3 py-2 text-center text-[#92400E]">Prime Deals</Link>
            <Link to="/account" onClick={() => setMenuOpen(false)} className="rounded-full bg-indigo-50 px-3 py-2 text-center text-[#3730A3]">My Prime Account</Link>
            <Link to="/track-order" onClick={() => setMenuOpen(false)} className="rounded-full bg-zinc-100 px-3 py-2 text-center text-zinc-700">Track Order</Link>
          </div>
        </div>
      )}
    </header>
  );
}
