import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Clock, CheckCircle2, Plus, Gift, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import { upsellApi } from '../../api/upsell.api';
import { formatPrice } from '../../utils/formatPrice';
import { isStorefrontModuleEnabled } from '../../utils/storefrontModules';
import { trackEvent } from '../../utils/tracker';

function formatCountdown(totalSeconds) {
  const sec = Math.max(0, Math.floor(totalSeconds || 0));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PostPurchaseUpsellWidget({ orderNumber, orderToken = '', onOrderUpdated }) {
  const upsellsEnabled = isStorefrontModuleEnabled('upsells');
  const resolvedToken = (() => {
    if (orderToken) return orderToken;
    try {
      return sessionStorage.getItem(`order_token_${orderNumber}`) || '';
    } catch {
      return '';
    }
  })();
  const trackedRef = useRef(false);
  const [remaining, setRemaining] = useState(0);
  const [variantByOffer, setVariantByOffer] = useState({});
  const [qtyByOffer, setQtyByOffer] = useState({});
  const [activeOfferId, setActiveOfferId] = useState(null);

  const { data, refetch } = useQuery({
    queryKey: ['post-purchase-upsells', orderNumber, resolvedToken],
    queryFn: () => upsellApi.getOrderUpsells(orderNumber, resolvedToken),
    enabled: Boolean(orderNumber) && upsellsEnabled,
  });

  const config = data?.config || {};
  const offers = data?.offers || [];

  // Initialize countdown from server remainingSeconds
  useEffect(() => {
    if (typeof data?.remainingSeconds === 'number') {
      setRemaining(data.remainingSeconds);
    }
  }, [data?.remainingSeconds]);

  // Tick countdown every second
  useEffect(() => {
    if (remaining <= 0) return undefined;
    const t = setInterval(() => {
      setRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [remaining > 0]);

  // Record impressions once per page load
  useEffect(() => {
    if (!orderNumber || offers.length === 0 || trackedRef.current) return;
    trackedRef.current = true;
    upsellApi.recordImpressions(orderNumber, offers.map((o) => o._id), resolvedToken).catch(() => {});
  }, [orderNumber, offers, resolvedToken]);

  const acceptMutation = useMutation({
    mutationFn: ({ upsellId, quantity, variantId }) =>
      upsellApi.acceptUpsell(orderNumber, upsellId, { quantity, variantId, token: resolvedToken }),
    onMutate: ({ upsellId }) => setActiveOfferId(upsellId),
    onSuccess: (res) => {
      toast.success(res?.message || 'Added to your order!');
      if (res?.addedItem) {
        trackEvent('AddToCart', {
          content_name: res.addedItem.title,
          value: res.addedItem.lineTotal,
          currency: 'BDT',
        });
      }
      refetch();
      if (typeof onOrderUpdated === 'function') onOrderUpdated();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Could not add this offer');
      refetch();
    },
    onSettled: () => setActiveOfferId(null),
  });

  const declineMutation = useMutation({
    mutationFn: (upsellId) => upsellApi.declineUpsell(orderNumber, upsellId, resolvedToken),
    onMutate: (upsellId) => setActiveOfferId(upsellId),
    onSuccess: () => refetch(),
    onError: (err) => toast.error(err?.response?.data?.message || 'Action failed'),
    onSettled: () => setActiveOfferId(null),
  });

  if (!upsellsEnabled || !data?.enabled || offers.length === 0 || remaining <= 0) {
    return null;
  }

  const accent = config.accentColor || '#B85C6E';
  const layout = config.layout || 'card';

  return (
    <div
      className="overflow-hidden rounded-3xl border-2 bg-white shadow-sm"
      style={{ borderColor: accent }}
    >
      {/* Header Banner */}
      <div className="px-5 py-4 text-white sm:px-6" style={{ backgroundColor: accent }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] opacity-95">
            <Gift className="h-3.5 w-3.5" />
            {config.badgeText || 'EXCLUSIVE POST-ORDER OFFER'}
          </span>
          {config.showCountdown !== false && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 font-mono text-xs font-bold backdrop-blur-sm">
              <Clock className="h-3.5 w-3.5" />
              {formatCountdown(remaining)}
            </span>
          )}
        </div>
        <h2 className="mt-2 font-serif text-xl font-semibold leading-snug sm:text-2xl">
          {config.heading || 'Wait! Add This To Your Order Before We Ship'}
        </h2>
        {config.subheading && (
          <p className="mt-1 text-xs leading-relaxed opacity-90 sm:text-sm">
            {config.subheading}
          </p>
        )}
      </div>

      {/* Offers Container */}
      <div
        className={`p-4 sm:p-6 ${
          layout === 'grid' && offers.length > 1
            ? 'grid gap-4 sm:grid-cols-2'
            : 'space-y-4'
        }`}
      >
        {offers.map((offer) => {
          const variants = offer.product?.variants || [];
          const selectedVarId =
            variantByOffer[offer._id] ||
            offer.lockedVariantId ||
            (variants[0]?._id ?? '');
          const selectedVar = variants.find((v) => String(v._id) === String(selectedVarId)) || null;

          const displayOriginal = selectedVar?.originalUnitPrice ?? offer.originalUnitPrice;
          const displayPrice = selectedVar?.upsellUnitPrice ?? offer.upsellUnitPrice;
          const displaySavingsPct = selectedVar?.savingsPercent ?? offer.savingsPercent;
          const displayStock = selectedVar ? selectedVar.stock : offer.stockAvailable;
          const displayImage = selectedVar?.imageUrl || offer.image;

          const qty = qtyByOffer[offer._id] || 1;
          const maxQty = Math.max(1, Math.min(offer.maxQuantity || 1, displayStock || 1));
          const isBusy =
            activeOfferId === offer._id &&
            (acceptMutation.isPending || declineMutation.isPending);
          const offerAccent = offer.accentColor || accent;

          return (
            <div
              key={offer._id}
              className={`rounded-2xl border border-line bg-canvas/50 p-4 transition ${
                layout === 'banner'
                  ? 'flex flex-col items-center gap-4 text-center'
                  : 'flex flex-col gap-4 sm:flex-row'
              }`}
            >
              {/* Image */}
              <div
                className={`relative shrink-0 overflow-hidden rounded-xl border border-line bg-white ${
                  layout === 'banner'
                    ? 'h-44 w-full max-w-xs'
                    : 'h-32 w-full sm:h-28 sm:w-28'
                }`}
              >
                {displayImage ? (
                  <img
                    src={displayImage}
                    alt={offer.product?.title || offer.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-ink-muted/40">
                    <Package className="h-8 w-8" />
                  </div>
                )}
                {config.showSavingsBadge !== false && displaySavingsPct > 0 && (
                  <span
                    className="absolute left-2 top-2 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase text-white shadow-sm"
                    style={{ backgroundColor: offerAccent }}
                  >
                    Save {displaySavingsPct}%
                  </span>
                )}
              </div>

              {/* Details & Actions */}
              <div className="flex flex-1 flex-col justify-between gap-3">
                <div>
                  {offer.customHeading && (
                    <p
                      className="text-[11px] font-bold uppercase tracking-wider"
                      style={{ color: offerAccent }}
                    >
                      {offer.customHeading}
                    </p>
                  )}
                  <h3 className="text-sm font-bold text-ink sm:text-base">
                    {offer.title}
                  </h3>
                  {offer.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-ink-muted">
                      {offer.description}
                    </p>
                  )}

                  <div
                    className={`mt-2 flex flex-wrap items-center gap-2 ${
                      layout === 'banner' ? 'justify-center' : ''
                    }`}
                  >
                    <span className="text-lg font-extrabold" style={{ color: offerAccent }}>
                      {formatPrice(displayPrice)}
                    </span>
                    {displayPrice < displayOriginal && (
                      <span className="text-xs text-ink-muted line-through">
                        {formatPrice(displayOriginal)}
                      </span>
                    )}
                    {config.showStockBadge !== false && displayStock > 0 && displayStock <= 10 && (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                        Only {displayStock} left
                      </span>
                    )}
                    {config.freeExtraShipping !== false && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> Free Shipping
                      </span>
                    )}
                  </div>
                </div>

                {/* Variant & Qty Selectors */}
                {(offer.product?.hasVariants && variants.length > 0) || maxQty > 1 ? (
                  <div
                    className={`flex flex-wrap items-center gap-2 ${
                      layout === 'banner' ? 'justify-center' : ''
                    }`}
                  >
                    {offer.product?.hasVariants && variants.length > 0 && (
                      <select
                        value={selectedVarId}
                        onChange={(e) =>
                          setVariantByOffer((p) => ({ ...p, [offer._id]: e.target.value }))
                        }
                        className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-ink outline-none"
                      >
                        {variants.map((v) => (
                          <option key={v._id} value={v._id}>
                            {v.label} ({formatPrice(v.upsellUnitPrice)})
                          </option>
                        ))}
                      </select>
                    )}
                    {maxQty > 1 && (
                      <div className="inline-flex items-center rounded-lg border border-line bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            setQtyByOffer((p) => ({
                              ...p,
                              [offer._id]: Math.max(1, (p[offer._id] || 1) - 1),
                            }))
                          }
                          className="px-2.5 py-1 text-xs font-bold text-ink hover:bg-canvas"
                        >
                          −
                        </button>
                        <span className="px-2 text-xs font-bold text-ink">{qty}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setQtyByOffer((p) => ({
                              ...p,
                              [offer._id]: Math.min(maxQty, (p[offer._id] || 1) + 1),
                            }))
                          }
                          className="px-2.5 py-1 text-xs font-bold text-ink hover:bg-canvas"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                ) : null}

                {/* Action Buttons */}
                <div
                  className={`flex flex-wrap items-center gap-2.5 ${
                    layout === 'banner' ? 'w-full justify-center' : ''
                  }`}
                >
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      acceptMutation.mutate({
                        upsellId: offer._id,
                        quantity: qty,
                        variantId: selectedVarId || null,
                      })
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition hover:opacity-90 disabled:opacity-60 sm:flex-initial"
                    style={{ backgroundColor: offerAccent }}
                  >
                    <Plus className="h-4 w-4" />
                    {isBusy
                      ? 'Adding...'
                      : offer.acceptButtonText || config.acceptButtonText || 'Yes, Add To My Order'}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => declineMutation.mutate(offer._id)}
                    className="text-xs font-medium text-ink-muted underline decoration-line underline-offset-2 transition hover:text-ink disabled:opacity-50"
                  >
                    {offer.declineButtonText || config.declineButtonText || 'No thanks, skip'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
