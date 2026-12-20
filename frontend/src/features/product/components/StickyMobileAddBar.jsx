import { createPortal } from 'react-dom';
import { ShoppingBag, Zap } from 'lucide-react';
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
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(max(12px,env(safe-area-inset-bottom))+68px)] z-30 px-3.5 md:hidden">
      <div className="pointer-events-auto mx-auto flex h-[56px] max-w-[390px] items-center justify-between gap-2.5 rounded-2xl border border-line bg-white/95 px-3.5 shadow-[0_8px_24px_rgba(31,23,26,0.12)] backdrop-blur-md">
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
            aria-label={soldOut ? 'Out of stock' : 'Add to bag'}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-line bg-canvas px-3.5 text-xs font-semibold text-ink transition hover:border-rose-brand hover:text-rose-brand active:scale-95 disabled:opacity-40"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" />
            <span>{t('nav.cart', 'Bag')}</span>
          </button>

          <button
            type="button"
            disabled={soldOut}
            onClick={onQuickOrder || onAddToCart}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-canvas transition hover:bg-rose-brand active:scale-95 disabled:opacity-40"
          >
            {!soldOut && <Zap className="h-3.5 w-3.5 shrink-0" />}
            <span>
              {soldOut
                ? t('common.outOfStock', 'Out of Stock')
                : onQuickOrder
                  ? t('common.buyNow', 'Order Now')
                  : t('common.addToCart', 'Add to Bag')}
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
