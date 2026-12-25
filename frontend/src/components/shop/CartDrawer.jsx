import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { X, ShoppingBag, Minus, Plus, Trash2, Tag, Truck, Sparkles, ShieldCheck, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_CITRUS_CONFIG, DEFAULT_ROSE_CONFIG } from '../../utils/siteThemeDefaults';
import { formatPrice } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { useCartCampaignEvaluation } from '../../hooks/useCartCampaignEvaluation';
import { getThemePageMeta } from '../../utils/themePageStyles';
import {
  AppliedCampaignsSummaryRows,
  CheckoutBlockersBanner,
  OrderBumpsSection,
} from '../campaign/CartCampaignWidgets';

export function CartDrawer() {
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
  const [couponOpen, setCouponOpen] = useState(false);

  const miniCartLayout = isRose ? def.miniCartLayoutStyle || 'editorial' : 'editorial';
  const isReceiptDrawer = isRose && miniCartLayout === 'boutique-receipt';
  const isExpressDrawer = isRose && miniCartLayout === 'express-gradient';
  const drawerFromLeft = isRose && def.miniCartSide === 'left';
  const showMiniCartCoupon = isRose ? def.miniCartShowCoupon !== false : true;
  const collapseMiniCoupon = isRose
    ? def.miniCartCollapseCoupon !== undefined
      ? Boolean(def.miniCartCollapseCoupon)
      : isReceiptDrawer
    : false;
  const showViewCartBtn = isRose ? def.miniCartShowViewCartBtn !== false : true;
  const showMiniTrustNote = isRose
    ? def.miniCartShowTrustNote !== undefined
      ? Boolean(def.miniCartShowTrustNote)
      : isExpressDrawer
    : false;
  const miniTrustNoteText =
    (isRose && def.miniCartTrustNoteText) || 'Cash on Delivery · Fast Nationwide Shipping';
  const miniCheckoutLabel = (isRose && def.miniCartCheckoutBtnLabel) || 'Checkout';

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

  const drawerHeading =
    isRose && def.miniCartTitle
      ? def.miniCartTitle
      : isFashion
    ? 'Shopping Cart'
    : isMegaBazaar
    ? 'Flash Cart'
    : isCircuitPro
    ? 'Your Cart'
    : isKasa
    ? 'Your Cart'
    : isFolio
    ? 'Your Cart'
    : isTechMall
    ? 'CART_ITEMS'
    : isVelvetMart
    ? 'Prime Cart'
    : isMarketplace
    ? 'My Cart'
    : isOrganic
    ? 'Shopping Cart'
    : isMint
    ? 'Your Cart'
    : isCitrus
    ? 'Shopping Cart'
    : isHarvest
    ? 'Shopping Cart'
    : 'Your Cart';

  const thumbShape = isFashion
    ? 'rounded-none'
    : isMegaBazaar
    ? 'rounded-md'
    : isMarketplace || isTechMall
    ? 'rounded-lg'
    : isMint || isCitrus || isHarvest || isVelvetMart
    ? 'rounded-2xl'
    : 'rounded-xl';

  const btnShape = isFashion
    ? 'rounded-none'
    : isMegaBazaar
    ? 'rounded-md'
    : isMarketplace || isTechMall
    ? 'rounded-lg'
    : 'rounded-full';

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
      toast.success('Removed from cart');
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

  const showFreeShipStrip =
    items.length > 0 &&
    hasFreeShipGoal &&
    (!isCitrus || ctr.cartShowFreeShipBar !== false) &&
    (!isRose || def.miniCartShowFreeShipBar !== false);

  return (
    <div
      className={`fixed inset-0 z-50 flex ${drawerFromLeft ? 'justify-start' : 'justify-end'}`}
      data-drawer-theme={activeTheme}
    >
      <div className="animate-backdrop-in fixed inset-0 bg-ink/45 backdrop-blur-xs" onClick={closeDrawer} />

      <aside
        className={`relative flex h-full w-full max-w-md flex-col shadow-2xl ${
          drawerFromLeft ? 'animate-drawer-left' : 'animate-drawer-right'
        } ${
          isReceiptDrawer
            ? 'bg-white sm:m-3 sm:h-[calc(100%-24px)] sm:rounded-3xl sm:border sm:border-line sm:overflow-hidden'
            : meta.drawerBodyClass
        }`}
        style={isRose && def.miniCartBodyBg ? { backgroundColor: def.miniCartBodyBg } : undefined}
      >
        {/* Theme Accent Top Hairline */}
        {(isHarvest || isCitrus || isOrganic || isMint || isMegaBazaar || isTechMall || isCircuitPro || isKasa || isFolio || isVelvetMart) && (
          <div className={`h-1 w-full shrink-0 ${meta.drawerAccentBar}`} />
        )}

        {/* Header */}
        {isExpressDrawer ? (
          <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-ink via-ink to-rose-deep px-5 py-4 text-white">
            <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-xs">
                  <ShoppingBag className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="font-serif text-lg font-semibold leading-tight text-white">
                    {drawerHeading}{' '}
                    <span className="font-sans text-xs font-semibold text-white/80">
                      ({itemCount})
                    </span>
                  </h2>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/75">
                    {meta.brandLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close cart"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            {showFreeShipStrip && (
              <div className="relative mt-3.5 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-white">
                  <span className="inline-flex items-center gap-1.5">
                    {freeShipUnlocked ? (
                      <Sparkles className="h-3.5 w-3.5 text-rose-tint" />
                    ) : (
                      <Truck className="h-3.5 w-3.5 text-rose-tint" />
                    )}
                    {freeShipUnlocked
                      ? 'Free delivery unlocked!'
                      : `Add ${formatPrice(remainingForFreeShip)} more for free delivery`}
                  </span>
                  <span className="text-white/80">{freeShipPct}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                  <div
                    style={{ width: `${freeShipPct}%` }}
                    className="h-full rounded-full bg-white transition-all duration-300"
                  />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div
            className={`flex items-center justify-between px-5 py-4 ${
              isReceiptDrawer ? 'border-b border-dashed border-line bg-canvas/50' : meta.drawerHeaderClass
            }`}
            style={
              isRose && !isReceiptDrawer
                ? {
                    backgroundColor: def.miniCartHeaderBg || undefined,
                    color: def.miniCartHeaderTextColor || undefined,
                  }
                : undefined
            }
          >
            <div className="flex items-center gap-3">
              <div className={`flex h-9 w-9 items-center justify-center ${meta.drawerIconWrap}`}>
                <ShoppingBag className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className={meta.drawerTitleClass}>
                  {drawerHeading}{' '}
                  <span className={`font-sans text-xs font-semibold ${meta.drawerSubtitleClass}`}>
                    ({itemCount})
                  </span>
                </h2>
                <p className={`text-[10px] font-semibold uppercase tracking-[0.16em] ${meta.drawerSubtitleClass}`}>
                  {meta.brandLabel}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close cart"
              className={`flex h-9 w-9 items-center justify-center transition ${meta.drawerCloseClass}`}
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        )}

        {/* Free Shipping Progress Strip (hidden in express mode since it's embedded in hero header) */}
        {!isExpressDrawer && showFreeShipStrip && (
          <div className={`border-b border-line px-5 py-3 ${isFashion ? 'bg-white' : isMegaBazaar ? 'bg-[#FFF1EE]' : isTechMall ? 'bg-[#1E293B] text-white [&_span.text-ink]:text-white [&_span.text-ink-muted]:text-cyan-400' : isVelvetMart ? 'bg-gradient-to-r from-[#EEF2FF] to-[#FFFBEB]' : isCitrus ? 'bg-[#FFFCE0]' : isHarvest ? 'bg-gradient-to-r from-[#ECFDF5] via-[#FEF3C7]/70 to-[#FFF1F2]/70' : isOrganic ? 'bg-[#EEF5F0]' : isMint ? 'bg-[#ECF5F1]' : 'bg-white'}`}>
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 text-ink">
                {freeShipUnlocked ? (
                  <Sparkles className="h-3.5 w-3.5 text-rose-brand" />
                ) : (
                  <Truck className="h-3.5 w-3.5 text-rose-brand" />
                )}
                {freeShipUnlocked
                  ? 'Free delivery unlocked!'
                  : `Add ${formatPrice(remainingForFreeShip)} more for free delivery`}
              </span>
              <span className="text-ink-muted">{freeShipPct}%</span>
            </div>
            <div className={`mt-1.5 h-1.5 w-full overflow-hidden ${isFashion ? 'rounded-none' : 'rounded-full'} ${meta.progressTrackClass}`}>
              <div
                style={{
                  width: `${freeShipPct}%`,
                  backgroundColor: isRose && def.miniCartAccentColor ? def.miniCartAccentColor : undefined,
                }}
                className={`h-full transition-all duration-300 ${isFashion ? 'rounded-none' : 'rounded-full'} ${meta.progressFillClass}`}
              />
            </div>
          </div>
        )}

        {/* Body */}
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className={`mb-5 flex h-18 w-18 items-center justify-center ${meta.emptyIconClass}`}>
              <ShoppingBag className="h-8 w-8" />
            </div>
            <h3 className={`text-2xl ${meta.headingClass}`}>
              Your cart is empty
            </h3>
            <p className="mt-1.5 max-w-xs text-sm text-ink-muted">
              {meta.tagline}
            </p>
            <Link
              to="/shop"
              onClick={closeDrawer}
              className={`mt-6 inline-flex h-11 items-center justify-center px-7 text-xs font-semibold uppercase tracking-[0.14em] transition ${meta.buttonPrimary}`}
            >
              {isFashion ? 'Explore Edit' : isOrganic || isCitrus || isHarvest ? 'Shop Fresh Now' : 'Start Shopping'}
            </Link>
          </div>
        ) : (
          <>
            <div
              className={`flex-1 overflow-y-auto ${
                isReceiptDrawer ? 'divide-y divide-dashed divide-line px-5 py-2' : 'space-y-3 p-4 sm:p-5'
              }`}
            >
              {items.map((item) => (
                <div
                  key={item._id}
                  className={`flex gap-3.5 transition ${
                    isReceiptDrawer ? 'py-3.5' : `p-3.5 ${meta.drawerCardClass}`
                  }`}
                >
                  <Link
                    to={`/product/${item.slug}`}
                    onClick={closeDrawer}
                    className={`shrink-0 overflow-hidden bg-rose-tint/40 ${
                      isReceiptDrawer ? 'h-20 w-16 rounded-lg' : `h-24 w-20 ${thumbShape}`
                    }`}
                  >
                    <img
                      loading="lazy"
                      decoding="async"
                      src={item.image || DEFAULT_PRODUCT_IMAGE}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {item.brand && (isFashion || isMarketplace || isOrganic) && (
                          <p className={`text-[9px] font-bold uppercase tracking-[0.16em] text-rose-brand`}>
                            {item.brand}
                          </p>
                        )}
                        <Link
                          to={`/product/${item.slug}`}
                          onClick={closeDrawer}
                          className={`line-clamp-2 text-sm text-ink hover:text-rose-brand ${isFashion ? 'font-normal tracking-wide' : 'font-semibold'}`}
                        >
                          {item.title}
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemove(item._id)}
                        aria-label="Remove item"
                        className="shrink-0 text-ink-muted transition hover:text-rose-brand"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {item.variantLabel && (
                      <p className="mt-0.5 text-xs text-ink-muted">{item.variantLabel}</p>
                    )}

                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className={`inline-flex items-center px-1 ${meta.qtyWrapClass}`}>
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

                      <span className={`text-sm text-ink ${isFashion ? 'font-medium' : 'font-extrabold'}`}>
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
            <div
              className={`space-y-3.5 p-5 ${
                isReceiptDrawer ? 'border-t-2 border-dashed border-line bg-canvas/50' : meta.drawerFooterClass
              }`}
            >
              {/* Coupon */}
              {showMiniCartCoupon &&
                (appliedCoupon ? (
                  <div className={`flex items-center justify-between px-3.5 py-2 text-xs ${isFashion ? 'rounded-none border border-ink/20 bg-rose-tint' : 'rounded-xl border border-rose-brand/30 bg-rose-tint'}`}>
                    <span className="flex items-center gap-1.5 font-semibold text-ink">
                      <Tag className="h-3.5 w-3.5 text-rose-brand" />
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
                ) : collapseMiniCoupon && !couponOpen ? (
                  <button
                    type="button"
                    onClick={() => setCouponOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-brand transition hover:underline"
                  >
                    <Tag className="h-3.5 w-3.5" /> Have a promo code?
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder={`Coupon code (e.g. ${meta.couponHint})`}
                      className={`min-w-0 flex-1 px-4 py-2 text-xs uppercase outline-none ${meta.inputPillClass}`}
                    />
                    <button
                      type="submit"
                      disabled={applyingCoupon}
                      className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider transition disabled:opacity-50 ${meta.buttonSecondary}`}
                    >
                      Apply
                    </button>
                  </form>
                ))}

              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-ink-muted">
                  <span>Subtotal</span>
                  <span className={isReceiptDrawer ? 'font-mono' : ''}>{formatPrice(subtotal)}</span>
                </div>
                {effectiveCouponDiscount > 0 && (
                  <div className="flex justify-between font-semibold text-rose-brand">
                    <span>Coupon Discount</span>
                    <span className={isReceiptDrawer ? 'font-mono' : ''}>-{formatPrice(effectiveCouponDiscount)}</span>
                  </div>
                )}
                <AppliedCampaignsSummaryRows
                  appliedCampaigns={campaignEval?.appliedCampaigns}
                  freeShippingUnlocked={campaignEval?.freeShippingUnlocked}
                />
                <div
                  className={`flex items-center justify-between pt-2 text-base font-bold text-ink ${
                    isExpressDrawer
                      ? 'rounded-2xl bg-rose-tint/65 px-3.5 py-2.5 text-rose-deep'
                      : isReceiptDrawer
                        ? 'border-t-2 border-ink font-mono'
                        : 'border-t border-line'
                  }`}
                >
                  <span>Total</span>
                  <span>{formatPrice(effectiveTotal)}</span>
                </div>
              </div>

              {isReceiptDrawer ? (
                <div className="space-y-2">
                  <Link
                    to="/checkout"
                    onClick={closeDrawer}
                    className={`flex h-11 w-full items-center justify-center text-xs font-semibold uppercase tracking-wider transition ${btnShape} ${meta.buttonPrimary}`}
                  >
                    {miniCheckoutLabel} ({formatPrice(effectiveTotal)})
                  </Link>
                  {showViewCartBtn && (
                    <Link
                      to="/cart"
                      onClick={closeDrawer}
                      className="block text-center text-xs font-semibold uppercase tracking-wider text-ink-muted transition hover:text-rose-brand"
                    >
                      View Full Cart
                    </Link>
                  )}
                </div>
              ) : (
                <div className={`grid gap-2.5 ${showViewCartBtn ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {showViewCartBtn && (
                    <Link
                      to="/cart"
                      onClick={closeDrawer}
                      className={`flex h-11 items-center justify-center text-xs font-semibold uppercase tracking-wider transition ${btnShape} ${meta.buttonSecondary}`}
                    >
                      View Cart
                    </Link>
                  )}
                  <Link
                    to="/checkout"
                    onClick={closeDrawer}
                    className={`flex h-11 items-center justify-center text-xs font-semibold uppercase tracking-wider transition ${btnShape} ${meta.buttonPrimary}`}
                  >
                    {miniCheckoutLabel}
                  </Link>
                </div>
              )}

              {showMiniTrustNote && (
                <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-ink-muted">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-rose-brand" />
                  <span>{miniTrustNoteText}</span>
                </p>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
