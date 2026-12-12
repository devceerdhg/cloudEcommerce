import { Heart, Minus, Plus, ShoppingBag, Star, Zap } from 'lucide-react';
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

export function DefaultProductLayout({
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
    <div className="space-y-14 pb-20 md:pb-4">
      <ProductBreadcrumb product={product} />

      {/* Product Main */}
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Image Gallery */}
        <div className="space-y-3 lg:col-span-6">
          <SwipeableProductImage
            images={images}
            selectedIdx={selectedImageIdx}
            onSelectIdx={setSelectedImageIdx}
            alt={product.title}
            mainImageRef={mainImageRef}
          />

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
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
                  <img
                    loading="lazy"
                    decoding="async"
                    src={img.url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="space-y-5 lg:col-span-6">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-rose-brand">
              <span>{product.brand || 'Maison Rose'}</span>
              {product.category?.name && (
                <>
                  <span className="text-line">/</span>
                  <span className="text-ink-muted">{product.category.name}</span>
                </>
              )}
            </div>

            <h1 className="mt-2 font-serif text-2xl font-semibold leading-tight text-ink sm:text-4xl">
              {product.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-1 font-semibold text-ink">
                <Star className="h-3.5 w-3.5 fill-rose-brand text-rose-brand" />
                <span>{product.ratingsAvg?.toFixed(1) || '0.0'}</span>
                <span className="text-ink-muted">({product.ratingsCount || 0} reviews)</span>
              </div>
              <span className="text-line">•</span>
              <StockBadge stock={currentStock} threshold={lowStockThreshold} />
            </div>
          </div>

          {/* Price Box */}
          <div className="flex flex-wrap items-baseline gap-3 rounded-2xl border border-line bg-rose-tint/45 px-5 py-4">
            <span className="text-2xl font-bold text-ink sm:text-3xl">
              {formatPrice(displayPrice)}
            </span>
            {discountPct > 0 && compareAtPrice && (
              <>
                <span className="text-base text-ink-muted line-through">
                  {formatPrice(compareAtPrice)}
                </span>
                <span className="rounded-full bg-rose-brand px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  Save {discountPct}%
                </span>
              </>
            )}
          </div>

          <ProductDescription description={product.description} />

          <VariantSelector
            variants={product.variants}
            selectedVariant={selectedVariant}
            onSelectVariant={setSelectedVariant}
          />

          {/* Mobile Quantity + Quick Actions */}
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
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-rose-brand px-4 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-rose-deep disabled:opacity-40"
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

          {/* Desktop Quantity, Add to Bag, Buy Now & Wishlist */}
          <div className="hidden items-center gap-3 pt-1 sm:flex">
            <div className="inline-flex h-12 items-center rounded-full border border-line bg-white px-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-rose-tint"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold text-ink">{quantity}</span>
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
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink px-6 text-xs font-semibold uppercase tracking-[0.14em] text-canvas transition hover:bg-rose-brand disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShoppingBag className="h-4 w-4" />
              {currentStock > 0 ? 'Add to Bag' : 'Out of Stock'}
            </button>

            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={onQuickOrder}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-rose-brand bg-rose-brand px-6 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-rose-deep disabled:cursor-not-allowed disabled:opacity-40"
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

          <DeliveryPaymentSummary />

          <ProductShareBar title={product.title} displayPrice={displayPrice} />

          {/* Specifications */}
          {specs.length > 0 && (
            <div className="rounded-2xl border border-line bg-white p-5">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-ink">
                Specifications
              </h3>
              <dl className="divide-y divide-line text-sm">
                {specs.map((spec, idx) => (
                  <div key={idx} className="grid grid-cols-3 gap-4 py-2.5">
                    <dt className="text-ink-muted">{spec.key}</dt>
                    <dd className="col-span-2 font-medium text-ink">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      <ProductReviews
        productId={product._id}
        ratingsAvg={product.ratingsAvg || 0}
        ratingsCount={product.ratingsCount || 0}
      />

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
