import { useState } from 'react';
import {
  ChevronDown,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Truck,
  ShieldCheck,
  Ruler,
  Sparkles,
  Check,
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
} from '../components/ProductSharedBlocks';

export function KasaProductLayout({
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
  compareAtPrice,
  discountPct,
  saved,
  mainImageRef,
  onAddToCart,
  onQuickOrder,
  onToggleWishlist,
}) {
  const [openAcc, setOpenAcc] = useState('materials');
  const [region, setRegion] = useState('dhaka'); // 'dhaka' | 'nationwide'

  const sku = selectedVariant?.sku || product.sku || product._id?.slice(-6)?.toUpperCase();
  const catName = product.category?.name || product.categories?.[0]?.name || 'Atelier Collection';
  const rating = Number(product.ratingsAvg || 0);

  const accordions = [
    {
      id: 'materials',
      title: 'Description & Craftsmanship',
      body: <ProductDescription description={product.description || 'Crafted in small batches with honest natural materials and enduring joinery.'} />,
    },
    {
      id: 'dimensions',
      title: 'Specifications & Provenance',
      body: (
        <dl className="divide-y divide-[#E5DDD2] text-[13px]">
          {[
            { k: 'Reference / SKU', v: sku },
            { k: 'Collection', v: catName },
            { k: 'Availability', v: currentStock > 0 ? `Ready to Dispatch (${currentStock} units)` : 'Currently Reserved' },
            { k: 'Finish & Joinery', v: 'Hand-inspected Atelier Finish' },
            { k: 'Structural Guarantee', v: '5-Year Residential Warranty' },
            ...(product.specifications || []).map((s) => ({ k: s.key, v: s.value })),
          ].map((row, idx) => (
            <div key={`${row.k}-${idx}`} className="flex justify-between gap-4 py-2.5">
              <dt className="font-medium text-[#766A5E]">{row.k}</dt>
              <dd className="text-right font-semibold text-[#2A241E]">{row.v}</dd>
            </div>
          ))}
        </dl>
      ),
    },
    {
      id: 'delivery',
      title: 'Delivery & White-Glove Care',
      body: (
        <div className="space-y-2.5 text-[13px] leading-relaxed text-[#6E6256]">
          <p>Inside Dhaka Metro: Complimentary white-glove delivery and placement on orders over ৳5,000 (2–3 business days).</p>
          <p>Nationwide (64 Districts): Crated, insured courier dispatch within 4–7 business days with careful unboxing guidance.</p>
          <p>7-Day Inspection Window: Notify our care desk within 7 days of delivery for any transit blemish or exchange request.</p>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-16 pb-24 text-[#2A241E] md:pb-12">
      <div className="border-b border-[#E5DDD2] pb-4">
        <ProductBreadcrumb product={product} />
      </div>

      {/* Editorial Gallery-First Split Stage */}
      <section className="grid gap-10 lg:grid-cols-12 lg:items-start">
        {/* Left 7 Cols: Architectural Tall Gallery Stack */}
        <div className="space-y-4 lg:col-span-7">
          <div className="relative overflow-hidden rounded-[6px] border border-[#E5DDD2] bg-[#EFE9DF]">
            {discountPct > 0 && (
              <span className="absolute left-4 top-4 z-10 rounded-[2px] bg-[#B85D3B] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FFFDF9]">
                -{discountPct}% Edition
              </span>
            )}
            <SwipeableProductImage
              mainImageRef={mainImageRef}
              images={images}
              selectedIdx={selectedImageIdx}
              onSelectIdx={setSelectedImageIdx}
              alt={product.title}
              className="aspect-[4/5] w-full bg-[#EFE9DF]"
              imgClassName="h-full w-full object-cover"
            />
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
              {images.map((img, i) => (
                <button
                  key={img._id || img.url || i}
                  type="button"
                  onClick={() => setSelectedImageIdx(i)}
                  className={`aspect-square overflow-hidden rounded-[4px] border transition ${
                    selectedImageIdx === i
                      ? 'border-[#B85D3B] ring-1 ring-[#B85D3B]'
                      : 'border-[#E5DDD2] opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right 5 Cols: Sticky Studio Specification Column */}
        <div className="lg:sticky lg:top-28 lg:col-span-5">
          <div className="space-y-6 rounded-[6px] border border-[#E5DDD2] bg-[#FFFDF9] p-6 sm:p-8">
            <div className="space-y-2 border-b border-[#E5DDD2] pb-5">
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B85D3B]">
                <span>{catName}</span>
                <span className="text-[#8A7D6F]">Ref. {sku}</span>
              </div>
              <h1 className="kasa-serif text-3xl font-medium leading-tight text-[#2A241E] sm:text-4xl">
                {product.title}
              </h1>
              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                {rating > 0 && (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#C49B63]">
                    <Star className="h-3.5 w-3.5 fill-[#C49B63]" /> {rating.toFixed(1)}
                  </span>
                )}
                <span className={`inline-flex items-center gap-1 font-semibold ${currentStock > 0 ? 'text-[#5F6F5E]' : 'text-[#B85D3B]'}`}>
                  <Check className="h-3.5 w-3.5" />
                  {currentStock > 0 ? `In Stock (${currentStock} ready)` : 'Currently Out of Stock'}
                </span>
              </div>
            </div>

            {/* Pricing */}
            <div className="flex items-baseline gap-3">
              <span className="kasa-serif text-4xl font-semibold tracking-tight text-[#2A241E]">
                {formatPrice(displayPrice)}
              </span>
              {compareAtPrice && compareAtPrice > displayPrice && (
                <span className="text-lg text-[#9D9082] line-through">
                  {formatPrice(compareAtPrice)}
                </span>
              )}
            </div>

            {product.variants?.length > 0 && (
              <div className="border-t border-[#E5DDD2] pt-5">
                <VariantSelector
                  variants={product.variants}
                  selectedVariant={selectedVariant}
                  onSelectVariant={setSelectedVariant}
                />
              </div>
            )}

            {/* Quantity + Primary Actions */}
            <div className="space-y-3">
              <div className="flex items-stretch gap-3">
                <div className="inline-flex items-center rounded-[4px] border border-[#D8CEC0] bg-[#F7F3ED]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="inline-flex h-12 w-10 items-center justify-center text-[#2A241E] hover:text-[#B85D3B]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-semibold text-[#2A241E]">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, currentStock), q + 1))}
                    aria-label="Increase quantity"
                    className="inline-flex h-12 w-10 items-center justify-center text-[#2A241E] hover:text-[#B85D3B]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={currentStock <= 0}
                  onClick={onAddToCart}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-[4px] bg-[#231F1B] px-6 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F7F3ED] transition hover:bg-[#B85D3B] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShoppingBag className="h-4 w-4" strokeWidth={1.6} />
                  {currentStock > 0 ? 'Add to Selection' : 'Out of Stock'}
                </button>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={currentStock <= 0}
                  onClick={onQuickOrder}
                  className="flex-1 rounded-[4px] border border-[#B85D3B] bg-[#B85D3B]/6 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B85D3B] transition hover:bg-[#B85D3B] hover:text-[#FFFDF9] disabled:opacity-40"
                >
                  Order Directly
                </button>
                <button
                  type="button"
                  onClick={onToggleWishlist}
                  aria-label="Save to room board"
                  className={`inline-flex h-11 w-12 items-center justify-center rounded-[4px] border transition ${
                    saved
                      ? 'border-[#B85D3B] bg-[#B85D3B] text-[#FFFDF9]'
                      : 'border-[#D8CEC0] text-[#2A241E] hover:border-[#B85D3B] hover:text-[#B85D3B]'
                  }`}
                >
                  <Heart className="h-4 w-4" strokeWidth={1.6} fill={saved ? 'currentColor' : 'none'} />
                </button>
              </div>
            </div>

            {/* Interactive White-Glove Delivery Estimator */}
            <div className="space-y-2.5 rounded-[4px] border border-[#E5DDD2] bg-[#F7F3ED] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#2A241E] sm:tracking-[0.2em]">
                <span className="inline-flex shrink-0 items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-[#B85D3B]" /> Delivery Estimator
                </span>
                <div className="flex shrink-0 gap-1">
                  {[
                    { id: 'dhaka', lbl: 'Dhaka' },
                    { id: 'nationwide', lbl: '64 Districts' },
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRegion(r.id)}
                      className={`rounded-[2px] px-2.5 py-0.5 text-[10px] font-semibold transition ${
                        region === r.id ? 'bg-[#231F1B] text-[#F7F3ED]' : 'bg-white text-[#766A5E]'
                      }`}
                    >
                      {r.lbl}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[12px] leading-relaxed text-[#6E6256]">
                {region === 'dhaka'
                  ? 'Estimated 2–3 days · Complimentary white-glove placement & assembly over ৳5,000.'
                  : 'Estimated 4–7 days · Crated insured courier delivery directly to your doorstep.'}
              </p>
            </div>

            {/* Editorial Accordion Spec Drawers */}
            <div className="divide-y divide-[#E5DDD2] border-y border-[#E5DDD2]">
              {accordions.map((acc) => {
                const isOpen = openAcc === acc.id;
                return (
                  <div key={acc.id}>
                    <button
                      type="button"
                      onClick={() => setOpenAcc(isOpen ? '' : acc.id)}
                      className="flex w-full items-center justify-between py-3.5 text-left text-[12px] font-semibold uppercase tracking-[0.18em] text-[#2A241E]"
                    >
                      <span>{acc.title}</span>
                      <ChevronDown className={`h-4 w-4 text-[#B85D3B] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && <div className="pb-4">{acc.body}</div>}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11.5px] text-[#766A5E]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#5F6F5E]" /> 5-Yr Warranty
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Ruler className="h-3.5 w-3.5 text-[#C49B63]" /> Care Card Included
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#B85D3B]" /> Small-Batch Finish
              </span>
            </div>

            <ProductShareBar title={product.title} displayPrice={displayPrice} />
          </div>
        </div>
      </section>

      {/* Reviews */}
      <div className="rounded-[6px] border border-[#E5DDD2] bg-[#FFFDF9] p-6 sm:p-10">
        <ProductReviews
          productId={product._id}
          ratingsAvg={product.ratingsAvg || 0}
          ratingsCount={product.ratingsCount || 0}
        />
      </div>

      <RelatedProductsSection products={relatedProducts} />
      <RecentlyViewedSection currentProductId={product._id} />

      <StickyMobileAddBar
        displayPrice={displayPrice}
        quantity={quantity}
        currentStock={currentStock}
        onAddToCart={onAddToCart}
        onQuickOrder={onQuickOrder}
      />
    </div>
  );
}
