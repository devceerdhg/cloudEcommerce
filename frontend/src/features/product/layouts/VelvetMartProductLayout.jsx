import { useState } from 'react';
import {
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Zap,
  Crown,
  ChevronDown,
  Truck,
  ShieldCheck,
  RotateCcw,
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

// Nordstrom / Target / Prime-inspired 2x2 Mosaic Gallery + Sticky Accordion Panel
export function VelvetMartProductLayout({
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
  const [openAccordion, setOpenAccordion] = useState('details');
  const sku = selectedVariant?.sku || product.sku;
  const specs = [
    ...(product.specifications || []),
    ...(sku ? [{ key: 'Product Code', value: sku }] : []),
  ];

  const mosaicImages = images.slice(0, 4);

  return (
    <div className="space-y-12 pb-20 md:pb-8">
      <ProductBreadcrumb product={product} />

      <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left: Editorial 2x2 Mosaic Gallery (Desktop) / Swipeable (Mobile) */}
        <div className="lg:col-span-7">
          {/* Mobile Swipeable */}
          <div className="lg:hidden">
            <SwipeableProductImage
              images={images}
              selectedIdx={selectedImageIdx}
              onSelectIdx={setSelectedImageIdx}
              alt={product.title}
              mainImageRef={mainImageRef}
            />
          </div>

          {/* Desktop 2x2 Simultaneous Image Grid */}
          <div className="hidden gap-4 lg:grid lg:grid-cols-2">
            {mosaicImages.map((img, idx) => (
              <button
                key={idx}
                type="button"
                ref={idx === 0 ? mainImageRef : undefined}
                onClick={() => setSelectedImageIdx(idx)}
                className={`group overflow-hidden rounded-[26px] border-2 bg-white transition ${
                  mosaicImages.length === 1 ? 'col-span-2 aspect-[4/3]' : 'aspect-[4/5]'
                } ${
                  selectedImageIdx === idx
                    ? 'border-[#3730A3] shadow-[0_18px_38px_-22px_rgba(55,48,163,0.4)]'
                    : 'border-indigo-100 hover:border-[#6366F1]'
                }`}
              >
                <img
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  src={img.url}
                  alt={product.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Sticky Elevated Prime Story & Accordion Panel */}
        <aside className="lg:col-span-5">
          <div className="space-y-6 rounded-[32px] border border-indigo-100 bg-white p-6 shadow-[0_24px_50px_-28px_rgba(55,48,163,0.25)] sm:p-8 lg:sticky lg:top-28">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#3730A3]">
                  <Crown className="h-3 w-3 text-[#D97706]" /> {product.brand || 'VelvetMart Prime'}
                </span>
                <button
                  type="button"
                  onClick={onToggleWishlist}
                  aria-label="Save to wishlist"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-indigo-100 bg-[#F8F9FC] text-[#3730A3] hover:border-[#3730A3]"
                >
                  <Heart className={`h-4.5 w-4.5 ${saved ? 'fill-[#D97706] text-[#D97706]' : ''}`} />
                </button>
              </div>

              <h1 className="mt-3 font-serif text-3xl font-bold leading-tight text-zinc-900">
                {product.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1 font-bold text-zinc-900">
                  <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" />
                  {product.ratingsAvg?.toFixed(1) || '4.9'} ({product.ratingsCount || 0})
                </span>
                <span className="text-zinc-300">·</span>
                <StockBadge stock={currentStock} threshold={lowStockThreshold} />
              </div>
            </div>

            {/* Prime Price & Cashback Card */}
            <div className="rounded-2xl border border-[#FDE68A] bg-gradient-to-r from-[#EEF2FF] to-[#FFFBEB] p-5">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-serif text-3xl font-bold text-[#3730A3]">
                  {formatPrice(displayPrice)}
                </span>
                {discountPct > 0 && compareAtPrice && (
                  <>
                    <span className="text-sm text-zinc-400 line-through">
                      {formatPrice(compareAtPrice)}
                    </span>
                    <span className="rounded-full bg-[#D97706] px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                      Save {discountPct}%
                    </span>
                  </>
                )}
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700">
                <Crown className="h-3.5 w-3.5 text-[#D97706]" />
                Prime perk: Use <strong className="text-[#3730A3]">PRIME10</strong> + Free shipping over ৳1,800
              </p>
            </div>

            <VariantSelector
              variants={product.variants}
              selectedVariant={selectedVariant}
              onSelectVariant={setSelectedVariant}
            />

            {/* Full-Width Stacked Prime Pill CTAs */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-12 items-center rounded-full border border-indigo-100 bg-[#F8F9FC] px-2">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#EEF2FF]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-9 text-center text-sm font-bold">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, currentStock), q + 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#EEF2FF]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={currentStock <= 0}
                  onClick={onAddToCart}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#3730A3] text-xs font-extrabold uppercase tracking-wider text-white shadow-sm transition hover:bg-[#312E81] disabled:opacity-40"
                >
                  <ShoppingBag className="h-4 w-4 text-[#FCD34D]" /> Add to Prime Bag
                </button>
              </div>

              <button
                type="button"
                disabled={currentStock <= 0}
                onClick={onQuickOrder}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#D97706] text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#B45309] disabled:opacity-40"
              >
                <Zap className="h-4 w-4" /> Buy Now — Express Checkout
              </button>
            </div>

            {/* Collapsible Editorial Accordions */}
            <div className="divide-y divide-indigo-100 border-t border-indigo-100">
              {[
                {
                  id: 'details',
                  title: 'Product Details',
                  content: <ProductDescription description={product.description} />,
                },
                {
                  id: 'specs',
                  title: 'Specifications',
                  content: specs.length > 0 ? (
                    <dl className="divide-y divide-indigo-50 text-xs">
                      {specs.map((s, i) => (
                        <div key={i} className="flex justify-between gap-4 py-2">
                          <dt className="font-semibold text-zinc-500">{s.key}</dt>
                          <dd className="text-right font-bold text-zinc-900">{s.value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="text-xs text-zinc-500">Standard verified specification.</p>
                  ),
                },
                {
                  id: 'shipping',
                  title: 'Prime Shipping & Easy Returns',
                  content: (
                    <ul className="space-y-2 text-xs text-zinc-600">
                      <li className="flex items-center gap-2"><Truck className="h-4 w-4 text-[#3730A3]" /> Free express delivery over ৳1,800</li>
                      <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Verified seller quality guarantee</li>
                      <li className="flex items-center gap-2"><RotateCcw className="h-4 w-4 text-[#D97706]" /> 7-day effortless exchange or return</li>
                    </ul>
                  ),
                },
              ].map((acc) => {
                const isOpen = openAccordion === acc.id;
                return (
                  <div key={acc.id}>
                    <button
                      type="button"
                      onClick={() => setOpenAccordion(isOpen ? '' : acc.id)}
                      className="flex w-full items-center justify-between py-4 text-left text-xs font-bold uppercase tracking-wider text-zinc-900"
                    >
                      <span>{acc.title}</span>
                      <ChevronDown className={`h-4 w-4 text-[#3730A3] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && <div className="pb-4">{acc.content}</div>}
                  </div>
                );
              })}
            </div>

            <ProductShareBar title={product.title} displayPrice={displayPrice} />
          </div>
        </aside>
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
