import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ShoppingBag,
  Heart,
  User,
  LogOut,
  Search,
  Menu,
  X,
  PackageCheck,
  LayoutDashboard,
  ChevronDown,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { categoryApi } from '../../api/category.api';
import { apiClient } from '../../api/axios';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useTranslation } from '../../store/i18nStore';
import { DEFAULT_ROSE_CONFIG } from '../../utils/siteThemeDefaults';
import { firstAllowedAdminRoute, isBackofficeUser } from '../../utils/permissions';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import { getThemeIcon } from '../common/StyledControls';

const DEFAULT_ANNOUNCEMENT =
  'Free delivery over ৳2,500 · Cash on Delivery nationwide · Code ROSE10';

function hexToRgba(hex, alpha = 0.95) {
  if (!hex || typeof hex !== 'string') return undefined;
  const trimmed = hex.trim();
  if (/^rgba?\(/i.test(trimmed)) return trimmed;
  const raw = trimmed.replace('#', '');
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
  if (!/^[0-9a-f]{6}$/i.test(full)) return trimmed;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function MenuLink({ item, className, style, onClick, onMouseEnter, onMouseLeave, children }) {
  const url = item?.url || item?.href || '#';
  const isExternal = /^https?:\/\//i.test(url);
  if (isExternal) {
    return (
      <a
        href={url}
        target={item?.openInNewTab ? '_blank' : undefined}
        rel={item?.openInNewTab ? 'noopener noreferrer' : undefined}
        className={className}
        style={style}
        onClick={onClick}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        {children || item?.label}
      </a>
    );
  }
  return (
    <Link
      to={url}
      className={className}
      style={style}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {children || item?.label}
    </Link>
  );
}

export function Navbar({ onOpenSearch }) {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const logout = useAuthStore((s) => s.logout);
  const itemCount = useCartStore((s) => s.itemCount);
  const cartBumpKey = useCartStore((s) => s.cartBumpKey);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const cmsAnnouncementText = useAdminMockStore((s) => s.storefrontCms.announcementText);
  const def = useAdminMockStore((s) => s.siteThemeConfig?.default) || DEFAULT_ROSE_CONFIG;
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const { t } = useTranslation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [headerHidden, setHeaderHidden] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const lastScrollY = useRef(0);
  const navigate = useNavigate();

  const headerBehavior = def.headerBehavior || 'sticky';

  useEffect(() => {
    if (headerBehavior !== 'semi-sticky') {
      setHeaderHidden(false);
      return;
    }
    const onScroll = () => {
      const y = window.scrollY || 0;
      if (searchOpen || mobileMenuOpen) {
        setHeaderHidden(false);
      } else if (y > 110 && y > lastScrollY.current + 6) {
        setHeaderHidden(true);
      } else if (y < lastScrollY.current - 6 || y <= 80) {
        setHeaderHidden(false);
      }
      lastScrollY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [headerBehavior, searchOpen, mobileMenuOpen]);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 5 * 60_000,
  });

  const navSource = def.headerNavSource || 'default';
  const { data: cmsBootstrap, isLoading: isCmsLoading } = useQuery({
    queryKey: ['cms', 'public', 'bootstrap'],
    initialData: () => {
      try {
        const raw = localStorage.getItem('cms-bootstrap-cache-v1');
        return raw ? JSON.parse(raw) : undefined;
      } catch {
        return undefined;
      }
    },
    initialDataUpdatedAt: 0,
    queryFn: async () => {
      try {
        const { data } = await apiClient.get('/cms/public/bootstrap');
        const payload = data?.data || null;
        if (payload) {
          try {
            localStorage.setItem('cms-bootstrap-cache-v1', JSON.stringify(payload));
          } catch {
            // ignore storage quota errors
          }
        }
        return payload;
      } catch {
        return null;
      }
    },
    staleTime: 60 * 1000,
    enabled: navSource !== 'default',
  });

  const isWaitingForCustomMenu = navSource !== 'default' && !cmsBootstrap && isCmsLoading;

  const customMenuItems =
    navSource !== 'default' && Array.isArray(cmsBootstrap?.menus?.[navSource]?.items)
      ? cmsBootstrap.menus[navSource].items
      : [];

  const topCategories = categories
    .filter((c) => !c.parent && c.isActive !== false && c.slug)
    .slice(0, 4);

  const announcementText =
    def.announcementText && def.announcementText !== DEFAULT_ANNOUNCEMENT
      ? def.announcementText
      : cmsAnnouncementText || def.announcementText;

  const showAnnouncement = def.showAnnouncementBar !== false && Boolean(announcementText);
  const AnnouncementIcon = getThemeIcon(def.announcementIcon || 'none', null);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : '/shop');
    setSearchOpen(false);
    setMobileMenuOpen(false);
  };

  const isClassicBar = def.headerStyle === 'classic-bar';
  const navTextColor = def.headerNavTextColor || (isClassicBar ? '#2A2A66' : undefined);
  const navHoverColor = def.headerNavHoverColor || (isClassicBar ? '#2c2c7c' : def.primaryColor || '#BA566F');
  const headerBg = def.headerBgColor || (isClassicBar ? '#D3FF00' : undefined);
  const headerBgEnd = def.headerBgEndColor || (isClassicBar ? '#ABA900' : '');
  const headerBorder = def.headerBorderColor || undefined;
  const circleIconBg = def.headerIconBgColor || '#2c2c7c';
  const circleIconColor = def.headerIconColor || '#FFFFFF';

  const navLinkClass = ({ isActive }) =>
    isClassicBar
      ? `relative py-1 text-[13px] font-semibold uppercase tracking-[0.06em] transition after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:origin-left after:bg-[var(--hdr-hover)] after:transition-transform after:duration-200 ${
          isActive ? 'after:scale-x-100' : 'after:scale-x-0 hover:after:scale-x-100'
        }`
      : `text-xs font-semibold uppercase tracking-[0.13em] transition ${
          isActive ? 'text-rose-brand' : 'hover:opacity-80'
        }`;

  const headerPositionClass =
    headerBehavior === 'regular'
      ? 'relative z-40'
      : `sticky top-0 z-40 transition-transform duration-300 ${
          headerHidden ? '-translate-y-full' : 'translate-y-0'
        }`;

  const userAvatar = user?.avatar || user?.photoURL || user?.image || '';
  const showUserPhoto = def.headerAccountShowPhoto !== false && Boolean(userAvatar);
  const bagLabel = def.headerBagLabel?.trim() || t('nav.cart', 'Cart');
  const bagShowLabel = def.headerBagShowLabel !== false;
  const bagBg = def.headerBagBg || def.primaryColor || undefined;
  const bagHoverBg = def.headerBagHoverBg || def.primaryDarkColor || undefined;
  const bagText = def.headerBagTextColor || '#FFFFFF';
  const bagBadgeBg = def.headerBagBadgeBg || def.inkColor || '#272023';
  const bagBadgeText = def.headerBagBadgeText || '#FFFFFF';

  const handleBagClick = () => {
    if (def.headerBagAction === 'default-cart') {
      navigate('/cart');
    } else {
      openDrawer();
    }
  };

  return (
    <>
      {showAnnouncement && (
        <div
          className="flex items-center justify-center gap-2 px-4 py-1.5 text-center text-[11px] font-medium tracking-wider"
          style={{
            backgroundColor: def.announcementBgColor || '#272023',
            color: def.announcementTextColor || '#FAF8F6',
          }}
        >
          {AnnouncementIcon && (
            <AnnouncementIcon
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: def.announcementIconColor || '#F9F0F2' }}
            />
          )}
          <span>{announcementText}</span>
        </div>
      )}

      <header
        className={`${headerPositionClass} ${
          isClassicBar
            ? 'shadow-[0px_0px_5px_0px_rgba(0,0,0,0.4)]'
            : 'border-b border-line backdrop-blur-md'
        }`}
        style={{
          '--hdr-hover': navHoverColor,
          background:
            isClassicBar && headerBg && headerBgEnd
              ? `linear-gradient(180deg, ${headerBg} 0%, ${headerBgEnd} 100%)`
              : undefined,
          backgroundColor:
            isClassicBar && headerBg && headerBgEnd
              ? undefined
              : headerBg
              ? hexToRgba(headerBg, isClassicBar ? 1 : 0.95)
              : undefined,
          borderColor: isClassicBar ? undefined : headerBorder || undefined,
        }}
      >
        <div
          className={`mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 ${
            isClassicBar ? 'h-[62px] sm:h-[68px]' : 'h-15 sm:h-16'
          }`}
        >
          {/* Left: Brand Logo */}
          <div className="flex min-w-0 items-center">
            <Link to="/" className="group flex min-w-0 items-center gap-2.5">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName || 'Store Logo'}
                  className="h-9 max-w-[160px] object-contain sm:h-10"
                />
              ) : (
                <>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-canvas shadow-sm transition group-hover:bg-rose-brand">
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M6.5 9.5L12 4.5L17.5 9.5V18.5C17.5 19.05 17.05 19.5 16.5 19.5H7.5C6.95 19.5 6.5 19.05 6.5 18.5V9.5Z"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M9.5 14C9.5 12.62 10.62 11.5 12 11.5C13.38 11.5 14.5 12.62 14.5 14C14.5 15.38 13.38 16.5 12 16.5C10.62 16.5 9.5 15.38 9.5 14Z"
                        fill="#C25972"
                        className="transition group-hover:fill-[#FAF7F5]"
                      />
                    </svg>
                  </span>
                  <span className="truncate font-serif text-lg font-semibold tracking-tight text-ink sm:text-2xl">
                    {storeName || 'Maison Rose'}
                  </span>
                </>
              )}
            </Link>
          </div>

          {/* Center: Desktop Nav */}
          <nav
            className={`hidden items-center lg:flex ${
              isClassicBar ? 'flex-1 justify-start gap-6 pl-8' : 'gap-6'
            }`}
            style={{ color: navTextColor }}
          >
            {isWaitingForCustomMenu ? (
              <div className="flex items-center gap-5" aria-hidden="true">
                {[56, 68, 52, 64, 72].map((w, i) => (
                  <span
                    key={i}
                    className="h-3 animate-pulse rounded-full bg-ink/10"
                    style={{ width: `${w}px` }}
                  />
                ))}
              </div>
            ) : customMenuItems.length > 0 ? (
              customMenuItems.map((item, idx) => {
                const key = item.id || item._id || idx;
                const children = Array.isArray(item.children) ? item.children : [];
                if (children.length > 0) {
                  const isOpen = openDropdownId === key;
                  return (
                    <div
                      key={key}
                      className="relative"
                      onMouseEnter={() => setOpenDropdownId(key)}
                      onMouseLeave={() => setOpenDropdownId(null)}
                    >
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.13em] transition"
                        style={{ color: isOpen ? navHoverColor : navTextColor }}
                        onClick={() => setOpenDropdownId(isOpen ? null : key)}
                      >
                        <span>{item.label}</span>
                        <ChevronDown className={`h-3.5 w-3.5 transition ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      {isOpen && (
                        <div
                          className="absolute left-0 top-full z-50 min-w-[200px] pt-2"
                        >
                          <div
                            className="border p-1.5 shadow-lg"
                            style={{
                              backgroundColor: def.headerSubmenuBg || '#FFFFFF',
                              borderColor: def.headerSubmenuBorderColor || '#E8E0E3',
                              borderRadius: `${Number(def.headerSubmenuRadius ?? 14)}px`,
                            }}
                          >
                            {children.map((child, cIdx) => (
                              <MenuLink
                                key={child.id || child._id || cIdx}
                                item={child}
                                onClick={() => setOpenDropdownId(null)}
                                className="block rounded-lg px-3 py-2 text-xs font-semibold transition"
                                style={{ color: def.headerSubmenuTextColor || '#272023' }}
                                onMouseEnter={(e) => {
                                  if (def.headerSubmenuHoverBg) e.currentTarget.style.backgroundColor = def.headerSubmenuHoverBg;
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.backgroundColor = 'transparent';
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
                return (
                  <MenuLink
                    key={key}
                    item={item}
                    className={
                      isClassicBar
                        ? 'relative py-1 text-[13px] font-semibold uppercase tracking-[0.06em] transition after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:origin-left after:scale-x-0 after:bg-[var(--hdr-hover)] after:transition-transform after:duration-200 hover:after:scale-x-100'
                        : 'text-xs font-semibold uppercase tracking-[0.13em] transition'
                    }
                    style={{ color: navTextColor }}
                    onMouseEnter={(e) => { e.currentTarget.style.color = navHoverColor; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = navTextColor || ''; }}
                  />
                );
              })
            ) : (
              <>
                <NavLink to="/" end className={navLinkClass}>
                  {t('nav.home', 'Home')}
                </NavLink>
                <NavLink to="/shop" className={navLinkClass}>
                  {t('nav.shop', 'Shop')}
                </NavLink>
                {topCategories.slice(0, 3).map((cat) => (
                  <NavLink
                    key={cat._id || cat.slug}
                    to={`/category/${cat.slug}`}
                    className={navLinkClass}
                  >
                    {cat.name}
                  </NavLink>
                ))}
                <NavLink to="/campaigns" className={navLinkClass}>
                  {t('nav.campaigns', 'Offers')}
                </NavLink>
                <NavLink to="/track-order" className={navLinkClass}>
                  {t('nav.trackOrder', 'Track Order')}
                </NavLink>
              </>
            )}
          </nav>

          {/* Right: Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {def.headerShowLanguageSwitcher !== false && (
              <LanguageSwitcher className="hidden sm:inline-flex" />
            )}

            <button
              type="button"
              onClick={() => {
                if (onOpenSearch) onOpenSearch();
                setSearchOpen((prev) => !prev);
              }}
              aria-label="Search products"
              className={`flex h-9 w-9 items-center justify-center rounded-full transition sm:h-10 sm:w-10 ${
                isClassicBar ? 'hover:scale-105' : 'hover:bg-rose-tint'
              }`}
              style={
                isClassicBar
                  ? { backgroundColor: circleIconBg, color: circleIconColor }
                  : { color: def.headerSearchIconColor || undefined }
              }
            >
              {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </button>

            {isAuthenticated ? (
              <div className="hidden items-center gap-1.5 md:flex">
                {isBackofficeUser(user) && !isClassicBar && (
                  <Link
                    to={firstAllowedAdminRoute(user)}
                    className="flex h-10 items-center rounded-full bg-rose-tint px-3.5 text-xs font-semibold text-rose-deep transition hover:bg-rose-brand hover:text-white"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  to="/account"
                  aria-label="My Account"
                  title={user?.name || 'My Account'}
                  className={
                    isClassicBar
                      ? 'flex h-10 w-10 items-center justify-center overflow-hidden rounded-full transition hover:scale-105'
                      : 'flex h-10 items-center gap-2 rounded-full border border-line bg-white px-3 text-xs font-semibold text-ink transition hover:border-rose-brand'
                  }
                  style={isClassicBar ? { backgroundColor: circleIconBg, color: circleIconColor } : undefined}
                >
                  {showUserPhoto ? (
                    <img
                      src={userAvatar}
                      alt={user?.name || 'Account'}
                      className={isClassicBar ? 'h-full w-full object-cover' : 'h-6 w-6 rounded-full object-cover'}
                    />
                  ) : (
                    <User className={isClassicBar ? 'h-4.5 w-4.5' : 'h-3.5 w-3.5 text-rose-brand'} />
                  )}
                  {!isClassicBar && <span className="max-w-[96px] truncate">{user?.name}</span>}
                </Link>
                {!isClassicBar && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Logout"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition hover:bg-rose-tint hover:text-rose-brand"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                aria-label={t('nav.signIn', 'Sign In')}
                title={t('nav.signIn', 'Sign In')}
                className={
                  isClassicBar
                    ? 'flex h-9 w-9 items-center justify-center rounded-full transition hover:scale-105 sm:h-10 sm:w-10'
                    : 'hidden h-10 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-xs font-semibold text-ink transition hover:border-ink md:inline-flex'
                }
                style={isClassicBar ? { backgroundColor: circleIconBg, color: circleIconColor } : undefined}
              >
                <User className={isClassicBar ? 'h-4 w-4 sm:h-4.5 sm:w-4.5' : 'h-3.5 w-3.5'} />
                {!isClassicBar && <span>{t('nav.signIn', 'Sign In')}</span>}
              </Link>
            )}

            {def.headerShowWishlist !== false && (
              <Link
                to="/wishlist"
                aria-label="Wishlist"
                className={`relative hidden h-9 w-9 items-center justify-center rounded-full transition sm:flex sm:h-10 sm:w-10 ${
                  isClassicBar ? 'hover:scale-105' : 'hover:bg-rose-tint'
                }`}
                style={
                  isClassicBar
                    ? { backgroundColor: circleIconBg, color: circleIconColor }
                    : { color: def.headerWishlistIconColor || undefined }
                }
              >
                <Heart className="h-4 w-4" />
                {wishlistCount > 0 && (
                  <span
                    className={`absolute flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                      isClassicBar ? '-right-0.5 -top-0.5' : 'right-1 top-1 text-white'
                    }`}
                    style={
                      isClassicBar
                        ? { backgroundColor: bagBadgeBg, color: bagBadgeText }
                        : { backgroundColor: def.headerWishlistBadgeBg || '#BA566F' }
                    }
                  >
                    {wishlistCount}
                  </span>
                )}
              </Link>
            )}

            <button
              key={`desktop-bag-${cartBumpKey}`}
              type="button"
              data-cart-target="true"
              onClick={handleBagClick}
              aria-label="Open cart"
              className={`relative hidden h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold shadow-xs transition hover:opacity-95 md:flex ${
                cartBumpKey > 0 ? 'animate-cart-bump' : ''
              }`}
              style={{
                backgroundColor: bagBg,
                color: bagText,
                border: def.headerBagBorderColor ? `1px solid ${def.headerBagBorderColor}` : undefined,
              }}
              onMouseEnter={(e) => {
                if (bagHoverBg) e.currentTarget.style.backgroundColor = bagHoverBg;
              }}
              onMouseLeave={(e) => {
                if (bagBg) e.currentTarget.style.backgroundColor = bagBg;
              }}
            >
              <ShoppingBag strokeWidth={1.5} className="h-4 w-4" />
              {bagShowLabel && <span>{bagLabel}</span>}
              {itemCount > 0 && (
                <span
                  className="flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold"
                  style={{ backgroundColor: bagBadgeBg, color: bagBadgeText }}
                >
                  {itemCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className={`flex h-9 w-9 items-center justify-center rounded-full transition sm:h-10 sm:w-10 lg:hidden ${
                isClassicBar ? 'hover:scale-105' : 'text-ink hover:bg-rose-tint'
              }`}
              style={isClassicBar ? { backgroundColor: circleIconBg, color: circleIconColor } : undefined}
            >
              <Menu strokeWidth={1.8} className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="animate-dropdown-down border-t border-line bg-white px-4 py-3 sm:px-6">
            <form onSubmit={handleSearch} className="mx-auto flex max-w-2xl items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('nav.search', 'Search products...')}
                  className="min-h-[44px] w-full rounded-full border border-line bg-canvas py-2 pl-10 pr-4 text-sm text-ink outline-none transition focus:border-rose-brand"
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] rounded-full bg-ink px-5 text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand"
              >
                Search
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Slide-Over Menu (Right Side) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden">
          <div
            className="animate-backdrop-in fixed inset-0 bg-ink/45 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div
            className="animate-drawer-right relative ml-auto flex h-full w-80 max-w-[88vw] flex-col p-5 shadow-2xl"
            style={{
              backgroundColor: def.mobileDrawerBg || '#FAF8F6',
              color: def.mobileDrawerTextColor || '#272023',
            }}
          >
            <div
              className="flex items-center justify-between gap-2 border-b pb-3.5"
              style={{ borderColor: def.mobileDrawerBorderColor || '#E8E0E3' }}
            >
              <span className="truncate font-serif text-lg font-semibold">
                {def.mobileDrawerTitle?.trim() || storeName || 'Maison Rose'}
              </span>
              <div className="flex items-center gap-1.5">
                {def.headerShowLanguageSwitcher !== false && <LanguageSwitcher />}
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="flex h-10 w-10 items-center justify-center rounded-full hover:opacity-75"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Inline Quick Search inside Mobile Menu */}
            <form onSubmit={handleSearch} className="mt-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('nav.search', 'Search products...')}
                  className="min-h-[44px] w-full rounded-2xl border border-line bg-white pl-10 pr-4 text-sm text-ink outline-none focus:border-rose-brand"
                />
              </div>
            </form>

            <div className="mt-4 flex flex-1 flex-col gap-1 overflow-y-auto">
              {isWaitingForCustomMenu ? (
              <div className="flex items-center gap-5" aria-hidden="true">
                {[56, 68, 52, 64, 72].map((w, i) => (
                  <span
                    key={i}
                    className="h-3 animate-pulse rounded-full bg-ink/10"
                    style={{ width: `${w}px` }}
                  />
                ))}
              </div>
            ) : customMenuItems.length > 0 ? (
                customMenuItems.map((item, idx) => (
                  <div key={item.id || item._id || idx} className="space-y-0.5">
                    <MenuLink
                      item={item}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-semibold transition"
                    />
                    {Array.isArray(item.children) &&
                      item.children.map((child, cIdx) => (
                        <MenuLink
                          key={child.id || child._id || cIdx}
                          item={child}
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex min-h-[40px] items-center rounded-xl px-3.5 pl-7 text-sm font-medium opacity-80 transition"
                        />
                      ))}
                  </div>
                ))
              ) : (
                <>
                  <Link
                    to="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-semibold transition hover:bg-rose-tint hover:text-rose-brand"
                  >
                    {t('nav.home', 'Home')}
                  </Link>
                  <Link
                    to="/shop"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-semibold transition hover:bg-rose-tint hover:text-rose-brand"
                  >
                    {t('nav.shop', 'Shop')}
                  </Link>

                  {topCategories.map((cat) => (
                    <Link
                      key={cat._id || cat.slug}
                      to={`/category/${cat.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-[42px] items-center rounded-xl px-3.5 pl-6 text-sm font-medium opacity-80 transition hover:bg-rose-tint hover:text-rose-brand"
                    >
                      {cat.name}
                    </Link>
                  ))}

                  <Link
                    to="/campaigns"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-semibold transition hover:bg-rose-tint hover:text-rose-brand"
                  >
                    {t('nav.campaigns', 'Offers')}
                  </Link>

                  <Link
                    to="/track-order"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition hover:bg-rose-tint hover:text-rose-brand"
                  >
                    <PackageCheck className="h-4 w-4 text-rose-brand" />
                    <span>{t('nav.trackOrder', 'Track Order')}</span>
                  </Link>
                </>
              )}

              {def.headerShowWishlist !== false && (
                <Link
                  to="/wishlist"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-sm font-semibold transition hover:bg-rose-tint hover:text-rose-brand"
                >
                  <span className="flex items-center gap-2">
                    <Heart className="h-4 w-4 text-rose-brand" />
                    {t('nav.wishlist', 'Wishlist')}
                  </span>
                  {wishlistCount > 0 && (
                    <span className="rounded-full bg-rose-tint px-2 py-0.5 text-xs font-bold text-rose-brand">
                      {wishlistCount}
                    </span>
                  )}
                </Link>
              )}

              {isBackofficeUser(user) && (
                <Link
                  to={firstAllowedAdminRoute(user)}
                  onClick={() => setMobileMenuOpen(false)}
                  className="mt-2 flex min-h-[44px] items-center gap-2 rounded-xl bg-rose-tint px-3.5 text-sm font-bold text-rose-deep transition hover:bg-rose-brand hover:text-white"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Admin Console</span>
                </Link>
              )}
            </div>

            <div
              className="border-t pt-4"
              style={{ borderColor: def.mobileDrawerBorderColor || '#E8E0E3' }}
            >
              {isAuthenticated ? (
                <div className="space-y-2">
                  <Link
                    to="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-line bg-white text-sm font-semibold text-ink"
                  >
                    {showUserPhoto ? (
                      <img src={userAvatar} alt="" className="h-5 w-5 rounded-full object-cover" />
                    ) : (
                      <User className="h-4 w-4 text-rose-brand" />
                    )}
                    <span className="max-w-[180px] truncate">{user?.name}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-semibold text-canvas"
                  >
                    <LogOut className="h-4 w-4" /> {t('nav.signOut', 'Sign Out')}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center justify-center rounded-full border border-line bg-white text-sm font-semibold text-ink"
                  >
                    {t('nav.signIn', 'Sign In')}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center justify-center rounded-full bg-ink text-sm font-semibold text-canvas"
                  >
                    Join
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
