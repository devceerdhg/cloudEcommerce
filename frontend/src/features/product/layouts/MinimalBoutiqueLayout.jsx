import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { formatPrice } from '../../../utils/formatPrice';
import { ProductCard } from '../../../components/shop/ProductCard';
import { ProductReviews } from '../../../components/shop/ProductReviews';
import { StickyMobileAddBar } from '../components/StickyMobileAddBar';

function AccordionSection({ title, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-t border-line">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-[48px] w-full items-center justify-between py-3 text-left text-xs font-bold uppercase tracking-[0.14em] text-ink"
      >
        <span>{title}</span>
        <ChevronDown
          className={`h-4 w-4 text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && <div className="pb-4 text-sm text-ink-muted">{children}</div>}
    </div>
  );
}

export function MinimalBoutiqueLayout({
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
  const sku = selectedVariant?.sku || product.sku;

  return (
    <div className="space-y-14 pb-20 md:pb-8">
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

      {/* Main Split */}
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left: Vertical Thumbnails + Main Portrait */}
        <div className="lg:col-span-7">
          <div className="flex flex-col-reverse gap-3 sm:flex-row lg:sticky lg:top-24">
            {images.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto sm:flex-col sm:overflow-visible">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                      selectedImageIdx === idx
                        ? 'border-rose-brand'
                        : 'border-line opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="aspect-[4/5] flex-1 overflow-hidden rounded-3xl border border-line bg-white">
              <img
                ref={mainImageRef}
                src={images[selectedImageIdx]?.url}
                alt={product.title}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Right: Editorial Purchase Column */}
        <div className="space-y-6 lg:col-span-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-rose-brand">
              {product.brand} · {sku}
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight text-ink">
              {product.title}
            </h1>

            <div className="mt-3 flex items-center gap-3 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1 font-semibold text-ink">
                <Star className="h-3.5 w-3.5 fill-rose-brand text-rose-brand" />
                {product.ratingsAvg?.toFixed(1) || '0.0'}
              </span>
              <span>({product.ratingsCount || 0} reviews)</span>
              <span>•</span>
              <span className={currentStock > 0 ? 'font-medium text-ink' : 'font-semibold text-rose-brand'}>
                {currentStock > 0 ? `${currentStock} in stock` : 'Out of Stock'}
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold text-ink">{formatPrice(displayPrice)}</span>
            {discountPct > 0 && (
              <>
                <span className="text-base text-ink-muted line-through">
                  {formatPrice(product.basePrice)}
                </span>
                <span className="rounded-full bg-rose-tint px-2.5 py-0.5 text-[11px] font-semibold text-rose-deep">
                  -{discountPct}%
                </span>
              </>
            )}
          </div>

          {/* Variants */}
          {product.variants?.length > 0 && (
            <div className="space-y-2.5">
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
                          ? 'border-ink bg-ink text-canvas'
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
                      {isSelected && <Check className="h-3.5 w-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Desktop CTA */}
          <div className="hidden items-center gap-3 sm:flex">
            <div className="inline-flex h-12 items-center rounded-full border border-line bg-white px-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-rose-tint"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-9 text-center text-sm font-semibold text-ink">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, currentStock), q + 1))}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-rose-tint"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={onAddToCart}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-rose-brand px-6 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-rose-deep disabled:opacity-40"
            >
              <ShoppingBag className="h-4 w-4" />
              {currentStock > 0 ? 'Add to Bag' : 'Out of Stock'}
            </button>

            <button
              type="button"
              onClick={onToggleWishlist}
              aria-label="Save to wishlist"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-rose-brand"
            >
              <Heart className={`h-5 w-5 ${saved ? 'fill-rose-brand text-rose-brand' : ''}`} />
            </button>
          </div>

          {/* Accordion Details */}
          <div className="rounded-2xl border border-line bg-white px-5">
            <AccordionSection title="Description" defaultOpen>
              <p className="leading-relaxed">{product.description}</p>
            </AccordionSection>

            {product.specifications?.length > 0 && (
              <AccordionSection title="Specifications">
                <dl className="divide-y divide-line">
                  {product.specifications.map((spec, idx) => (
                    <div key={idx} className="grid grid-cols-3 gap-3 py-2">
                      <dt className="font-medium text-ink">{spec.key}</dt>
                      <dd className="col-span-2">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </AccordionSection>
            )}

            <AccordionSection title="Delivery & Returns">
              <div className="space-y-2 text-xs">
                <p className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-rose-brand" />
                  1–2 business days inside Dhaka · 3–5 days nationwide.
                </p>
                <p className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-rose-brand" />
                  7-day easy return &amp; Cash on Delivery available.
                </p>
              </div>
            </AccordionSection>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <ProductReviews
        productId={product._id}
        ratingsAvg={product.ratingsAvg || 0}
        ratingsCount={product.ratingsCount || 0}
      />

      {/* Sticky Mobile Add to Bag Bar */}
      <StickyMobileAddBar
        displayPrice={displayPrice}
        quantity={quantity}
        currentStock={currentStock}
        saved={saved}
        onToggleWishlist={onToggleWishlist}
        onAddToCart={onAddToCart}
      />

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-6 border-t border-line pt-10">
          <h2 className="font-serif text-2xl font-semibold text-ink">You May Also Like</h2>
          <div className="grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
