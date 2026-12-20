import { useState } from 'react';
import { BellRing, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../../api/axios';
import { useAuthStore } from '../../../store/authStore';

export function BackInStockAlertForm({ productId, variantId = '', productName = '' }) {
  const user = useAuthStore((s) => s.user);
  const [contact, setContact] = useState(user?.email || user?.phone || '');
  const [loading, setLoading] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    const val = contact.trim();
    if (!val) return;
    const isEmail = val.includes('@');
    setLoading(true);
    try {
      const res = await apiClient.post('/stock-alerts', {
        productId,
        variantId: String(variantId || ''),
        ...(isEmail ? { email: val } : { phone: val }),
      });
      setSubscribed(true);
      toast.success(res.data?.message || "We'll notify you when it's back!");
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not subscribe');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto mt-6 max-w-2xl rounded-3xl border border-line bg-rose-tint/50 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-rose-brand">
          {subscribed ? <CheckCircle2 className="h-5 w-5" /> : <BellRing className="h-5 w-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-lg font-semibold text-ink">
            {subscribed ? "You're on the restock list" : 'Out of stock — Get notified first'}
          </h3>
          <p className="mt-0.5 text-xs text-ink-muted">
            {subscribed
              ? `We'll send an alert as soon as ${productName || 'this item'} is available again.`
              : 'Leave your email or mobile number and we will alert you the moment it restocks.'}
          </p>

          {!subscribed && (
            <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="you@example.com or 017XXXXXXXX"
                className="min-h-[44px] flex-1 rounded-xl border border-line bg-white px-4 text-sm text-ink outline-none focus:border-rose-brand"
              />
              <button
                type="submit"
                disabled={loading || !contact.trim()}
                className="min-h-[44px] rounded-full bg-ink px-6 text-xs font-semibold uppercase tracking-[0.12em] text-canvas transition hover:bg-rose-brand disabled:opacity-60"
              >
                {loading ? 'Saving...' : 'Notify Me'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
