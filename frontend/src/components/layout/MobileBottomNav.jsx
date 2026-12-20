import { createPortal } from 'react-dom';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, ShoppingBag, Heart, User, Flame, ShoppingCart } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useTranslation } from '../../store/i18nStore';
import { DEFAULT_MARKETPLACE_CONFIG } from '../../utils/siteThemeDefaults';

export function MobileBottomNav() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const itemCount = useCartStore((s) => s.itemCount);
  const cartBumpKey = useCartStore((s) => s.cartBumpKey);
  const isDrawerOpen = useCartStore((s) => s.isDrawerOpen);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const wishlistCount = useWishlistStore((s) => s.items.length);
  const location = useLocation();
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const mp = useAdminMockStore((s) => s.siteThemeConfig?.marketplace) || DEFAULT_MARKETPLACE_CONFIG;
  const { t } = useTranslation();

  if (typeof document === 'undefined') return null;

  // Keep checkout & payment screens 100% distraction-free on mobile
  if (
    location.pathname.startsWith('/checkout') ||
    location.pathname.startsWith('/payment')
  ) {
    return null;
  }

  const isCartActive = isDrawerOpen || location.pathname === '/cart';

  if (activeTheme === 'marketplace') {
    const mpNavItem = (to, Icon, label, end = false) => (
      <NavLink
        to={to}
        end={end}
        className="flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 py-1.5"
      >
        {({ isActive }) => (
          <>
            <Icon
              strokeWidth={1.75}
              style={isActive && !isDrawerOpen ? { color: mp.primaryColor } : undefined}
              className={`h-5 w-5 ${isActive && !isDrawerOpen ? '' : 'text-slate-500'}`}
            />
            <span
              style={isActive && !isDrawerOpen ? { color: mp.primaryColor } : undefined}
              className={`text-[10px] font-bold ${isActive && !isDrawerOpen ? '' : 'text-slate-500'}`}
            >
              {label}
            </span>
          </>
        )}
      </NavLink>
    );

    return createPortal(
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        <nav className="mx-auto flex h-15 max-w-md items-center justify-around px-2">
          {mpNavItem('/', Home, t('nav.home', 'Home'), true)}
          {mpNavItem('/shop', LayoutGrid, t('nav.shop', 'Shop'))}
          {mpNavItem('/campaigns', Flame, t('nav.campaigns', 'Offers'))}
          <button
            key={`mp-mob-cart-${cartBumpKey}`}
            type="button"
            data-cart-target="true"
            onClick={openDrawer}
            aria-label="Open shopping cart"
            className={`relative flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 py-1.5 ${
              cartBumpKey > 0 ? 'animate-cart-bump' : ''
            }`}
          >
            <div className="relative">
              <ShoppingCart
                strokeWidth={1.75}
                style={isCartActive ? { color: mp.primaryColor } : undefined}
                className={`h-5 w-5 ${isCartActive ? '' : 'text-slate-500'}`}
              />
              {itemCount > 0 && (
                <span
                  style={{ backgroundColor: mp.primaryColor }}
                  className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-extrabold text-white"
                >
                  {itemCount}
                </span>
              )}
            </div>
            <span
              style={isCartActive ? { color: mp.primaryColor } : undefined}
              className={`text-[10px] font-bold ${isCartActive ? '' : 'text-slate-500'}`}
            >
              {t('nav.cart', 'Bag')}
            </span>
          </button>
          {mpNavItem(isAuthenticated ? '/account' : '/login', User, t('nav.account', 'Account'))}
        </nav>
      </div>,
      document.body
    );
  }

  const renderNavItem = (to, Icon, label, end = false, badge = 0) => (
    <NavLink
      to={to}
      end={end}
      aria-label={label}
      className="flex min-h-[48px] flex-1 flex-col items-center justify-center py-1"
    >
      {({ isActive }) => {
        const active = isActive && !isDrawerOpen;
        return (
          <div className="relative flex flex-col items-center gap-0.5">
            <div className="relative">
              <Icon
                strokeWidth={active ? 1.8 : 1.45}
                className={`h-[19px] w-[19px] transition ${
                  active ? 'text-rose-brand' : 'text-ink-muted'
                }`}
              />
              {badge > 0 && (
                <span className="absolute -right-2 -top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-rose-brand px-0.5 text-[8px] font-bold text-white">
                  {badge > 9 ? '9+' : badge}
                </span>
              )}
            </div>
            <span
              className={`max-w-[56px] truncate text-[9.5px] font-semibold leading-none tracking-tight ${
                active ? 'text-rose-brand' : 'text-ink-muted'
              }`}
            >
              {label}
            </span>
          </div>
        );
      }}
    </NavLink>
  );

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 px-3.5 md:hidden">
      <nav className="pointer-events-auto relative mx-auto grid h-[58px] max-w-[390px] grid-cols-[1fr_104px_1fr] items-stretch drop-shadow-[0_10px_24px_rgba(31,23,26,0.13)]">
        {/* Left Wing */}
        <div className="flex min-w-0 items-center justify-around rounded-l-[24px] border border-r-0 border-line bg-white/95 pl-1.5 backdrop-blur-md">
          {renderNavItem('/', Home, t('nav.home', 'Home'), true)}
          {renderNavItem('/shop', LayoutGrid, t('nav.shop', 'Shop'))}
        </div>

        {/* Center Cradle */}
        <div className="relative flex w-[104px] items-center justify-center">
          <svg
            width="106"
            height="58"
            viewBox="0 0 104 58"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none -mx-px block h-[58px] w-[106px]"
          >
            <path
              d="M 0 0 L 10 0 A 12 12 0 0 1 21.7 9.5 A 31 31 0 0 0 82.3 9.5 A 12 12 0 0 1 94 0 L 104 0 L 104 58 L 0 58 Z"
              fill="rgba(255,255,255,0.96)"
            />
            <path
              d="M 0 0.5 L 10 0.5 A 12 12 0 0 1 21.7 10 A 31 31 0 0 0 82.3 10 A 12 12 0 0 1 94 0.5 L 104 0.5"
              fill="none"
              stroke="var(--color-line, #E6DCDF)"
              strokeWidth="1"
            />
            <path d="M 0 57.5 L 104 57.5" fill="none" stroke="var(--color-line, #E6DCDF)" strokeWidth="1" />
          </svg>

          {/* Elevated Center Bag Button */}
          <button
            key={`mobile-bag-${cartBumpKey}`}
            type="button"
            data-cart-target="true"
            onClick={openDrawer}
            aria-label="Open shopping bag"
            className={`absolute -top-[19px] left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full bg-ink text-canvas shadow-[0_8px_18px_-3px_rgba(31,23,26,0.38)] transition hover:bg-rose-brand active:scale-95 ${
              cartBumpKey > 0 ? 'animate-cart-bump' : ''
            } ${isCartActive ? 'bg-rose-brand' : ''}`}
          >
            <ShoppingBag strokeWidth={1.6} className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-brand px-1 text-[10px] font-bold text-white ring-2 ring-white">
                {itemCount}
              </span>
            )}
          </button>

          <span
            className={`absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[9.5px] font-semibold leading-none ${
              isCartActive ? 'text-rose-brand' : 'text-ink-muted'
            }`}
          >
            {t('nav.cart', 'Bag')}
          </span>
        </div>

        {/* Right Wing */}
        <div className="flex min-w-0 items-center justify-around rounded-r-[24px] border border-l-0 border-line bg-white/95 pr-1.5 backdrop-blur-md">
          {renderNavItem('/wishlist', Heart, t('nav.wishlist', 'Wishlist'), false, wishlistCount)}
          {renderNavItem(
            isAuthenticated ? '/account' : '/login',
            User,
            isAuthenticated ? t('nav.account', 'Account') : t('nav.signIn', 'Sign In')
          )}
        </div>
      </nav>
    </div>,
    document.body
  );
}
