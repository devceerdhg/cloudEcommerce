import { createPortal } from 'react-dom';
import { ShoppingBag, Zap } from 'lucide-react';
import { formatPrice } from '../../../utils/formatPrice';

export function StickyMobileAddBar({
  displayPrice,
  quantity,
  currentStock,
  onAddToCart,
  onQuickOrder,
}) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-[78px] z-30 px-4 md:hidden">
      <div className="pointer-events-auto relative mx-auto grid h-14 max-w-[380px] grid-cols-[1fr_112px_1fr] items-stretch drop-shadow-[0_8px_24px_rgba(194,89,114,0.22)]">
        {/* Left Wing: Total Price */}
        <div className="flex min-w-0 items-center justify-center rounded-l-[24px] border border-r-0 border-[#E5C7D0] bg-gradient-to-r from-[#F7DCE4] via-[#FBF1F4] to-[#FDF8FA] pl-3 pr-1">
          <div className="min-w-0 text-center">
            <span className="block text-[9px] font-semibold uppercase tracking-wider text-ink-muted">
              Total
            </span>
            <span className="block truncate text-sm font-bold leading-tight text-ink">
              {formatPrice(displayPrice * quantity)}
            </span>
          </div>
        </div>

        {/* Center Concentric Cutout Cradle (R=31 centered at Cart button (56, 65), exact 7px gap) */}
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
              d="M 0 0 L 112 0 L 112 56 L 93.52 56 A 12 12 0 0 1 83.05 49.86 A 31 31 0 0 0 28.95 49.86 A 12 12 0 0 1 18.48 56 L 0 56 Z"
              fill="#FDF8FA"
            />
            <path d="M 0 0.5 L 112 0.5" fill="none" stroke="#E5C7D0" strokeWidth="1" />
            <path
              d="M 112 55.5 L 93.52 55.5 A 12 12 0 0 1 83.05 49.36 A 31 31 0 0 0 28.95 49.36 A 12 12 0 0 1 18.48 55.5 L 0 55.5"
              fill="none"
              stroke="#E5C7D0"
              strokeWidth="1"
            />
          </svg>
        </div>

        {/* Right Wing: Add to Bag + Quick Order */}
        <div className="flex min-w-0 items-center justify-center gap-1 rounded-r-[24px] border border-l-0 border-[#E5C7D0] bg-gradient-to-r from-[#FDF8FA] via-[#FBF1F4] to-[#F7DCE4] pl-1 pr-2">
          <button
            type="button"
            disabled={currentStock <= 0}
            onClick={onAddToCart}
            aria-label={currentStock > 0 ? 'Add to bag' : 'Sold out'}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/15 bg-white text-ink transition hover:border-rose-brand hover:text-rose-brand active:scale-[0.96] disabled:opacity-40"
          >
            <ShoppingBag className="h-4 w-4" />
          </button>

          {onQuickOrder ? (
            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={onQuickOrder}
              className="inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-1 rounded-full bg-ink px-2 text-[10px] font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand active:scale-[0.98] disabled:opacity-40"
            >
              <Zap className="h-3 w-3 shrink-0" />
              <span className="truncate">{currentStock > 0 ? 'Buy' : 'Sold Out'}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={onAddToCart}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-full bg-ink px-3 text-[11px] font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand active:scale-[0.98] disabled:opacity-40"
            >
              <span className="truncate">{currentStock > 0 ? 'Add' : 'Sold Out'}</span>
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
