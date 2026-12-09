import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Package, ChevronRight } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { orderApi } from '../../api/order.api';
import { formatPrice } from '../../utils/formatPrice';

export function AccountPage() {
  const user = useAuthStore((s) => s.user);

  const { data, isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => orderApi.getMyOrders(),
  });

  const orders = data?.orders || [];

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Profile Card */}
      <div className="rounded-3xl border border-line bg-white p-7 sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-rose-brand">
              Profile
            </p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-ink">My Account</h2>
            <p className="mt-1 text-sm text-ink-muted">Manage your personal details and orders.</p>
          </div>
          {user?.role === 'ADMIN' && (
            <Link
              to="/admin/dashboard"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand"
            >
              Open Admin Console &rarr;
            </Link>
          )}
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-line bg-canvas p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">Name</p>
            <p className="mt-1 font-semibold text-ink">{user?.name}</p>
          </div>
          <div className="rounded-2xl border border-line bg-canvas p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">Email</p>
            <p className="mt-1 truncate font-semibold text-ink">{user?.email}</p>
          </div>
          <div className="rounded-2xl border border-line bg-canvas p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">Role</p>
            <p className="mt-1 font-semibold text-rose-brand">{user?.role}</p>
          </div>
          <div className="rounded-2xl border border-line bg-canvas p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">Phone</p>
            <p className="mt-1 font-semibold text-ink">{user?.phone || 'Not provided'}</p>
          </div>
        </div>
      </div>

      {/* Order History */}
      <div className="rounded-3xl border border-line bg-white p-7 sm:p-9">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-2.5">
            <Package className="h-5 w-5 text-rose-brand" />
            <h3 className="font-serif text-2xl font-semibold text-ink">Order History</h3>
          </div>
          <Link to="/shop" className="text-xs font-semibold uppercase tracking-wider text-rose-brand hover:underline">
            Shop More
          </Link>
        </div>

        {isLoading ? (
          <div className="mt-6 space-y-3">
            <div className="h-20 animate-pulse rounded-2xl bg-line/50" />
            <div className="h-20 animate-pulse rounded-2xl bg-line/50" />
          </div>
        ) : orders.length === 0 ? (
          <div className="py-10 text-center text-sm text-ink-muted">
            You haven&apos;t placed any orders yet.
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {orders.map((order) => (
              <Link
                key={order._id}
                to={`/orders/${order.orderNumber}`}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-canvas p-4 transition hover:border-rose-brand"
              >
                <div>
                  <p className="font-semibold text-ink">{order.orderNumber}</p>
                  <p className="text-xs text-ink-muted">
                    {new Date(order.createdAt).toLocaleDateString()} · {order.items.length} item(s) ·{' '}
                    {order.paymentMethod}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="rounded-full bg-rose-tint px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-rose-deep">
                    {order.orderStatus}
                  </span>
                  <span className="font-bold text-ink">{formatPrice(order.totalAmount)}</span>
                  <ChevronRight className="h-4 w-4 text-ink-muted" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
