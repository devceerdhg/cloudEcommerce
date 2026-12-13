import { createPortal } from 'react-dom';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, ShoppingBag, Heart, User, Flame, ShoppingCart } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_MARKETPLACE_CONFIG } from '../../utils/siteThemeDefaults';

export function MobileBottomNav() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const itemCount = useCartStore((s) => s.itemCount);
  const cartBumpKey = useCartStore((s) => s.cartBumpKey);
  const isDrawerOpen = useCartStore((s) => s.isDrawerOpen);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const location = useLocation();
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const mp = useAdminMockStore((s) => s.siteThemeConfig?.marketplace) || DEFAULT_MARKETPLACE_CONFIG;

  const isCartActive = isDrawerOpen || location.pathname === '/cart';

  if (typeof document === 'undefined') return null;

  if (activeTheme === 'marketplace') {
    const mpNavItem = (to, Icon, label, end = false) => (
      <NavLink
        to={to}
        end={end}
        className="flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5"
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
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden">
        <nav className="mx-auto flex h-15 max-w-md items-center justify-around px-2">
          {mpNavItem('/', Home, 'Home', true)}
          {mpNavItem('/shop', LayoutGrid, 'Shop')}
          {mpNavItem('/campaigns', Flame, 'Deals')}
          <button
            key={`mp-mob-cart-${cartBumpKey}`}
            type="button"
            data-cart-target="true"
            onClick={openDrawer}
            aria-label="Open shopping cart"
            className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 ${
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
              Cart
            </span>
          </button>
          {mpNavItem(isAuthenticated ? '/account' : '/login', User, 'Account')}
        </nav>
      </div>,
      document.body
    );
  }

  const renderNavItem = (to, Icon, label, end = false) => (
    <NavLink
      to={to}
      end={end}
      aria-label={label}
      className="flex flex-1 flex-col items-center justify-center py-2"
    >
      {({ isActive }) => (
        <div className="relative flex flex-col items-center">
          <Icon
            strokeWidth={1.45}
            className={`h-5 w-5 transition ${
              isActive && !isDrawerOpen ? 'text-rose-brand' : 'text-ink-muted hover:text-ink'
            }`}
          />
          <span
            className={`mt-1 h-1 w-1 rounded-full transition-opacity ${
              isActive && !isDrawerOpen ? 'bg-rose-brand opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      )}
    </NavLink>
  );

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 px-4 md:hidden">
      <nav className="pointer-events-auto relative mx-auto grid h-14 max-w-[380px] grid-cols-[1fr_112px_1fr] items-stretch drop-shadow-[0_10px_26px_rgba(194,89,114,0.22)]">
        {/* Left Wing */}
        <div className="flex min-w-0 items-center justify-around rounded-l-[24px] border border-r-0 border-[#E5C7D0] bg-gradient-to-r from-[#F7DCE4] via-[#FBF1F4] to-[#FDF8FA] pl-2">
          {renderNavItem('/', Home, 'Home', true)}
          {renderNavItem('/shop', LayoutGrid, 'Shop')}
        </div>

        {/* Center Mathematically Tangent Circular Cradle (112x56, r=12 fillet into R=31 cutout) */}
        <div className="relative flex w-[112px] items-center justify-center">
          <svg
            width="114"
            height="56"
            viewBox="0 0 112 56"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none -mx-px block h-14 w-[114px]"
          >
            <path
              d="M 0 0 L 13.95 0 A 12 12 0 0 1 25.68 9.49 A 31 31 0 0 0 86.32 9.49 A 12 12 0 0 1 98.05 0 L 112 0 L 112 56 L 0 56 Z"
              fill="#FDF8FA"
            />
            <path
              d="M 0 0.5 L 13.95 0.5 A 12 12 0 0 1 25.68 9.99 A 31 31 0 0 0 86.32 9.99 A 12 12 0 0 1 98.05 0.5 L 112 0.5"
              fill="none"
              stroke="#E5C7D0"
              strokeWidth="1"
            />
            <path d="M 0 55.5 L 112 55.5" fill="none" stroke="#E5C7D0" strokeWidth="1" />
          </svg>

          {/* Elevated Center Cart Button (48px circle at center (56, 3), exact 7px gap) */}
          <button
            key={`mobile-bag-${cartBumpKey}`}
            type="button"
            data-cart-target="true"
            onClick={openDrawer}
            aria-label="Open shopping bag"
            className={`absolute -top-[21px] left-1/2 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full bg-gradient-to-br from-rose-brand to-rose-deep text-white shadow-[0_8px_18px_-3px_rgba(194,89,114,0.55)] transition active:scale-95 ${
              cartBumpKey > 0 ? 'animate-cart-bump' : ''
            }`}
          >
            <ShoppingBag strokeWidth={1.45} className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ink px-1 text-[10px] font-bold text-white ring-2 ring-white">
                {itemCount}
              </span>
            )}
          </button>

          {/* Active Dot under Center Cart */}
          <span
            className={`absolute bottom-2 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full transition-opacity ${
              isCartActive ? 'bg-rose-brand opacity-100' : 'opacity-0'
            }`}
          />
        </div>

        {/* Right Wing */}
        <div className="flex min-w-0 items-center justify-around rounded-r-[24px] border border-l-0 border-[#E5C7D0] bg-gradient-to-r from-[#FDF8FA] via-[#FBF1F4] to-[#F7DCE4] pr-2">
          {renderNavItem('/wishlist', Heart, 'Wishlist')}
          {renderNavItem(isAuthenticated ? '/account' : '/login', User, 'Account')}
        </div>
      </nav>
    </div>,
    document.body
  );
}
