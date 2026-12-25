import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus, Trash2, Tag, ShoppingBag, ArrowRight, Truck, ShieldCheck, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_CITRUS_CONFIG, DEFAULT_ROSE_CONFIG } from '../../utils/siteThemeDefaults';
import { couponApi } from '../../api/coupon.api';
import { formatPrice } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { useCartCampaignEvaluation } from '../../hooks/useCartCampaignEvaluation';
import { getThemePageMeta } from '../../utils/themePageStyles';
import {
  AppliedCampaignsSummaryRows,
  CheckoutBlockersBanner,
  OrderBumpsSection,
} from '../../components/campaign/CartCampaignWidgets';

export function CartPage() {
  const queryClient = useQueryClient();
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const ctr = useAdminMockStore((s) => s.siteThemeConfig?.citrus) || DEFAULT_CITRUS_CONFIG;
  const def = useAdminMockStore((s) => s.siteThemeConfig?.default) || DEFAULT_ROSE_CONFIG;
  const shippingZones = useAdminMockStore((s) => s.shippingZones || []);
  const deliveryMethods = useAdminMockStore((s) => s.deliveryMethods || []);
  const meta = getThemePageMeta(activeTheme);
  const isRose = activeTheme === 'default';
  const isFashion = activeTheme === 'fashion';
  const isMarketplace = activeTheme === 'marketplace';
  const isOrganic = activeTheme === 'organic';
  const isMint = activeTheme === 'mint';
  const isCitrus = activeTheme === 'citrus';
  const isHarvest = activeTheme === 'harvest';
  const isMegaBazaar = activeTheme === 'megabazaar';
  const isTechMall = activeTheme === 'techmall';
  const isCircuitPro = activeTheme === 'circuitpro';
  const isKasa = activeTheme === 'kasa';
  const isFolio = activeTheme === 'folio';
  const isVelvetMart = activeTheme === 'velvetmart';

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

  const enabledZones = shippingZones.filter((z) => z.enabled !== false);
  const standardMethod = deliveryMethods.find((m) => m.id === 'STANDARD');
  const settingsFreeShip = Number(standardMethod?.freeAbove ?? enabledZones[0]?.freeAbove ?? 0);
  const citrusOverrideThreshold =
    isCitrus && ctr.cartFreeShipThreshold !== '' && ctr.cartFreeShipThreshold !== null && ctr.cartFreeShipThreshold !== undefined
      ? Number(ctr.cartFreeShipThreshold)
      : NaN;
  const freeShipGoal =
    !Number.isNaN(citrusOverrideThreshold) && citrusOverrideThreshold > 0
      ? citrusOverrideThreshold
      : settingsFreeShip > 0
        ? settingsFreeShip
        : 0;
  const hasFreeShipGoal = freeShipGoal > 0;
  const remainingForFreeShip = hasFreeShipGoal ? Math.max(0, freeShipGoal - subtotal) : 0;
  const freeShipPct = hasFreeShipGoal ? Math.min(100, Math.round((subtotal / freeShipGoal) * 100)) : 0;
  const freeShipUnlocked = Boolean(
    campaignEval?.freeShippingUnlocked ||
      appliedCoupon?.freeShippingUnlocked ||
      (hasFreeShipGoal && remainingForFreeShip === 0)
  );

  const thumbShape = isFashion
    ? 'rounded-none'
    : isMarketplace
    ? 'rounded-lg'
    : isMint || isCitrus || isHarvest
    ? 'rounded-2xl'
    : 'rounded-xl';

  const cartTitle = isFashion
    ? 'Your Shopping Cart'
    : isMegaBazaar
    ? 'MegaBazaar Flash Cart'
    : isCircuitPro
    ? 'Shopping Cart'
    : isKasa
    ? 'Your Shopping Cart'
    : isFolio
    ? 'Your Shopping Cart'
    : isTechMall
    ? 'Your Tech Order Cart'
    : isVelvetMart
    ? 'Your Prime Shopping Cart'
    : isMarketplace
    ? 'Shopping Cart'
    : isOrganic
    ? 'Shopping Cart'
    : isMint
    ? 'Your Shopping Cart'
    : isCitrus
    ? ctr.cartTitle || 'Shopping Cart'
    : isHarvest
    ? 'Shopping Cart'
    : def.cartTitle || 'Shopping Cart';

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
      toast.success(`${prod.title} added to cart`);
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
      <div className={`mx-auto max-w-lg p-6 text-center sm:p-12 ${meta.cardClass}`}>
        <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center sm:mb-5 sm:h-18 sm:w-18 ${meta.emptyIconClass}`}>
          <ShoppingBag className="h-7 w-7 sm:h-8 sm:w-8" />
        </div>
        <h1 className={`text-2xl sm:text-3xl ${meta.headingClass}`}>
          {isCitrus
            ? ctr.cartEmptyTitle || 'Your cart is empty'
            : isRose
              ? def.cartEmptyTitle || 'Your cart is empty'
              : 'Your cart is empty'}
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          {(isCitrus && ctr.cartEmptySubtitle) || (isRose && def.cartEmptySubtitle) || meta.tagline}
        </p>
        <Link
          to="/shop"
          className={`mt-6 inline-flex h-12 items-center gap-2 px-7 text-xs font-semibold uppercase tracking-[0.14em] transition ${meta.buttonPrimary}`}
        >
          {isCitrus && ctr.cartEmptyBtnLabel
            ? ctr.cartEmptyBtnLabel
            : isRose && def.cartEmptyBtnLabel
              ? def.cartEmptyBtnLabel
              : isFashion
                ? 'Explore Collection'
                : 'Browse Products'}{' '}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const roseCartStyle = isRose ? def.cartLayoutStyle || 'editorial' : 'editorial';
  const isRoseTable = isRose && roseCartStyle === 'boutique-table';
  const isRoseBanner = isRose && roseCartStyle === 'split-banner';
  const showCouponBox = !isRose || def.cartShowCoupon !== false;
  const showTrustNote = !isRose || def.cartShowTrustNote !== false;
  const summaryHeading = (isRose && def.cartSummaryTitle) || 'Order Summary';
  const checkoutBtnText = (isRose && def.cartCheckoutBtnLabel) || 'Proceed to Checkout';
  const trustNoteText =
    (isRose && def.cartTrustNoteText) || '100% Secure Checkout · Cash on Delivery Available';

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6 lg:space-y-8">
      {/* Theme-Specific Header */}
      {isRoseBanner ? (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ink via-ink to-rose-deep p-5 text-white shadow-sm sm:p-8">
          <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white/95 backdrop-blur-xs">
                <ShoppingBag className="h-3 w-3" />
                {def.cartEyebrow || `${meta.brandLabel} · Review Items`}
              </span>
              <h1 className="mt-2.5 font-serif text-2xl font-semibold text-white sm:text-4xl">
                {cartTitle}{' '}
                <span className="ml-1 inline-flex align-middle rounded-full bg-white/20 px-2.5 py-0.5 font-sans text-xs font-bold text-white">
                  {itemCount}
                </span>
              </h1>
              <p className="mt-1.5 text-xs text-white/80 sm:text-sm">
                {def.cartSubtitle ||
                  (hasFreeShipGoal
                    ? `Free delivery over ${formatPrice(freeShipGoal)} · Fast Cash on Delivery across 64 districts`
                    : 'Fast Cash on Delivery across 64 districts')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => clearCart(isAuthenticated)}
              className="shrink-0 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-xs transition hover:bg-white/20"
            >
              {def.cartClearLabel || 'Clear Cart'}
            </button>
          </div>
          {hasFreeShipGoal && def.cartShowFreeShipBar !== false && (
            <div className="relative z-10 mt-5 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-white">
                <span className="inline-flex items-center gap-2">
                  {freeShipUnlocked ? (
                    <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
                  ) : (
                    <Truck className="h-4 w-4 shrink-0 text-white/90" />
                  )}
                  <span>
                    {freeShipUnlocked
                      ? def.cartFreeShipUnlockedText || 'Awesome! You unlocked free delivery on this order.'
                      : `Add ${formatPrice(remainingForFreeShip)} more for free delivery (${formatPrice(freeShipGoal)}).`}
                  </span>
                </span>
                <span className="font-bold text-amber-300">{freeShipPct}%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  style={{ width: `${freeShipPct}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-white to-amber-300 transition-all duration-300"
                />
              </div>
            </div>
          )}
        </div>
      ) : isRoseTable ? (
        <div className="border-b border-line pb-5 text-center sm:pb-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-rose-brand">
            {def.cartEyebrow || `${meta.brandLabel} · Atelier Bag`}
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-normal tracking-tight text-ink sm:text-5xl">
            {cartTitle}
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-xs text-ink-muted sm:text-sm">
            {def.cartSubtitle || `${itemCount} curated ${itemCount === 1 ? 'item' : 'items'} ready for checkout`}
          </p>
          <div className="mt-3 flex items-center justify-center gap-4 text-[11px] font-semibold uppercase tracking-wider">
            <Link to="/shop" className="text-ink-muted underline underline-offset-4 hover:text-rose-brand">
              Continue Shopping
            </Link>
            <span className="text-line">|</span>
            <button
              type="button"
              onClick={() => clearCart(isAuthenticated)}
              className="text-ink-muted underline underline-offset-4 hover:text-rose-brand"
            >
              {def.cartClearLabel || 'Clear Cart'}
            </button>
          </div>
        </div>
      ) : (
        <div className={`flex flex-wrap items-end justify-between gap-3 sm:gap-4 ${isFashion || isDefaultHeader(activeTheme) ? 'border-b border-line pb-4 sm:pb-5' : meta.heroHeaderClass}`}>
          <div className="min-w-0">
            <p className={isFashion || isDefaultHeader(activeTheme) ? meta.eyebrowClass : meta.heroEyebrowClass}>
              {isCitrus && ctr.cartEyebrow
                ? ctr.cartEyebrow
                : isRose && def.cartEyebrow
                  ? def.cartEyebrow
                  : `${meta.brandLabel} · Review Items`}
            </p>
            <h1 className={`mt-1 break-words ${isFashion || isDefaultHeader(activeTheme) ? `text-2xl sm:text-4xl ${meta.headingClass}` : meta.heroTitleClass}`}>
              {cartTitle} ({itemCount})
            </h1>
            <p className={`mt-1 text-xs ${isFashion || isDefaultHeader(activeTheme) ? 'text-ink-muted' : meta.heroMetaClass}`}>
              {isCitrus && ctr.cartSubtitle
                ? ctr.cartSubtitle
                : isRose && def.cartSubtitle
                  ? def.cartSubtitle
                  : hasFreeShipGoal
                    ? `Free delivery over ${formatPrice(freeShipGoal)} · Fast Cash on Delivery across 64 districts`
                    : 'Fast Cash on Delivery across 64 districts'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => clearCart(isAuthenticated)}
            className={`shrink-0 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition sm:px-4 sm:py-2 ${
              isFashion || isDefaultHeader(activeTheme)
                ? 'text-ink-muted hover:text-rose-brand'
                : isMint
                ? 'rounded-full border border-[#CBE0D5] bg-white text-[#1C5B47] hover:bg-[#1C5B47] hover:text-white'
                : isCitrus
                ? 'rounded-full bg-[#FFE134] text-[#1F3314] hover:bg-[#FFF347]'
                : 'rounded-full bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            {isCitrus && ctr.cartClearLabel
              ? ctr.cartClearLabel
              : isRose && def.cartClearLabel
                ? def.cartClearLabel
                : 'Clear Cart'}
          </button>
        </div>
      )}

      {/* Free Shipping Progress Card (hidden on Rose split-banner because it's embedded inside the banner) */}
      {!isRoseBanner && hasFreeShipGoal && (!isCitrus || ctr.cartShowFreeShipBar !== false) && (!isRose || def.cartShowFreeShipBar !== false) && (
        <div className={`p-3.5 sm:px-6 sm:py-4 ${meta.softCardClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-ink">
            <span className="inline-flex min-w-0 items-center gap-2 leading-snug">
              {freeShipUnlocked ? (
                <Sparkles className="h-4 w-4 shrink-0 text-rose-brand" />
              ) : (
                <Truck className="h-4 w-4 shrink-0 text-rose-brand" />
              )}
              <span className="min-w-0 break-words">
                {freeShipUnlocked
                  ? (isCitrus && ctr.cartFreeShipUnlockedText) ||
                    (isRose && def.cartFreeShipUnlockedText) ||
                    'Awesome! You unlocked free delivery on this order.'
                  : `Add ${formatPrice(remainingForFreeShip)} more to unlock free delivery (${formatPrice(freeShipGoal)} threshold).`}
              </span>
            </span>
            <span className="shrink-0 font-bold text-rose-brand">{freeShipPct}%</span>
          </div>
          <div className={`mt-2 h-2 w-full overflow-hidden ${isFashion ? 'rounded-none' : 'rounded-full'} ${meta.progressTrackClass}`}>
            <div
              style={{ width: `${freeShipPct}%` }}
              className={`h-full transition-all duration-300 ${isFashion ? 'rounded-none' : 'rounded-full'} ${meta.progressFillClass}`}
            />
          </div>
        </div>
      )}

      <div className="grid min-w-0 gap-4 sm:gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Items */}
        <div className="min-w-0 space-y-3 sm:space-y-4 lg:col-span-8">
          {isRoseTable ? (
            <div className="overflow-hidden rounded-2xl border border-line bg-white">
              <div className="hidden grid-cols-12 items-center border-b border-line bg-canvas/70 px-5 py-3 text-[10.5px] font-bold uppercase tracking-[0.16em] text-ink-muted sm:grid">
                <span className="col-span-6">Product</span>
                <span className="col-span-3 text-center">Quantity</span>
                <span className="col-span-2 text-right">Total</span>
                <span className="col-span-1" />
              </div>
              <div className="divide-y divide-line">
                {items.map((item) => (
                  <div
                    key={item._id}
                    className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-12 sm:items-center sm:px-5 sm:py-4"
                  >
                    <div className="flex min-w-0 items-center gap-3.5 sm:col-span-6">
                      <Link
                        to={`/product/${item.slug}`}
                        className="h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-line bg-canvas"
                      >
                        <img
                          loading="lazy"
                          decoding="async"
                          src={item.image || DEFAULT_PRODUCT_IMAGE}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="min-w-0">
                        {item.brand && (
                          <p className="truncate text-[10px] font-bold uppercase tracking-wider text-rose-brand">
                            {item.brand}
                          </p>
                        )}
                        <Link
                          to={`/product/${item.slug}`}
                          className="mt-0.5 block truncate font-serif text-base font-medium text-ink hover:text-rose-brand"
                        >
                          {item.title}
                        </Link>
                        {item.variantLabel && (
                          <p className="truncate text-[11px] text-ink-muted">{item.variantLabel}</p>
                        )}
                        <p className="mt-0.5 text-[11px] text-ink-muted">{formatPrice(item.unitPrice)} each</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 sm:col-span-3 sm:justify-center">
                      <span className="text-[11px] font-semibold text-ink-muted sm:hidden">Qty</span>
                      <div className={`inline-flex shrink-0 items-center px-0.5 ${meta.qtyWrapClass}`}>
                        <button
                          type="button"
                          onClick={() => handleQty(item._id, item.quantity - 1)}
                          className="flex h-7 w-7 items-center justify-center text-ink hover:text-rose-brand"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold text-ink">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQty(item._id, item.quantity + 1)}
                          className="flex h-7 w-7 items-center justify-center text-ink hover:text-rose-brand"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:col-span-2 sm:justify-end">
                      <span className="text-[11px] font-semibold text-ink-muted sm:hidden">Subtotal</span>
                      <p className="text-sm font-bold text-ink tabular-nums">
                        {formatPrice(item.lineTotal)}
                      </p>
                    </div>

                    <div className="flex justify-end sm:col-span-1">
                      <button
                        type="button"
                        onClick={() => removeItem(item._id, isAuthenticated)}
                        aria-label="Remove item"
                        className="rounded-full p-1.5 text-ink-muted transition hover:bg-rose-tint hover:text-rose-brand"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : isRoseBanner ? (
            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
              {items.map((item) => (
                <div
                  key={item._id}
                  className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-xs transition hover:border-rose-brand/50"
                >
                  <div className="flex min-w-0 gap-3 p-3.5">
                    <Link
                      to={`/product/${item.slug}`}
                      className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-rose-tint/40"
                    >
                      <img
                        loading="lazy"
                        decoding="async"
                        src={item.image || DEFAULT_PRODUCT_IMAGE}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          {item.brand && (
                            <p className="truncate text-[10px] font-bold uppercase tracking-wider text-rose-brand">
                              {item.brand}
                            </p>
                          )}
                          <Link
                            to={`/product/${item.slug}`}
                            className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-ink hover:text-rose-brand"
                          >
                            {item.title}
                          </Link>
                          {item.variantLabel && (
                            <p className="mt-0.5 truncate text-[11px] text-ink-muted">{item.variantLabel}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item._id, isAuthenticated)}
                          aria-label="Remove item"
                          className="shrink-0 rounded-full p-1 text-ink-muted transition hover:bg-rose-tint hover:text-rose-brand"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="mt-auto pt-2 text-[11px] text-ink-muted">
                        {formatPrice(item.unitPrice)} each
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-line bg-canvas/50 px-3.5 py-2.5">
                    <div className={`inline-flex shrink-0 items-center px-0.5 ${meta.qtyWrapClass}`}>
                      <button
                        type="button"
                        onClick={() => handleQty(item._id, item.quantity - 1)}
                        className="flex h-7 w-7 items-center justify-center text-ink hover:text-rose-brand"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-7 text-center text-xs font-semibold text-ink">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQty(item._id, item.quantity + 1)}
                        className="flex h-7 w-7 items-center justify-center text-ink hover:text-rose-brand"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <p className="text-sm font-extrabold text-ink tabular-nums">
                      {formatPrice(item.lineTotal)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item._id}
                className={`flex min-w-0 gap-3 p-3 sm:gap-4 sm:p-5 ${meta.panelClass}`}
              >
                <Link
                  to={`/product/${item.slug}`}
                  className={`h-24 w-20 shrink-0 overflow-hidden bg-rose-tint/40 sm:h-28 sm:w-24 ${thumbShape}`}
                >
                  <img
                    loading="lazy"
                    decoding="async"
                    src={item.image || DEFAULT_PRODUCT_IMAGE}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2 sm:gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-bold uppercase tracking-wider text-rose-brand">
                        {item.brand}
                      </p>
                      <Link
                        to={`/product/${item.slug}`}
                        className={`mt-0.5 block break-words text-ink hover:text-rose-brand ${isFashion ? 'font-serif text-base font-normal sm:text-lg' : 'text-sm font-semibold leading-snug sm:text-base'}`}
                      >
                        {item.title}
                      </Link>
                      {item.variantLabel && (
                        <p className="mt-0.5 break-words text-xs text-ink-muted">{item.variantLabel}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item._id, isAuthenticated)}
                      aria-label="Remove item"
                      className={`shrink-0 p-1.5 text-ink-muted transition hover:bg-rose-tint hover:text-rose-brand sm:p-2 ${isFashion ? 'rounded-none' : 'rounded-full'}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 sm:gap-3 sm:pt-4">
                    <div className={`inline-flex shrink-0 items-center px-0.5 sm:px-1 ${meta.qtyWrapClass}`}>
                      <button
                        type="button"
                        onClick={() => handleQty(item._id, item.quantity - 1)}
                        className="flex h-7 w-7 items-center justify-center text-ink hover:text-rose-brand sm:h-8 sm:w-8"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-semibold text-ink sm:w-8 sm:text-sm">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQty(item._id, item.quantity + 1)}
                        className="flex h-7 w-7 items-center justify-center text-ink hover:text-rose-brand sm:h-8 sm:w-8"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className={`text-sm text-ink sm:text-base ${isFashion ? 'font-medium' : 'font-extrabold'}`}>
                        {formatPrice(item.lineTotal)}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {formatPrice(item.unitPrice)} each
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}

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
        <div className="min-w-0 lg:col-span-4">
          <div
            className={`space-y-4 p-4 sm:space-y-5 sm:p-6 lg:sticky lg:top-24 ${
              isRoseTable
                ? 'rounded-2xl border border-line bg-canvas/80'
                : isRoseBanner
                ? 'rounded-3xl border border-line bg-white shadow-md'
                : meta.cardClass
            }`}
          >
            <div
              className={`flex items-center justify-between gap-2 pb-3 ${
                isRoseTable ? 'border-b border-dashed border-ink/25' : 'border-b border-line'
              }`}
            >
              <h2 className={`text-lg sm:text-xl ${meta.headingClass}`}>{summaryHeading}</h2>
              <span className={`shrink-0 px-2.5 py-0.5 text-[10px] ${meta.badgeClass}`}>
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
            </div>

            <CheckoutBlockersBanner blockers={campaignEval?.checkoutBlockers} />

            {showCouponBox && (appliedCoupon ? (
              <div className="space-y-1.5">
                <div className={`flex items-center justify-between px-3.5 py-2.5 text-xs ${isFashion ? 'rounded-none border border-ink/20 bg-rose-tint' : 'rounded-xl border border-rose-brand/30 bg-rose-tint'}`}>
                  <span className="flex flex-wrap items-center gap-1.5 font-semibold text-ink">
                    <Tag className="h-3.5 w-3.5 text-rose-brand" />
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
                    placeholder={`Promo code (e.g. ${meta.couponHint})`}
                    className={`min-w-0 flex-1 px-3.5 py-2.5 text-xs uppercase outline-none sm:px-4 ${meta.inputPillClass}`}
                  />
                  <button
                    type="submit"
                    disabled={applying}
                    className={`shrink-0 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition disabled:opacity-50 ${meta.buttonSecondary}`}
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
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] transition hover:opacity-85 ${meta.badgeClass}`}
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
            ))}

            <div
              className={`space-y-2.5 pt-4 text-sm ${
                isRoseTable ? 'border-t border-dashed border-ink/25' : 'border-t border-line'
              }`}
            >
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {effectiveCouponDiscount > 0 && (
                <div className="flex justify-between font-semibold text-rose-brand">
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
              <div className="flex justify-between gap-2 text-ink-muted">
                <span>Estimated Delivery</span>
                <span className={`text-right ${freeShipUnlocked ? 'font-bold text-rose-brand' : ''}`}>
                  {freeShipUnlocked ? 'Free' : 'Calculated at checkout'}
                </span>
              </div>
              <div
                className={`flex justify-between pt-3 text-lg font-bold text-ink ${
                  isRoseBanner
                    ? 'rounded-2xl bg-rose-tint/70 px-4 py-3'
                    : isRoseTable
                    ? 'border-t border-dashed border-ink/25'
                    : 'border-t border-line'
                }`}
              >
                <span>Total</span>
                <span className="tabular-nums">{formatPrice(effectiveTotal)}</span>
              </div>
            </div>

            {hasBlockers ? (
              <button
                type="button"
                onClick={() => toast.error(campaignEval.checkoutBlockers[0].message)}
                className={`flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 bg-ink/40 text-xs font-semibold uppercase tracking-[0.14em] text-white ${isFashion ? 'rounded-none' : isMarketplace ? 'rounded-lg' : 'rounded-full'}`}
              >
                Checkout Locked by Rule
              </button>
            ) : (
              <Link
                to="/checkout"
                className={`flex h-12 w-full items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] transition ${meta.buttonPrimary}`}
              >
                {checkoutBtnText} <ArrowRight className="h-4 w-4" />
              </Link>
            )}

            {showTrustNote && (
              <div className="flex items-center justify-center gap-2 pt-1 text-[11px] text-ink-muted">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-rose-brand" />
                <span>{trustNoteText}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function isDefaultHeader(activeTheme) {
  return !activeTheme || activeTheme === 'default';
}
