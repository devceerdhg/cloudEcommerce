import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Package, ArrowRight } from 'lucide-react';
import { orderApi } from '../../api/order.api';
import { useCartStore } from '../../store/cartStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { getThemePageMeta } from '../../utils/themePageStyles';
import { formatPrice } from '../../utils/formatPrice';
import { trackEvent } from '../../utils/tracker';
import { PostPurchaseUpsellWidget } from './PostPurchaseUpsellWidget';

export function OrderSuccessPage() {
  const { orderNumber } = useParams();
  const resetLocalCart = useCartStore((s) => s.resetLocalCart);
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const meta = getThemePageMeta(activeTheme);

  useEffect(() => {
    resetLocalCart();
  }, [resetLocalCart]);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['order', orderNumber],
    queryFn: () => orderApi.getOrderByNumber(orderNumber),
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

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* After-Confirm Post-Purchase Upsell Offer */}
      <PostPurchaseUpsellWidget orderNumber={orderNumber} onOrderUpdated={() => refetch()} />

      <div className={`p-8 sm:p-10 ${meta.cardClass}`}>
      <div className="text-center">
        <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center ${meta.emptyIconClass}`}>
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <p className={meta.eyebrowClass}>
          {meta.brandLabel} · Thank You
        </p>
        <h1 className={`mt-1 text-3xl sm:text-4xl ${meta.headingClass}`}>
          Order Confirmed
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Order <span className="font-semibold text-ink">{orderNumber}</span> has been received.
        </p>
      </div>

      {order && (
        <div className={`mt-8 space-y-4 p-5 text-sm ${meta.softCardClass}`}>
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
          {Array.isArray(order.postPurchaseUpsells) && order.postPurchaseUpsells.length > 0 && (
            <div className="space-y-1.5 border-t border-line pt-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-rose-brand">
                Added Special Offers
              </p>
              {order.postPurchaseUpsells.map((u, idx) => (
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

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          to={`/orders/${orderNumber}`}
          className={`inline-flex items-center gap-2 px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition ${meta.buttonPrimary}`}
        >
          <Package className="h-4 w-4" /> Track Order
        </Link>
        <Link
          to="/shop"
          className={`inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition ${meta.buttonSecondary}`}
        >
          Continue Shopping <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      </div>
    </div>
  );
}
