import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ChevronRight,
  Copy,
  MessageCircle,
  RotateCcw,
  Share2,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../../store/adminMockStore';
import { formatPrice } from '../../../utils/formatPrice';
import { getRecentlyViewed } from '../../../utils/productHelpers';
import { hasHtmlTags, sanitizeHtml } from '../../../utils/sanitizeHtml';
import { ProductCard } from '../../../components/shop/ProductCard';

export function ProductBreadcrumb({ product }) {
  return (
    <nav className="flex items-center gap-1.5 overflow-x-auto text-xs font-medium text-ink-muted whitespace-nowrap">
      <Link to="/" className="hover:text-rose-brand">
        Home
      </Link>
      <ChevronRight className="h-3.5 w-3.5 shrink-0" />
      <Link to="/shop" className="hover:text-rose-brand">
        Shop
      </Link>
      {product.category && (
        <>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <Link to={`/category/${product.category.slug}`} className="hover:text-rose-brand">
            {product.category.name}
          </Link>
        </>
      )}
      <ChevronRight className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate text-ink">{product.title}</span>
    </nav>
  );
}

export function StockBadge({ stock, threshold = 8 }) {
  if (stock <= 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-tint px-2.5 py-0.5 text-[11px] font-semibold text-rose-deep">
        Out of Stock
      </span>
    );
  }
  if (stock <= threshold) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-tint px-2.5 py-0.5 text-[11px] font-semibold text-rose-deep">
        Only {stock} left in stock
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink">
      <Check className="h-3.5 w-3.5 text-rose-brand" />
      In Stock
    </span>
  );
}

export function ProductDescription({ description, className = '' }) {
  if (!description) return null;

  if (hasHtmlTags(description)) {
    const clean = sanitizeHtml(description);
    return (
      <div
        className={`prose-rose max-w-none overflow-x-auto text-sm leading-relaxed text-ink-muted [&_a]:text-rose-brand [&_a]:underline [&_h2]:mt-4 [&_h2]:font-serif [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-ink [&_h3]:mt-3 [&_h3]:font-semibold [&_h3]:text-ink [&_iframe]:max-w-full [&_img]:h-auto [&_img]:max-w-full [&_li]:ml-5 [&_ol]:list-decimal [&_p+p]:mt-2.5 [&_strong]:text-ink [&_table]:block [&_table]:overflow-x-auto [&_ul]:list-disc ${className}`}
        dangerouslySetInnerHTML={{ __html: clean }}
      />
    );
  }

  return (
    <p className={`whitespace-pre-line text-sm leading-relaxed text-ink-muted ${className}`}>
      {description}
    </p>
  );
}

export function DeliveryPaymentSummary({ compact = false, customTexts = null }) {
  const shippingZones = useAdminMockStore((s) => s.shippingZones || []);
  const deliveryMethods = useAdminMockStore((s) => s.deliveryMethods || []);
  const paymentGateways = useAdminMockStore((s) => s.paymentGateways || []);

  const enabledZones = shippingZones.filter((z) => z.enabled !== false);
  const dhakaZone = enabledZones[0];
  const standardMethod = deliveryMethods.find((m) => m.id === 'STANDARD' && m.enabled !== false);
  const freeThreshold = standardMethod?.freeAbove ?? dhakaZone?.freeAbove;
  const activePayments = paymentGateways
    .filter((g) => g.enabled)
    .map((g) => g.name.split('(')[0].trim());

  const customDelivery = customTexts?.delivery?.trim();
  const customReturn = customTexts?.returnPolicy?.trim();
  const customPayment = customTexts?.payment?.trim();

  return (
    <div
      className={`space-y-2.5 rounded-2xl border border-line bg-white/80 p-4 text-xs text-ink-muted ${
        compact ? 'border-none bg-transparent p-0' : ''
      }`}
    >
      <div className="flex items-start gap-2.5">
        <Truck className="mt-0.5 h-4 w-4 shrink-0 text-rose-brand" />
        <div>
          {customDelivery ? (
            <span className="font-medium text-ink">{customDelivery}</span>
          ) : (
            <>
              <span className="font-semibold text-ink">
                {dhakaZone?.estimatedDays || '1–2 business days'}
              </span>{' '}
              inside Dhaka · Nationwide courier 2–5 days.
              {freeThreshold ? (
                <span className="block text-[11px] text-rose-deep">
                  Free standard delivery on orders over {formatPrice(freeThreshold)}.
                </span>
              ) : null}
            </>
          )}
        </div>
      </div>

      <div className="flex items-start gap-2.5">
        <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-rose-brand" />
        <span>
          {customReturn ? (
            <span className="font-medium text-ink">{customReturn}</span>
          ) : (
            <>
              <strong className="font-semibold text-ink">7-Day Easy Return</strong> for unused items in
              original packaging.
            </>
          )}
        </span>
      </div>

      {(customPayment || activePayments.length > 0) && (
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-rose-brand" />
          <span>
            {customPayment ? (
              <span className="font-medium text-ink">{customPayment}</span>
            ) : (
              <>Payments accepted: {activePayments.join(' · ')}.</>
            )}
          </span>
        </div>
      )}
    </div>
  );
}

export function ProductShareBar({ title, displayPrice, compact = false }) {
  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareText = encodeURIComponent(`${title} — ${formatPrice(displayPrice)}`);
  const encodedUrl = encodeURIComponent(shareUrl);

  const copyToClipboard = async (msg = 'Product link copied') => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success(msg);
    } catch {
      toast.error('Unable to copy link');
    }
  };

  const handleMessenger = async () => {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    if (isMobile) {
      window.location.href = `fb-messenger://share/?link=${encodedUrl}`;
      return;
    }
    await copyToClipboard('Link copied — paste in Messenger!');
    window.open('https://www.messenger.com/', '_blank', 'noopener,noreferrer');
  };

  const handleTikTok = async () => {
    await copyToClipboard('Link copied — share on TikTok!');
    window.open('https://www.tiktok.com/', '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      {!compact && <span className="font-semibold text-ink-muted">Share:</span>}

      {/* Facebook Wall */}
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on Facebook"
        title="Facebook Wall"
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3 font-semibold text-[#1877F2] transition hover:border-[#1877F2] hover:bg-[#1877F2] hover:text-white"
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
          <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.5v3h2.8v8h3.2z" />
        </svg>
        {!compact && <span>Facebook</span>}
      </a>

      {/* Messenger */}
      <button
        type="button"
        onClick={handleMessenger}
        aria-label="Share on Messenger"
        title="Messenger"
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3 font-semibold text-[#0084FF] transition hover:border-[#0084FF] hover:bg-[#0084FF] hover:text-white"
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
          <path d="M12 2C6.48 2 2 6.14 2 11.24c0 2.9 1.45 5.5 3.72 7.2V22l3.4-1.87c.9.25 1.87.38 2.88.38 5.52 0 10-4.14 10-9.27C22 6.14 17.52 2 12 2zm1 12.46l-2.55-2.72-4.97 2.72 5.47-5.8 2.61 2.72 4.91-2.72-5.47 5.8z" />
        </svg>
        {!compact && <span>Messenger</span>}
      </button>

      {/* WhatsApp */}
      <a
        href={`https://wa.me/?text=${shareText}%20${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on WhatsApp"
        title="WhatsApp"
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3 font-semibold text-[#25D366] transition hover:border-[#25D366] hover:bg-[#25D366] hover:text-white"
      >
        <MessageCircle className="h-3.5 w-3.5" />
        {!compact && <span>WhatsApp</span>}
      </a>

      {/* TikTok */}
      <button
        type="button"
        onClick={handleTikTok}
        aria-label="Share on TikTok"
        title="TikTok"
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3 font-semibold text-ink transition hover:border-ink hover:bg-ink hover:text-white"
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.84-.1z" />
        </svg>
        {!compact && <span>TikTok</span>}
      </button>

      {/* Copy Link */}
      <button
        type="button"
        onClick={() => copyToClipboard('Product link copied')}
        aria-label="Copy link"
        title="Copy Link"
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-rose-tint/70 px-3 font-semibold text-rose-deep transition hover:bg-rose-brand hover:text-white"
      >
        <Copy className="h-3.5 w-3.5" />
        <span>Link</span>
      </button>
    </div>
  );
}

export function RelatedProductsSection({ products = [], overrideStyle = null }) {
  if (!products.length) return null;
  return (
    <section className="space-y-6 border-t border-line pt-10">
      <h2 className="font-serif text-2xl font-semibold text-ink">You May Also Like</h2>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
        {products.map((item) => (
          <ProductCard key={item._id} product={item} overrideStyle={overrideStyle} />
        ))}
      </div>
    </section>
  );
}

export function RecentlyViewedSection({ currentProductId, overrideStyle = null }) {
  const items = useMemo(() => getRecentlyViewed(currentProductId), [currentProductId]);

  if (!items.length) return null;

  return (
    <section className="space-y-6 border-t border-line pt-10">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-2xl font-semibold text-ink">Recently Viewed</h2>
        <Link to="/shop" className="text-xs font-semibold text-rose-brand hover:underline">
          Browse Shop
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
        {items.map((item) => (
          <ProductCard key={item._id} product={item} overrideStyle={overrideStyle} />
        ))}
      </div>
    </section>
  );
}
