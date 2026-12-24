import { createPortal } from 'react-dom';
import { ShoppingCart, Zap } from 'lucide-react';
import { formatPrice } from '../../../utils/formatPrice';
import { useTranslation } from '../../../store/i18nStore';

export function StickyMobileAddBar({
  displayPrice,
  quantity,
  currentStock,
  onAddToCart,
  onQuickOrder,
}) {
  const { t } = useTranslation();
  if (typeof document === 'undefined') return null;

  const soldOut = currentStock <= 0;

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
