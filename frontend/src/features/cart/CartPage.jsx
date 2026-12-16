import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus, Trash2, Tag, ShoppingBag, ArrowRight, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { couponApi } from '../../api/coupon.api';
import { formatPrice } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { useCartCampaignEvaluation } from '../../hooks/useCartCampaignEvaluation';
import {
  AppliedCampaignsSummaryRows,
  CheckoutBlockersBanner,
  OrderBumpsSection,
} from '../../components/campaign/CartCampaignWidgets';

export function CartPage() {
  const queryClient = useQueryClient();
  const {
    items,
    itemCount,
    subtotal,
    discountAmount,
    couponDiscountAmount,
    appliedCoupon,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    applyCoupon,
    removeCoupon,
  } = useCartStore();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [couponCode, setCouponCode] = useState('');
  const [applying, setApplying] = useState(false);
  const [addingBumpId, setAddingBumpId] = useState(null);

  const { data: campaignEval } = useCartCampaignEvaluation(items, {
    enabled: items.length > 0,
  });

  const { data: publicVouchers = [] } = useQuery({
    queryKey: ['coupons', 'public'],
    queryFn: couponApi.getPublicCoupons,
    enabled: items.length > 0,
    staleTime: 60000,
  });

  const effectiveCampaignDiscount = campaignEval?.campaignDiscountAmount ?? 0;
  const effectiveCouponDiscount = isAuthenticated ? (couponDiscountAmount ?? 0) : discountAmount;
  const effectiveTotal = Math.max(
    0,
    subtotal - Math.min(subtotal, effectiveCouponDiscount + effectiveCampaignDiscount)
  );
  const hasBlockers = (campaignEval?.checkoutBlockers?.length || 0) > 0;

  const handleAddSpecialProduct = async (prod) => {
    if (!prod) return;
    setAddingBumpId(prod._id);
    try {
      const normalized = {
        ...prod,
        images: prod.image ? [{ url: prod.image, isPrimary: true }] : prod.images || [],
      };
      await addItem(
        { product: normalized, variant: normalized.variants?.[0] || null, quantity: 1 },
        isAuthenticated
      );
      queryClient.invalidateQueries({ queryKey: ['campaigns', 'evaluate'] });
      toast.success(`${prod.title} added to bag`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to add item');
    } finally {
      setAddingBumpId(null);
    }
  };

  const handleQty = async (itemId, nextQty) => {
    try {
      await updateQuantity(itemId, nextQty, isAuthenticated);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update quantity');
    }
  };

  const applyPromoCode = async (rawCode) => {
    const clean = String(rawCode || '').trim();
    if (!clean) return;
    setApplying(true);
    try {
      await applyCoupon(clean, isAuthenticated);
      toast.success(`Coupon ${clean.toUpperCase()} applied`);
      setCouponCode('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid coupon');
    } finally {
      setApplying(false);
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    await applyPromoCode(couponCode);
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-12 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-tint text-rose-brand">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="font-serif text-3xl font-semibold text-ink">Your bag is empty</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Looks like you haven&apos;t added anything to your bag yet.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-canvas transition hover:bg-rose-brand"
        >
          Browse Collection <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between border-b border-line pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-rose-brand">
            Review Items
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-ink">
            Shopping Bag ({itemCount})
          </h1>
        </div>
        <button
          type="button"
          onClick={() => clearCart(isAuthenticated)}
          className="text-xs font-semibold uppercase tracking-wider text-ink-muted hover:text-rose-brand"
        >
          Clear Bag
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Items */}
        <div className="space-y-4 lg:col-span-8">
          {items.map((item) => (
            <div
              key={item._id}
              className="flex gap-4 rounded-2xl border border-line bg-white p-4 sm:p-5"
            >
              <Link
                to={`/product/${item.slug}`}
                className="h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-rose-tint/40"
              >
                <img loading="lazy" decoding="async"
                  src={item.image || DEFAULT_PRODUCT_IMAGE}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
              </Link>

              <div className="flex flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-rose-brand">
                      {item.brand}
                    </p>
                    <Link
                      to={`/product/${item.slug}`}
                      className="mt-0.5 block font-semibold text-ink hover:text-rose-brand"
                    >
                      {item.title}
                    </Link>
                    {item.variantLabel && (
                      <p className="mt-0.5 text-xs text-ink-muted">{item.variantLabel}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item._id, isAuthenticated)}
                    className="rounded-full p-2 text-ink-muted transition hover:bg-rose-tint hover:text-rose-brand"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                  <div className="inline-flex items-center rounded-full border border-line bg-canvas px-1">
                    <button
                      type="button"
                      onClick={() => handleQty(item._id, item.quantity - 1)}
                      className="flex h-8 w-8 items-center justify-center text-ink hover:text-rose-brand"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold text-ink">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQty(item._id, item.quantity + 1)}
                      className="flex h-8 w-8 items-center justify-center text-ink hover:text-rose-brand"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="text-base font-bold text-ink">{formatPrice(item.lineTotal)}</p>
                    <p className="text-[11px] text-ink-muted">
                      {formatPrice(item.unitPrice)} each
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}

          <OrderBumpsSection
            orderBumps={campaignEval?.orderBumps}
            nominalUnlocks={campaignEval?.nominalUnlocks}
            bogoNotices={campaignEval?.bogoNotices}
            progressNotices={campaignEval?.progressNotices}
            context="cart"
            onAddProduct={handleAddSpecialProduct}
            addingId={addingBumpId}
          />
        </div>

        {/* Summary */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 space-y-5 rounded-3xl border border-line bg-white p-6">
            <h2 className="font-serif text-xl font-semibold text-ink">Order Summary</h2>

            <CheckoutBlockersBanner blockers={campaignEval?.checkoutBlockers} />

            {appliedCoupon ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between rounded-xl border border-rose-brand/30 bg-rose-tint px-3.5 py-2.5 text-xs">
                  <span className="flex flex-wrap items-center gap-1.5 font-semibold text-rose-deep">
                    <Tag className="h-3.5 w-3.5" />
                    <span>{appliedCoupon.code}</span>
                    {effectiveCouponDiscount > 0 && (
                      <span>(-{formatPrice(effectiveCouponDiscount)})</span>
                    )}
                    {appliedCoupon.freeShippingUnlocked && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-ink">
                        <Truck className="h-3 w-3" /> Free Delivery
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeCoupon(isAuthenticated)}
                    className="font-semibold text-ink hover:text-rose-brand"
                  >
                    Remove
                  </button>
                </div>
                {appliedCoupon.pendingConditions?.length > 0 && (
                  <p className="rounded-lg bg-canvas px-3 py-1.5 text-[11px] text-ink-muted">
                    At checkout: {appliedCoupon.pendingConditions.join(' · ')}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Promo code (e.g. ROSE10)"
                    className="flex-1 rounded-full border border-line bg-canvas px-4 py-2.5 text-xs uppercase text-ink outline-none focus:border-rose-brand"
                  />
                  <button
                    type="submit"
                    disabled={applying}
                    className="rounded-full border border-ink px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink transition hover:bg-ink hover:text-canvas disabled:opacity-50"
                  >
                    {applying ? '...' : 'Apply'}
                  </button>
                </form>

                {publicVouchers.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Available Vouchers
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {publicVouchers.slice(0, 4).map((v) => (
                        <button
                          key={v._id || v.code}
                          type="button"
                          disabled={applying}
                          onClick={() => applyPromoCode(v.code)}
                          title={v.description || v.title || v.code}
                          className="inline-flex items-center gap-1 rounded-full border border-rose-brand/30 bg-rose-tint/70 px-2.5 py-1 text-[11px] font-semibold text-rose-deep transition hover:bg-rose-tint"
                        >
                          <Tag className="h-3 w-3" />
                          <span>{v.code}</span>
                          {v.discountType === 'PERCENTAGE' && <span>({v.discountValue}%)</span>}
                          {v.discountType === 'FIXED' && (
                            <span>({formatPrice(v.discountValue)})</span>
                          )}
                          {v.discountType === 'FREE_SHIPPING' && <span>(Free Ship)</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2.5 border-t border-line pt-4 text-sm">
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {effectiveCouponDiscount > 0 && (
                <div className="flex justify-between text-rose-brand">
                  <span>Promo Discount</span>
                  <span>-{formatPrice(effectiveCouponDiscount)}</span>
                </div>
              )}
              <AppliedCampaignsSummaryRows
                appliedCampaigns={campaignEval?.appliedCampaigns}
                freeShippingUnlocked={
                  Boolean(campaignEval?.freeShippingUnlocked || appliedCoupon?.freeShippingUnlocked)
                }
              />
              <div className="flex justify-between text-ink-muted">
                <span>Estimated Delivery</span>
                <span>
                  {campaignEval?.freeShippingUnlocked ||
                  appliedCoupon?.freeShippingUnlocked ||
                  subtotal >= 2500
                    ? 'Free'
                    : 'Calculated at checkout'}
                </span>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-lg font-bold text-ink">
                <span>Total</span>
                <span>{formatPrice(effectiveTotal)}</span>
              </div>
            </div>

            {hasBlockers ? (
              <button
                type="button"
                onClick={() => toast.error(campaignEval.checkoutBlockers[0].message)}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink/40 text-xs font-semibold uppercase tracking-[0.14em] text-white cursor-not-allowed"
              >
                Checkout Locked by Rule
              </button>
            ) : (
              <Link
                to="/checkout"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-xs font-semibold uppercase tracking-[0.14em] text-canvas transition hover:bg-rose-brand"
              >
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
