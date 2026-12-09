import { NavLink, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, ShoppingBag, Heart, User } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';

export function MobileBottomNav() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const itemCount = useCartStore((s) => s.itemCount);
  const cartBumpKey = useCartStore((s) => s.cartBumpKey);
  const isDrawerOpen = useCartStore((s) => s.isDrawerOpen);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const location = useLocation();

  const isCartActive = isDrawerOpen || location.pathname === '/cart';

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
              isActive && !isDrawerOpen ? 'text-rose-brand' : 'text-ink-muted/60 hover:text-ink'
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

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 px-4 md:hidden">
      <nav className="pointer-events-auto relative mx-auto flex h-14 max-w-[380px] items-stretch drop-shadow-[0_12px_28px_rgba(31,23,26,0.14)]">
        {/* Left Wing */}
        <div className="flex flex-1 items-center justify-around rounded-l-[24px] bg-white pl-2">
          {renderNavItem('/', Home, 'Home', true)}
          {renderNavItem('/shop', LayoutGrid, 'Shop')}
        </div>

        {/* Center Mathematically Tangent Circular Cradle (112x56, r=12 fillet into R=31 cutout) */}
        <div className="relative -mx-px flex w-[112px] shrink-0 items-center justify-center">
          <svg
            width="112"
            height="56"
            viewBox="0 0 112 56"
            aria-hidden="true"
            className="pointer-events-none block h-14 w-[112px]"
          >
            <path
              d="M 0 0 L 13.95 0 A 12 12 0 0 1 25.68 9.49 A 31 31 0 0 0 86.32 9.49 A 12 12 0 0 1 98.05 0 L 112 0 L 112 56 L 0 56 Z"
              fill="#FFFFFF"
            />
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
        <div className="flex flex-1 items-center justify-around rounded-r-[24px] bg-white pr-2">
          {renderNavItem('/wishlist', Heart, 'Wishlist')}
          {renderNavItem(isAuthenticated ? '/account' : '/login', User, 'Account')}
        </div>
      </nav>
    </div>
  );
}
