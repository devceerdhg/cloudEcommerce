import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Truck, CreditCard, Banknote, ShieldCheck, ArrowRight, ShoppingBag, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { orderApi } from '../../api/order.api';
import { paymentApi } from '../../api/payment.api';
import { formatPrice } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';

const checkoutSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  phone: z.string().min(6, 'Valid phone number is required'),
  street: z.string().min(4, 'Street address is required'),
  city: z.string().min(2, 'City is required'),
  postalCode: z.string().optional(),
  notes: z.string().max(500).optional(),
});

export function CheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const {
    items: cartItems,
    subtotal: cartSubtotal,
    discountAmount: cartDiscount,
    appliedCoupon,
    resetLocalCart,
  } = useCartStore();

  const isQuickMode = searchParams.get('mode') === 'quick';
  let storedQuickItem = null;
  if (isQuickMode) {
    try {
      storedQuickItem =
        location.state?.quickOrderItem ||
        JSON.parse(sessionStorage.getItem('maison-rose-quick-order') || 'null');
    } catch {
      storedQuickItem = null;
    }
  }

  const quickOrderItem = isQuickMode ? storedQuickItem : null;
  const items = quickOrderItem ? [quickOrderItem] : cartItems;
  const subtotal = quickOrderItem ? quickOrderItem.lineTotal : cartSubtotal;
  const discountAmount = quickOrderItem ? 0 : cartDiscount;

  const [deliveryMethod, setDeliveryMethod] = useState('STANDARD');
  const [paymentMethod, setPaymentMethod] = useState('COD');

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: user?.name || '',
      phone: user?.phone || '',
      street: '',
      city: 'Dhaka',
      postalCode: '',
      notes: '',
    },
  });

  const watchedCity = watch('city') || '';

  const computeShipping = () => {
    if (deliveryMethod === 'EXPRESS') return 150;
    if (subtotal >= 2500) return 0;
    return watchedCity.trim().toLowerCase() === 'dhaka' ? 70 : 120;
  };

  const shippingFee = computeShipping();
  const grandTotal = Math.max(0, subtotal - discountAmount + shippingFee);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-12 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-tint text-rose-brand">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="font-serif text-3xl font-semibold text-ink">Your bag is empty</h1>
        <p className="mt-2 text-sm text-ink-muted">Add items to your bag before checking out.</p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-canvas transition hover:bg-rose-brand"
        >
          Return to Shop <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const onSubmit = async (values) => {
    try {
      const { order, requiresPayment } = await orderApi.createOrder({
        shippingAddress: {
          fullName: values.fullName,
          phone: values.phone,
          street: values.street,
          city: values.city,
          postalCode: values.postalCode,
          country: 'Bangladesh',
        },
        deliveryMethod,
        paymentMethod,
        notes: values.notes,
        ...(quickOrderItem
          ? {
              directItem: {
                productId: quickOrderItem.productId,
                variantId: quickOrderItem.variantId || null,
                quantity: quickOrderItem.quantity || 1,
              },
            }
          : {}),
      });

      if (quickOrderItem) {
        sessionStorage.removeItem('maison-rose-quick-order');
      } else {
        resetLocalCart();
      }

      if (requiresPayment) {
        const paymentInit = await paymentApi.initSSLCommerz(order.orderNumber);
        window.location.href = paymentInit.gatewayUrl;
        return;
      }

      toast.success('Order placed successfully!');
      navigate(`/order-success/${order.orderNumber}`, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to place order');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-rose-brand">
            Final Step
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-ink">
            {quickOrderItem ? 'Quick Order Checkout' : 'Checkout'}
          </h1>
        </div>
        {quickOrderItem && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-tint px-3.5 py-1.5 text-xs font-semibold text-rose-deep">
            <Zap className="h-3.5 w-3.5" /> Direct Single-Item Order (Your bag stays untouched)
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-8 lg:grid-cols-12">
        {/* Left Form */}
        <div className="space-y-6 lg:col-span-7">
          {/* Shipping Address */}
          <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <h2 className="font-serif text-xl font-semibold text-ink">Shipping Details</h2>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                  Full Name
                </label>
                <input
                  type="text"
                  {...register('fullName')}
                  className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none focus:border-rose-brand"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-rose-brand">{errors.fullName.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                  Phone Number
                </label>
                <input
                  type="tel"
                  {...register('phone')}
                  placeholder="017XXXXXXXX"
                  className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none focus:border-rose-brand"
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-rose-brand">{errors.phone.message}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                  Street Address
                </label>
                <input
                  type="text"
                  {...register('street')}
                  placeholder="House, Road, Block / Area"
                  className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none focus:border-rose-brand"
                />
                {errors.street && (
                  <p className="mt-1 text-xs text-rose-brand">{errors.street.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                  City / District
                </label>
                <input
                  type="text"
                  {...register('city')}
                  placeholder="Dhaka"
                  className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none focus:border-rose-brand"
                />
                {errors.city && (
                  <p className="mt-1 text-xs text-rose-brand">{errors.city.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                  Postal Code (Optional)
                </label>
                <input
                  type="text"
                  {...register('postalCode')}
                  placeholder="1205"
                  className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink outline-none focus:border-rose-brand"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                  Order Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  {...register('notes')}
                  placeholder="Any delivery instructions..."
                  className="w-full rounded-xl border border-line bg-canvas px-4 py-2.5 text-sm text-ink outline-none focus:border-rose-brand"
                />
              </div>
            </div>
          </section>

          {/* Delivery Method */}
          <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <h2 className="font-serif text-xl font-semibold text-ink">Delivery Method</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setDeliveryMethod('STANDARD')}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  deliveryMethod === 'STANDARD'
                    ? 'border-rose-brand bg-rose-tint/50'
                    : 'border-line bg-canvas hover:border-ink'
                }`}
              >
                <Truck className="mt-0.5 h-5 w-5 text-rose-brand" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-ink">Standard Delivery</span>
                    <span className="text-xs font-bold text-ink">
                      {subtotal >= 2500
                        ? 'FREE'
                        : formatPrice(watchedCity.trim().toLowerCase() === 'dhaka' ? 70 : 120)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">2–4 business days (Free over ৳2,500)</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryMethod('EXPRESS')}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  deliveryMethod === 'EXPRESS'
                    ? 'border-rose-brand bg-rose-tint/50'
                    : 'border-line bg-canvas hover:border-ink'
                }`}
              >
                <Truck className="mt-0.5 h-5 w-5 text-rose-brand" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-ink">Express Priority</span>
                    <span className="text-xs font-bold text-ink">{formatPrice(150)}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">Next-day priority dispatch</p>
                </div>
              </button>
            </div>
          </section>

          {/* Payment Method */}
          <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
            <h2 className="font-serif text-xl font-semibold text-ink">Payment Method</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('COD')}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  paymentMethod === 'COD'
                    ? 'border-rose-brand bg-rose-tint/50'
                    : 'border-line bg-canvas hover:border-ink'
                }`}
              >
                <Banknote className="mt-0.5 h-5 w-5 text-rose-brand" />
                <div>
                  <span className="block text-sm font-semibold text-ink">Cash on Delivery</span>
                  <p className="mt-1 text-xs text-ink-muted">Pay in cash when your parcel arrives</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('SSLCOMMERZ')}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  paymentMethod === 'SSLCOMMERZ'
                    ? 'border-rose-brand bg-rose-tint/50'
                    : 'border-line bg-canvas hover:border-ink'
                }`}
              >
                <CreditCard className="mt-0.5 h-5 w-5 text-rose-brand" />
                <div>
                  <span className="block text-sm font-semibold text-ink">
                    SSLCommerz Online Pay
                  </span>
                  <p className="mt-1 text-xs text-ink-muted">bKash, Nagad, Rocket &amp; Cards</p>
                </div>
              </button>
            </div>
          </section>
        </div>

        {/* Right Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 space-y-5 rounded-3xl border border-line bg-white p-6 sm:p-8">
            <h2 className="font-serif text-xl font-semibold text-ink">Order Summary</h2>

            <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item._id} className="flex items-center gap-3">
                  <img
                    src={item.image || DEFAULT_PRODUCT_IMAGE}
                    alt={item.title}
                    className="h-14 w-12 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{item.title}</p>
                    <p className="text-xs text-ink-muted">
                      Qty {item.quantity}
                      {item.variantLabel ? ` · ${item.variantLabel}` : ''}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-ink">
                    {formatPrice(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 border-t border-line pt-4 text-sm">
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-rose-brand">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span>-{formatPrice(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink-muted">
                <span>Shipping</span>
                <span>{shippingFee === 0 ? 'Free' : formatPrice(shippingFee)}</span>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-lg font-bold text-ink">
                <span>Total Payable</span>
                <span>{formatPrice(grandTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-xs font-semibold uppercase tracking-[0.14em] text-canvas transition hover:bg-rose-brand disabled:opacity-60"
            >
              {isSubmitting
                ? 'Processing...'
                : paymentMethod === 'SSLCOMMERZ'
                  ? `Pay ${formatPrice(grandTotal)} via SSLCommerz`
                  : `Place Order (${formatPrice(grandTotal)})`}
            </button>

            <div className="flex items-center justify-center gap-2 text-xs text-ink-muted">
              <ShieldCheck className="h-4 w-4 text-rose-brand" />
              <span>Encrypted checkout · Atomic stock reservation</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
