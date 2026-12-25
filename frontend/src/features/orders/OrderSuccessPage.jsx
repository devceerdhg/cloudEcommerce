import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  Package,
  ArrowRight,
  Copy,
  Check,
  Truck,
  MapPin,
  CreditCard,
  Headphones,
  ShoppingBag,
  Award,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { orderApi } from '../../api/order.api';
import { useCartStore } from '../../store/cartStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { getThemePageMeta } from '../../utils/themePageStyles';
import { formatPrice } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { trackEvent } from '../../utils/tracker';
import { PostPurchaseUpsellWidget } from './PostPurchaseUpsellWidget';

export function OrderSuccessPage() {
  const { orderNumber } = useParams();
  const [searchParams] = useSearchParams();
  const urlToken = searchParams.get('token') || '';
  const orderToken = (() => {
    if (urlToken) {
      try {
        sessionStorage.setItem(`order_token_${orderNumber}`, urlToken);
      } catch {
        // ignore storage errors
      }
      return urlToken;
    }
    try {
      return sessionStorage.getItem(`order_token_${orderNumber}`) || '';
    } catch {
      return '';
    }
  })();
  const [copied, setCopied] = useState(false);
  const resetLocalCart = useCartStore((s) => s.resetLocalCart);
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const roseCfg = useAdminMockStore((s) => s.siteThemeConfig?.default) || {};
  const meta = getThemePageMeta(activeTheme);
  const isDefaultTheme = activeTheme === 'default';

  const layoutStyle = isDefaultTheme ? roseCfg.thankYouLayoutStyle || 'editorial' : 'editorial';
  const isReceipt = layoutStyle === 'receipt';
  const isCelebration = layoutStyle === 'celebration';

  const eyebrowText = isDefaultTheme
    ? roseCfg.thankYouEyebrow || `${meta.brandLabel} · Thank You`
    : `${meta.brandLabel} · Thank You`;
  const titleText = (isDefaultTheme && roseCfg.thankYouTitle) || 'Order Confirmed';
  const subtitleText =
    (isDefaultTheme && roseCfg.thankYouSubtitle) ||
    'Thank you for shopping with us. We are preparing your order for dispatch.';
  const trackBtnLabel = (isDefaultTheme && roseCfg.thankYouTrackBtnLabel) || 'Track Order';
  const continueBtnLabel =
    (isDefaultTheme && roseCfg.thankYouContinueBtnLabel) || 'Continue Shopping';
  const supportNoteText =
    (isDefaultTheme && roseCfg.thankYouSupportNote) ||
    'Questions about your order? Keep your order number handy and reach out to our support team.';

  const showItems = isDefaultTheme ? roseCfg.thankYouShowItems !== false : true;
  const showTimeline = isDefaultTheme ? roseCfg.thankYouShowTimeline !== false : true;
  const showUpsell = isDefaultTheme ? roseCfg.thankYouShowUpsell !== false : true;
  const showCopyOrder = isDefaultTheme ? roseCfg.thankYouShowCopyOrder !== false : true;
  const showSupportNote = isDefaultTheme ? roseCfg.thankYouShowSupportNote !== false : true;

  const handleCopyOrder = () => {
    if (!orderNumber) return;
    try {
      navigator.clipboard.writeText(orderNumber);
      setCopied(true);
      toast.success('Order number copied');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Could not copy order number');
    }
  };

  useEffect(() => {
    resetLocalCart();
  }, [resetLocalCart]);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['order', orderNumber, orderToken],
    queryFn: () => orderApi.getOrderByNumber(orderNumber, orderToken),
  });

  const order = data?.order;
  const isUnverifiedFraud = Boolean(order?.fraudCheck?.otpRequired && !order?.fraudCheck?.otpVerified);
  const isBlockedFraud = order?.fraudCheck?.status === 'BLOCKED';

  useEffect(() => {
    if (!order?.orderNumber) return;
    if (isUnverifiedFraud || isBlockedFraud) return;
    const guardKey = `maison_tracked_purchase_${order.orderNumber}`;
    try {
      if (sessionStorage.getItem(guardKey) === '1') return;
      sessionStorage.setItem(guardKey, '1');
    } catch {
      // ignore sessionStorage errors
    }

    const eventId = order.attribution?.purchaseEventId || `purchase_${order.orderNumber}`;
    trackEvent('Purchase', {
      eventId,
      orderNumber: order.orderNumber,
      value: order.totalAmount,
      shipping: order.shippingFee || 0,
      coupon: order.couponCode || '',
      paymentMethod: order.paymentMethod || '',
      items: (order.items || []).map((item) => ({
        id: String(item.product || item.skuSnapshot || ''),
        sku: item.skuSnapshot || '',
        name: item.titleSnapshot || 'Product',
        variant: item.variantLabel || '',
        price: item.unitPrice,
        quantity: item.quantity,
      })),
    });
  }, [order, isUnverifiedFraud, isBlockedFraud]);

  if (isLoading) {
    return <div className="mx-auto h-64 max-w-2xl animate-pulse rounded-3xl bg-line/60" />;
  }

  if (isUnverifiedFraud || isBlockedFraud) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-line bg-white p-8 text-center sm:p-10">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-rose-brand">
          {isBlockedFraud ? 'Order Blocked' : 'Verification Pending'}
        </p>
        <h1 className="mt-2 text-2xl font-bold text-ink">
          {isBlockedFraud ? 'Order Could Not Be Confirmed' : 'Mobile OTP Verification Required'}
        </h1>
        <p className="mt-3 text-sm text-ink-muted">
          {isBlockedFraud
            ? `Order ${order?.orderNumber} was flagged by our security system and cannot be processed.`
            : `Order ${order?.orderNumber} is awaiting mobile OTP verification before it can be confirmed.`}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/checkout"
            className="inline-flex h-10 items-center justify-center rounded-full bg-ink px-6 text-xs font-semibold uppercase tracking-wider text-canvas hover:bg-rose-brand"
          >
            Return to Checkout
          </Link>
        </div>
      </div>
    );
  }

  const orderItems = Array.isArray(order?.items) ? order.items : [];
  const upsells = Array.isArray(order?.postPurchaseUpsells) ? order.postPurchaseUpsells : [];
  const itemsSubtotal = order?.subtotalAmount ?? order?.subtotal ?? 0;
  const shippingFee = order?.shippingFee ?? 0;
  const discountTotal = order?.discountAmount ?? 0;

  const journeySteps = [
    { label: 'Order Placed', sub: 'Confirmed in system', icon: CheckCircle2, active: true },
    { label: 'Packing', sub: 'Quality check & wrap', icon: Package, active: false },
    { label: 'On the Way', sub: 'Courier dispatch', icon: Truck, active: false },
  ];

  const renderCopyBadge = (dark = false) =>
    showCopyOrder && (
      <button
        type="button"
        onClick={handleCopyOrder}
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
          dark
            ? 'border border-white/25 bg-white/15 text-white hover:bg-white/25'
            : 'border border-line bg-canvas text-ink hover:border-rose-brand hover:text-rose-brand'
        }`}
        title="Copy order number"
      >
        <span className="font-mono">{orderNumber}</span>
        {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 opacity-75" />}
      </button>
    );

  const renderActionButtons = (align = 'justify-center') => (
    <div className={`flex flex-wrap gap-3 ${align}`}>
      <Link
        to={`/orders/${orderNumber}`}
        className={`inline-flex items-center justify-center gap-2 px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition ${meta.buttonPrimary}`}
      >
        <Package className="h-4 w-4" /> {trackBtnLabel}
      </Link>
      <Link
        to="/shop"
        className={`inline-flex items-center justify-center gap-2 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition ${meta.buttonSecondary}`}
      >
        {continueBtnLabel} <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );

  // ==================== DESIGN 2: LUXURY BOUTIQUE RECEIPT ====================
  if (isReceipt) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        {showUpsell && (
          <PostPurchaseUpsellWidget orderNumber={orderNumber} orderToken={orderToken} onOrderUpdated={() => refetch()} />
        )}

        <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-sm">
          {/* Receipt Top Header */}
          <div className="bg-canvas/70 px-6 pb-7 pt-9 text-center sm:px-10">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-rose-brand/25 bg-rose-tint text-rose-brand">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <p className={meta.eyebrowClass}>{eyebrowText}</p>
            <h1 className={`mt-1 text-3xl sm:text-4xl ${meta.headingClass}`}>{titleText}</h1>
            <p className="mx-auto mt-2 max-w-md text-xs text-ink-muted sm:text-sm">{subtitleText}</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Receipt #
              </span>
              {showCopyOrder ? (
                renderCopyBadge(false)
              ) : (
                <span className="font-mono text-xs font-bold text-ink">{orderNumber}</span>
              )}
            </div>
          </div>

          {/* Perforated Dashed Divider */}
          <div className="relative flex items-center">
            <span className="absolute -left-3 h-6 w-6 rounded-full border border-line bg-canvas" />
            <div className="w-full border-t-2 border-dashed border-line" />
            <span className="absolute -right-3 h-6 w-6 rounded-full border border-line bg-canvas" />
          </div>

          {/* Receipt Body */}
          <div className="space-y-6 px-6 py-7 sm:px-10">
            {order && (
              <>
                <div className="grid grid-cols-2 gap-4 rounded-2xl border border-line bg-canvas/50 p-4 text-xs sm:grid-cols-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">Payment</p>
                    <p className="mt-1 font-bold text-ink">{order.paymentMethod}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">Status</p>
                    <span className="mt-1 inline-block rounded-full bg-rose-tint px-2.5 py-0.5 text-[10.5px] font-bold text-rose-deep">
                      {order.paymentStatus}
                    </span>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">Deliver To</p>
                    <p className="mt-1 font-semibold text-ink">
                      {order.shippingAddress?.fullName}
                      {order.shippingAddress?.city ? `, ${order.shippingAddress.city}` : ''}
                    </p>
                  </div>
                </div>

                {showItems && orderItems.length > 0 && (
                  <div className="space-y-2.5">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-ink-muted">
                      Itemized Receipt ({orderItems.length})
                    </p>
                    <div className="divide-y divide-dashed divide-line rounded-2xl border border-line px-4">
                      {orderItems.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-3 py-3 text-xs">
                          <img
                            src={item.imageSnapshot || item.image || DEFAULT_PRODUCT_IMAGE}
                            alt={item.titleSnapshot || 'Product'}
                            className="h-11 w-10 shrink-0 rounded-lg border border-line object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-ink">{item.titleSnapshot || 'Product'}</p>
                            <p className="text-[11px] text-ink-muted">
                              Qty {item.quantity}
                              {item.variantLabel ? ` · ${item.variantLabel}` : ''}
                            </p>
                          </div>
                          <span className="font-mono font-bold text-ink">
                            {formatPrice(item.lineTotal ?? item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2 border-t border-dashed border-line pt-4 text-xs">
                  {itemsSubtotal > 0 && (
                    <div className="flex justify-between text-ink-muted">
                      <span>Subtotal</span>
                      <span className="font-mono">{formatPrice(itemsSubtotal)}</span>
                    </div>
                  )}
                  {discountTotal > 0 && (
                    <div className="flex justify-between text-rose-brand">
                      <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                      <span className="font-mono">-{formatPrice(discountTotal)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-ink-muted">
                    <span>Shipping</span>
                    <span className="font-mono">{shippingFee === 0 ? 'Free' : formatPrice(shippingFee)}</span>
                  </div>
                  {upsells.map((u, idx) => (
                    <div key={idx} className="flex justify-between text-rose-deep">
                      <span>
                        + {u.titleSnapshot}
                        {u.variantLabel ? ` (${u.variantLabel})` : ''} × {u.quantity}
                      </span>
                      <span className="font-mono font-semibold">+{formatPrice(u.lineTotal)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between border-t-2 border-ink pt-3 text-base font-bold text-ink">
                    <span>Grand Total</span>
                    <span className="font-mono text-lg">{formatPrice(order.totalAmount)}</span>
                  </div>
                </div>
              </>
            )}

            {showTimeline && (
              <div className="grid grid-cols-3 gap-2 rounded-2xl bg-canvas p-3 text-center">
                {journeySteps.map((st, idx) => {
                  const Icon = st.icon;
                  return (
                    <div key={idx} className="space-y-1">
                      <Icon className={`mx-auto h-4 w-4 ${st.active ? 'text-rose-brand' : 'text-ink-muted/60'}`} />
                      <p className={`text-[10.5px] font-bold ${st.active ? 'text-ink' : 'text-ink-muted'}`}>
                        {st.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {renderActionButtons('justify-center pt-1')}

            {showSupportNote && (
              <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-ink-muted">
                <Headphones className="h-3.5 w-3.5 shrink-0 text-rose-brand" />
                <span>{supportNoteText}</span>
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== DESIGN 3: CELEBRATION HERO SPLIT ====================
  if (isCelebration) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        {showUpsell && (
          <PostPurchaseUpsellWidget orderNumber={orderNumber} orderToken={orderToken} onOrderUpdated={() => refetch()} />
        )}

        {/* Celebration Gradient Hero Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ink via-ink to-rose-deep px-6 py-8 text-white shadow-md sm:px-10 sm:py-10">
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-12 left-10 h-36 w-36 rounded-full bg-rose-brand/30 blur-2xl" />
          <div className="relative flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.18em] text-white backdrop-blur-xs">
                <Award className="h-3.5 w-3.5 text-rose-tint" /> {eyebrowText}
              </div>
              <h1 className="font-serif text-3xl font-semibold sm:text-4xl">{titleText}</h1>
              <p className="max-w-lg text-xs leading-relaxed text-white/80 sm:text-sm">{subtitleText}</p>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/70">
                Order Reference
              </span>
              {showCopyOrder ? (
                renderCopyBadge(true)
              ) : (
                <span className="rounded-full bg-white/15 px-3.5 py-1.5 font-mono text-sm font-bold text-white">
                  {orderNumber}
                </span>
              )}
              {order && (
                <span className="text-lg font-bold text-white">{formatPrice(order.totalAmount)}</span>
              )}
            </div>
          </div>
        </div>

        {/* 2-Column Split Body */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left: Journey Timeline & Delivery Card */}
          <div className="space-y-5 lg:col-span-6">
            {showTimeline && (
              <div className={`space-y-4 p-6 ${meta.cardClass}`}>
                <h2 className={`text-lg ${meta.headingClass}`}>What Happens Next</h2>
                <div className="space-y-4">
                  {journeySteps.map((st, idx) => {
                    const Icon = st.icon;
                    return (
                      <div key={idx} className="flex items-start gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                            st.active ? 'bg-rose-brand text-white' : 'bg-rose-tint text-ink-muted'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="pt-0.5">
                          <p className="text-sm font-bold text-ink">{st.label}</p>
                          <p className="text-xs text-ink-muted">{st.sub}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {order && (
              <div className={`space-y-3 p-6 text-xs ${meta.cardClass}`}>
                <div className="flex items-center gap-2 font-bold text-ink">
                  <MapPin className="h-4 w-4 text-rose-brand" /> Delivery Address
                </div>
                <p className="text-sm font-semibold text-ink">{order.shippingAddress?.fullName}</p>
                <p className="text-ink-muted">
                  {order.shippingAddress?.street}
                  {order.shippingAddress?.city ? `, ${order.shippingAddress.city}` : ''}
                </p>
                {order.shippingAddress?.phone && (
                  <p className="font-mono text-ink-muted">{order.shippingAddress.phone}</p>
                )}
                <div className="flex items-center justify-between border-t border-line pt-3">
                  <span className="inline-flex items-center gap-1.5 text-ink-muted">
                    <CreditCard className="h-3.5 w-3.5 text-rose-brand" /> {order.paymentMethod}
                  </span>
                  <span className="rounded-full bg-rose-tint px-2.5 py-0.5 text-[10.5px] font-bold text-rose-deep">
                    {order.paymentStatus}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right: Order Items & Actions */}
          <div className="space-y-5 lg:col-span-6">
            <div className={`space-y-4 p-6 ${meta.cardClass}`}>
              <div className="flex items-center justify-between">
                <h2 className={`text-lg ${meta.headingClass}`}>Order Summary</h2>
                <ShoppingBag className="h-4 w-4 text-rose-brand" />
              </div>

              {showItems && orderItems.length > 0 && (
                <div className="max-h-60 space-y-3 overflow-y-auto pr-1">
                  {orderItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 text-xs">
                      <img
                        src={item.imageSnapshot || item.image || DEFAULT_PRODUCT_IMAGE}
                        alt={item.titleSnapshot || 'Product'}
                        className="h-12 w-10 shrink-0 rounded-lg border border-line object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-ink">{item.titleSnapshot || 'Product'}</p>
                        <p className="text-[11px] text-ink-muted">
                          Qty {item.quantity}
                          {item.variantLabel ? ` · ${item.variantLabel}` : ''}
                        </p>
                      </div>
                      <span className="font-bold text-ink">
                        {formatPrice(item.lineTotal ?? item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {upsells.length > 0 && (
                <div className="space-y-1.5 border-t border-line pt-3">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-rose-brand">
                    Added Special Offers
                  </p>
                  {upsells.map((u, idx) => (
                    <div key={idx} className="flex justify-between text-xs">
                      <span className="text-ink-muted">
                        {u.titleSnapshot}
                        {u.variantLabel ? ` (${u.variantLabel})` : ''} × {u.quantity}
                      </span>
                      <span className="font-semibold text-ink">+{formatPrice(u.lineTotal)}</span>
                    </div>
                  ))}
                </div>
              )}

              {order && (
                <div className="flex items-center justify-between border-t border-line pt-3 text-base font-bold text-ink">
                  <span>Total Payable</span>
                  <span className="text-rose-deep">{formatPrice(order.totalAmount)}</span>
                </div>
              )}

              <div className="pt-2">{renderActionButtons('justify-stretch sm:justify-start')}</div>
            </div>

            {showSupportNote && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-white px-4 py-3 text-xs text-ink-muted">
                <Headphones className="mt-0.5 h-4 w-4 shrink-0 text-rose-brand" />
                <span>{supportNoteText}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== DESIGN 1: EDITORIAL CLASSIC ====================
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* After-Confirm Post-Purchase Upsell Offer */}
      {showUpsell && (
        <PostPurchaseUpsellWidget orderNumber={orderNumber} orderToken={orderToken} onOrderUpdated={() => refetch()} />
      )}

      <div className={`p-8 sm:p-10 ${meta.cardClass}`}>
        <div className="text-center">
          <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center ${meta.emptyIconClass}`}>
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className={meta.eyebrowClass}>{eyebrowText}</p>
          <h1 className={`mt-1 text-3xl sm:text-4xl ${meta.headingClass}`}>{titleText}</h1>
          <p className="mt-2 text-sm text-ink-muted">{subtitleText}</p>
          <div className="mt-3 flex items-center justify-center gap-2">
            {showCopyOrder ? (
              renderCopyBadge(false)
            ) : (
              <span className="text-sm font-semibold text-ink">{orderNumber}</span>
            )}
          </div>
        </div>

        {showTimeline && (
          <div className="mt-6 grid grid-cols-3 gap-2 rounded-2xl border border-line bg-canvas/60 p-3.5 text-center">
            {journeySteps.map((st, idx) => {
              const Icon = st.icon;
              return (
                <div key={idx} className="space-y-1">
                  <Icon className={`mx-auto h-4 w-4 ${st.active ? 'text-rose-brand' : 'text-ink-muted/60'}`} />
                  <p className={`text-[11px] font-bold ${st.active ? 'text-ink' : 'text-ink-muted'}`}>
                    {st.label}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {order && (
          <div className={`mt-6 space-y-4 p-5 text-sm ${meta.softCardClass}`}>
            {showItems && orderItems.length > 0 && (
              <div className="space-y-2.5 border-b border-line pb-3.5">
                {orderItems.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 text-xs">
                    <img
                      src={item.imageSnapshot || item.image || DEFAULT_PRODUCT_IMAGE}
                      alt={item.titleSnapshot || 'Product'}
                      className="h-11 w-9 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">{item.titleSnapshot || 'Product'}</p>
                      <p className="text-[11px] text-ink-muted">Qty {item.quantity}</p>
                    </div>
                    <span className="font-semibold text-ink">
                      {formatPrice(item.lineTotal ?? item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-ink-muted">Payment Method</span>
              <span className="font-semibold text-ink">{order.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Payment Status</span>
              <span className="rounded-full bg-rose-tint px-2.5 py-0.5 text-xs font-bold text-rose-deep">
                {order.paymentStatus}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Shipping To</span>
              <span className="text-right font-medium text-ink">
                {order.shippingAddress.fullName}, {order.shippingAddress.city}
              </span>
            </div>
            {upsells.length > 0 && (
              <div className="space-y-1.5 border-t border-line pt-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-brand">
                  Added Special Offers
                </p>
                {upsells.map((u, idx) => (
                  <div key={idx} className="flex justify-between text-xs">
                    <span className="text-ink-muted">
                      {u.titleSnapshot}
                      {u.variantLabel ? ` (${u.variantLabel})` : ''} × {u.quantity}
                    </span>
                    <span className="font-semibold text-ink">+{formatPrice(u.lineTotal)}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-between border-t border-line pt-3 text-base font-bold text-ink">
              <span>Total Amount</span>
              <span>{formatPrice(order.totalAmount)}</span>
            </div>
          </div>
        )}

        <div className="mt-8">{renderActionButtons('justify-center')}</div>

        {showSupportNote && (
          <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
            <Headphones className="h-3.5 w-3.5 shrink-0 text-rose-brand" />
            <span>{supportNoteText}</span>
          </p>
        )}
      </div>
    </div>
  );
}
