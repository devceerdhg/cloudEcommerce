import { useState } from 'react';
import { PackageCheck, Search, Truck, ExternalLink, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axios';
import { useAdminMockStore } from '../../store/adminMockStore';
import { getThemePageMeta } from '../../utils/themePageStyles';
import { formatPrice } from '../../utils/formatPrice';

const STATUS_STEPS = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export function TrackOrderPage() {
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const meta = getThemePageMeta(activeTheme);
  const isDefaultOrFashion = activeTheme === 'default' || activeTheme === 'fashion';
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!orderNumber.trim() || !phone.trim()) return;
    setLoading(true);
    try {
      const { data } = await apiClient.post('/orders/track', {
        orderNumber: orderNumber.trim(),
        phone: phone.trim(),
      });
      setResult(data.data);
    } catch (err) {
      setResult(null);
      toast.error(err.response?.data?.message || 'Order not found');
    } finally {
      setLoading(false);
    }
  };

  const activeIdx = result ? STATUS_STEPS.indexOf(result.orderStatus) : -1;

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-4">
      <div className={isDefaultOrFashion ? `p-6 sm:p-9 ${meta.cardClass}` : `overflow-hidden ${meta.cardClass}`}>
        <div className={isDefaultOrFashion ? '' : meta.heroHeaderClass}>
          <div className={`inline-flex h-12 w-12 items-center justify-center ${isDefaultOrFashion ? meta.emptyIconClass : 'rounded-2xl bg-white/20 text-white backdrop-blur-xs'}`}>
            <PackageCheck className="h-5 w-5" />
          </div>
          <p className={`mt-4 ${isDefaultOrFashion ? meta.eyebrowClass : meta.heroEyebrowClass}`}>
            {meta.brandLabel} · Live Tracking
          </p>
          <h1 className={`mt-1 ${isDefaultOrFashion ? `text-3xl ${meta.headingClass}` : meta.heroTitleClass}`}>
            Track Your Order
          </h1>
          <p className={`mt-1 text-sm ${isDefaultOrFashion ? 'text-ink-muted' : meta.heroMetaClass}`}>
            Enter your order number and the phone number used at checkout. No login required.
          </p>
        </div>

        <form onSubmit={onSubmit} className={`grid gap-3 sm:grid-cols-[1fr_1fr_auto] ${isDefaultOrFashion ? 'mt-6' : 'p-6 sm:p-7'}`}>
          <input
            type="text"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="Order # (e.g. ORD-1001)"
            className={`min-h-[44px] px-4 text-sm outline-none ${meta.inputClass}`}
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone (017XXXXXXXX)"
            className={`min-h-[44px] px-4 text-sm outline-none ${meta.inputClass}`}
          />
          <button
            type="submit"
            disabled={loading || !orderNumber.trim() || !phone.trim()}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 px-6 text-xs font-semibold uppercase tracking-[0.12em] transition disabled:opacity-60 ${meta.buttonPrimary}`}
          >
            <Search className="h-3.5 w-3.5" />
            {loading ? 'Checking...' : 'Track'}
          </button>
        </form>
      </div>

      {result && (
        <div className={`space-y-5 p-6 sm:p-8 ${meta.cardClass}`}>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
            <div>
              <p className={meta.eyebrowClass}>Order {result.orderNumber}</p>
              <h2 className={`mt-1 text-2xl ${meta.headingClass}`}>
                {result.orderStatus.replace(/_/g, ' ')}
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                {result.customerName} &middot; {result.city} &middot; {result.itemCount} item(s)
              </p>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-ink">{formatPrice(result.totalAmount)}</p>
              <span className={`mt-1 inline-block px-3 py-0.5 text-[11px] ${meta.badgeClass}`}>
                {result.paymentMethod} &middot; {result.paymentStatus}
              </span>
            </div>
          </div>

          {activeIdx >= 0 && (
            <div className="flex flex-col gap-2.5 sm:grid sm:grid-cols-5 sm:gap-2">
              {STATUS_STEPS.map((step, i) => (
                <div key={step} className="flex items-center gap-3 text-left sm:block sm:text-center">
                  <div
                    className={`h-2 w-2 shrink-0 sm:h-1.5 sm:w-full ${activeTheme === 'fashion' ? 'rounded-none' : 'rounded-full'} ${
                      i <= activeIdx ? meta.progressFillClass : 'bg-line'
                    }`}
                  />
                  <p
                    className={`text-xs font-semibold uppercase tracking-wide sm:mt-2 ${
                      i <= activeIdx ? 'text-ink' : 'text-ink-muted'
                    }`}
                  >
                    {step}
                  </p>
                </div>
              ))}
            </div>
          )}

          {result.courier && (
            <div className={`flex flex-wrap items-center justify-between gap-3 p-4 text-sm ${meta.softCardClass}`}>
              <div className="flex items-center gap-2.5">
                <Truck className="h-4 w-4 text-rose-brand" />
                <div>
                  <p className="font-semibold text-ink">{result.courier.name || 'Courier'}</p>
                  <p className="break-all text-xs text-ink-muted">
                    Tracking #:{' '}
                    {result.courier.trackingUrl ? (
                      <a
                        href={result.courier.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono font-semibold text-rose-brand hover:underline"
                      >
                        {result.courier.trackingNumber}
                      </a>
                    ) : (
                      <span className="font-mono text-ink">{result.courier.trackingNumber}</span>
                    )}
                  </p>
                </div>
              </div>
              {result.courier.trackingUrl && (
                <a
                  href={result.courier.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex min-h-[38px] items-center gap-1.5 px-4 text-xs font-semibold transition ${meta.buttonSecondary}`}
                >
                  Track on {result.courier.name || 'Courier'} <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}

          {result.items?.length > 0 && (
            <div className="space-y-2 border-t border-line pt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Items</p>
              {result.items.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-3">
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.name}
                        className={`h-11 w-11 border border-line object-cover ${activeTheme === 'fashion' ? 'rounded-none' : 'rounded-lg'}`}
                      />
                    )}
                    <div>
                      <p className="font-medium text-ink">{item.name}</p>
                      <p className="text-xs text-ink-muted">
                        Qty {item.quantity}
                        {item.variantLabel ? ` · ${item.variantLabel}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="font-semibold text-ink">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {result.statusHistory?.length > 0 && (
            <div className="space-y-2 border-t border-line pt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Timeline</p>
              <div className="space-y-2">
                {[...result.statusHistory].reverse().map((h, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-brand" />
                    <div>
                      <p className="font-semibold text-ink">{h.note || h.status}</p>
                      {h.at && (
                        <p className="text-[11px] text-ink-muted">
                          {new Date(h.at).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
