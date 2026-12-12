import { useState } from 'react';
import {
  ChevronDown,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Zap,
} from 'lucide-react';
import { formatPrice } from '../../../utils/formatPrice';
import { ProductReviews } from '../../../components/shop/ProductReviews';
import { StickyMobileAddBar } from '../components/StickyMobileAddBar';
import { SwipeableProductImage } from '../components/SwipeableProductImage';
import { VariantSelector } from '../components/VariantSelector';
import {
  DeliveryPaymentSummary,
  ProductBreadcrumb,
  ProductDescription,
  ProductShareBar,
  RecentlyViewedSection,
  RelatedProductsSection,
  StockBadge,
} from '../components/ProductSharedBlocks';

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
  lowStockThreshold,
  displayPrice,
  compareAtPrice,
  discountPct,
  saved,
  mainImageRef,
  onAddToCart,
  onQuickOrder,
  onToggleWishlist,
}) {
  const sku = selectedVariant?.sku || product.sku;
  const specs = [
    ...(product.specifications || []),
    ...(sku ? [{ key: 'Product Code', value: sku }] : []),
  ];

  return (
    <div className="space-y-14 pb-20 md:pb-8">
      <ProductBreadcrumb product={product} />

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
                    <img loading="lazy" decoding="async" src={img.url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <SwipeableProductImage
              images={images}
              selectedIdx={selectedImageIdx}
              onSelectIdx={setSelectedImageIdx}
              alt={product.title}
              mainImageRef={mainImageRef}
              className="aspect-[4/5] flex-1 rounded-3xl border border-line bg-white"
            />
          </div>
        </div>

        {/* Right: Editorial Purchase Column */}
        <div className="space-y-6 lg:col-span-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-rose-brand">
              {product.brand || 'Maison Rose'}
              {product.category?.name ? ` · ${product.category.name}` : ''}
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight text-ink">
              {product.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1 font-semibold text-ink">
                <Star className="h-3.5 w-3.5 fill-rose-brand text-rose-brand" />
                {product.ratingsAvg?.toFixed(1) || '0.0'}
              </span>
              <span>({product.ratingsCount || 0} reviews)</span>
              <span>•</span>
              <StockBadge stock={currentStock} threshold={lowStockThreshold} />
            </div>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold text-ink">{formatPrice(displayPrice)}</span>
            {discountPct > 0 && compareAtPrice && (
              <>
                <span className="text-base text-ink-muted line-through">
                  {formatPrice(compareAtPrice)}
                </span>
                <span className="rounded-full bg-rose-tint px-2.5 py-0.5 text-[11px] font-semibold text-rose-deep">
                  -{discountPct}%
                </span>
              </>
            )}
          </div>

          {/* Variants */}
          <VariantSelector
            variants={product.variants}
            selectedVariant={selectedVariant}
            onSelectVariant={setSelectedVariant}
          />

          {/* Mobile Quick Actions */}
          <div className="flex items-center gap-2.5 sm:hidden">
            <div className="inline-flex h-11 items-center rounded-full border border-line bg-white px-1.5">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink hover:bg-rose-tint"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-sm font-semibold text-ink">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, currentStock), q + 1))}
                aria-label="Increase quantity"
                className="flex h-8 w-8 items-center justify-center rounded-full text-ink hover:bg-rose-tint"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={onQuickOrder}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold uppercase tracking-[0.12em] text-canvas transition hover:bg-rose-brand disabled:opacity-40"
            >
              <Zap className="h-4 w-4" />
              Buy Now
            </button>
            <button
              type="button"
              onClick={onToggleWishlist}
              aria-label="Save to wishlist"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-rose-brand"
            >
              <Heart className={`h-5 w-5 ${saved ? 'fill-rose-brand text-rose-brand' : ''}`} />
            </button>
          </div>

          {/* Desktop CTA */}
          <div className="hidden items-center gap-2.5 sm:flex">
            <div className="inline-flex h-12 items-center rounded-full border border-line bg-white px-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-rose-tint"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-9 text-center text-sm font-semibold text-ink">{quantity}</span>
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
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink px-4 text-xs font-semibold uppercase tracking-[0.12em] text-canvas transition hover:bg-rose-brand disabled:opacity-40"
            >
              <ShoppingBag className="h-4 w-4" />
              {currentStock > 0 ? 'Add to Bag' : 'Out of Stock'}
            </button>

            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={onQuickOrder}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-rose-brand px-4 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-rose-deep disabled:opacity-40"
            >
              <Zap className="h-4 w-4" />
              Buy Now
            </button>

            <button
              type="button"
              onClick={onToggleWishlist}
              aria-label="Save to wishlist"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-rose-brand"
            >
              <Heart className={`h-5 w-5 ${saved ? 'fill-rose-brand text-rose-brand' : ''}`} />
            </button>
          </div>

          <ProductShareBar title={product.title} displayPrice={displayPrice} compact />

          {/* Accordion Details */}
          <div className="rounded-2xl border border-line bg-white px-5">
            <AccordionSection title="Description" defaultOpen>
              <ProductDescription description={product.description} />
            </AccordionSection>

            {specs.length > 0 && (
              <AccordionSection title="Specifications">
                <dl className="divide-y divide-line">
                  {specs.map((spec, idx) => (
                    <div key={idx} className="grid grid-cols-3 gap-3 py-2">
                      <dt className="font-medium text-ink">{spec.key}</dt>
                      <dd className="col-span-2">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </AccordionSection>
            )}

            <AccordionSection title="Delivery & Returns">
              <DeliveryPaymentSummary compact />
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
        onAddToCart={onAddToCart}
        onQuickOrder={onQuickOrder}
      />

      <RelatedProductsSection products={relatedProducts} />

      <RecentlyViewedSection currentProductId={product._id} />
    </div>
  );
}
