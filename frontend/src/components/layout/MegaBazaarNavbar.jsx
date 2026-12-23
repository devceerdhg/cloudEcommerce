import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  ShoppingCart,
  Heart,
  User,
  Flame,
  Phone,
  Menu,
  X,
  Truck,
  Tag,
} from 'lucide-react';
import { categoryApi } from '../../api/category.api';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_MEGABAZAAR_CONFIG } from '../../utils/siteThemeDefaults';

export function MegaBazaarNavbar() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'MegaBazaar';
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.megabazaar) || DEFAULT_MEGABAZAAR_CONFIG;
  const itemCount = useCartStore((s) => s.itemCount);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'nav'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 60000,
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      {/* Slim Utility Bar */}
      <div className="bg-[#B93218] text-white/95">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-1 text-[11px] font-medium sm:px-6">
          <div className="flex items-center gap-3 overflow-hidden">
            <span className="inline-flex shrink-0 items-center gap-1 font-bold text-[#FDE68A]">
              <Flame className="h-3 w-3" /> {cfg.announcementText}
            </span>
          </div>
          <div className="hidden items-center gap-4 md:flex">
            <span className="inline-flex items-center gap-1">
              <Phone className="h-3 w-3" /> {cfg.hotlineText}
            </span>
            <Link to="/track-order" className="hover:underline">
              Track Order
            </Link>
            <Link to="/campaigns" className="inline-flex items-center gap-1 hover:underline">
              <Tag className="h-3 w-3" /> Vouchers
            </Link>
          </div>
        </div>
      </div>

      {/* Main Crimson-Orange Gradient Header */}
      <div
        style={{
          background: `linear-gradient(95deg, ${cfg.primaryColor || '#EE4D2D'} 0%, #F97316 100%)`,
        }}
        className="text-white"
      >
        <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-3 sm:gap-5 sm:px-6">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle categories"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white/15 text-white lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link to="/" className="shrink-0">
            <span className="flex items-center gap-1.5 text-xl font-black tracking-tight sm:text-2xl">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName}
                  className="h-9 max-w-[160px] rounded-md bg-white/95 object-contain px-1.5 py-0.5 shadow-xs"
                />
              ) : (
                <>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-white text-sm font-black text-[#EE4D2D] shadow-xs">
                    M
                  </span>
                  <span className="hidden sm:inline">{storeName}</span>
                </>
              )}
            </span>
          </Link>

          {/* Wide White Search Box */}
          <form onSubmit={handleSearch} className="relative flex-1">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={cfg.searchPlaceholder}
              className="h-10 w-full rounded-md bg-white pl-4 pr-12 text-xs text-slate-900 placeholder:text-slate-400 shadow-inner outline-none sm:text-sm"
            />
            <button
              type="submit"
              aria-label="Search"
              className="absolute right-1 top-1 flex h-8 w-10 items-center justify-center rounded bg-[#EE4D2D] text-white transition hover:bg-[#C83B1F]"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <Link
              to="/wishlist"
              className="relative hidden h-9 w-9 items-center justify-center rounded-md bg-white/15 text-white transition hover:bg-white/25 sm:flex"
              aria-label="Wishlist"
            >
              <Heart className="h-4.5 w-4.5" />
              {wishlistCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FDE047] px-1 text-[9px] font-black text-slate-900">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to={isAuthenticated ? '/account' : '/login'}
              className="hidden items-center gap-1.5 rounded-md bg-white/15 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/25 md:flex"
            >
              <User className="h-4 w-4" />
              <span className="max-w-[90px] truncate">
                {isAuthenticated ? user?.name?.split(' ')[0] || 'Account' : 'Login'}
              </span>
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              className="relative flex h-10 items-center gap-1.5 rounded-md bg-white px-3 text-xs font-black text-[#EE4D2D] shadow-xs transition hover:bg-[#FFF7ED]"
            >
              <ShoppingCart className="h-4.5 w-4.5" />
              <span className="hidden sm:inline">Cart</span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#EE4D2D] px-1 text-[10px] font-black text-white">
                {itemCount}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Category Ribbon */}
      <nav className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1400px] items-center gap-1 overflow-x-auto px-4 py-1.5 text-xs font-bold text-slate-700 sm:px-6">
          <Link
            to="/shop"
            className="shrink-0 rounded px-2.5 py-1 text-[#EE4D2D] hover:bg-[#FFF1EE]"
          >
            All Deals
          </Link>
          <Link
            to="/campaigns"
            className="inline-flex shrink-0 items-center gap-1 rounded bg-[#FEF3C7] px-2.5 py-1 text-[#B45309]"
          >
            <Flame className="h-3 w-3" /> Flash Sale
          </Link>
          {categories.slice(0, 9).map((cat) => (
            <Link
              key={cat._id}
              to={`/category/${cat.slug}`}
              className="shrink-0 rounded px-2.5 py-1 transition hover:bg-[#FFF1EE] hover:text-[#EE4D2D]"
            >
              {cat.name}
            </Link>
          ))}
          <span className="ml-auto hidden shrink-0 items-center gap-1 rounded bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 lg:inline-flex">
            <Truck className="h-3.5 w-3.5" /> COD All 64 Districts
          </span>
        </div>
      </nav>

      {/* Mobile Dropdown */}
      {menuOpen && (
        <div className="border-b border-slate-200 bg-white p-4 shadow-lg lg:hidden">
          <div className="grid grid-cols-2 gap-2 text-xs font-bold">
            <Link to="/shop" onClick={() => setMenuOpen(false)} className="rounded-md bg-[#FFF1EE] px-3 py-2 text-[#EE4D2D]">
              All Products
            </Link>
            <Link to="/campaigns" onClick={() => setMenuOpen(false)} className="rounded-md bg-[#FEF3C7] px-3 py-2 text-[#B45309]">
              Flash Deals
            </Link>
            <Link to="/account" onClick={() => setMenuOpen(false)} className="rounded-md bg-slate-100 px-3 py-2 text-slate-800">
              My Account
            </Link>
            <Link to="/track-order" onClick={() => setMenuOpen(false)} className="rounded-md bg-slate-100 px-3 py-2 text-slate-800">
              Track Order
            </Link>
            {categories.slice(0, 8).map((cat) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                onClick={() => setMenuOpen(false)}
                className="rounded-md border border-slate-200 px-3 py-2 text-slate-700"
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
