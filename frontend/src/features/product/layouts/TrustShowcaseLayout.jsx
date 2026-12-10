import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Award,
  Banknote,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Headphones,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  RefreshCw,
  Send,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatPrice } from '../../../utils/formatPrice';
import {
  DEFAULT_CUSTOMER_REVIEW_IMAGES,
  useAdminMockStore,
} from '../../../store/adminMockStore';
import { ProductCard } from '../../../components/shop/ProductCard';
import { ProductReviews } from '../../../components/shop/ProductReviews';
import { StickyMobileAddBar } from '../components/StickyMobileAddBar';

const TRUST_GUARANTEES = [
  { icon: ShieldCheck, label: '100% Authentic Products' },
  { icon: Headphones, label: 'Fastest Customer Support' },
  { icon: RefreshCw, label: 'Easy Return, Refund, Replace' },
  { icon: Banknote, label: 'Stress Free COD Service' },
  { icon: Award, label: 'Best Warranty Service' },
  { icon: Truck, label: 'Quick Delivery Support' },
];

export function TrustShowcaseLayout({
  product,
  relatedProducts = [],
  images,
  selectedImageIdx,
  setSelectedImageIdx,
  selectedVariant,
  setSelectedVariant,
  quantity,
  setQuantity,
  currentStock,
  displayPrice,
  discountPct,
  saved,
  mainImageRef,
  onAddToCart,
  onToggleWishlist,
}) {
  const [lightbox, setLightbox] = useState({ items: [], index: 0 });
  const [activeTab, setActiveTab] = useState('description');
  const [carouselPaused, setCarouselPaused] = useState(false);
  const carouselRef = useRef(null);

  const rawReviewImages = useAdminMockStore(
    (s) => s.storefrontCms?.customerReviewImages ?? DEFAULT_CUSTOMER_REVIEW_IMAGES
  );
  const reviewImages = rawReviewImages.filter((item) => item.active !== false);

  const openLightbox = (items, index = 0) => {
    if (!items?.length) return;
    setLightbox({ items, index });
  };

  const closeLightbox = () => setLightbox({ items: [], index: 0 });

  const stepLightbox = (delta) => {
    setLightbox((prev) => {
      if (!prev.items.length) return prev;
      const nextIdx = (prev.index + delta + prev.items.length) % prev.items.length;
      return { ...prev, index: nextIdx };
    });
  };

  useEffect(() => {
    if (!lightbox.items.length) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowRight') stepLightbox(1);
      else if (e.key === 'ArrowLeft') stepLightbox(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightbox.items.length]);

  useEffect(() => {
    if (reviewImages.length <= 1 || carouselPaused || lightbox.items.length > 0) return;
    const timer = setInterval(() => {
      const el = carouselRef.current;
      if (!el) return;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 12;
      if (atEnd) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        const step = Math.max(240, el.clientWidth * 0.65);
        el.scrollBy({ left: step, behavior: 'smooth' });
      }
    }, 3500);
    return () => clearInterval(timer);
  }, [reviewImages.length, carouselPaused, lightbox.items.length]);

  const scrollCarousel = (direction) => {
    if (!carouselRef.current) return;
    const step = Math.max(260, carouselRef.current.clientWidth * 0.75);
    carouselRef.current.scrollBy({
      left: direction === 'next' ? step : -step,
      behavior: 'smooth',
    });
  };

  const sku = selectedVariant?.sku || product.sku;
  const tags =
    product.tags?.length > 0
      ? product.tags
      : [product.brand, product.category?.name].filter(Boolean);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareText = encodeURIComponent(`${product.title} — ${formatPrice(displayPrice)}`);
  const encodedUrl = encodeURIComponent(shareUrl);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Product link copied');
    } catch {
      toast.error('Unable to copy link');
    }
  };

  const specs =
    product.specifications?.length > 0
      ? product.specifications
      : [
          { key: 'Brand', value: product.brand || 'Maison Rose' },
          { key: 'SKU', value: sku },
          ...(product.category?.name ? [{ key: 'Category', value: product.category.name }] : []),
        ];

  return (
    <div className="min-w-0 space-y-8 pb-24 sm:space-y-12 md:pb-8">
      {/* Top 2-Column Showcase */}
      <div className="grid gap-5 lg:grid-cols-12 lg:gap-8">
        {/* Left: Zoomable Image Gallery */}
        <div className="min-w-0 space-y-3 lg:col-span-5">
          <div className="relative aspect-square overflow-hidden rounded-2xl border border-line bg-white sm:aspect-[4/5] sm:rounded-3xl">
            <img
              ref={mainImageRef}
              src={images[selectedImageIdx]?.url}
              alt={product.title}
              onClick={() =>
                openLightbox(
                  images.map((img) => ({ imageUrl: img.url, author: product.title })),
                  selectedImageIdx
                )
              }
              className="h-full w-full cursor-zoom-in object-cover transition duration-500 hover:scale-[1.03]"
            />
            {discountPct > 0 && (
              <span className="absolute left-4 top-4 rounded-full bg-rose-brand px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                -{discountPct}% Off
              </span>
            )}
            <button
              type="button"
              onClick={() =>
                openLightbox(
                  images.map((img) => ({ imageUrl: img.url, author: product.title })),
                  selectedImageIdx
                )
              }
              aria-label="Zoom product image"
              className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white/95 text-ink shadow-sm transition hover:border-rose-brand hover:text-rose-brand"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>

          {images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    selectedImageIdx === idx
                      ? 'border-rose-brand'
                      : 'border-line opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Info + Trust Guarantees + Meta */}
        <div className="min-w-0 rounded-2xl border border-line bg-white p-4 sm:rounded-3xl sm:p-7 lg:col-span-7">
          {/* Breadcrumb */}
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

          {/* Title & Rating */}
          <h1 className="mt-3 font-serif text-2xl font-semibold leading-tight text-ink sm:text-3xl">
            {product.title}
          </h1>

          <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1 font-semibold text-ink">
              <Star className="h-3.5 w-3.5 fill-rose-brand text-rose-brand" />
              <span>{product.ratingsAvg?.toFixed(1) || '0.0'}</span>
              <span className="text-ink-muted">({product.ratingsCount || 0} reviews)</span>
            </div>
            <span className="text-line">•</span>
            <span className={`font-semibold ${currentStock > 0 ? 'text-ink' : 'text-rose-brand'}`}>
              {currentStock > 0 ? `In Stock (${currentStock} available)` : 'Out of Stock'}
            </span>
          </div>

          {/* 6 Trust & Service Guarantees */}
          <div className="mt-5 grid grid-cols-1 gap-2 rounded-2xl border border-line bg-canvas p-3.5 sm:grid-cols-2">
            {TRUST_GUARANTEES.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-center gap-2.5 border-b border-dashed border-line/80 pb-2 text-xs font-medium text-ink last:border-b-0 sm:[&:nth-last-child(-n+2)]:border-b-0 sm:[&:nth-last-child(-n+2)]:pb-0"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-tint text-rose-brand">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span>{label}</span>
              </div>
            ))}
          </div>

          {/* Price */}
          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            {discountPct > 0 && (
              <span className="text-lg text-ink-muted line-through">
                {formatPrice(product.basePrice)}
              </span>
            )}
            <span className="text-3xl font-bold text-ink">{formatPrice(displayPrice)}</span>
            {discountPct > 0 && (
              <span className="rounded-full bg-rose-brand px-2.5 py-0.5 text-[11px] font-semibold text-white">
                Save {discountPct}%
              </span>
            )}
          </div>

          {/* Variants */}
          {product.variants?.length > 0 && (
            <div className="mt-5 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-ink">
                Select Option
              </h3>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const isSelected = selectedVariant?._id === variant._id;
                  const label = [variant.color, variant.size].filter(Boolean).join(' · ');
                  return (
                    <button
                      key={variant._id}
                      type="button"
                      onClick={() => {
                        setSelectedVariant(variant);
                        setQuantity(1);
                      }}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                        isSelected
                          ? 'border-rose-brand bg-rose-tint text-rose-deep'
                          : 'border-line bg-white text-ink hover:border-ink'
                      } ${variant.stock === 0 ? 'opacity-45' : ''}`}
                    >
                      {variant.colorHex && (
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-line"
                          style={{ backgroundColor: variant.colorHex }}
                        />
                      )}
                      <span>{label}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-rose-brand" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity + Add to Cart + Wishlist */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-6 sm:gap-3">
            <div className="inline-flex h-11 items-center rounded-full border border-line bg-canvas px-1.5 sm:h-12 sm:px-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-rose-tint"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-9 text-center text-sm font-semibold text-ink sm:w-10">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, currentStock), q + 1))}
                aria-label="Increase quantity"
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-rose-tint"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={onAddToCart}
              className="inline-flex h-11 min-w-[140px] flex-1 items-center justify-center gap-2 rounded-full bg-ink px-5 text-xs font-semibold uppercase tracking-[0.14em] text-canvas transition hover:bg-rose-brand disabled:cursor-not-allowed disabled:opacity-40 sm:h-12 sm:px-7"
            >
              <ShoppingBag className="h-4 w-4" />
              {currentStock > 0 ? 'Add to Cart' : 'Out of Stock'}
            </button>

            <button
              type="button"
              onClick={onToggleWishlist}
              aria-label="Save to wishlist"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-rose-brand sm:h-12 sm:w-12"
            >
              <Heart className={`h-5 w-5 ${saved ? 'fill-rose-brand text-rose-brand' : ''}`} />
            </button>
          </div>

          {/* Product Meta: SKU, Category, Tags, Share */}
          <dl className="mt-6 space-y-3 border-t border-line pt-5 text-xs">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <dt className="w-24 shrink-0 font-semibold text-ink-muted sm:w-28">Code / SKU:</dt>
              <dd className="font-mono font-medium text-ink">{sku}</dd>
            </div>
            {product.category && (
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <dt className="w-24 shrink-0 font-semibold text-ink-muted sm:w-28">Category:</dt>
                <dd>
                  <Link
                    to={`/category/${product.category.slug}`}
                    className="font-medium text-rose-brand hover:underline"
                  >
                    {product.category.name}
                  </Link>
                </dd>
              </div>
            )}
            {tags.length > 0 && (
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3">
                <dt className="w-24 shrink-0 pt-0.5 font-semibold text-ink-muted sm:w-28">Tags:</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink-muted"
                    >
                      {tag}
                    </span>
                  ))}
                </dd>
              </div>
            )}
            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center sm:gap-3">
              <dt className="w-24 shrink-0 font-semibold text-ink-muted sm:w-28">Share With:</dt>
              <dd className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Share on Facebook"
                  title="Share on Facebook"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-canvas text-ink transition hover:border-rose-brand hover:bg-rose-tint hover:text-rose-brand"
                >
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.7V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H8v3h2.5v8h3z" />
                  </svg>
                </a>
                <a
                  href={`https://wa.me/?text=${shareText}%20${encodedUrl}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Share on WhatsApp"
                  title="Share on WhatsApp"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-canvas text-ink transition hover:border-rose-brand hover:bg-rose-tint hover:text-rose-brand"
                >
                  <MessageCircle className="h-4 w-4" />
                </a>
                <a
                  href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${shareText}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Share on X"
                  title="Share on X"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-canvas text-ink transition hover:border-rose-brand hover:bg-rose-tint hover:text-rose-brand"
                >
                  <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Share on LinkedIn"
                  title="Share on LinkedIn"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-canvas text-ink transition hover:border-rose-brand hover:bg-rose-tint hover:text-rose-brand"
                >
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002M7 8.48H3V21h4zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91z" />
                  </svg>
                </a>
                <a
                  href={`https://t.me/share/url?url=${encodedUrl}&text=${shareText}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Share on Telegram"
                  title="Share on Telegram"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-canvas text-ink transition hover:border-rose-brand hover:bg-rose-tint hover:text-rose-brand"
                >
                  <Send className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  aria-label="Copy product link"
                  title="Copy Link"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-rose-tint text-rose-deep transition hover:bg-rose-brand hover:text-white"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Middle Section: Great Reviews From Our Customers (Auto-Slide Image Carousel) */}
      {reviewImages.length > 0 && (
        <section
          className="space-y-4 sm:space-y-5"
          onMouseEnter={() => setCarouselPaused(true)}
          onMouseLeave={() => setCarouselPaused(false)}
          onTouchStart={() => setCarouselPaused(true)}
          onTouchEnd={() => setCarouselPaused(false)}
        >
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-rose-brand">
                <Share2 className="h-3.5 w-3.5 shrink-0" />
                Verified Community Love
              </span>
              <h2 className="mt-1 font-serif text-xl font-semibold text-ink sm:text-3xl">
                Great Reviews From Our Customers
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => scrollCarousel('prev')}
                aria-label="Previous customer reviews"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-rose-brand hover:text-rose-brand sm:h-11 sm:w-11"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel('next')}
                aria-label="Next customer reviews"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-rose-brand hover:text-rose-brand sm:h-11 sm:w-11"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div
            ref={carouselRef}
            className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none] sm:gap-4 [&::-webkit-scrollbar]:hidden"
          >
            {reviewImages.map((item, idx) => {
              const hasText = Boolean(item.author || item.caption);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openLightbox(reviewImages, idx)}
                  className="group relative flex w-[72%] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-line bg-white text-left transition hover:border-rose-brand sm:w-[46%] lg:w-[23.5%]"
                >
                  <div
                    className={`w-full overflow-hidden bg-rose-tint/40 ${
                      hasText ? 'aspect-[4/5] shrink-0' : 'flex-1 min-h-[260px]'
                    }`}
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.author || 'Customer review'}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  {hasText && (
                    <div className="w-full border-t border-line bg-white p-3">
                      {item.author && (
                        <p className="truncate text-xs font-bold text-ink">{item.author}</p>
                      )}
                      {item.caption && (
                        <p className="mt-0.5 truncate text-[11px] text-ink-muted">{item.caption}</p>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Bottom 2-Column Split: Tabs (Description/Specs + Reviews) & Related Products */}
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left: Description / Specs / Reviews Tabs */}
        <div className="min-w-0 rounded-2xl border border-line bg-white p-4 sm:rounded-3xl sm:p-7 lg:col-span-7">
          <div className="grid grid-cols-2 gap-2 border-b border-line pb-4 sm:flex">
            <button
              type="button"
              onClick={() => setActiveTab('description')}
              className={`min-h-[44px] rounded-full px-4 text-xs font-bold uppercase tracking-wider transition sm:px-5 ${
                activeTab === 'description'
                  ? 'bg-ink text-canvas'
                  : 'border border-line bg-canvas text-ink-muted hover:text-ink'
              }`}
            >
              Description
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              className={`min-h-[44px] rounded-full px-4 text-xs font-bold uppercase tracking-wider transition sm:px-5 ${
                activeTab === 'reviews'
                  ? 'bg-ink text-canvas'
                  : 'border border-line bg-canvas text-ink-muted hover:text-ink'
              }`}
            >
              Reviews ({product.ratingsCount || 0})
            </button>
          </div>

          {activeTab === 'description' ? (
            <div className="mt-5 space-y-6 sm:mt-6">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-rose-brand">
                  Product Overview
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{product.description}</p>
              </div>

              <div>
                <h3 className="mb-3 text-center text-xs font-bold uppercase tracking-[0.14em] text-ink">
                  Specifications
                </h3>
                <div className="overflow-hidden rounded-2xl border border-line">
                  <dl className="divide-y divide-line text-xs sm:text-sm">
                    {specs.map((spec, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-12 gap-2 px-3.5 py-2.5 odd:bg-canvas/70 sm:gap-4 sm:px-4 sm:py-3"
                      >
                        <dt className="col-span-5 break-words font-semibold text-ink sm:col-span-4">
                          {spec.key}
                        </dt>
                        <dd className="col-span-7 break-words text-ink-muted sm:col-span-8">
                          {spec.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-5 sm:mt-6">
              <ProductReviews
                productId={product._id}
                ratingsAvg={product.ratingsAvg || 0}
                ratingsCount={product.ratingsCount || 0}
              />
            </div>
          )}
        </div>

        {/* Right: Related Products */}
        <div className="min-w-0 rounded-2xl border border-line bg-white p-4 sm:rounded-3xl sm:p-7 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-line pb-4">
            <h2 className="font-serif text-xl font-semibold text-ink">Related Products</h2>
            <Link to="/shop" className="text-xs font-semibold text-rose-brand hover:underline">
              View All
            </Link>
          </div>

          {relatedProducts.length > 0 ? (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-5 sm:gap-3.5">
              {relatedProducts.slice(0, 4).map((item) => (
                <ProductCard key={item._id} product={item} />
              ))}
            </div>
          ) : (
            <p className="mt-6 text-center text-xs text-ink-muted">
              No related products available in this category yet.
            </p>
          )}
        </div>
      </div>

      {/* Sticky Mobile Add to Bag Bar */}
      <StickyMobileAddBar
        displayPrice={displayPrice}
        quantity={quantity}
        currentStock={currentStock}
        saved={saved}
        onToggleWishlist={onToggleWishlist}
        onAddToCart={onAddToCart}
      />

      {/* Full-Display Lightbox Modal via Portal */}
      {lightbox.items.length > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          (() => {
            const currentItem = lightbox.items[lightbox.index] || lightbox.items[0];
            const hasMultiple = lightbox.items.length > 1;
            return (
              <div
                onClick={closeLightbox}
                className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 p-3 backdrop-blur-sm sm:p-6"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="relative flex w-full max-w-3xl flex-col items-center overflow-hidden rounded-2xl border border-white/15 bg-ink p-3 sm:rounded-3xl sm:p-5"
                >
                  {/* Top bar: Counter & Close */}
                  <div className="mb-3 flex w-full items-center justify-between px-1">
                    <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-canvas">
                      {lightbox.index + 1} / {lightbox.items.length}
                    </span>
                    <button
                      type="button"
                      onClick={closeLightbox}
                      aria-label="Close zoom view"
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-canvas transition hover:bg-rose-brand"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Image stage + Prev/Next arrows */}
                  <div className="relative flex w-full items-center justify-center">
                    {hasMultiple && (
                      <button
                        type="button"
                        onClick={() => stepLightbox(-1)}
                        aria-label="Previous image"
                        className="absolute left-1 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink shadow-lg transition hover:bg-rose-brand hover:text-white sm:left-2 sm:h-11 sm:w-11"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                    )}

                    <img
                      src={currentItem?.imageUrl}
                      alt={currentItem?.author || product.title}
                      className="max-h-[68vh] w-auto max-w-full rounded-xl object-contain sm:max-h-[72vh] sm:rounded-2xl"
                    />

                    {hasMultiple && (
                      <button
                        type="button"
                        onClick={() => stepLightbox(1)}
                        aria-label="Next image"
                        className="absolute right-1 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink shadow-lg transition hover:bg-rose-brand hover:text-white sm:right-2 sm:h-11 sm:w-11"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    )}
                  </div>

                  {/* Optional Author / Caption */}
                  {(currentItem?.author || currentItem?.caption) && (
                    <div className="mt-3 w-full rounded-2xl bg-white/10 px-4 py-2.5 text-center">
                      {currentItem.author && (
                        <p className="text-xs font-bold text-canvas">{currentItem.author}</p>
                      )}
                      {currentItem.caption && (
                        <p className="mt-0.5 text-xs text-canvas/80">{currentItem.caption}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })(),
          document.body
        )}
    </div>
  );
}
