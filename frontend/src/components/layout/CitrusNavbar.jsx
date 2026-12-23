import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronDown,
  Flame,
  Gift,
  Heart,
  Leaf,
  Menu,
  Phone,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Sparkles,
  Sun,
  Tag,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react';
import { apiClient } from '../../api/axios';
import { categoryApi } from '../../api/category.api';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_CITRUS_CONFIG } from '../../utils/siteThemeDefaults';
import { getThemeIcon } from '../common/StyledControls';

const formatBDT = (n) => `৳${Number(n || 0).toLocaleString('en-BD')}`;

export function CitrusNavbar() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const cartItems = useCartStore((s) => s.items);
  const itemCount = useCartStore((s) => s.itemCount);
  const subtotal = useCartStore((s) => s.subtotal);
  const removeItem = useCartStore((s) => s.removeItem);
  const openDrawer = useCartStore((s) => s.openDrawer);

  const wishlistCount = useWishlistStore((s) => s.items.length);
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const ctr = useAdminMockStore((s) => s.siteThemeConfig?.citrus) || DEFAULT_CITRUS_CONFIG;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [miniCartOpen, setMiniCartOpen] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [expandedMobileId, setExpandedMobileId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [headerHidden, setHeaderHidden] = useState(false);

  const miniCartRef = useRef(null);
  const lastScrollYRef = useRef(0);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMiniCartOpen(false);
    setOpenDropdownId(null);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!miniCartOpen) return;
    const onOutside = (e) => {
      if (miniCartRef.current && !miniCartRef.current.contains(e.target)) {
        setMiniCartOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [miniCartOpen]);

  const { data: catData } = useQuery({
    queryKey: ['citrus-nav-categories'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: cmsBootstrap } = useQuery({
    queryKey: ['cms', 'public', 'bootstrap'],
    queryFn: async () => {
      try {
        const { data } = await apiClient.get('/cms/public/bootstrap');
        return data?.data || null;
      } catch {
        return null;
      }
    },
    staleTime: 60 * 1000,
  });

  // Base Palette
  const primary = ctr.primaryColor || '#5F9C3F';
  const secondary = ctr.secondaryColor || '#7BB662';
  const accent = ctr.accentColor || '#F5BD1E';
  const sun = ctr.sunColor || '#FFE134';
  const tint = ctr.tintColor || '#EFF5E8';
  const line = ctr.lineColor || '#D6E4C9';
  const ink = ctr.inkColor || '#1F3314';
  const muted = ctr.mutedColor || '#4E6542';

  // Announcement Bar
  const showAnnouncementBar = ctr.showAnnouncementBar !== false;
  const showHotline = ctr.showHotline !== false;
  const annBgStart = ctr.announcementBgColor || primary;
  const annBgEnd = ctr.announcementBgEndColor || secondary;
  const annTextColor = ctr.announcementTextColor || '#FFFFFF';
  const annIconColor = ctr.announcementIconColor || sun;
  const annIconKey = ctr.announcementIcon ?? 'sun';
  const AnnIcon = getThemeIcon(annIconKey, Sun);
  const hotlineTextColor = ctr.hotlineTextColor || annTextColor;
  const hotlineIconColor = ctr.hotlineIconColor || annIconColor;

  // Main Header
  const headerBgColor = ctr.headerBgColor || '#FFFFFF';
  const headerBehavior = ['regular', 'sticky', 'semi-sticky'].includes(ctr.headerBehavior)
    ? ctr.headerBehavior
    : 'sticky';
  const brandSubtitle = ctr.brandSubtitle ?? 'Fresh Organic Market';
  const logoMaxHeight = Number(ctr.logoMaxHeight) || 36;

  // Smart hide/show scroll handler for Semi-Sticky header mode
  useEffect(() => {
    if (headerBehavior !== 'semi-sticky') {
      setHeaderHidden(false);
      return;
    }

    lastScrollYRef.current = window.scrollY || 0;
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const currentY = window.scrollY || 0;
        const delta = currentY - lastScrollYRef.current;

        if (currentY <= 80 || mobileMenuOpen || miniCartOpen) {
          setHeaderHidden(false);
        } else if (delta > 6) {
          setHeaderHidden(true);
        } else if (delta < -6) {
          setHeaderHidden(false);
        }

        lastScrollYRef.current = currentY;
        ticking = false;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [headerBehavior, mobileMenuOpen, miniCartOpen]);

  // Search Bar
  const searchBgColor = ctr.searchBgColor || '#FAFBF2';
  const searchTextColor = ctr.searchTextColor || ink;
  const searchBorderColor = ctr.searchBorderColor || secondary;
  const searchIconColor = ctr.searchIconColor || primary;
  const searchBtnBgColor = ctr.searchBtnBgColor || accent;
  const searchBtnTextColor = ctr.searchBtnTextColor || ink;

  // Action Buttons
  const favBgColor = ctr.favBgColor || '#FFFFFF';
  const favIconColor = ctr.favIconColor || ink;
  const favBorderColor = ctr.favBorderColor || line;
  const favBorderWidth = Number(ctr.favBorderWidth ?? 1);
  const favBadgeBgColor = ctr.favBadgeBgColor || accent;
  const favBadgeTextColor = ctr.favBadgeTextColor || ink;

  const accountBgColor = ctr.accountBgColor || '#FFFFFF';
  const accountIconColor = ctr.accountIconColor || ink;
  const accountBorderColor = ctr.accountBorderColor || line;
  const accountBorderWidth = Number(ctr.accountBorderWidth ?? 1);

  const cartBehavior = ctr.cartBehavior === 'default' ? 'default' : 'mini';
  const cartBgColor = ctr.cartBgColor || primary;
  const cartIconColor = ctr.cartIconColor || '#FFFFFF';
  const cartBorderColor = ctr.cartBorderColor || primary;
  const cartBorderWidth = Number(ctr.cartBorderWidth ?? 0);
  const cartBadgeBgColor = ctr.cartBadgeBgColor || sun;
  const cartBadgeTextColor = ctr.cartBadgeTextColor || ink;

  // Mini Cart Dropdown
  const miniCartTitle = ctr.miniCartTitle || 'My Cart';
  const miniCartEmptyText = ctr.miniCartEmptyText || 'Your cart is empty.';
  const miniCartBgColor = ctr.miniCartBgColor || '#FFFFFF';
  const miniCartTextColor = ctr.miniCartTextColor || ink;
  const miniCartMutedColor = ctr.miniCartMutedColor || muted;
  const miniCartBorderColor = ctr.miniCartBorderColor || line;
  const miniCartBorderWidth = Number(ctr.miniCartBorderWidth ?? 1);
  const miniCartRadius = Number(ctr.miniCartRadius ?? 14);
  const miniCartRemoveColor = ctr.miniCartRemoveColor || '#E11D48';
  const miniCartViewLabel = ctr.miniCartViewLabel || 'View Cart';
  const miniCartViewBgColor = ctr.miniCartViewBgColor || '#FFFFFF';
  const miniCartViewTextColor = ctr.miniCartViewTextColor || miniCartTextColor;
  const miniCartViewBorderColor = ctr.miniCartViewBorderColor || miniCartBorderColor;
  const miniCartCheckoutLabel = ctr.miniCartCheckoutLabel || 'Checkout';
  const miniCartCheckoutBgColor = ctr.miniCartCheckoutBgColor || cartBgColor;
  const miniCartCheckoutTextColor = ctr.miniCartCheckoutTextColor || cartIconColor;
  const miniCartShowImages = ctr.miniCartShowImages !== false;
  const miniCartShowRemove = ctr.miniCartShowRemove !== false;

  // Sub-Header & Menu
  const showCategoryStrip = ctr.showCategoryStrip !== false;
  const subHeaderMenuSource = ctr.subHeaderMenuSource || 'categories';
  const subHeaderBgColor = ctr.subHeaderBgColor || tint;
  const subHeaderTextColor = ctr.subHeaderTextColor || muted;
  const subHeaderHoverColor = ctr.subHeaderHoverColor || primary;
  const subHeaderBorderColor = ctr.subHeaderBorderColor || line;

  // Sub-menu Dropdown
  const submenuBgColor = ctr.submenuBgColor || '#FFFFFF';
  const submenuTextColor = ctr.submenuTextColor || ink;
  const submenuHoverBgColor = ctr.submenuHoverBgColor || tint;
  const submenuHoverTextColor = ctr.submenuHoverTextColor || primary;
  const submenuBorderColor = ctr.submenuBorderColor || line;
  const submenuRadius = Number(ctr.submenuRadius ?? 14);

  // CTA Button
  const showHeaderCta = ctr.showHeaderCta !== false && Boolean(ctr.headerCtaLabel ?? 'Honey Deals');
  const headerCtaLabel = ctr.headerCtaLabel ?? 'Honey Deals';
  const headerCtaUrl = ctr.headerCtaUrl || '/campaigns';
  const headerCtaBgColor = ctr.headerCtaBgColor || accent;
  const headerCtaTextColor = ctr.headerCtaTextColor || ink;
  const headerCtaBorderColor = ctr.headerCtaBorderColor || accent;
  const headerCtaBorderWidth = Number(ctr.headerCtaBorderWidth ?? 0);
  const headerCtaRadius = Number(ctr.headerCtaRadius ?? 999);

  // Hamburger & Mobile Menu
  const hamburgerBgColor = ctr.hamburgerBgColor || '#FFFFFF';
  const hamburgerIconColor = ctr.hamburgerIconColor || ink;
  const hamburgerBorderColor = ctr.hamburgerBorderColor || line;
  const hamburgerBorderWidth = Number(ctr.hamburgerBorderWidth ?? 1);
  const hamburgerRadius = Number(ctr.hamburgerRadius ?? 12);
  const mobileMenuStyle = ctr.mobileMenuStyle === 'dropdown' ? 'dropdown' : 'slide';
  const mobileMenuSource = ctr.mobileMenuSource || 'same';
  const mobileMenuBgColor = ctr.mobileMenuBgColor || '#FFFFFF';
  const mobileMenuTextColor = ctr.mobileMenuTextColor || ink;
  const mobileMenuSubTextColor = ctr.mobileMenuSubTextColor || muted;
  const mobileMenuHoverColor = ctr.mobileMenuHoverColor || primary;
  const mobileMenuBorderColor = ctr.mobileMenuBorderColor || line;
  const mobileMenuShowSearch = ctr.mobileMenuShowSearch !== false;
  const mobileMenuShowCta = ctr.mobileMenuShowCta !== false && showHeaderCta;
  const mobileMenuShowAccount = ctr.mobileMenuShowAccount !== false;

  // Build navigation items (either assigned CMS Menu or live Categories tree with parent->child sub-menus)
  const navItems = useMemo(() => {
    const rawCats = Array.isArray(catData?.categories)
      ? catData.categories
      : Array.isArray(catData)
      ? catData
      : [];

    const normalizeMenuItems = (items = [], depth = 0) => {
      if (!Array.isArray(items) || depth > 5) return [];
      return items.map((item) => ({
        id: item.id || item.url,
        label: item.label,
        url: item.url || '/shop',
        badge: item.badge || '',
        openInNewTab: Boolean(item.openInNewTab),
        children: normalizeMenuItems(item.children, depth + 1),
      }));
    };

    const assignedMenu =
      subHeaderMenuSource !== 'categories' ? cmsBootstrap?.menus?.[subHeaderMenuSource] : null;

    if (assignedMenu && Array.isArray(assignedMenu.items) && assignedMenu.items.length > 0) {
      return normalizeMenuItems(assignedMenu.items);
    }

    // Fallback: Live categories grouped recursively by parentId (unlimited depth)
    const byId = new Map(rawCats.map((c) => [String(c._id), c]));
    const roots = rawCats.filter((c) => !c.parentId || !byId.has(String(c.parentId)));
    const childrenMap = new Map();
    rawCats.forEach((c) => {
      if (c.parentId && byId.has(String(c.parentId))) {
        const pid = String(c.parentId);
        if (!childrenMap.has(pid)) childrenMap.set(pid, []);
        childrenMap.get(pid).push(c);
      }
    });

    const buildCatNodes = (catId, visited = new Set()) => {
      if (visited.has(catId)) return [];
      const nextVisited = new Set(visited);
      nextVisited.add(catId);
      return (childrenMap.get(catId) || []).map((ch) => ({
        id: String(ch._id),
        label: ch.name,
        url: `/category/${ch.slug}`,
        children: buildCatNodes(String(ch._id), nextVisited),
      }));
    };

    return [
      { id: 'all-items', label: ctr.archiveTitle || 'All Fresh Items', url: '/shop', children: [] },
      ...roots.slice(0, 8).map((cat) => ({
        id: String(cat._id),
        label: cat.name,
        url: `/category/${cat.slug}`,
        children: buildCatNodes(String(cat._id)),
      })),
    ];
  }, [catData, cmsBootstrap, subHeaderMenuSource, ctr.archiveTitle]);

  const mobileNavItems = useMemo(() => {
    if (mobileMenuSource === 'same') return navItems;
    const rawCats = Array.isArray(catData?.categories)
      ? catData.categories
      : Array.isArray(catData)
      ? catData
      : [];

    if (mobileMenuSource !== 'categories') {
      const assigned = cmsBootstrap?.menus?.[mobileMenuSource];
      if (assigned && Array.isArray(assigned.items) && assigned.items.length > 0) {
        return assigned.items.map((item) => ({
          id: item.id || item.url,
          label: item.label,
          url: item.url || '/shop',
          openInNewTab: Boolean(item.openInNewTab),
          children: Array.isArray(item.children)
            ? item.children.map((ch) => ({
                id: ch.id || ch.url,
                label: ch.label,
                url: ch.url || '/shop',
                openInNewTab: Boolean(ch.openInNewTab),
              }))
            : [],
        }));
      }
    }

    const byId = new Map(rawCats.map((c) => [String(c._id), c]));
    const roots = rawCats.filter((c) => !c.parentId || !byId.has(String(c.parentId)));
    const childrenMap = new Map();
    rawCats.forEach((c) => {
      if (c.parentId && byId.has(String(c.parentId))) {
        const pid = String(c.parentId);
        if (!childrenMap.has(pid)) childrenMap.set(pid, []);
        childrenMap.get(pid).push(c);
      }
    });

    const buildMobileCatNodes = (catId, visited = new Set()) => {
      if (visited.has(catId)) return [];
      const nextVisited = new Set(visited);
      nextVisited.add(catId);
      return (childrenMap.get(catId) || []).map((ch) => ({
        id: String(ch._id),
        label: ch.name,
        url: `/category/${ch.slug}`,
        children: buildMobileCatNodes(String(ch._id), nextVisited),
      }));
    };

    return [
      { id: 'all-items', label: ctr.archiveTitle || 'All Fresh Items', url: '/shop', children: [] },
      ...roots.slice(0, 12).map((cat) => ({
        id: String(cat._id),
        label: cat.name,
        url: `/category/${cat.slug}`,
        children: buildMobileCatNodes(String(cat._id)),
      })),
    ];
  }, [mobileMenuSource, navItems, catData, cmsBootstrap, ctr.archiveTitle]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : '/shop');
    setMobileMenuOpen(false);
  };

  const handleCartClick = () => {
    if (cartBehavior === 'mini') {
      setMiniCartOpen((v) => !v);
    } else {
      openDrawer();
    }
  };

  const userAvatar = user?.avatar || '';

  return (
    <>
      {/* Top Announcement Strip */}
      {showAnnouncementBar && (
        <div
          style={{
            background:
              annBgStart === annBgEnd
                ? annBgStart
                : `linear-gradient(90deg, ${annBgStart} 0%, ${annBgEnd} 100%)`,
            color: annTextColor,
          }}
          className="px-4 py-2"
        >
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
            <div className="flex items-center gap-2">
              {AnnIcon && <AnnIcon className="h-3.5 w-3.5 shrink-0" style={{ color: annIconColor }} />}
              <span className="tracking-wide">
                {ctr.announcementText || DEFAULT_CITRUS_CONFIG.announcementText}
              </span>
            </div>
            {showHotline && ctr.hotlineText && (
              <a
                href={`tel:${ctr.hotlineText.replace(/\s+/g, '')}`}
                style={{ color: hotlineTextColor }}
                className="hidden items-center gap-1.5 font-bold sm:inline-flex"
              >
                <Phone className="h-3.5 w-3.5" style={{ color: hotlineIconColor }} />
                <span>{ctr.hotlineText}</span>
              </a>
            )}
          </div>
        </div>
      )}

      {/* Main Header */}
      <header
        style={{ backgroundColor: headerBgColor, borderColor: subHeaderBorderColor }}
        className={`z-40 border-b backdrop-blur-md shadow-[0_3px_14px_-8px_rgba(95,156,63,0.22)] transition-transform duration-300 ease-out ${
          headerBehavior === 'regular'
            ? 'relative'
            : headerBehavior === 'semi-sticky'
            ? `sticky top-0 ${headerHidden ? '-translate-y-full' : 'translate-y-0'}`
            : 'sticky top-0'
        }`}
      >
        <div className="mx-auto flex h-[70px] max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Mobile Menu + Brand */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center transition md:hidden"
              style={{
                backgroundColor: hamburgerBgColor,
                color: hamburgerIconColor,
                border: `${hamburgerBorderWidth}px solid ${hamburgerBorderColor}`,
                borderRadius: `${hamburgerRadius}px`,
              }}
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link to="/" className="flex items-center gap-2.5">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName || 'Citrus Meadow'}
                  style={{ maxHeight: `${logoMaxHeight}px` }}
                  className="w-auto max-w-[180px] object-contain"
                />
              ) : (
                <>
                  <span
                    style={{ background: `linear-gradient(135deg, ${primary}, ${secondary})` }}
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm"
                  >
                    <Leaf className="h-5 w-5" style={{ color: sun }} />
                  </span>
                  <div className="flex flex-col leading-tight">
                    <span
                      style={{ color: primary }}
                      className="font-serif text-lg font-bold tracking-tight sm:text-xl"
                    >
                      {storeName || 'Citrus Meadow'}
                    </span>
                    {brandSubtitle && (
                      <span
                        style={{ color: muted }}
                        className="hidden text-[10px] font-bold uppercase tracking-[0.14em] sm:block"
                      >
                        {brandSubtitle}
                      </span>
                    )}
                  </div>
                </>
              )}
            </Link>
          </div>

          {/* Center: Pill Search Bar */}
          <form onSubmit={handleSearch} className="hidden max-w-xl flex-1 items-center md:flex">
            <div
              style={{
                borderColor: searchBorderColor,
                backgroundColor: searchBgColor,
              }}
              className="flex w-full items-center overflow-hidden rounded-full border-2 pl-4 pr-1 transition"
            >
              <Search className="h-4 w-4 shrink-0" style={{ color: searchIconColor }} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={ctr.searchPlaceholder || DEFAULT_CITRUS_CONFIG.searchPlaceholder}
                style={{ color: searchTextColor }}
                className="h-10 flex-1 bg-transparent px-3 text-sm outline-none placeholder:opacity-55"
              />
              <button
                type="submit"
                style={{ backgroundColor: searchBtnBgColor, color: searchBtnTextColor }}
                className="h-8 rounded-full px-5 text-xs font-extrabold transition hover:brightness-95"
              >
                Search
              </button>
            </div>
          </form>

          {/* Right: Clean Icon-Only Action Buttons */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Favorite / Wishlist */}
            <Link
              to="/wishlist"
              className="relative hidden h-10 w-10 items-center justify-center rounded-full transition hover:brightness-95 sm:flex"
              style={{
                backgroundColor: favBgColor,
                color: favIconColor,
                border: `${favBorderWidth}px solid ${favBorderColor}`,
              }}
              aria-label="Wishlist"
            >
              <Heart className="h-4 w-4" />
              {wishlistCount > 0 && (
                <span
                  style={{ backgroundColor: favBadgeBgColor, color: favBadgeTextColor }}
                  className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-extrabold shadow-2xs"
                >
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Account / Login (Icon only; shows user avatar photo if uploaded, no name, no Admin button) */}
            <Link
              to={isAuthenticated ? '/account' : '/login'}
              className="relative hidden h-10 w-10 items-center justify-center overflow-hidden rounded-full transition hover:brightness-95 sm:flex"
              style={{
                backgroundColor: accountBgColor,
                color: accountIconColor,
                border: `${accountBorderWidth}px solid ${accountBorderColor}`,
              }}
              aria-label={isAuthenticated ? 'Account' : 'Sign In'}
            >
              {isAuthenticated && userAvatar ? (
                <img
                  src={userAvatar}
                  alt="Account"
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-4 w-4" />
              )}
            </Link>

            {/* Basket / Cart (Icon + Badge only — NO "Basket" text on desktop or mobile) */}
            <div ref={miniCartRef} className="relative">
              <button
                type="button"
                data-cart-target="true"
                onClick={handleCartClick}
                style={{
                  backgroundColor: cartBgColor,
                  color: cartIconColor,
                  border: `${cartBorderWidth}px solid ${cartBorderColor}`,
                }}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full shadow-sm transition hover:brightness-95"
                aria-label="Cart"
              >
                <ShoppingBasket className="h-4.5 w-4.5" />
                <span
                  style={{ backgroundColor: cartBadgeBgColor, color: cartBadgeTextColor }}
                  className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold shadow-xs"
                >
                  {itemCount}
                </span>
              </button>

              {/* Inline Mini Cart Dropdown (smooth open/close) */}
              {cartBehavior === 'mini' && (
                <div
                  aria-hidden={!miniCartOpen}
                  style={{
                    backgroundColor: miniCartBgColor,
                    border: `${miniCartBorderWidth}px solid ${miniCartBorderColor}`,
                    borderRadius: `${miniCartRadius}px`,
                    color: miniCartTextColor,
                  }}
                  className={`absolute right-0 top-[calc(100%+10px)] z-50 w-[300px] origin-top-right p-3.5 shadow-2xl transition-all duration-200 ease-out sm:w-[330px] ${
                    miniCartOpen
                      ? 'translate-y-0 scale-100 opacity-100 pointer-events-auto'
                      : '-translate-y-2 scale-95 opacity-0 pointer-events-none'
                  }`}
                >
                  <div className="mb-2.5 flex items-center justify-between border-b pb-2" style={{ borderColor: miniCartBorderColor }}>
                    <span className="text-xs font-extrabold">
                      {miniCartTitle} ({itemCount})
                    </span>
                    <button
                      type="button"
                      onClick={() => setMiniCartOpen(false)}
                      className="rounded-lg p-1 opacity-60 transition hover:opacity-100"
                      style={{ color: miniCartTextColor }}
                      aria-label="Close mini cart"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {cartItems.length === 0 ? (
                    <div className="py-6 text-center text-xs" style={{ color: miniCartMutedColor }}>
                      {miniCartEmptyText}
                    </div>
                  ) : (
                    <>
                      <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                        {cartItems.slice(0, 6).map((item) => {
                          const id = item._id || item.id || `${item.productId}-${item.variantId || ''}`;
                          const title = item.title || item.name || item.product?.title || 'Product';
                          const img = item.image || item.thumbnail || item.product?.images?.[0]?.url || '';
                          return (
                            <div key={id} className="flex items-center gap-2.5">
                              {miniCartShowImages && (
                                img ? (
                                  <img
                                    src={img}
                                    alt={title}
                                    className="h-12 w-12 shrink-0 rounded-lg border object-cover"
                                    style={{ borderColor: miniCartBorderColor }}
                                  />
                                ) : (
                                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                                    <ShoppingBasket className="h-4 w-4 opacity-40" />
                                  </div>
                                )
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-bold" style={{ color: miniCartTextColor }}>
                                  {title}
                                </p>
                                <p className="text-[11px]" style={{ color: miniCartMutedColor }}>
                                  {item.quantity} × {formatBDT(item.unitPrice || item.price)}
                                </p>
                              </div>
                              {miniCartShowRemove && (
                                <button
                                  type="button"
                                  onClick={() => removeItem(item._id || item.productId, isAuthenticated)}
                                  className="rounded-md p-1 opacity-75 transition hover:bg-black/5 hover:opacity-100"
                                  style={{ color: miniCartRemoveColor }}
                                  aria-label="Remove item"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                        {cartItems.length > 6 && (
                          <p className="text-center text-[10.5px]" style={{ color: miniCartMutedColor }}>
                            +{cartItems.length - 6} more items in cart
                          </p>
                        )}
                      </div>

                      <div className="mt-3 border-t pt-3" style={{ borderColor: miniCartBorderColor }}>
                        <div className="mb-2.5 flex items-center justify-between text-xs font-extrabold">
                          <span>Subtotal</span>
                          <span>{formatBDT(subtotal)}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Link
                            to="/cart"
                            onClick={() => setMiniCartOpen(false)}
                            style={{
                              backgroundColor: miniCartViewBgColor,
                              borderColor: miniCartViewBorderColor,
                              color: miniCartViewTextColor,
                            }}
                            className="inline-flex h-9 items-center justify-center rounded-xl border text-xs font-bold transition hover:brightness-95"
                          >
                            {miniCartViewLabel}
                          </Link>
                          <Link
                            to="/checkout"
                            onClick={() => setMiniCartOpen(false)}
                            style={{
                              backgroundColor: miniCartCheckoutBgColor,
                              color: miniCartCheckoutTextColor,
                            }}
                            className="inline-flex h-9 items-center justify-center rounded-xl text-xs font-bold transition hover:brightness-95"
                          >
                            {miniCartCheckoutLabel}
                          </Link>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Sub-Header Menu Strip with Sub-Menu Dropdown Support */}
        {showCategoryStrip && (
          <div
            style={{ backgroundColor: subHeaderBgColor, borderColor: subHeaderBorderColor }}
            className="hidden border-t md:block"
          >
            <nav className="mx-auto flex max-w-[1400px] items-center gap-5 px-4 py-2 sm:px-6 lg:px-8">
              <div className="flex flex-1 flex-wrap items-center gap-x-5 gap-y-1">
                {navItems.map((item) => {
                  const hasChildren = Array.isArray(item.children) && item.children.length > 0;
                  const isOpen = openDropdownId === item.id;
                  const isExternal = /^https?:\/\//i.test(item.url || '');

                  return (
                    <div
                      key={item.id}
                      className="relative"
                      onMouseEnter={() => hasChildren && setOpenDropdownId(item.id)}
                      onMouseLeave={() => hasChildren && setOpenDropdownId(null)}
                    >
                      {isExternal ? (
                        <a
                          href={item.url}
                          target={item.openInNewTab ? '_blank' : undefined}
                          rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                          style={{ color: subHeaderTextColor }}
                          onMouseEnter={(e) => { e.currentTarget.style.color = subHeaderHoverColor; }}
                          onMouseLeave={(e) => { e.currentTarget.style.color = subHeaderTextColor; }}
                          className="inline-flex items-center gap-1 py-1 text-xs font-semibold transition"
                        >
                          <span>{item.label}</span>
                          {hasChildren && <ChevronDown className="h-3 w-3 opacity-70" />}
                        </a>
                      ) : (
                        <NavLink
                          to={item.url || '/shop'}
                          style={({ isActive }) => ({
                            color: isActive || isOpen ? subHeaderHoverColor : subHeaderTextColor,
                          })}
                          onMouseEnter={(e) => { e.currentTarget.style.color = subHeaderHoverColor; }}
                          onMouseLeave={(e) => { e.currentTarget.style.color = isOpen ? subHeaderHoverColor : subHeaderTextColor; }}
                          className="inline-flex items-center gap-1 py-1 text-xs font-semibold transition"
                        >
                          <span>{item.label}</span>
                          {hasChildren && (
                            <ChevronDown
                              className={`h-3 w-3 opacity-70 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                            />
                          )}
                        </NavLink>
                      )}

                      {hasChildren && (
                        <div
                          aria-hidden={!isOpen}
                          className={`absolute left-0 top-full z-50 pt-1.5 transition-all duration-200 ease-out ${
                            isOpen
                              ? 'translate-y-0 opacity-100 pointer-events-auto'
                              : '-translate-y-1.5 opacity-0 pointer-events-none'
                          }`}
                        >
                          <div
                            style={{
                              backgroundColor: submenuBgColor,
                              borderColor: submenuBorderColor,
                              borderRadius: `${submenuRadius}px`,
                            }}
                            className="min-w-[205px] border p-1.5 shadow-xl"
                          >
                            {(() => {
                              const renderSubItems = (list, level = 0) =>
                                list.map((ch) => {
                                  const childExternal = /^https?:\/\//i.test(ch.url || '');
                                  const subHasChildren = Array.isArray(ch.children) && ch.children.length > 0 && level < 4;
                                  const commonCls =
                                    'flex items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition';
                                  const handleEnter = (e) => {
                                    e.currentTarget.style.backgroundColor = submenuHoverBgColor;
                                    e.currentTarget.style.color = submenuHoverTextColor;
                                  };
                                  const handleLeave = (e) => {
                                    e.currentTarget.style.backgroundColor = 'transparent';
                                    e.currentTarget.style.color = submenuTextColor;
                                  };
                                  const labelEl = (
                                    <>
                                      <span>{ch.label}</span>
                                      {subHasChildren && (
                                        <ChevronDown className="h-3 w-3 shrink-0 -rotate-90 opacity-65" />
                                      )}
                                    </>
                                  );
                                  const linkEl = childExternal ? (
                                    <a
                                      href={ch.url}
                                      target={ch.openInNewTab ? '_blank' : undefined}
                                      rel={ch.openInNewTab ? 'noopener noreferrer' : undefined}
                                      style={{ color: submenuTextColor }}
                                      onMouseEnter={handleEnter}
                                      onMouseLeave={handleLeave}
                                      className={commonCls}
                                    >
                                      {labelEl}
                                    </a>
                                  ) : (
                                    <Link
                                      to={ch.url || '/shop'}
                                      style={{ color: submenuTextColor }}
                                      onMouseEnter={handleEnter}
                                      onMouseLeave={handleLeave}
                                      onClick={() => setOpenDropdownId(null)}
                                      className={commonCls}
                                    >
                                      {labelEl}
                                    </Link>
                                  );
                                  return (
                                    <div key={ch.id} className="group/sub relative">
                                      {linkEl}
                                      {subHasChildren && (
                                        <div className="pointer-events-none invisible absolute left-full top-0 z-50 pl-1.5 opacity-0 transition-all duration-150 group-hover/sub:pointer-events-auto group-hover/sub:visible group-hover/sub:opacity-100">
                                          <div
                                            style={{
                                              backgroundColor: submenuBgColor,
                                              borderColor: submenuBorderColor,
                                              borderRadius: `${submenuRadius}px`,
                                            }}
                                            className="min-w-[190px] border p-1.5 shadow-xl"
                                          >
                                            {renderSubItems(ch.children, level + 1)}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                });
                              return renderSubItems(item.children);
                            })()}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {showHeaderCta && (
                <NavLink
                  to={headerCtaUrl}
                  style={{
                    backgroundColor: headerCtaBgColor,
                    color: headerCtaTextColor,
                    border: `${headerCtaBorderWidth}px solid ${headerCtaBorderColor}`,
                    borderRadius: `${headerCtaRadius}px`,
                  }}
                  className="ml-auto shrink-0 px-3.5 py-1 text-[11px] font-extrabold transition hover:brightness-95"
                >
                  {headerCtaLabel}
                </NavLink>
              )}
            </nav>
          </div>
        )}

        {/* Mobile Menu (Dropdown Style — smooth open/close) */}
        {mobileMenuStyle === 'dropdown' && (
          <div
            aria-hidden={!mobileMenuOpen}
            className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-out md:hidden ${
              mobileMenuOpen
                ? 'grid-rows-[1fr] opacity-100 pointer-events-auto'
                : 'grid-rows-[0fr] opacity-0 pointer-events-none'
            }`}
          >
            <div className="min-h-0 overflow-hidden">
          <div
            style={{ backgroundColor: mobileMenuBgColor, borderColor: mobileMenuBorderColor }}
            className="border-t px-4 py-4"
          >
            {mobileMenuShowSearch && (
              <form onSubmit={handleSearch} className="mb-4 flex items-center gap-2">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={ctr.searchPlaceholder || 'Search products...'}
                  style={{
                    borderColor: searchBorderColor,
                    backgroundColor: searchBgColor,
                    color: searchTextColor,
                  }}
                  className="h-10 flex-1 rounded-full border-2 px-4 text-sm outline-none"
                />
                <button
                  type="submit"
                  style={{ backgroundColor: searchBtnBgColor, color: searchBtnTextColor }}
                  className="h-10 rounded-full px-4 text-xs font-extrabold"
                >
                  Go
                </button>
              </form>
            )}

            <nav className="flex flex-col space-y-0.5">
              {mobileNavItems.map((item) => {
                const hasChildren = Array.isArray(item.children) && item.children.length > 0;
                const expanded = expandedMobileId === item.id;
                return (
                  <div key={item.id} className="border-b last:border-b-0" style={{ borderColor: mobileMenuBorderColor }}>
                    <div className="flex items-center justify-between">
                      <Link
                        to={item.url || '/shop'}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex-1 py-2.5 text-sm font-semibold"
                        style={{ color: mobileMenuTextColor }}
                      >
                        {item.label}
                      </Link>
                      {hasChildren && (
                        <button
                          type="button"
                          onClick={() => setExpandedMobileId(expanded ? null : item.id)}
                          className="rounded-lg p-2"
                          style={{ color: mobileMenuTextColor }}
                          aria-label="Toggle submenu"
                        >
                          <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                        </button>
                      )}
                    </div>
                    {hasChildren && expanded && (
                      <div className="mb-2 ml-3 flex flex-col border-l pl-3" style={{ borderColor: mobileMenuBorderColor }}>
                        {item.children.map((ch) => (
                          <Link
                            key={ch.id}
                            to={ch.url || '/shop'}
                            onClick={() => setMobileMenuOpen(false)}
                            className="py-1.5 text-xs font-medium"
                            style={{ color: mobileMenuSubTextColor }}
                          >
                            {ch.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {mobileMenuShowCta && (
                <Link
                  to={headerCtaUrl}
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    backgroundColor: headerCtaBgColor,
                    color: headerCtaTextColor,
                    border: `${headerCtaBorderWidth}px solid ${headerCtaBorderColor}`,
                    borderRadius: `${headerCtaRadius}px`,
                  }}
                  className="mt-3 inline-flex items-center justify-center px-4 py-2 text-xs font-extrabold"
                >
                  {headerCtaLabel}
                </Link>
              )}

              {mobileMenuShowAccount && (
                <Link
                  to={isAuthenticated ? '/account' : '/login'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="mt-1 inline-flex items-center gap-2 py-2 text-sm font-bold"
                  style={{ color: mobileMenuHoverColor }}
                >
                  <User className="h-4 w-4" />
                  <span>{isAuthenticated ? 'My Account' : 'Sign In'}</span>
                </Link>
              )}
            </nav>
          </div>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Slide-In Drawer (smooth fade & slide) */}
      {mobileMenuStyle === 'slide' && (
        <div
          aria-hidden={!mobileMenuOpen}
          className={`fixed inset-0 z-50 flex transition-opacity duration-300 ease-out md:hidden ${
            mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div
            className={`fixed inset-0 bg-black/45 backdrop-blur-[1px] transition-opacity duration-300 ease-out ${
              mobileMenuOpen ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside
            style={{ backgroundColor: mobileMenuBgColor, borderColor: mobileMenuBorderColor }}
            className={`relative z-10 flex h-full w-[82%] max-w-[320px] flex-col border-r shadow-2xl transition-transform duration-300 ease-out ${
              mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <div
              className="flex items-center justify-between border-b px-4 py-3.5"
              style={{ borderColor: mobileMenuBorderColor }}
            >
              <span className="truncate text-sm font-extrabold" style={{ color: mobileMenuTextColor }}>
                {storeName || 'Menu'}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border"
                style={{ borderColor: mobileMenuBorderColor, color: mobileMenuTextColor }}
                aria-label="Close Menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              {mobileMenuShowSearch && (
                <form onSubmit={handleSearch} className="mb-4 flex items-center gap-2">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={ctr.searchPlaceholder || 'Search products...'}
                    style={{
                      borderColor: searchBorderColor,
                      backgroundColor: searchBgColor,
                      color: searchTextColor,
                    }}
                    className="h-9 flex-1 rounded-full border-2 px-3.5 text-xs outline-none"
                  />
                  <button
                    type="submit"
                    style={{ backgroundColor: searchBtnBgColor, color: searchBtnTextColor }}
                    className="h-9 rounded-full px-3.5 text-xs font-extrabold"
                  >
                    Go
                  </button>
                </form>
              )}

              <nav className="flex flex-col">
                {mobileNavItems.map((item) => {
                  const hasChildren = Array.isArray(item.children) && item.children.length > 0;
                  const expanded = expandedMobileId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="border-b last:border-b-0"
                      style={{ borderColor: mobileMenuBorderColor }}
                    >
                      <div className="flex items-center justify-between">
                        <Link
                          to={item.url || '/shop'}
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex-1 py-2.5 text-sm font-semibold"
                          style={{ color: mobileMenuTextColor }}
                        >
                          {item.label}
                        </Link>
                        {hasChildren && (
                          <button
                            type="button"
                            onClick={() => setExpandedMobileId(expanded ? null : item.id)}
                            className="rounded-lg p-2"
                            style={{ color: mobileMenuTextColor }}
                            aria-label="Toggle submenu"
                          >
                            <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                          </button>
                        )}
                      </div>
                      {hasChildren && expanded && (
                        <div
                          className="mb-2 ml-3 flex flex-col border-l pl-3"
                          style={{ borderColor: mobileMenuBorderColor }}
                        >
                          {item.children.map((ch) => (
                            <Link
                              key={ch.id}
                              to={ch.url || '/shop'}
                              onClick={() => setMobileMenuOpen(false)}
                              className="py-1.5 text-xs font-medium"
                              style={{ color: mobileMenuSubTextColor }}
                            >
                              {ch.label}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>
            </div>

            {(mobileMenuShowCta || mobileMenuShowAccount) && (
              <div
                className="space-y-2 border-t p-4"
                style={{ borderColor: mobileMenuBorderColor }}
              >
                {mobileMenuShowCta && (
                  <Link
                    to={headerCtaUrl}
                    onClick={() => setMobileMenuOpen(false)}
                    style={{
                      backgroundColor: headerCtaBgColor,
                      color: headerCtaTextColor,
                      border: `${headerCtaBorderWidth}px solid ${headerCtaBorderColor}`,
                      borderRadius: `${headerCtaRadius}px`,
                    }}
                    className="flex w-full items-center justify-center px-4 py-2.5 text-xs font-extrabold"
                  >
                    {headerCtaLabel}
                  </Link>
                )}
                {mobileMenuShowAccount && (
                  <Link
                    to={isAuthenticated ? '/account' : '/login'}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border py-2 text-xs font-bold"
                    style={{ borderColor: mobileMenuBorderColor, color: mobileMenuHoverColor }}
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>{isAuthenticated ? 'My Account' : 'Sign In'}</span>
                  </Link>
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
