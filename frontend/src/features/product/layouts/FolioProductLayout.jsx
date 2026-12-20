import { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Gift,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Truck,
  ShieldCheck,
  X,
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

export function FolioProductLayout({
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
  const [excerptOpen, setExcerptOpen] = useState(false);

  const sku = selectedVariant?.sku || product.sku || product._id?.slice(-6)?.toUpperCase();
  const catName = product.category?.name || product.categories?.[0]?.name || 'General Stack';
  const rating = Number(product.ratingsAvg || 0);

  return (
    <div className="space-y-14 pb-24 text-[#1C2321] md:pb-12">
      <div className="border-b border-[#DFD9CC] pb-3.5">
        <ProductBreadcrumb product={product} />
      </div>

      {/* Bookshop Desk Exhibition Split */}
      <section className="grid gap-10 lg:grid-cols-12 lg:items-start">
        {/* Left 5 Cols: Double-Framed 3D Book Exhibition */}
        <div className="space-y-4 lg:col-span-5">
          <div className="folio-plate-frame rounded-[3px] bg-[#F6F1E5] p-6 sm:p-8">
            <div className="folio-book-stage relative mx-auto max-w-[340px]">
              {discountPct > 0 && (
                <span className="folio-ribbon absolute left-4 top-0 z-20 px-2.5 pb-3.5 pt-1.5 text-[10px] font-bold tracking-wider shadow-sm">
                  -{discountPct}%
                </span>
              )}
              <div className="folio-book-3d overflow-hidden rounded-[2px] border border-[#DFD9CC] bg-white">
                <SwipeableProductImage
                  mainImageRef={mainImageRef}
                  images={images}
                  selectedIdx={selectedImageIdx}
                  onSelectIdx={setSelectedImageIdx}
                  alt={product.title}
                  className="aspect-[3/4] w-full bg-white"
                  imgClassName="h-full w-full object-cover"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setExcerptOpen(true)}
              className="mx-auto mt-6 flex items-center gap-2 rounded-[2px] border border-[#1E3F35]/40 bg-white px-5 py-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#1E3F35] transition hover:border-[#1E3F35] hover:bg-[#1E3F35] hover:text-[#FBF9F4]"
            >
              <BookOpen className="h-3.5 w-3.5" /> Look Inside / Read Excerpt
            </button>
          </div>

          {images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1 folio-no-scrollbar">
              {images.map((img, i) => (
                <button
                  key={img._id || img.url || i}
                  type="button"
                  onClick={() => setSelectedImageIdx(i)}
                  className={`h-20 w-16 shrink-0 overflow-hidden rounded-[2px] border-2 bg-white transition ${
                    selectedImageIdx === i ? 'border-[#1E3F35]' : 'border-[#DFD9CC] opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right 7 Cols: Library Catalog Card Details */}
        <div className="space-y-6 rounded-[3px] border border-[#DFD9CC] bg-white p-6 shadow-[0_14px_34px_-26px_rgba(20,43,36,0.28)] sm:p-9 lg:col-span-7">
          <div className="space-y-2 border-b border-dashed border-[#DFD9CC] pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-bold uppercase tracking-[0.24em]">
              <span className="text-[#9B2C2C]">{catName}</span>
              <span className="rounded-[2px] bg-[#F6F1E5] px-2.5 py-0.5 text-[#1E3F35]">
                ISBN / REF: {sku}
              </span>
            </div>
            <h1 className="folio-serif text-3xl font-bold leading-tight text-[#1E3F35] sm:text-4xl">
              {product.title}
            </h1>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
              <span className="inline-flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-3.5 w-3.5 ${
                      rating > 0 && n <= Math.round(rating)
                        ? 'fill-[#B8863B] text-[#B8863B]'
                        : 'fill-[#E6DFD0] text-[#E6DFD0]'
                    }`}
                  />
                ))}
                <strong className="ml-1 text-[#1E3F35]">
                  {rating > 0 ? rating.toFixed(1) : 'New Edition'}
                </strong>
              </span>
              <span className={`inline-flex items-center gap-1 font-bold ${currentStock > 0 ? 'text-[#1E3F35]' : 'text-[#9B2C2C]'}`}>
                <Check className="h-3.5 w-3.5" />
                {currentStock > 0 ? `On the Shelf (${currentStock})` : 'Currently Out of Print'}
              </span>
            </div>
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-3">
            <span className="folio-serif text-4xl font-bold text-[#1E3F35]">
              {formatPrice(displayPrice)}
            </span>
            {compareAtPrice && compareAtPrice > displayPrice && (
              <span className="text-lg text-[#8E918D] line-through">{formatPrice(compareAtPrice)}</span>
            )}
          </div>

          {product.variants?.length > 0 && (
            <div className="border-t border-[#EAE4D6] pt-4">
              <VariantSelector
                variants={product.variants}
                selectedVariant={selectedVariant}
                onSelectVariant={setSelectedVariant}
              />
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-stretch gap-3">
            <div className="inline-flex items-center rounded-[2px] border border-[#D4CCC0] bg-[#FBF9F4]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="inline-flex h-12 w-10 items-center justify-center text-[#1E3F35] hover:bg-[#EFE8D8]"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-9 text-center text-sm font-bold text-[#1E3F35]">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, currentStock), q + 1))}
                className="inline-flex h-12 w-10 items-center justify-center text-[#1E3F35] hover:bg-[#EFE8D8]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={onAddToCart}
              className="inline-flex h-12 min-w-[180px] flex-1 items-center justify-center gap-2 rounded-[2px] bg-[#1E3F35] px-6 text-[11.5px] font-bold uppercase tracking-[0.2em] text-[#FBF9F4] transition hover:bg-[#9B2C2C] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingBag className="h-4 w-4" />
              {currentStock > 0 ? 'Add to Stack' : 'Out of Stock'}
            </button>

            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={onQuickOrder}
              className="inline-flex h-12 items-center justify-center rounded-[2px] border border-[#9B2C2C] px-6 text-[11.5px] font-bold uppercase tracking-[0.18em] text-[#9B2C2C] transition hover:bg-[#9B2C2C] hover:text-white disabled:opacity-40"
            >
              Buy Now
            </button>

            <button
              type="button"
              onClick={onToggleWishlist}
              aria-label="Save to reading list"
              className={`inline-flex h-12 w-12 items-center justify-center rounded-[2px] border transition ${
                saved ? 'border-[#9B2C2C] bg-[#9B2C2C] text-white' : 'border-[#D4CCC0] text-[#1E3F35] hover:border-[#9B2C2C]'
              }`}
            >
              <Bookmark className="h-4 w-4" fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Bookshop Gift Note Strip */}
          <div className="grid gap-3 rounded-[2px] border border-[#B8863B]/45 bg-[#F6F1E5] p-4 text-[12.5px] text-[#4E544E] sm:grid-cols-3">
            <p className="flex items-start gap-2"><Gift className="mt-0.5 h-4 w-4 shrink-0 text-[#9B2C2C]" /> Free kraft gift wrap &amp; brass bookmark</p>
            <p className="flex items-start gap-2"><Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3F35]" /> Free delivery over ৳1,500</p>
            <p className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#B8863B]" /> Rigid corner-guard protection</p>
          </div>

          {/* Library Ledger Details */}
          <div className="space-y-2 border-t border-[#EAE4D6] pt-5">
            <h3 className="text-[10.5px] font-bold uppercase tracking-[0.24em] text-[#B8863B]">
              Library Catalog Card
            </h3>
            <dl className="divide-y divide-dashed divide-[#DFD9CC] text-[13px]">
              {[
                { k: 'Catalog Ref / SKU', v: sku },
                { k: 'Shelf / Category', v: catName },
                { k: 'Condition', v: 'Brand New · Publisher / Studio Direct' },
                { k: 'Packaging', v: 'Protective Sleeve + Corner Guards' },
                ...(product.specifications || []).map((s) => ({ k: s.key, v: s.value })),
              ].map((row, idx) => (
                <div key={`${row.k}-${idx}`} className="flex justify-between gap-4 py-2">
                  <dt className="font-medium text-[#666B66]">{row.k}</dt>
                  <dd className="text-right font-semibold text-[#1C2321]">{row.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <ProductShareBar title={product.title} displayPrice={displayPrice} />
        </div>
      </section>

      {/* Printed Synopsis & Reader Reviews */}
      <section className="folio-ruled-bg rounded-[3px] border border-[#DFD9CC] p-6 sm:p-10">
        <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#9B2C2C]">Publisher&apos;s Note</p>
        <h2 className="folio-serif mt-1 mb-5 text-2xl font-bold text-[#1E3F35]">About This Edition</h2>
        <div className="folio-chapter-dropcap max-w-3xl text-[14.5px] leading-relaxed text-[#3E443F]">
          <ProductDescription description={product.description || 'A thoughtfully selected edition prepared for our permanent shelves.'} />
        </div>
      </section>

      <div className="rounded-[3px] border border-[#DFD9CC] bg-white p-6 sm:p-10">
        <ProductReviews
          productId={product._id}
          ratingsAvg={product.ratingsAvg || 0}
          ratingsCount={product.ratingsCount || 0}
        />
      </div>

      <RelatedProductsSection products={relatedProducts} />
      <RecentlyViewedSection currentProductId={product._id} />

      {/* Interactive "Look Inside" Chapter Preview Modal */}
      {excerptOpen && (
        <div className="fixed inset-0 z-[9992] flex items-center justify-center bg-[#142B24]/70 p-4 backdrop-blur-xs">
          <div className="folio-modal-in relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-[3px] border-2 border-[#B8863B] bg-[#FBF9F4] p-7 shadow-2xl sm:p-12">
            <button
              type="button"
              onClick={() => setExcerptOpen(false)}
              aria-label="Close excerpt"
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#DFD9CC] bg-white text-[#1E3F35] hover:bg-[#9B2C2C] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="mb-6 border-b border-[#DFD9CC] pb-4 text-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#B8863B]">
                Chapter I &middot; Look Inside Preview
              </p>
              <h3 className="folio-serif mt-2 text-3xl font-bold text-[#1E3F35]">{product.title}</h3>
            </div>
            <div className="folio-chapter-dropcap mx-auto max-w-prose space-y-4 text-[15px] leading-[1.9] text-[#2B312E]">
              <ProductDescription
                description={
                  product.description ||
                  'Every great volume begins with a quiet opening page. Inspect full details, binding specifications, and reader reviews directly on this catalog card.'
                }
              />
            </div>
            <div className="mt-8 border-t border-[#DFD9CC] pt-4 text-center text-[11px] italic text-[#7E827D]">
              &mdash; Excerpt end &middot; Folio &amp; Quill Reading Room &mdash;
            </div>
          </div>
        </div>
      )}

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
