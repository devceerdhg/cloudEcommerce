import { useState } from 'react';
import {
  Heart,
  Minus,
  Plus,
  ShoppingCart,
  Star,
  Zap,
  Truck,
  ShieldCheck,
  RotateCcw,
  Store,
  CheckCircle2,
  MapPin,
  Flame,
} from 'lucide-react';
import { formatPrice } from '../../../utils/formatPrice';
import { ProductReviews } from '../../../components/shop/ProductReviews';
import { StickyMobileAddBar } from '../components/StickyMobileAddBar';
import { SwipeableProductImage } from '../components/SwipeableProductImage';
import { VariantSelector } from '../components/VariantSelector';
import {
  ProductBreadcrumb,
  ProductDescription,
  ProductShareBar,
  RecentlyViewedSection,
  RelatedProductsSection,
  StockBadge,
} from '../components/ProductSharedBlocks';

// Daraz / Shopee / Amazon-inspired 3-Column High-Conversion Marketplace Layout
export function MegaBazaarProductLayout({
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
  const [activeTab, setActiveTab] = useState('desc');
  const sku = selectedVariant?.sku || product.sku;
  const specs = [
    ...(product.specifications || []),
    ...(sku ? [{ key: 'SKU / Code', value: sku }] : []),
  ];

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      <ProductBreadcrumb product={product} />

      {/* 3-Column Classic Mega-Marketplace Stage */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Column 1: Gallery (4 cols) */}
        <div className="rounded-lg border border-slate-200 bg-white p-3 lg:col-span-4">
          <SwipeableProductImage
            images={images}
            selectedIdx={selectedImageIdx}
            onSelectIdx={setSelectedImageIdx}
            alt={product.title}
            mainImageRef={mainImageRef}
          />
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded border-2 transition ${
                    selectedImageIdx === idx
                      ? 'border-[#EE4D2D]'
                      : 'border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img loading="lazy" decoding="async" src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
          <div className="mt-3 border-t border-slate-100 pt-3">
            <ProductShareBar title={product.title} displayPrice={displayPrice} />
          </div>
        </div>

        {/* Column 2: Core Product Info (5 cols) */}
        <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-5">
          {/* Flash Deal Strip */}
          {discountPct > 0 && (
            <div className="flex items-center justify-between rounded-md bg-gradient-to-r from-[#EE4D2D] to-[#F97316] px-3.5 py-2 text-white">
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider">
                <Flame className="h-4 w-4 fill-yellow-300 text-yellow-300" /> Flash Deal Price
              </span>
              <span className="rounded bg-[#FDE047] px-2 py-0.5 text-[10px] font-black text-slate-900">
                SAVE {discountPct}%
              </span>
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="rounded bg-[#FFF1EE] px-2 py-0.5 text-[#EE4D2D]">
                {product.brand || 'Official Mall'}
              </span>
              {product.category?.name && (
                <span className="text-slate-500">{product.category.name}</span>
              )}
            </div>
            <h1 className="mt-2 text-xl font-extrabold leading-snug text-slate-900 sm:text-2xl">
              {product.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 border-b border-slate-100 pb-3 text-xs">
              <div className="flex items-center gap-1 font-bold text-slate-900">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span>{product.ratingsAvg?.toFixed(1) || '4.9'}</span>
                <span className="text-slate-500 underline">({product.ratingsCount || 0} Ratings)</span>
              </div>
              <span className="text-slate-300">|</span>
              <StockBadge stock={currentStock} threshold={lowStockThreshold} />
            </div>
          </div>

          {/* Price Block */}
          <div className="rounded-md bg-[#FAFAFA] p-3.5">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span className="text-3xl font-black text-[#EE4D2D]">
                {formatPrice(displayPrice)}
              </span>
              {discountPct > 0 && compareAtPrice && (
                <>
                  <span className="text-sm text-slate-400 line-through">
                    {formatPrice(compareAtPrice)}
                  </span>
                  <span className="rounded bg-[#FFF1EE] px-2 py-0.5 text-xs font-black text-[#EE4D2D]">
                    -{discountPct}% OFF
                  </span>
                </>
              )}
            </div>
            <p className="mt-1 text-[11px] font-medium text-emerald-700">
              Use voucher <strong className="font-mono">MEGA10</strong> for extra instant discount
            </p>
          </div>

          <VariantSelector
            variants={product.variants}
            selectedVariant={selectedVariant}
            onSelectVariant={setSelectedVariant}
          />

          {/* Compact Inline Key Specs Preview */}
          {specs.length > 0 && (
            <div className="rounded-md border border-slate-100 bg-slate-50 p-3">
              <p className="mb-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500">
                Quick Highlights
              </p>
              <ul className="space-y-1 text-xs text-slate-700">
                {specs.slice(0, 4).map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#EE4D2D]" />
                    <span>
                      <strong className="text-slate-900">{s.key}:</strong> {s.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Column 3: Sticky Buy Box + Delivery + Seller Card (3 cols) */}
        <aside className="space-y-3 lg:col-span-3">
          <div className="space-y-3.5 rounded-lg border border-slate-200 bg-white p-4 shadow-xs lg:sticky lg:top-28">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="text-xs font-black uppercase tracking-wider text-slate-700">
                Purchase Box
              </span>
              <button
                type="button"
                onClick={onToggleWishlist}
                aria-label="Save to wishlist"
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-[#EE4D2D]"
              >
                <Heart className={`h-4 w-4 ${saved ? 'fill-[#EE4D2D] text-[#EE4D2D]' : ''}`} />
                {saved ? 'Saved' : 'Save'}
              </button>
            </div>

            {/* Quantity */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">Quantity</span>
              <div className="inline-flex items-center rounded border border-slate-300 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-8 w-8 items-center justify-center hover:bg-slate-200"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-9 text-center text-xs font-black">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, currentStock), q + 1))}
                  className="flex h-8 w-8 items-center justify-center hover:bg-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Stacked Marketplace Action Buttons */}
            <div className="space-y-2">
              <button
                type="button"
                disabled={currentStock <= 0}
                onClick={onQuickOrder}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#F59E0B] text-xs font-black uppercase tracking-wider text-slate-900 transition hover:bg-[#D97706] disabled:opacity-40"
              >
                <Zap className="h-4 w-4" /> Buy Now
              </button>
              <button
                type="button"
                disabled={currentStock <= 0}
                onClick={onAddToCart}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#EE4D2D] text-xs font-black uppercase tracking-wider text-white transition hover:bg-[#C83B1F] disabled:opacity-40"
              >
                <ShoppingCart className="h-4 w-4" />
                {currentStock > 0 ? 'Add to Cart' : 'Out of Stock'}
              </button>
            </div>

            {/* Delivery Options */}
            <div className="space-y-2.5 border-t border-slate-100 pt-3 text-xs">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Delivery &amp; Returns
              </p>
              <div className="flex items-start gap-2.5 text-slate-700">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#EE4D2D]" />
                <span>Nationwide COD delivery across all 64 districts</span>
              </div>
              <div className="flex items-start gap-2.5 text-slate-700">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>Free flash delivery on orders over <strong>৳1,200</strong></span>
              </div>
              <div className="flex items-start gap-2.5 text-slate-700">
                <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <span>7-Day easy return &amp; exchange policy</span>
              </div>
              <div className="flex items-start gap-2.5 text-slate-700">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#EE4D2D]" />
                <span>100% buyer protection guaranteed</span>
              </div>
            </div>

            {/* Seller Info Box */}
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded bg-[#EE4D2D] text-white">
                  <Store className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-black text-slate-900">MegaBazaar Official</p>
                  <p className="text-[10px] font-semibold text-emerald-700">Verified Mall Seller</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 divide-x divide-slate-200 text-center text-[10px]">
                <div>
                  <p className="font-black text-slate-900">98%</p>
                  <p className="text-slate-500">Positive</p>
                </div>
                <div>
                  <p className="font-black text-slate-900">99%</p>
                  <p className="text-slate-500">On-Time</p>
                </div>
                <div>
                  <p className="font-black text-slate-900">Fast</p>
                  <p className="text-slate-500">Response</p>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Tabbed Description / Specs / Reviews Bar */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="no-scrollbar flex overflow-x-auto border-b border-slate-200 bg-slate-50 text-xs font-black uppercase tracking-wider">
          {[
            { id: 'desc', label: 'Product Details' },
            { id: 'specs', label: `Specifications (${specs.length})` },
            { id: 'reviews', label: `Reviews (${product.ratingsCount || 0})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`shrink-0 whitespace-nowrap border-b-2 px-4 py-3.5 transition sm:px-5 ${
                activeTab === t.id
                  ? 'border-[#EE4D2D] bg-white text-[#EE4D2D]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="p-5 sm:p-6">
          {activeTab === 'desc' && <ProductDescription description={product.description} />}
          {activeTab === 'specs' && (
            specs.length > 0 ? (
              <dl className="divide-y divide-slate-100 text-sm">
                {specs.map((spec, idx) => (
                  <div key={idx} className="grid grid-cols-3 gap-4 py-2.5">
                    <dt className="font-semibold text-slate-500">{spec.key}</dt>
                    <dd className="col-span-2 font-medium text-slate-900">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-xs text-slate-500">No extra specifications listed.</p>
            )
          )}
          {activeTab === 'reviews' && (
            <ProductReviews
              productId={product._id}
              ratingsAvg={product.ratingsAvg || 0}
              ratingsCount={product.ratingsCount || 0}
            />
          )}
        </div>
      </div>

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
