import { createPortal } from 'react-dom';
import { ShoppingCart, Zap } from 'lucide-react';
import { formatPrice } from '../../../utils/formatPrice';
import { useTranslation } from '../../../store/i18nStore';
import { useAdminMockStore } from '../../../store/adminMockStore';

export function StickyMobileAddBar({
  displayPrice,
  quantity,
  currentStock,
  onAddToCart,
  onQuickOrder,
}) {
  const { t } = useTranslation();
  const siteThemeConfig = useAdminMockStore((s) => s.siteThemeConfig);
  const activeTheme = siteThemeConfig?.activeTheme || 'default';
  const styleMode =
    siteThemeConfig?.[activeTheme]?.productStickyBarStyle ||
    (activeTheme === 'default' ? 'notch' : 'pill');

  if (typeof document === 'undefined') return null;

  const soldOut = currentStock <= 0;

  if (styleMode === 'notch') {
    return createPortal(
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(max(12px,env(safe-area-inset-bottom))+64px)] z-30 px-3.5 md:hidden">
        <div className="pointer-events-auto relative mx-auto grid h-14 max-w-[390px] grid-cols-[1fr_112px_1fr] items-stretch drop-shadow-[0_8px_22px_rgba(31,23,26,0.14)]">
          {/* Left Wing: Total Price */}
          <div className="flex min-w-0 items-center justify-center rounded-l-[24px] border border-r-0 border-line bg-white/95 pl-3 pr-1 backdrop-blur-md">
            <div className="min-w-0 text-center">
              <span className="block text-[9px] font-semibold uppercase tracking-wider text-ink-muted">
                {t('checkout.total', 'Total')} {quantity > 1 ? `(${quantity}×)` : ''}
              </span>
              <span className="block truncate text-[15px] font-bold leading-tight text-ink tabular-nums">
                {formatPrice(displayPrice * quantity)}
              </span>
            </div>
          </div>

          {/* Center Inverted Concentric Cutout Cradle (exact 7px tangent gap around MobileBottomNav Cart R=24 at center y=67) */}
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
                d="M 0 0 L 112 0 L 112 56 L 92.33 56 A 12 12 0 0 1 82.19 50.42 A 31 31 0 0 0 29.81 50.42 A 12 12 0 0 1 19.67 56 L 0 56 Z"
                fill="rgba(255,255,255,0.96)"
              />
              <path
                d="M 0 0.5 L 112 0.5"
                fill="none"
                stroke="var(--color-line, #E6DCDF)"
                strokeWidth="1"
              />
              <path
                d="M 112 55.5 L 92.33 55.5 A 12 12 0 0 1 82.19 49.92 A 31 31 0 0 0 29.81 49.92 A 12 12 0 0 1 19.67 55.5 L 0 55.5"
                fill="none"
                stroke="var(--color-line, #E6DCDF)"
                strokeWidth="1"
              />
            </svg>
          </div>

          {/* Right Wing: Icon-Only Add to Cart + Quick Order */}
          <div className="flex min-w-0 items-center justify-center gap-2 rounded-r-[24px] border border-l-0 border-line bg-white/95 pl-1 pr-3 backdrop-blur-md">
            <button
              type="button"
              disabled={soldOut}
              onClick={onAddToCart}
              aria-label={soldOut ? 'Out of stock' : 'Add to cart'}
              title={soldOut ? 'Out of stock' : 'Add to cart'}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-canvas text-ink transition hover:border-rose-brand hover:text-rose-brand active:scale-95 disabled:opacity-40"
            >
              <ShoppingCart className="h-4 w-4 shrink-0" />
            </button>

            <button
              type="button"
              disabled={soldOut}
              onClick={onQuickOrder || onAddToCart}
              aria-label={soldOut ? 'Out of stock' : 'Quick order'}
              title={soldOut ? 'Out of stock' : 'Quick order'}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-canvas transition hover:bg-rose-brand active:scale-95 disabled:opacity-40"
            >
              <Zap className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(max(12px,env(safe-area-inset-bottom))+80px)] z-30 px-3.5 md:hidden">
      <div className="pointer-events-auto mx-auto flex h-[54px] max-w-[390px] items-center justify-between gap-2.5 rounded-2xl border border-line bg-white/95 px-3.5 shadow-[0_8px_24px_rgba(31,23,26,0.14)] backdrop-blur-md">
        <div className="min-w-0">
          <span className="block text-[9.5px] font-semibold uppercase tracking-wider text-ink-muted">
            {t('checkout.total', 'Total')} {quantity > 1 ? `(${quantity}×)` : ''}
          </span>
          <span className="block truncate text-base font-bold leading-tight text-ink tabular-nums">
            {formatPrice(displayPrice * quantity)}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={soldOut}
            onClick={onAddToCart}
            aria-label={soldOut ? 'Out of stock' : 'Add to cart'}
            title={soldOut ? 'Out of stock' : 'Add to cart'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-canvas text-ink transition hover:border-rose-brand hover:text-rose-brand active:scale-95 disabled:opacity-40"
          >
            <ShoppingCart className="h-4 w-4 shrink-0" />
          </button>

          <button
            type="button"
            disabled={soldOut}
            onClick={onQuickOrder || onAddToCart}
            aria-label={soldOut ? 'Out of stock' : 'Quick order'}
            title={soldOut ? 'Out of stock' : 'Quick order'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-ink text-canvas transition hover:bg-rose-brand active:scale-95 disabled:opacity-40"
          >
            <Zap className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
