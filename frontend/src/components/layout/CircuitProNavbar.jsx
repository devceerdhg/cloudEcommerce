import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  MapPin,
  Truck,
  List,
  Phone,
  Flame,
} from 'lucide-react';
import { categoryApi } from '../../api/category.api';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_CIRCUITPRO_CONFIG } from '../../utils/siteThemeDefaults';
import { formatPrice } from '../../utils/formatPrice';
import { useScrollProgress } from '../../hooks/useCircuitScroll';

export function CircuitProNavbar() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState('');
  const [deptOpen, setDeptOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const scrollPct = useScrollProgress();

  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'electro';
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.circuitpro) || DEFAULT_CIRCUITPRO_CONFIG;
  const itemCount = useCartStore((s) => s.itemCount);
  const subtotal = useCartStore((s) => s.subtotal);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'nav-electro'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 60000,
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (selectedCat) params.set('category', selectedCat);
    const qs = params.toString();
    navigate(qs ? `/shop?${qs}` : '/shop');
    setDeptOpen(false);
  };

  const wordmark = storeName.trim().split(/\s+/)[0].toLowerCase();

  return (
    <header className="sticky top-0 z-40 bg-white shadow-[0_6px_24px_-18px_rgba(51,62,72,0.22)]">
      {/* Live Yellow Scroll Progress Bar (useScrollProgress returns 0..1) */}
      <div className="h-[3px] w-full bg-[#F5F5F5]">
        <div
          className="h-full origin-left bg-[#FED700] transition-transform duration-150"
          style={{ transform: `scaleX(${Math.max(0, Math.min(1, scrollPct))})` }}
        />
      </div>

      {/* Slim White Top Utility Bar (Signature Electro) */}
      <div className="hidden border-b border-[#EAEAEA] bg-white sm:block">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-2 text-[12px] text-[#76808A] sm:px-6">
          <p className="truncate font-medium">{cfg.announcementText}</p>
          <div className="flex shrink-0 items-center divide-x divide-[#E0E0E0]">
            <span className="inline-flex items-center gap-1.5 pr-3">
              <MapPin className="h-3.5 w-3.5 text-[#333E48]" /> Store Locator
            </span>
            <Link
              to="/track-order"
              className="inline-flex items-center gap-1.5 px-3 transition hover:text-[#0062BD]"
            >
              <Truck className="h-3.5 w-3.5 text-[#333E48]" /> Track Your Order
            </Link>
            <Link to="/shop" className="px-3 transition hover:text-[#0062BD]">
              Shop
            </Link>
            <Link
              to={isAuthenticated ? '/account' : '/login'}
              className="pl-3 transition hover:text-[#0062BD]"
            >
              {isAuthenticated ? user?.name?.split(' ')[0] || 'My Account' : 'My Account'}
            </Link>
          </div>
        </div>
      </div>

      {/* Main White Electro Header Row */}
      <div className="bg-white">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:py-5">
          {/* Mobile menu + Iconic Wordmark */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#EAEAEA] text-[#333E48] hover:border-[#FED700] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="group flex items-baseline">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName}
                  className="h-9 max-w-[160px] object-contain sm:h-10"
                />
              ) : (
                <>
                  <span className="text-[30px] font-black leading-none tracking-[-0.04em] text-[#333E48] sm:text-[34px]">
                    {wordmark}
                  </span>
                  <span className="ml-0.5 inline-block h-2.5 w-2.5 rounded-full bg-[#FED700] transition-transform duration-300 group-hover:scale-125" />
                </>
              )}
            </Link>
          </div>

          {/* Signature Full-Pill Yellow-Bordered Search Bar w/ Category Select */}
          <form
            onSubmit={handleSearch}
            className="hidden max-w-[660px] flex-1 items-center overflow-hidden rounded-full border-2 border-[#FED700] bg-white lg:flex"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={cfg.searchPlaceholder}
              className="h-10.5 flex-1 bg-transparent px-5 text-[13.5px] text-[#333E48] placeholder:text-[#8E969E] outline-none"
            />
            {categories.length > 0 && (
              <select
                value={selectedCat}
                onChange={(e) => setSelectedCat(e.target.value)}
                aria-label="Filter search by category"
                className="h-10.5 max-w-[165px] cursor-pointer border-l border-[#EAEAEA] bg-transparent px-3 text-[12.5px] font-medium text-[#5A6570] outline-none"
              >
                <option value="">All Categories</option>
                {categories.slice(0, 12).map((c) => (
                  <option key={c._id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="submit"
              aria-label="Search"
              className="inline-flex h-10.5 w-14 items-center justify-center bg-[#FED700] text-[#333E48] transition hover:bg-[#E5C200]"
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={2.5} />
            </button>
          </form>

          {/* Right Utility Icons + Cart Subtotal */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-[#333E48] transition hover:bg-[#F5F5F5]"
            >
              <Heart className="h-[21px] w-[21px]" strokeWidth={1.8} />
              {wishlistCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FED700] px-1 text-[9px] font-black text-[#333E48]">
                  {wishlistCount}
                </span>
              )}
            </Link>
            <Link
              to={isAuthenticated ? '/account' : '/login'}
              aria-label="Account"
              className="hidden h-10 w-10 items-center justify-center rounded-full text-[#333E48] transition hover:bg-[#F5F5F5] sm:inline-flex"
            >
              <User className="h-[21px] w-[21px]" strokeWidth={1.8} />
            </Link>
            <button
              type="button"
              onClick={openDrawer}
              className="group flex items-center gap-2.5 rounded-full px-1.5 py-1 transition hover:bg-[#F8F8F8]"
            >
              <span className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-[#333E48]">
                <ShoppingBag className="h-[22px] w-[22px]" strokeWidth={1.9} />
                <span className="absolute bottom-0 right-0 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-[#FED700] px-1 text-[10px] font-black text-[#333E48] shadow-2xs">
                  {itemCount}
                </span>
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-[10px] font-medium text-[#76808A]">Your Cart</span>
                <span className="block text-[13.5px] font-extrabold leading-tight text-[#333E48]">
                  {formatPrice(subtotal || 0)}
                </span>
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="px-4 pb-3 lg:hidden">
          <form
            onSubmit={handleSearch}
            className="flex items-center overflow-hidden rounded-full border-2 border-[#FED700] bg-white"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={cfg.searchPlaceholder}
              className="h-9.5 flex-1 px-4 text-xs text-[#333E48] outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="inline-flex h-9.5 w-11 items-center justify-center bg-[#FED700] text-[#333E48]"
            >
              <Search className="h-4 w-4" strokeWidth={2.5} />
            </button>
          </form>
        </div>
      </div>

      {/* Bottom Department Bar (Yellow "All Departments" + Crisp Nav Links) */}
      <div className="hidden border-t border-[#EAEAEA] bg-white lg:block">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6">
          <div className="flex items-center gap-7">
            {/* Signature Yellow "All Departments" Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setDeptOpen((v) => !v)}
                className="flex h-11.5 w-[250px] items-center justify-between rounded-t-lg bg-[#FED700] px-4 text-[13.5px] font-extrabold text-[#333E48] transition hover:bg-[#E5C200]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <List className="h-4 w-4" strokeWidth={2.5} />
                  All Departments
                </span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${deptOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {deptOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setDeptOpen(false)} />
                  <div className="absolute left-0 top-full z-20 w-[250px] overflow-hidden rounded-b-xl border border-t-0 border-[#EAEAEA] bg-white shadow-[0_20px_44px_-16px_rgba(51,62,72,0.25)]">
                    <ul className="divide-y divide-[#F0F0F0] py-1">
                      <li>
                        <Link
                          to="/campaigns"
                          onClick={() => setDeptOpen(false)}
                          className="flex items-center justify-between px-4 py-2.5 text-[13px] font-extrabold text-[#D9381E] transition hover:bg-[#FFFBEB]"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Flame className="h-3.5 w-3.5" /> Value of the Day
                          </span>
                          <ChevronRight className="h-3.5 w-3.5 opacity-60" />
                        </Link>
                      </li>
                      <li>
                        <Link
                          to="/shop?sort=popular"
                          onClick={() => setDeptOpen(false)}
                          className="flex items-center justify-between px-4 py-2.5 text-[13px] font-bold text-[#333E48] transition hover:bg-[#FFFBEB]"
                        >
                          Top 100 Offers
                          <ChevronRight className="h-3.5 w-3.5 text-[#9AA2A9]" />
                        </Link>
                      </li>
                      {categories.slice(0, 10).map((cat) => (
                        <li key={cat._id}>
                          <Link
                            to={`/category/${cat.slug}`}
                            onClick={() => setDeptOpen(false)}
                            className="flex items-center justify-between px-4 py-2.5 text-[13px] text-[#4B5563] transition hover:bg-[#F8F8F8] hover:font-semibold hover:text-[#333E48]"
                          >
                            <span className="truncate">{cat.name}</span>
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9AA2A9]" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </div>

            {/* Clean Horizontal Electro Links */}
            <nav className="flex items-center gap-6 text-[13.5px] font-bold text-[#333E48]">
              <Link to="/campaigns" className="inline-flex items-center gap-1 text-[#D9381E] transition hover:opacity-80">
                Super Deals
                <ChevronDown className="h-3.5 w-3.5" />
              </Link>
              <Link to="/shop?sort=popular" className="transition hover:text-[#0062BD]">
                Featured Brands
              </Link>
              <Link to="/shop?sort=rating" className="transition hover:text-[#0062BD]">
                Trending Styles
              </Link>
              <Link to="/shop?sort=newest" className="transition hover:text-[#0062BD]">
                New Arrivals
              </Link>
              <Link to="/track-order" className="transition hover:text-[#0062BD]">
                Track Order
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-4 text-[12px] text-[#5A6570]">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Phone className="h-3.5 w-3.5 text-[#333E48]" /> {cfg.hotlineText}
            </span>
            <span className="text-[#EAEAEA]">|</span>
            <span className="font-semibold text-[#333E48]">Free Shipping on Orders ৳3,000+</span>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-[#333E48]/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#FED700] px-5 py-4 text-[#333E48]">
              <span className="text-lg font-black tracking-tight">{wordmark}.</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/60 text-[#333E48]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <div className="mb-3 space-y-1">
                <Link
                  to="/campaigns"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-lg bg-[#FFFBEB] px-3.5 py-2.5 text-sm font-extrabold text-[#D9381E]"
                >
                  Super Deals <Flame className="h-4 w-4" />
                </Link>
                <Link to="/shop" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3.5 py-2.5 text-sm font-bold text-[#333E48] hover:bg-[#F5F5F5]">
                  All Products
                </Link>
                <Link to="/track-order" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3.5 py-2.5 text-sm font-bold text-[#333E48] hover:bg-[#F5F5F5]">
                  Track Your Order
                </Link>
                <Link to="/account" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3.5 py-2.5 text-sm font-bold text-[#333E48] hover:bg-[#F5F5F5]">
                  My Account
                </Link>
              </div>
              <p className="mt-4 border-t border-[#EAEAEA] pt-3 px-2 text-[11px] font-extrabold uppercase tracking-wider text-[#76808A]">
                All Departments
              </p>
              <div className="mt-1 divide-y divide-[#F0F0F0]">
                {categories.map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/category/${cat.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between px-3 py-2.5 text-sm text-[#4B5563] hover:text-[#0062BD]"
                  >
                    <span>{cat.name}</span>
                    <ChevronRight className="h-3.5 w-3.5 text-[#9AA2A9]" />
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
