import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, PackageCheck, XCircle, ArrowLeft, Truck, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { orderApi } from '../../api/order.api';
import { formatPrice } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { useDateFormat } from '../../utils/formatDate';

const TRACKING_STEPS = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export function OrderDetailsPage() {
  const { orderNumber } = useParams();
  const queryClient = useQueryClient();
  const { formatDateTime } = useDateFormat();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['order', orderNumber],
    queryFn: () => orderApi.getOrderByNumber(orderNumber),
  });

  const order = data?.order;

  const handleCancel = async () => {
    if (!order) return;
    try {
      await orderApi.cancelOrder(order._id);
      toast.success('Order cancelled and stock restored');
      queryClient.invalidateQueries({ queryKey: ['order', orderNumber] });
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to cancel order');
    }
  };

  if (isLoading) {
    return <div className="h-72 animate-pulse rounded-3xl bg-line/60" />;
  }

  if (isError || !order) {
    return (
      <div className="rounded-3xl border border-line bg-white p-12 text-center">
        <h2 className="font-serif text-2xl font-semibold text-ink">Order not found</h2>
        <Link to="/account" className="mt-4 inline-block text-sm font-semibold text-rose-brand">
          Back to Account
        </Link>
      </div>
    );
  }

  const isCancelled = order.orderStatus === 'CANCELLED';
  const currentStepIdx = TRACKING_STEPS.indexOf(order.orderStatus);
  const canCancel = ['PENDING', 'CONFIRMED'].includes(order.orderStatus);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <div>
          <Link
            to="/account"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted hover:text-rose-brand"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to My Orders
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-ink">
            Order {order.orderNumber}
          </h1>
          <p className="mt-1 text-xs text-ink-muted">
            Placed on {formatDateTime(order.createdAt)}
          </p>
        </div>

        {canCancel && (
          <button
            type="button"
            onClick={handleCancel}
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-brand px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-rose-brand transition hover:bg-rose-tint"
          >
            <XCircle className="h-4 w-4" /> Cancel Order
          </button>
        )}
      </div>

      {/* Visual Tracking Stepper */}
      <div className="rounded-3xl border border-line bg-white p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-ink">Order Tracking</h2>
          <span className="rounded-full bg-rose-tint px-3 py-1 text-xs font-bold uppercase tracking-wider text-rose-deep">
            {order.orderStatus}
          </span>
        </div>

        {isCancelled ? (
          <div className="mt-5 flex items-center gap-3 rounded-2xl border border-rose-brand/30 bg-rose-tint/60 p-4 text-sm text-rose-deep">
            <XCircle className="h-5 w-5 shrink-0" />
            <span>This order has been cancelled.</span>
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-3 sm:grid sm:grid-cols-5 sm:gap-2">
            {TRACKING_STEPS.map((step, idx) => {
              const reached = idx <= currentStepIdx;
              return (
                <div key={step} className="flex items-center gap-3 text-left sm:flex-col sm:items-center sm:gap-0 sm:text-center">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition ${
                      reached
                        ? 'border-rose-brand bg-rose-brand text-white'
                        : 'border-line bg-canvas text-ink-muted'
                    }`}
                  >
                    {reached ? <Check className="h-4 w-4" /> : idx + 1}
                  </div>
                  <span
                    className={`text-xs font-semibold uppercase tracking-wider sm:mt-2 sm:text-xs ${
                      reached ? 'text-ink' : 'text-ink-muted'
                    }`}
                  >
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {order.tracking?.trackingNumber && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-canvas p-4 text-sm">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-tint text-rose-brand">
                <Truck className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-ink">
                    {order.tracking.courierName || 'Courier'}
                  </p>
                  {order.tracking.courierStatus && (
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink-muted ring-1 ring-line">
                      {order.tracking.courierStatus.replace(/_/g, ' ')}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 break-all text-xs text-ink-muted">
                  Tracking #:{' '}
                  {order.tracking.trackingUrl ? (
                    <a
                      href={order.tracking.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono font-semibold text-rose-brand hover:underline"
                    >
                      {order.tracking.trackingNumber}
                    </a>
                  ) : (
                    <span className="font-mono font-semibold text-ink">
                      {order.tracking.trackingNumber}
                    </span>
                  )}
                </p>
              </div>
            </div>
            {order.tracking.trackingUrl && (
              <a
                href={order.tracking.trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-ink px-5 py-2 text-xs font-semibold text-canvas transition hover:bg-rose-brand"
              >
                Track on {order.tracking.courierName || 'Courier'}{' '}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}

        {order.statusHistory?.length > 0 && (
          <div className="mt-6 space-y-2 border-t border-line pt-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              Activity Log
            </p>
            {order.statusHistory
              .slice()
              .reverse()
              .map((entry, idx) => (
                <div key={idx} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs">
                  <span className="min-w-0 break-words text-ink">
                    <strong className="font-semibold">{entry.status}</strong> — {entry.note}
                  </span>
                  <span className="shrink-0 text-ink-muted">
                    {formatDateTime(entry.updatedAt)}
                  </span>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Items & Shipping */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-3xl border border-line bg-white p-6">
            <h2 className="mb-4 flex items-center gap-2 font-serif text-xl font-semibold text-ink">
              <PackageCheck className="h-5 w-5 text-rose-brand" /> Items ({order.items.length})
            </h2>
            <div className="divide-y divide-line">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex items-center gap-4 py-3.5">
                  <img loading="lazy" decoding="async"
                    src={item.imageSnapshot || DEFAULT_PRODUCT_IMAGE}
                    alt={item.titleSnapshot}
                    className="h-16 w-14 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{item.titleSnapshot}</p>
                    <p className="text-xs text-ink-muted">
                      Qty {item.quantity} × {formatPrice(item.unitPrice)}
                      {item.variantLabel ? ` · ${item.variantLabel}` : ''}
                    </p>
                  </div>
                  <span className="font-bold text-ink">{formatPrice(item.lineTotal)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-3xl border border-line bg-white p-6 text-sm">
            <h3 className="font-serif text-lg font-semibold text-ink">Shipping Address</h3>
            <div className="mt-3 space-y-1 text-ink-muted">
              <p className="font-semibold text-ink">{order.shippingAddress.fullName}</p>
              <p>{order.shippingAddress.phone}</p>
              <p>{order.shippingAddress.street}</p>
              <p>
                {order.shippingAddress.city}
                {order.shippingAddress.postalCode ? ` - ${order.shippingAddress.postalCode}` : ''}
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-white p-6 text-sm">
            <h3 className="font-serif text-lg font-semibold text-ink">Payment Breakdown</h3>
            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-ink-muted">
                <span>Method</span>
                <span className="font-semibold text-ink">{order.paymentMethod}</span>
              </div>
              <div className="flex justify-between text-ink-muted">
                <span>Payment Status</span>
                <span className="font-semibold text-rose-brand">{order.paymentStatus}</span>
              </div>
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal</span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-rose-brand">
                  <span>Discount ({order.couponCode})</span>
                  <span>-{formatPrice(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink-muted">
                <span>Shipping ({order.deliveryMethod})</span>
                <span>{order.shippingFee === 0 ? 'Free' : formatPrice(order.shippingFee)}</span>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-base font-bold text-ink">
                <span>Total</span>
                <span>{formatPrice(order.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
