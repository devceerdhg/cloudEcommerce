import { Link } from 'react-router-dom';
import {
  Package,
  MapPin,
  Heart,
  ChevronRight,
  Plus,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { formatPrice } from '../../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../../utils/defaultImages';
import { RewardsWalletCard } from './RewardsWalletCard';

export function AccountOverviewTab({ user, orders, wishlistItems, onSelectTab }) {
  const defaultAddress =
    user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0] || null;
  const recentOrders = orders.slice(0, 3);
  const recentWishlist = wishlistItems.slice(0, 4);

  return (
    <div className="space-y-6">
      <RewardsWalletCard />
      {/* Recent Orders Snapshot */}
      <section className="rounded-2xl border border-line bg-white p-5 sm:rounded-3xl sm:p-7">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-2.5">
            <Package className="h-5 w-5 text-rose-brand" />
            <h3 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
              Recent Orders
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab('orders')}
            className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold uppercase tracking-wider text-rose-brand hover:underline"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-ink-muted">You haven&apos;t placed any orders yet.</p>
            <Link
              to="/shop"
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand"
            >
              Start Shopping <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {recentOrders.map((order) => (
              <Link
                key={order._id}
                to={`/orders/${order.orderNumber}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-canvas p-4 transition hover:border-rose-brand"
              >
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    {order.items.slice(0, 2).map((item, idx) => (
                      <img loading="lazy" decoding="async"
                        key={idx}
                        src={item.imageSnapshot || DEFAULT_PRODUCT_IMAGE}
                        alt={item.titleSnapshot}
                        className="h-11 w-11 rounded-xl border border-line bg-white object-cover"
                      />
                    ))}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">{order.orderNumber}</p>
                    <p className="text-xs text-ink-muted">
                      {new Date(order.createdAt).toLocaleDateString()} · {order.items.length}{' '}
                      item(s)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-rose-tint px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-rose-deep">
                    {order.orderStatus}
                  </span>
                  <span className="text-sm font-bold text-ink">
                    {formatPrice(order.totalAmount)}
                  </span>
                  <ChevronRight className="h-4 w-4 text-ink-muted" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Default Address & Security Snapshot */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-5 sm:rounded-3xl sm:p-7">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-3.5">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-rose-brand" />
              <h3 className="font-serif text-lg font-semibold text-ink">
                Default Shipping Address
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('addresses')}
              className="text-xs font-semibold uppercase tracking-wider text-rose-brand hover:underline"
            >
              Manage
            </button>
          </div>

          {defaultAddress ? (
            <div className="mt-4 space-y-1.5 text-sm">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-ink">{defaultAddress.fullName}</span>
                <span className="rounded-full bg-rose-tint px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-deep">
                  {defaultAddress.label || 'Default'}
                </span>
              </div>
              <p className="text-ink-muted">{defaultAddress.street}</p>
              <p className="text-ink-muted">
                {defaultAddress.city}
                {defaultAddress.postalCode ? ` - ${defaultAddress.postalCode}` : ''},{' '}
                {defaultAddress.country || 'Bangladesh'}
              </p>
              <p className="pt-1 text-xs font-medium text-ink">Phone: {defaultAddress.phone}</p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <p className="text-sm text-ink-muted">
                Save a shipping address for faster one-tap checkout.
              </p>
              <button
                type="button"
                onClick={() => onSelectTab('addresses')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line bg-canvas px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ink transition hover:border-rose-brand hover:text-rose-brand"
              >
                <Plus className="h-3.5 w-3.5" /> Add Address
              </button>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 sm:rounded-3xl sm:p-7">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-3.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-rose-brand" />
              <h3 className="font-serif text-lg font-semibold text-ink">Account & Preferences</h3>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('security')}
              className="text-xs font-semibold uppercase tracking-wider text-rose-brand hover:underline"
            >
              Edit
            </button>
          </div>

          <div className="mt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Phone Number</span>
              <span className="font-medium text-ink">{user?.phone || 'Not added'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Order Email Alerts</span>
              <span className="font-medium text-ink">
                {user?.preferences?.orderEmails !== false ? 'Enabled' : 'Paused'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Order SMS Updates</span>
              <span className="font-medium text-ink">
                {user?.preferences?.orderSms !== false ? 'Enabled' : 'Paused'}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Wishlist Preview */}
      <section className="rounded-2xl border border-line bg-white p-5 sm:rounded-3xl sm:p-7">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-2.5">
            <Heart className="h-5 w-5 text-rose-brand" />
            <h3 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
              Saved Pieces ({wishlistItems.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab('wishlist')}
            className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold uppercase tracking-wider text-rose-brand hover:underline"
          >
            See All <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentWishlist.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-muted">
            No saved pieces yet. Tap the heart icon on any product to save it here.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            {recentWishlist.map((product) => (
              <Link
                key={product._id}
                to={`/product/${product.slug}`}
                className="group overflow-hidden rounded-2xl border border-line bg-canvas transition hover:border-rose-brand"
              >
                <div className="aspect-[4/5] overflow-hidden bg-white">
                  <img loading="lazy" decoding="async"
                    src={product.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE}
                    alt={product.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-3">
                  <p className="line-clamp-1 text-xs font-semibold text-ink">{product.title}</p>
                  <p className="mt-1 text-xs font-bold text-rose-brand">
                    {formatPrice(product.discountPrice ?? product.basePrice)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
