import { Link, useSearchParams } from 'react-router-dom';
import { XCircle, ArrowRight } from 'lucide-react';

export function PaymentStatusPage() {
  const [searchParams] = useSearchParams();
  const status = searchParams.get('status') || 'failed';
  const orderNumber = searchParams.get('order');

  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-10 text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-tint text-rose-brand">
        <XCircle className="h-8 w-8" />
      </div>
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-rose-brand">
        Payment {status}
      </p>
      <h1 className="mt-1 font-serif text-3xl font-semibold text-ink">
        {status === 'cancelled' ? 'Payment Cancelled' : 'Payment Could Not Be Completed'}
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        {orderNumber
          ? `Order ${orderNumber} has been cancelled and reserved items were released.`
          : 'Your payment did not go through. No charges were made.'}
      </p>

      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3 text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand"
        >
          Return to Shop <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          to="/account"
          className="inline-flex items-center rounded-full border border-line px-6 py-3 text-xs font-semibold uppercase tracking-wider text-ink hover:border-ink"
        >
          My Orders
        </Link>
      </div>
    </div>
  );
}
