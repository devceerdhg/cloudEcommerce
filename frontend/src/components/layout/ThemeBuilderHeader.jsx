import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, ShoppingBag, Heart, User, Menu, X } from 'lucide-react';
import { categoryApi } from '../../api/category.api';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { MegaBazaarNavbar } from './MegaBazaarNavbar';
import { TechMallNavbar } from './TechMallNavbar';
import { CitrusNavbar } from './CitrusNavbar';
import { Navbar } from './Navbar';
import { PageBuilderRenderer } from '../../features/cms/builder/PageBuilderRenderer';
import { hasCustomBuilderSections } from '../../hooks/useActiveThemeParts';

// Floating Glass Pill Header ('glass-pill')
function GlassPillHeader() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'Store';
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const itemCount = useCartStore((s) => s.itemCount);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const isAuth = useAuthStore((s) => s.isAuthenticated);
  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'nav-gp'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 60000,
  });

  return (
    <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 rounded-full border border-[#CBE0D5] bg-[#DCEEE6]/85 px-5 py-2.5 shadow-[0_12px_30px_-16px_rgba(28,91,71,0.3)] backdrop-blur-md">
        <Link to="/" className="flex items-center gap-2 font-serif text-lg font-bold text-[#132A22]">
          {logoUrl ? (
            <img src={logoUrl} alt={storeName} className="h-8 max-w-[140px] object-contain" />
          ) : (
            storeName
          )}
        </Link>
        <nav className="hidden items-center gap-5 text-xs font-semibold text-[#132A22] md:flex">
          <Link to="/" className="hover:text-[#1C5B47]">Home</Link>
          <Link to="/shop" className="hover:text-[#1C5B47]">Shop</Link>
          {categories.slice(0, 4).map((c) => (
            <Link key={c._id} to={`/category/${c.slug}`} className="hover:text-[#1C5B47]">
              {c.name}
            </Link>
          ))}
          <Link to="/campaigns" className="hover:text-[#1C5B47]">Offers</Link>
        </nav>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            aria-label="Search"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#132A22] hover:bg-[#1C5B47] hover:text-white"
          >
            <Search className="h-4 w-4" />
          </button>
          <Link
            to={isAuth ? '/account' : '/login'}
            className="hidden h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-[#132A22] hover:bg-[#1C5B47] hover:text-white sm:flex"
          >
            <User className="h-3.5 w-3.5" /> {isAuth ? 'Account' : 'Login'}
          </Link>
          <button
            type="button"
            onClick={openDrawer}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1C5B47] px-3.5 text-xs font-bold text-white"
          >
            <ShoppingBag className="h-3.5 w-3.5" /> {itemCount}
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white md:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="mx-auto mt-2 max-w-[1320px] rounded-2xl border border-[#CBE0D5] bg-white p-4 shadow-lg md:hidden">
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <Link to="/shop" onClick={() => setOpen(false)} className="rounded-full bg-[#1C5B47] px-3.5 py-1.5 text-white">Shop All</Link>
            <Link to="/campaigns" onClick={() => setOpen(false)} className="rounded-full bg-[#DCEEE6] px-3.5 py-1.5 text-[#132A22]">Offers</Link>
            <Link to="/account" onClick={() => setOpen(false)} className="rounded-full bg-slate-100 px-3.5 py-1.5 text-slate-800">Account</Link>
          </div>
        </div>
      )}
    </header>
  );
}

// Editorial Split Monogram Header ('split-nav')
function SplitMonogramHeader() {
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'Atelier';
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const itemCount = useCartStore((s) => s.itemCount);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishCount = useWishlistStore((s) => s.items.length);
  const isAuth = useAuthStore((s) => s.isAuthenticated);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E0D8] bg-white/95 backdrop-blur-md">
      <div className="bg-[#141414] py-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.26em] text-[#FAF8F5]">
        Complimentary Courier Over ৳3,000 · Crafted For Timeless Style
      </div>
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-2 px-4 py-3.5 sm:px-6 lg:grid lg:grid-cols-3 lg:py-4">
        <nav className="flex shrink-0 items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#141414] sm:gap-5 sm:tracking-[0.2em]">
          <Link to="/shop" className="hover:text-[#9C7A54]">
            <span className="sm:hidden">Shop</span>
            <span className="hidden sm:inline">Collection</span>
          </Link>
          <Link to="/campaigns" className="hidden hover:text-[#9C7A54] sm:inline">Lookbook</Link>
          <Link to="/track-order" className="hidden hover:text-[#9C7A54] md:inline">Track</Link>
        </nav>

        <Link to="/" className="flex min-w-0 max-w-full items-center justify-center truncate text-center font-serif text-base tracking-[0.1em] text-[#141414] sm:text-2xl sm:tracking-[0.14em]">
          {logoUrl ? (
            <img src={logoUrl} alt={storeName} className="h-9 max-w-[160px] object-contain" />
          ) : (
            storeName.toUpperCase()
          )}
        </Link>

        <div className="flex shrink-0 items-center justify-end gap-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#141414] sm:gap-4">
          <Link to={isAuth ? '/account' : '/login'} className="hidden hover:text-[#9C7A54] sm:inline">
            {isAuth ? 'Account' : 'Sign In'}
          </Link>
          <Link to="/wishlist" className="relative hover:text-[#9C7A54]" aria-label="Wishlist">
            <Heart className="h-4.5 w-4.5" />
            {wishCount > 0 && <span className="absolute -right-1.5 -top-1.5 h-3.5 min-w-3.5 rounded-full bg-[#9C7A54] px-1 text-center text-[8px] leading-[14px] text-white">{wishCount}</span>}
          </Link>
          <button type="button" onClick={openDrawer} className="inline-flex items-center gap-1.5 hover:text-[#9C7A54]">
            <ShoppingBag className="h-4.5 w-4.5" />
            <span>({itemCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function ThemeBuilderHeader({ variant, template }) {
  if (hasCustomBuilderSections(template)) {
    return (
      <header className="sticky top-0 z-40 w-full shadow-xs">
        <PageBuilderRenderer builderData={template.builderData} />
      </header>
    );
  }
  if (variant === 'megamart') return <MegaBazaarNavbar />;
  if (variant === 'obsidian') return <TechMallNavbar />;
  if (variant === 'citrus-meadow') return <CitrusNavbar />;
  if (variant === 'glass-pill') return <GlassPillHeader />;
  if (variant === 'split-nav') return <SplitMonogramHeader />;
  return <Navbar />;
}
