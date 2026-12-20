import { useSearchParams } from 'react-router-dom';
import { ShieldCheck, CheckCircle2, XCircle, Ban } from 'lucide-react';
import { formatPrice } from '../../utils/formatPrice';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export function MockGatewayPage() {
  const [searchParams] = useSearchParams();
  const tranId = searchParams.get('tran_id') || '';
  const orderNumber = searchParams.get('order') || '';
  const amount = Number(searchParams.get('amount') || 0);

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-line bg-white p-8 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-rose-brand">
        <ShieldCheck className="h-4 w-4" />
        SSLCommerz Sandbox Simulator
      </div>
      <h1 className="mt-2 font-serif text-2xl font-semibold text-ink">Complete Payment</h1>
      <p className="mt-1 text-xs text-ink-muted">
        Test gateway active because store credentials are not set in backend <code>.env</code>.
      </p>

      <div className="mt-6 space-y-2 rounded-2xl border border-line bg-canvas p-4 text-sm">
        <div className="flex justify-between">
          <span className="text-ink-muted">Order</span>
          <span className="font-semibold text-ink">{orderNumber}</span>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <span className="text-ink-muted">Transaction ID</span>
          <span className="break-all font-mono text-xs text-ink">{tranId}</span>
        </div>
        <div className="flex justify-between border-t border-line pt-2 text-base font-bold text-ink">
          <span>Amount</span>
          <span>{formatPrice(amount)}</span>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        <form method="POST" action={`${API_BASE}/payments/sslcommerz/success`}>
          <input type="hidden" name="tran_id" value={tranId} />
          <input type="hidden" name="val_id" value="SANDBOX_VAL_9988" />
          <input type="hidden" name="card_type" value="bKash-Sandbox" />
          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand"
          >
            <CheckCircle2 className="h-4 w-4" /> Simulate Payment Success
          </button>
        </form>

        <form method="POST" action={`${API_BASE}/payments/sslcommerz/fail`}>
          <input type="hidden" name="tran_id" value={tranId} />
          <button
            type="submit"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-line bg-white text-xs font-semibold uppercase tracking-wider text-rose-brand transition hover:bg-rose-tint"
          >
            <XCircle className="h-4 w-4" /> Simulate Failed Payment
          </button>
        </form>

        <form method="POST" action={`${API_BASE}/payments/sslcommerz/cancel`}>
          <input type="hidden" name="tran_id" value={tranId} />
          <button
            type="submit"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-line bg-canvas text-xs font-semibold uppercase tracking-wider text-ink-muted transition hover:text-ink"
          >
            <Ban className="h-4 w-4" /> Cancel Payment
          </button>
        </form>
      </div>
    </div>
  );
}
