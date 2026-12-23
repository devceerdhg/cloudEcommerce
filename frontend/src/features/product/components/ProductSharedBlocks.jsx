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

export function DeliveryPaymentSummary({ compact = false }) {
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

  return (
    <div
      className={`space-y-2.5 rounded-2xl border border-line bg-white/80 p-4 text-xs text-ink-muted ${
        compact ? 'border-none bg-transparent p-0' : ''
      }`}
    >
      <div className="flex items-start gap-2.5">
        <Truck className="mt-0.5 h-4 w-4 shrink-0 text-rose-brand" />
        <div>
          <span className="font-semibold text-ink">
            {dhakaZone?.estimatedDays || '1–2 business days'}
          </span>{' '}
          inside Dhaka · Nationwide courier 2–5 days.
          {freeThreshold ? (
            <span className="block text-[11px] text-rose-deep">
              Free standard delivery on orders over {formatPrice(freeThreshold)}.
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex items-start gap-2.5">
        <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-rose-brand" />
        <span>
          <strong className="font-semibold text-ink">7-Day Easy Return</strong> for unused items in
          original packaging.
        </span>
      </div>

      {activePayments.length > 0 && (
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-rose-brand" />
          <span>Payments accepted: {activePayments.join(' · ')}.</span>
        </div>
      )}
    </div>
  );
}

export function ProductShareBar({ title, displayPrice, compact = false }) {
  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareText = encodeURIComponent(`${title} — ${formatPrice(displayPrice)}`);
  const encodedUrl = encodeURIComponent(shareUrl);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Product link copied');
    } catch {
      toast.error('Unable to copy link');
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: `${title} — ${formatPrice(displayPrice)}`,
          url: shareUrl,
        });
      } catch {
        // User dismissed share sheet
      }
    } else {
      handleCopy();
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      {!compact && <span className="font-semibold text-ink-muted">Share:</span>}
      <button
        type="button"
        onClick={handleNativeShare}
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 font-medium text-ink transition hover:border-rose-brand hover:text-rose-brand"
      >
        <Share2 className="h-3.5 w-3.5" />
        <span>Share</span>
      </button>
      <a
        href={`https://wa.me/?text=${shareText}%20${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on WhatsApp"
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 font-medium text-ink transition hover:border-rose-brand hover:text-rose-brand"
      >
        <MessageCircle className="h-3.5 w-3.5" />
        {!compact && <span>WhatsApp</span>}
      </a>
      <button
        type="button"
        onClick={handleCopy}
        aria-label="Copy link"
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-line bg-rose-tint/70 px-3 py-1.5 font-medium text-rose-deep transition hover:bg-rose-brand hover:text-white"
      >
        <Copy className="h-3.5 w-3.5" />
        <span>Copy Link</span>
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
