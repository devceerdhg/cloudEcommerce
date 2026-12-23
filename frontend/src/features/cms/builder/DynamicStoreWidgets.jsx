import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Leaf,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  ShoppingBasket,
  ShoppingCart,
  Star,
  Truck,
  User,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { categoryApi } from '../../../api/category.api';
import { productApi } from '../../../api/product.api';
import { ProductCard } from '../../../components/shop/ProductCard';
import { useCartStore } from '../../../store/cartStore';
import { useAuthStore } from '../../../store/authStore';
import { useWishlistStore } from '../../../store/wishlistStore';
import { useAdminMockStore } from '../../../store/adminMockStore';
import { firstAllowedAdminRoute, isBackofficeUser } from '../../../utils/permissions';
import { DEFAULT_PRODUCT_IMAGE } from '../../../utils/defaultImages';

// 1. Live Posts / Blog Grid
export function PostsGridWidget({ content = {}, isEditing = false }) {
  const limit = Number(content.limit) || 3;
  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['cms', 'public', 'posts-widget'],
    queryFn: () => adminApi.getPublicCmsPosts(),
    staleTime: 60 * 1000,
  });

  const visible = posts.slice(0, limit);
  return (
    <div className="space-y-4">
      {content.title && (
        <h3 className="font-serif text-xl font-bold text-[#1F171A] sm:text-2xl">
          {content.title}
        </h3>
      )}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-2xl bg-[#F1EAE8]" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D8CDD0] bg-[#FAF7F5] p-8 text-center text-xs text-[#6B5E62]">
          No published posts yet. Add posts under CMS → Posts &amp; Updates.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((post) => (
            <Link
              key={post._id}
              to={isEditing ? '#' : `/updates/${post.slug}`}
              className="group overflow-hidden rounded-2xl border border-[#EAE2E4] bg-white transition hover:border-[#B76E79]"
            >
              {post.coverImage && (
                <div className="aspect-video overflow-hidden bg-[#FAF7F5]">
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    className="h-full w-full object-cover transition group-hover:scale-105"
                  />
                </div>
              )}
              <div className="p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#B76E79]">
                  {post.category || 'Updates'}
                </span>
                <h4 className="mt-1 line-clamp-2 text-sm font-bold text-[#1F171A]">
                  {post.title}
                </h4>
                {post.excerpt && (
                  <p className="mt-1 line-clamp-2 text-xs text-[#6B5E62]">{post.excerpt}</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

// 2. Live Product Carousel
export function ProductCarouselWidget({ content = {}, isEditing = false }) {
  const limit = Number(content.limit) || 8;
  const { data } = useQuery({
    queryKey: ['cms-widget-carousel', content.category, limit],
    queryFn: () =>
      productApi.getProducts({
        limit,
        ...(content.category ? { category: content.category } : {}),
      }),
    staleTime: 60 * 1000,
  });
  const products = Array.isArray(data?.products) ? data.products : [];

  return (
    <div className="space-y-3">
      {content.title && (
        <h3 className="font-serif text-xl font-bold text-[#1F171A] sm:text-2xl">
          {content.title}
        </h3>
      )}
      <div
        className={`flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory ${
          isEditing ? 'pointer-events-none' : ''
        }`}
      >
        {products.length === 0 ? (
          <div className="w-full rounded-2xl border border-dashed border-[#D8CDD0] bg-[#FAF7F5] p-8 text-center text-xs text-[#6B5E62]">
            Loading products carousel...
          </div>
        ) : (
          products.map((p) => (
            <div key={p._id} className="w-[220px] shrink-0 snap-start sm:w-[250px]">
              <ProductCard product={p} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// 3. Standalone Add to Cart Button
export function AddToCartWidget({ content = {}, isEditing = false }) {
  const addItem = useCartStore((s) => s.addItem);
  const [qty, setQty] = useState(1);
  const slug = String(content.productSlug || '').trim();

  const { data } = useQuery({
    queryKey: ['cms-widget-atc', slug],
    queryFn: () => productApi.getProductBySlug(slug),
    enabled: Boolean(slug),
  });
  const product = data?.product || data;

  const handleAdd = async () => {
    if (isEditing) return;
    if (!product?._id) {
      toast.error('Set a valid Product Slug in Inspector');
      return;
    }
    try {
      await addItem(product, qty);
      toast.success(`Added ${qty} × ${product.name}`);
    } catch {
      toast.error('Could not add to cart');
    }
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center overflow-hidden rounded-full border border-[#EAE2E4] bg-white">
        <button
          type="button"
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          className="px-3 py-2 text-xs font-bold hover:bg-[#FAF7F5]"
        >
          -
        </button>
        <span className="px-2.5 text-xs font-semibold">{qty}</span>
        <button
          type="button"
          onClick={() => setQty((q) => q + 1)}
          className="px-3 py-2 text-xs font-bold hover:bg-[#FAF7F5]"
        >
          +
        </button>
      </div>
      <button
        type="button"
        onClick={handleAdd}
        className="inline-flex items-center gap-2 rounded-full bg-[#1F171A] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#B76E79]"
      >
        <ShoppingCart className="h-3.5 w-3.5" />
        {content.label || 'Add to Cart'}
      </button>
    </div>
  );
}

// 4. Product Image & Gallery Widget
export function ProductGalleryWidget({ content = {} }) {
  const slug = String(content.productSlug || '').trim();
  const [activeIdx, setActiveIdx] = useState(0);
  const { data } = useQuery({
    queryKey: ['cms-widget-gallery', slug],
    queryFn: () => productApi.getProductBySlug(slug),
    enabled: Boolean(slug),
  });
  const product = data?.product || data;
  const images = product?.images?.length ? product.images : [{ url: DEFAULT_PRODUCT_IMAGE }];
  const safe = activeIdx >= images.length ? 0 : activeIdx;

  return (
    <div className="space-y-2.5">
      <div className="overflow-hidden rounded-2xl border border-[#EAE2E4] bg-[#FAF7F5]">
        <img
          src={images[safe]?.url || DEFAULT_PRODUCT_IMAGE}
          alt={product?.name || 'Product'}
          className="aspect-square w-full object-cover"
        />
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActiveIdx(i)}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                i === safe ? 'border-[#B76E79]' : 'border-transparent opacity-70'
              }`}
            >
              <img src={img.url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// 5. Cart / Actions Cluster Widget (exact theme parity: Wishlist, Admin, Account, Logout & Basket)
export function CartIconWidget({ content = {}, isEditing = false }) {
  const navigate = useNavigate();
  const items = useCartStore((s) => s.items || []);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items?.length || 0);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const count = items.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);

  const label = content.label ?? 'Cart';
  const showLabel = content.showLabel !== false;
  const showWishlist = Boolean(content.showWishlist);
  const showAccount = Boolean(content.showAccount);
  const buttonBg = content.buttonBg || '#FFFFFF';
  const buttonColor = content.buttonColor || '#1F171A';
  const borderColor = content.borderColor || '#EAE2E4';
  const iconColor = content.iconColor || '#B76E79';
  const badgeBg = content.badgeBg || '#1F171A';
  const badgeColor = content.badgeColor || '#FFFFFF';
  const isBasket = content.iconStyle === 'basket';
  const CartGlyph = isBasket ? ShoppingBasket : ShoppingBag;
  const outlineInk = buttonColor === '#FFFFFF' ? '#1F3314' : buttonColor;
  const isSolidButton = buttonBg && buttonBg.toLowerCase() !== '#ffffff' && buttonBg.toLowerCase() !== 'transparent';

  const handleLogout = async () => {
    if (isEditing) return;
    await logout();
    toast.success('Logged out');
    navigate('/login');
  };

  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5 sm:flex-nowrap sm:gap-2">
      {showWishlist && (
        <Link
          to={isEditing ? '#' : '/wishlist'}
          style={{ borderColor, color: outlineInk }}
          className="relative hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border bg-white transition hover:bg-black/5 sm:flex"
          aria-label="Wishlist"
        >
          <Heart className="h-4 w-4" />
          {wishlistCount > 0 && (
            <span
              style={{ backgroundColor: badgeBg, color: badgeColor }}
              className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-extrabold"
            >
              {wishlistCount}
            </span>
          )}
        </Link>
      )}
      {showAccount && isAuthenticated ? (
        <>
          {isBackofficeUser(user) && (
            <Link
              to={isEditing ? '#' : firstAllowedAdminRoute(user)}
              style={{ backgroundColor: '#EFF5E8', color: isSolidButton ? buttonBg : '#5F9C3F', borderColor }}
              className="hidden shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold transition hover:opacity-85 lg:inline-flex"
            >
              Admin
            </Link>
          )}
          <Link
            to={isEditing ? '#' : '/account'}
            style={{ borderColor, color: outlineInk }}
            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border bg-white transition hover:bg-black/5 sm:flex"
            aria-label="Account"
          >
            <User className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            style={{ color: '#4E6542' }}
            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full transition hover:bg-black/5 lg:flex"
            aria-label="Logout"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </>
      ) : showAccount ? (
        <Link
          to={isEditing ? '#' : '/login'}
          style={{ borderColor, color: outlineInk }}
          className="hidden h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border bg-white px-4 text-xs font-bold transition hover:bg-black/5 sm:inline-flex"
        >
          <User className="h-3.5 w-3.5" />
          <span>Sign In</span>
        </Link>
      ) : null}
      <button
        type="button"
        onClick={() => !isEditing && openDrawer?.()}
        style={{
          backgroundColor: buttonBg,
          color: buttonColor,
          ...(isSolidButton ? {} : { borderColor }),
        }}
        className={`relative inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-xs font-bold shadow-sm transition hover:opacity-90 ${
          isSolidButton ? '' : 'border'
        }`}
      >
        <CartGlyph className="h-4 w-4" style={{ color: iconColor }} />
        {showLabel && <span className="hidden sm:inline">{label}</span>}
        <span
          style={{ backgroundColor: badgeBg, color: badgeColor }}
          className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold"
        >
          {count}
        </span>
      </button>
    </div>
  );
}

// 5b. Live Site Logo & Brand Identity Widget
export function SiteLogoWidget({ content = {}, isEditing = false }) {
  const storeName = useAdminMockStore((s) => s.generalSettings?.storeName) || 'Store';
  const logoUrl = useAdminMockStore((s) => s.generalSettings?.logoUrl);

  const logoHeight = Number(content.logoHeight) || 36;
  const showStoreName = content.showStoreName !== false;
  const subtitle = content.subtitle ?? '';
  const nameColor = content.nameColor || '#1F171A';
  const subtitleColor = content.subtitleColor || '#6B5E62';
  const badgeBg = content.badgeBg || '#5F9C3F';
  const badgeColor = content.badgeColor || '#FFE134';

  return (
    <Link to={isEditing ? '#' : '/'} className="inline-flex items-center gap-2.5">
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={storeName}
          style={{ maxHeight: `${logoHeight}px` }}
          className="w-auto max-w-[180px] object-contain"
        />
      ) : (
        <span
          style={{ backgroundColor: badgeBg, color: badgeColor }}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-sm"
        >
          <Leaf className="h-5 w-5" />
        </span>
      )}
      {(!logoUrl || showStoreName) && (
        <span className="flex shrink-0 flex-col leading-tight">
          <span
            style={{ color: nameColor }}
            className="whitespace-nowrap font-serif text-lg font-bold tracking-tight sm:text-xl"
          >
            {storeName}
          </span>
          {subtitle && (
            <span
              style={{ color: subtitleColor }}
              className="hidden whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.14em] sm:block"
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </Link>
  );
}

// 6. Live Search Bar Widget (configurable colors & fixed ?q= param)
export function SearchBarWidget({ content = {}, isEditing = false }) {
  const navigate = useNavigate();
  const [term, setTerm] = useState('');

  const borderColor = content.borderColor || '#EAE2E4';
  const bgColor = content.bgColor || '#FFFFFF';
  const textColor = content.textColor || '#1F171A';
  const iconColor = content.iconColor || '#6B5E62';
  const buttonBg = content.buttonBg || '#1F171A';
  const buttonColor = content.buttonColor || '#FFFFFF';
  const buttonLabel = content.buttonLabel || 'Search';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isEditing || !term.trim()) return;
    navigate(`/shop?q=${encodeURIComponent(term.trim())}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{ borderColor, backgroundColor: bgColor }}
      className="flex w-full items-center overflow-hidden rounded-full border-2 pl-4 pr-1 transition focus-within:bg-white"
    >
      <Search className="h-4 w-4 shrink-0" style={{ color: iconColor }} />
      <input
        type="search"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder={content.placeholder || 'Search products, categories...'}
        style={{ color: textColor }}
        className="h-10 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-slate-400"
      />
      <button
        type="submit"
        style={{ backgroundColor: buttonBg, color: buttonColor }}
        className="h-8 shrink-0 rounded-full px-5 text-xs font-extrabold transition hover:brightness-95"
      >
        {buttonLabel}
      </button>
    </form>
  );
}

// 7. Dynamic Navigation Menu Widget (supports dropdown sub-menus, logo, search, cart & mobile drawer)
export function NavMenuWidget({ content = {}, style = {}, isEditing = false }) {
  const location = content.location || 'HEADER';
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const showCategories = Boolean(content.showCategories);
  const { data } = useQuery({
    queryKey: ['cms', 'public', 'bootstrap'],
    queryFn: () => adminApi.getPublicCmsBootstrap(),
    staleTime: 60 * 1000,
    enabled: !showCategories && (!Array.isArray(content.items) || content.items.length === 0),
  });
  const { data: catData } = useQuery({
    queryKey: ['builder-nav-categories'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 5 * 60 * 1000,
    enabled: showCategories,
  });

  const liveCats = (Array.isArray(catData?.categories)
    ? catData.categories
    : Array.isArray(catData)
      ? catData
      : []
  ).slice(0, Number(content.limit) || 7);

  const cmsItems = data?.menus?.[location]?.items || [];
  const items = showCategories
    ? [
        ...(content.allItemsLabel !== ''
          ? [{ id: 'all-items', label: content.allItemsLabel || 'All Fresh Items', url: '/shop' }]
          : []),
        ...liveCats.map((c) => ({ id: c._id, label: c.name, url: `/category/${c.slug}` })),
      ]
    : Array.isArray(content.items) && content.items.length > 0
      ? content.items
      : cmsItems;

  const textColor = style.color || '#1F171A';
  const bgColor = style.backgroundColor || 'transparent';
  const accentColor = content.accentColor || '#C25972';
  const showBrand = Boolean(content.brandText || content.showLogo);
  const showActions = Boolean(content.showSearch || content.showCart || content.ctaLabel);

  const renderHref = (url) => (isEditing ? '#' : url || '/');

  return (
    <div
      className="w-full rounded-xl"
      style={{ backgroundColor: bgColor, color: textColor }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 py-1">
        {showBrand && (
          <Link
            to={renderHref('/')}
            className="flex shrink-0 items-center gap-2 font-serif text-base font-bold tracking-tight"
            style={{ color: textColor }}
          >
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white"
              style={{ backgroundColor: accentColor }}
            >
              {(content.brandText || 'S').slice(0, 1).toUpperCase()}
            </span>
            <span className="leading-tight">
              <span className="block">{content.brandText || 'Store'}</span>
              {content.brandSubtext && (
                <span className="block font-sans text-[10px] font-medium opacity-70">
                  {content.brandSubtext}
                </span>
              )}
            </span>
          </Link>
        )}

        <nav className={`hidden flex-nowrap items-center overflow-x-auto md:flex ${showCategories ? 'gap-6 py-1.5' : 'gap-1'}`}>
          {items.length === 0 ? (
            <span className="text-xs opacity-60">No menu items for {location}</span>
          ) : (
            items.map((it, idx) => {
              const id = it.id || `${it.label}-${idx}`;
              const children = Array.isArray(it.children) ? it.children : [];
              const hasChildren = children.length > 0;
              const isOpen = openDropdownId === id;

              return (
                <div
                  key={id}
                  className="relative"
                  onMouseEnter={() => hasChildren && setOpenDropdownId(id)}
                  onMouseLeave={() => hasChildren && setOpenDropdownId(null)}
                >
                  {hasChildren ? (
                    <button
                      type="button"
                      onClick={() => setOpenDropdownId(isOpen ? null : id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold transition hover:opacity-80"
                      style={{ color: textColor }}
                    >
                      <span>{it.label}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                  ) : String(it.url || '').startsWith('#') && !isEditing ? (
                    <a
                      href={it.url}
                      onClick={(e) => {
                        const el = document.getElementById(String(it.url).slice(1));
                        if (el) {
                          e.preventDefault();
                          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }}
                      className="inline-flex items-center rounded-lg px-2.5 py-2 text-xs font-semibold transition hover:opacity-80"
                      style={{ color: textColor }}
                    >
                      {it.label}
                    </a>
                  ) : (
                      <Link
                        to={renderHref(it.url)}
                        className={`inline-flex shrink-0 items-center whitespace-nowrap text-xs transition hover:opacity-75 ${
                          showCategories ? 'py-0.5' : 'rounded-lg px-2.5 py-2'
                        } ${it.id === 'all-items' ? 'font-extrabold' : 'font-semibold'}`}
                        style={{ color: it.id === 'all-items' ? accentColor : textColor }}
                      >
                        {it.label}
                      </Link>
                  )}

                  {hasChildren && isOpen && (
                    <div className="absolute left-0 top-full z-40 min-w-[190px] pt-1">
                      <div className="overflow-hidden rounded-xl border border-[#E6DCDF] bg-white py-1.5 text-[#1F171A] shadow-xl">
                        {children.map((ch, cIdx) => (
                          <Link
                            key={ch.id || `${ch.label}-${cIdx}`}
                            to={renderHref(ch.url)}
                            onClick={() => setOpenDropdownId(null)}
                            className="block px-3.5 py-2 text-xs font-medium transition hover:bg-[#F9EEF1] hover:text-[#C25972]"
                          >
                            {ch.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </nav>

        <div className="flex items-center gap-2">
          {showActions && (
            <>
              {content.showSearch && (
                <Link
                  to={renderHref('/shop')}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-current/15 transition hover:bg-black/5"
                  title="Search"
                >
                  <Search className="h-4 w-4" />
                </Link>
              )}
              {content.showCart && (
                <Link
                  to={renderHref('/cart')}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-current/15 transition hover:bg-black/5"
                  title="Cart"
                >
                  <ShoppingBag className="h-4 w-4" />
                </Link>
              )}
              {content.ctaLabel && (
                <Link
                  to={renderHref(content.ctaUrl || '#funnel-checkout')}
                  className="hidden shrink-0 items-center whitespace-nowrap rounded-full px-3.5 py-0.5 text-[11px] font-extrabold transition hover:brightness-95 sm:inline-flex"
                  style={{
                    backgroundColor: content.ctaBg || accentColor,
                    color: content.ctaColor || '#FFFFFF',
                  }}
                >
                  {content.ctaLabel}
                </Link>
              )}
            </>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-current/15 md:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mt-2 space-y-1 border-t border-current/10 pt-2 md:hidden">
          {items.map((it, idx) => {
            const children = Array.isArray(it.children) ? it.children : [];
            return (
              <div key={it.id || idx} className="space-y-0.5">
                <Link
                  to={renderHref(it.url)}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg px-2.5 py-2 text-xs font-semibold hover:bg-black/5"
                >
                  {it.label}
                </Link>
                {children.length > 0 && (
                  <div className="space-y-0.5 pl-4">
                    {children.map((ch, cIdx) => (
                      <Link
                        key={ch.id || cIdx}
                        to={renderHref(ch.url)}
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-lg px-2.5 py-1.5 text-[11px] opacity-80 hover:bg-black/5"
                      >
                        — {ch.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// 8. Login / Account Widget
export function LoginBoxWidget({ isEditing = false }) {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <div className="rounded-2xl border border-[#EAE2E4] bg-white p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FAF7F5] text-[#B76E79]">
          <User className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-bold text-[#1F171A]">
            {isAuthenticated ? `Welcome, ${user?.name || 'Member'}` : 'Member Account'}
          </p>
          <p className="text-[11px] text-[#6B5E62]">
            {isAuthenticated ? 'Manage orders & wishlist' : 'Sign in to track your orders'}
          </p>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Link
          to={isEditing ? '#' : isAuthenticated ? '/account' : '/login'}
          className="flex-1 rounded-full bg-[#1F171A] py-2 text-center text-xs font-semibold text-white hover:bg-[#B76E79]"
        >
          {isAuthenticated ? 'My Account' : 'Sign In'}
        </Link>
        {!isAuthenticated && (
          <Link
            to={isEditing ? '#' : '/register'}
            className="flex-1 rounded-full border border-[#EAE2E4] py-2 text-center text-xs font-semibold text-[#1F171A] hover:border-[#1F171A]"
          >
            Register
          </Link>
        )}
      </div>
    </div>
  );
}

// 9. Testimonial Carousel
export function TestimonialCarouselWidget({ content = {} }) {
  const items = Array.isArray(content.items) && content.items.length
    ? content.items
    : [
        { quote: 'Loved the packaging and fast delivery!', author: 'Farhana Akter', role: 'Dhaka' },
        { quote: 'Premium quality jewelry at fair prices.', author: 'Sadia Islam', role: 'Chattogram' },
        { quote: 'Ordered twice already, super satisfied.', author: 'Nusrat Jahan', role: 'Sylhet' },
      ];
  const [idx, setIdx] = useState(0);
  const safe = idx >= items.length ? 0 : idx;
  const cur = items[safe];

  return (
    <div className="relative rounded-3xl border border-[#EAE2E4] bg-white px-8 py-8 text-center shadow-2xs">
      <div className="flex justify-center gap-0.5 text-amber-500">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} className="h-4 w-4 fill-current" />
        ))}
      </div>
      <p className="mx-auto mt-4 max-w-xl font-serif text-xl italic text-[#1F171A]">
        &ldquo;{cur.quote}&rdquo;
      </p>
      <p className="mt-4 text-xs font-bold text-[#1F171A]">{cur.author}</p>
      <p className="text-[11px] text-[#6B5E62]">{cur.role}</p>
      {items.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => setIdx((safe - 1 + items.length) % items.length)}
            className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full border border-[#EAE2E4] bg-white p-1.5 hover:bg-[#FAF7F5]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIdx((safe + 1) % items.length)}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full border border-[#EAE2E4] bg-white p-1.5 hover:bg-[#FAF7F5]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}
    </div>
  );
}

// 10. Customer Reviews Summary Display
export function ReviewsDisplayWidget({ content = {} }) {
  const avg = Number(content.rating) || 4.9;
  const total = Number(content.totalReviews) || 328;
  return (
    <div className="rounded-2xl border border-[#EAE2E4] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-serif text-4xl font-bold text-[#1F171A]">{avg.toFixed(1)}</p>
          <div className="mt-1 flex gap-0.5 text-amber-500">
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} className="h-3.5 w-3.5 fill-current" />
            ))}
          </div>
          <p className="mt-1 text-[11px] text-[#6B5E62]">Based on {total} verified reviews</p>
        </div>
        <div className="min-w-[180px] flex-1 space-y-1.5 text-[11px]">
          {[
            [5, 84],
            [4, 12],
            [3, 3],
            [2, 1],
            [1, 0],
          ].map(([star, pct]) => (
            <div key={star} className="flex items-center gap-2">
              <span className="w-6 font-semibold text-[#1F171A]">{star}★</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EFE6E8]">
                <div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
              </div>
              <span className="w-8 text-right text-[#6B5E62]">{pct}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// 11. SVG Charts Widget (Bar / Donut)
export function ChartsWidget({ content = {} }) {
  const data = Array.isArray(content.data) && content.data.length
    ? content.data
    : [
        { label: 'Q1', value: 65 },
        { label: 'Q2', value: 82 },
        { label: 'Q3', value: 54 },
        { label: 'Q4', value: 95 },
      ];
  const max = Math.max(1, ...data.map((d) => Number(d.value) || 0));

  return (
    <div className="rounded-2xl border border-[#EAE2E4] bg-white p-5">
      {content.title && (
        <h4 className="mb-4 text-sm font-bold text-[#1F171A]">{content.title}</h4>
      )}
      <div className="flex h-40 items-end justify-around gap-3 border-b border-[#EAE2E4] px-2 pb-2">
        {data.map((d, i) => {
          const pct = Math.round(((Number(d.value) || 0) / max) * 100);
          return (
            <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <span className="text-[10px] font-bold text-[#1F171A]">{d.value}</span>
              <div
                className="w-full max-w-[44px] rounded-t-lg bg-[#B76E79] transition-all"
                style={{ height: `${Math.max(8, pct)}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-around text-[11px] font-semibold text-[#6B5E62]">
        {data.map((d, i) => (
          <span key={i}>{d.label}</span>
        ))}
      </div>
    </div>
  );
}

// 12. Order Tracking Widget
export function OrderTrackingWidget({ content = {}, isEditing = false }) {
  const navigate = useNavigate();
  const [orderNo, setOrderNo] = useState('');

  const handleTrack = (e) => {
    e.preventDefault();
    if (isEditing || !orderNo.trim()) return;
    navigate(`/orders/${encodeURIComponent(orderNo.trim())}`);
  };

  return (
    <form
      onSubmit={handleTrack}
      className="space-y-3 rounded-2xl border border-[#EAE2E4] bg-white p-5"
    >
      <div className="flex items-center gap-2 text-sm font-bold text-[#1F171A]">
        <Truck className="h-4 w-4 text-[#B76E79]" />
        <span>{content.title || 'Track Your Order'}</span>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={orderNo}
          onChange={(e) => setOrderNo(e.target.value)}
          placeholder="Enter Order Number (e.g. ORD-10023)"
          className="min-h-[40px] flex-1 rounded-xl border border-[#EAE2E4] px-3 text-xs outline-none focus:border-[#B76E79]"
        />
        <button
          type="submit"
          className="rounded-xl bg-[#1F171A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#B76E79]"
        >
          Track Order
        </button>
      </div>
    </form>
  );
}
