import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Package, Search, ChevronRight, XCircle, ChevronLeft, Truck, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { orderApi } from '../../../api/order.api';
import { formatPrice } from '../../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../../utils/defaultImages';

const STATUS_FILTERS = ['ALL', 'PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export function AccountOrdersTab({ orders, pagination, page, onPageChange, isLoading }) {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmCancelId, setConfirmCancelId] = useState(null);

  const cancelMutation = useMutation({
    mutationFn: (orderId) => orderApi.cancelOrder(orderId),
    onSuccess: () => {
      toast.success('Order cancelled and stock restored');
      setConfirmCancelId(null);
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Unable to cancel this order');
    },
  });

  const filteredOrders = orders.filter((order) => {
    const matchesStatus = statusFilter === 'ALL' || order.orderStatus === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      order.orderNumber?.toLowerCase().includes(q) ||
      order.items?.some((item) => item.titleSnapshot?.toLowerCase().includes(q));
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-white p-4 sm:rounded-3xl sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <div className="flex items-center gap-2.5">
          <Package className="h-5 w-5 text-rose-brand" />
          <div>
            <h3 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
              Orders & Tracking
            </h3>
            <p className="text-xs text-ink-muted">
              Track shipments, inspect invoices, or cancel pending orders.
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order # or item..."
            className="min-h-[44px] w-full rounded-full border border-line bg-canvas pl-10 pr-4 text-sm text-ink outline-none focus:border-rose-brand"
          />
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {STATUS_FILTERS.map((status) => {
          const active = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`min-h-[40px] shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
                active
                  ? 'bg-ink text-canvas'
                  : 'border border-line bg-canvas text-ink-muted hover:border-rose-brand hover:text-ink'
              }`}
            >
              {status}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="mt-6 space-y-3">
          <div className="h-24 animate-pulse rounded-2xl bg-line/50" />
          <div className="h-24 animate-pulse rounded-2xl bg-line/50" />
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm text-ink-muted">
            {orders.length === 0
              ? "You haven't placed any orders yet."
              : 'No orders match the selected filter.'}
          </p>
          <Link
            to="/shop"
            className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand"
          >
            Browse Catalog
          </Link>
        </div>
      ) : (
        <div className="mt-5 space-y-3.5">
          {filteredOrders.map((order) => {
            const canCancel = ['PENDING', 'CONFIRMED'].includes(order.orderStatus);
            const isConfirming = confirmCancelId === order._id;

            return (
              <div
                key={order._id}
                className="rounded-2xl border border-line bg-canvas p-4 transition hover:border-rose-brand/60 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2">
                      {order.items.slice(0, 3).map((item, idx) => (
                        <img loading="lazy" decoding="async"
                          key={idx}
                          src={item.imageSnapshot || DEFAULT_PRODUCT_IMAGE}
                          alt={item.titleSnapshot}
                          className="h-12 w-12 rounded-xl border border-line bg-white object-cover"
                        />
                      ))}
                    </div>
                    <div>
                      <p className="font-semibold text-ink">{order.orderNumber}</p>
                      <p className="text-xs text-ink-muted">
                        {new Date(order.createdAt).toLocaleDateString()} · {order.items.length}{' '}
                        item(s) · {order.paymentMethod} ({order.paymentStatus})
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-full bg-rose-tint px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-rose-deep">
                      {order.orderStatus}
                    </span>
                    <span className="text-base font-bold text-ink">
                      {formatPrice(order.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-3">
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs text-ink-muted">
                      Deliver to:{' '}
                      <span className="font-medium text-ink">
                        {order.shippingAddress?.street}, {order.shippingAddress?.city}
                      </span>
                    </p>
                    {order.tracking?.trackingNumber && (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-medium text-ink-muted">
                          <Truck className="h-3.5 w-3.5 text-rose-brand" />
                          {order.tracking.courierName || 'Courier'}:
                        </span>
                        {order.tracking.trackingUrl ? (
                          <a
                            href={order.tracking.trackingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono font-semibold text-rose-brand hover:underline"
                          >
                            {order.tracking.trackingNumber}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="font-mono font-semibold text-ink">
                            {order.tracking.trackingNumber}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                    {canCancel && !isConfirming && (
                      <button
                        type="button"
                        onClick={() => setConfirmCancelId(order._id)}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full border border-line bg-white px-4 py-1.5 text-xs font-semibold text-rose-deep transition hover:border-rose-brand hover:bg-rose-tint sm:min-h-[40px] sm:flex-none"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel Order
                      </button>
                    )}

                    {canCancel && isConfirming && (
                      <div className="flex w-full items-center gap-2 sm:w-auto">
                        <button
                          type="button"
                          disabled={cancelMutation.isPending}
                          onClick={() => cancelMutation.mutate(order._id)}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-rose-deep px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-brand disabled:opacity-60 sm:min-h-[40px] sm:flex-none"
                        >
                          {cancelMutation.isPending ? 'Cancelling...' : 'Confirm Cancel'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(null)}
                          className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-ink-muted sm:min-h-[40px]"
                        >
                          Keep
                        </button>
                      </div>
                    )}

                    {order.tracking?.trackingUrl && (
                      <a
                        href={order.tracking.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full border border-rose-brand/40 bg-white px-4 py-1.5 text-xs font-semibold text-rose-brand transition hover:bg-rose-tint sm:min-h-[40px] sm:flex-none"
                      >
                        <Truck className="h-3.5 w-3.5" /> Track Parcel <ExternalLink className="h-3 w-3" />
                      </a>
                    )}

                    <Link
                      to={`/orders/${order.orderNumber}`}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-canvas transition hover:bg-rose-brand sm:min-h-[40px] sm:flex-none"
                    >
                      Track & Details <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-line bg-canvas px-4 py-2 text-xs font-semibold text-ink disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>
          <span className="text-xs font-medium text-ink-muted">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => onPageChange(page + 1)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-line bg-canvas px-4 py-2 text-xs font-semibold text-ink disabled:opacity-40"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
