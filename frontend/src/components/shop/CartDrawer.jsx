import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { X, ShoppingBag, Minus, Plus, Trash2, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { formatPrice } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { useCartCampaignEvaluation } from '../../hooks/useCartCampaignEvaluation';
import {
  AppliedCampaignsSummaryRows,
  CheckoutBlockersBanner,
  OrderBumpsSection,
} from '../campaign/CartCampaignWidgets';

export function CartDrawer() {
  const queryClient = useQueryClient();
  const {
    items,
    itemCount,
    subtotal,
    discountAmount,
    couponDiscountAmount,
    appliedCoupon,
    isDrawerOpen,
    closeDrawer,
    addItem,
    updateQuantity,
    removeItem,
    applyCoupon,
    removeCoupon,
  } = useCartStore();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [addingBumpId, setAddingBumpId] = useState(null);

  const { data: campaignEval } = useCartCampaignEvaluation(items, {
    enabled: isDrawerOpen && items.length > 0,
  });

  if (!isDrawerOpen) return null;

  const effectiveCampaignDiscount = campaignEval?.campaignDiscountAmount ?? 0;
  const effectiveCouponDiscount = isAuthenticated ? (couponDiscountAmount ?? 0) : discountAmount;
  const effectiveTotal = Math.max(
    0,
    subtotal - Math.min(subtotal, effectiveCouponDiscount + effectiveCampaignDiscount)
  );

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

  const handleQtyChange = async (itemId, nextQty) => {
    try {
      await updateQuantity(itemId, nextQty, isAuthenticated);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update quantity');
    }
  };

  const handleRemove = async (itemId) => {
    try {
      await removeItem(itemId, isAuthenticated);
      toast.success('Removed from bag');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to remove item');
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    try {
      await applyCoupon(couponInput.trim(), isAuthenticated);
      toast.success('Coupon applied');
      setCouponInput('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid coupon code');
    } finally {
      setApplyingCoupon(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="animate-backdrop-in fixed inset-0 bg-ink/45 backdrop-blur-xs" onClick={closeDrawer} />

      <aside className="animate-drawer-right relative flex h-full w-full max-w-md flex-col bg-canvas shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-rose-brand" />
            <h2 className="font-serif text-xl font-semibold text-ink">
              Your Bag <span className="text-sm font-sans text-ink-muted">({itemCount})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close bag"
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition hover:bg-rose-tint"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-tint text-rose-brand">
              <ShoppingBag className="h-7 w-7" />
            </div>
            <h3 className="font-serif text-xl font-semibold text-ink">Your bag is empty</h3>
            <p className="mt-1 text-sm text-ink-muted">
              Discover our curated collection and add your favorites.
            </p>
            <Link
              to="/shop"
              onClick={closeDrawer}
              className="mt-6 rounded-full bg-ink px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-canvas transition hover:bg-rose-brand"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {items.map((item) => (
                <div
                  key={item._id}
                  className="flex gap-3.5 rounded-2xl border border-line bg-white p-3.5"
                >
                  <Link
                    to={`/product/${item.slug}`}
                    onClick={closeDrawer}
                    className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-rose-tint/40"
                  >
                    <img loading="lazy" decoding="async"
                      src={item.image || DEFAULT_PRODUCT_IMAGE}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${item.slug}`}
                        onClick={closeDrawer}
                        className="line-clamp-2 text-sm font-semibold text-ink hover:text-rose-brand"
                      >
                        {item.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRemove(item._id)}
                        aria-label="Remove item"
                        className="text-ink-muted transition hover:text-rose-brand"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {item.variantLabel && (
                      <p className="mt-0.5 text-xs text-ink-muted">{item.variantLabel}</p>
                    )}

                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="inline-flex items-center rounded-full border border-line bg-canvas px-1">
                        <button
                          type="button"
                          onClick={() => handleQtyChange(item._id, item.quantity - 1)}
                          className="flex h-7 w-7 items-center justify-center text-ink hover:text-rose-brand"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold text-ink">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQtyChange(item._id, item.quantity + 1)}
                          className="flex h-7 w-7 items-center justify-center text-ink hover:text-rose-brand"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="text-sm font-bold text-ink">
                        {formatPrice(item.lineTotal)}
                      </span>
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

              <CheckoutBlockersBanner blockers={campaignEval?.checkoutBlockers} />
            </div>

            {/* Footer / Summary */}
            <div className="space-y-4 border-t border-line bg-white p-5">
              {/* Coupon */}
              {appliedCoupon ? (
                <div className="flex items-center justify-between rounded-xl border border-rose-brand/30 bg-rose-tint px-3.5 py-2 text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-rose-deep">
                    <Tag className="h-3.5 w-3.5" />
                    Code <span className="uppercase">{appliedCoupon.code}</span> applied (-
                    {formatPrice(effectiveCouponDiscount)})
                  </span>
                  <button
                    type="button"
                    onClick={() => removeCoupon(isAuthenticated)}
                    className="font-semibold text-ink hover:text-rose-brand"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code (e.g. ROSE10)"
                    className="flex-1 rounded-full border border-line bg-canvas px-4 py-2 text-xs uppercase text-ink outline-none focus:border-rose-brand"
                  />
                  <button
                    type="submit"
                    disabled={applyingCoupon}
                    className="rounded-full border border-ink px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ink transition hover:bg-ink hover:text-canvas disabled:opacity-50"
                  >
                    Apply
                  </button>
                </form>
              )}

              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-ink-muted">
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                {effectiveCouponDiscount > 0 && (
                  <div className="flex justify-between text-rose-brand">
                    <span>Coupon Discount</span>
                    <span>-{formatPrice(effectiveCouponDiscount)}</span>
                  </div>
                )}
                <AppliedCampaignsSummaryRows
                  appliedCampaigns={campaignEval?.appliedCampaigns}
                  freeShippingUnlocked={campaignEval?.freeShippingUnlocked}
                />
                <div className="flex justify-between border-t border-line pt-2 text-base font-bold text-ink">
                  <span>Total</span>
                  <span>{formatPrice(effectiveTotal)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/cart"
                  onClick={closeDrawer}
                  className="flex h-11 items-center justify-center rounded-full border border-line bg-canvas text-xs font-semibold uppercase tracking-wider text-ink transition hover:border-ink"
                >
                  View Bag
                </Link>
                <Link
                  to="/checkout"
                  onClick={closeDrawer}
                  className="flex h-11 items-center justify-center rounded-full bg-ink text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand"
                >
                  Checkout
                </Link>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
