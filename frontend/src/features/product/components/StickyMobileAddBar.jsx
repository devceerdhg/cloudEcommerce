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
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(max(12px,env(safe-area-inset-bottom))+62px)] z-30 px-3.5 md:hidden">
        <div className="pointer-events-auto relative mx-auto grid h-14 max-w-[390px] grid-cols-[1fr_112px_1fr] items-stretch drop-shadow-[0_6px_18px_rgba(31,23,26,0.12)]">
          {/* Left Wing: Total Price */}
          <div className="relative z-10 flex min-w-0 items-center justify-center rounded-l-[24px] border border-r-0 border-line bg-white pl-3 pr-1">
            <div className="min-w-0 text-center">
              <span className="block text-[9px] font-semibold uppercase tracking-wider text-ink-muted">
                {t('checkout.total', 'Total')} {quantity > 1 ? `(${quantity}×)` : ''}
              </span>
              <span className="block truncate text-[15px] font-bold leading-tight text-ink tabular-nums">
                {formatPrice(displayPrice * quantity)}
              </span>
            </div>
          </div>

          {/* Center Inverted Concentric Cutout Cradle (exact 1:1 geometry, R=31 at (56,65), 7px gap around R=24 Cart circle) */}
          <div className="relative z-0 flex w-[112px] items-center justify-center">
            <svg
              width="112"
              height="56"
              viewBox="0 0 112 56"
              aria-hidden="true"
              className="pointer-events-none block h-14 w-[112px] overflow-visible"
            >
              <path
                d="M -2 0 L 114 0 L 114 56 L 93.52 56 A 12 12 0 0 1 83.05 49.86 A 31 31 0 0 0 28.95 49.86 A 12 12 0 0 1 18.48 56 L -2 56 Z"
                fill="#FFFFFF"
              />
              <path
                d="M -2 0.5 L 114 0.5"
                fill="none"
                stroke="var(--color-line, #E6DCDF)"
                strokeWidth="1"
              />
              <path
                d="M 114 55.5 L 93.52 55.5 A 12 12 0 0 1 83.05 49.36 A 31 31 0 0 0 28.95 49.36 A 12 12 0 0 1 18.48 55.5 L -2 55.5"
                fill="none"
                stroke="var(--color-line, #E6DCDF)"
                strokeWidth="1"
              />
            </svg>
          </div>

          {/* Right Wing: Icon-Only Add to Cart + Quick Order */}
          <div className="relative z-10 flex min-w-0 items-center justify-center gap-2 rounded-r-[24px] border border-l-0 border-line bg-white pl-1 pr-3">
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
