import { useState } from 'react';
import {
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Zap,
  ShieldCheck,
  Cpu,
  Truck,
  Check,
  FileText,
  Wrench,
  MessageSquare,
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

// Apple / Newegg / Best Buy-inspired Full-Width Dark Showcase + Tabbed Engineering Datasheet
export function TechMallProductLayout({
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
  const [activeTab, setActiveTab] = useState('specs');
  const sku = selectedVariant?.sku || product.sku || product._id?.slice(-6)?.toUpperCase();
  const specs = [
    ...(product.specifications || []),
    ...(sku ? [{ key: 'MODEL / SKU', value: sku }] : []),
    { key: 'AVAILABILITY', value: currentStock > 0 ? `IN STOCK (${currentStock} units)` : 'OUT OF STOCK' },
    { key: 'WARRANTY', value: 'Official Verified Seller Guarantee' },
  ];

  return (
    <div className="space-y-8 pb-20 md:pb-8">
      <ProductBreadcrumb product={product} />

      {/* Full-Width Dark Obsidian Flagship Showcase Stage */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0F172A] p-5 text-white shadow-2xl sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#2563EB]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-12 h-72 w-72 rounded-full bg-[#06B6D4]/15 blur-3xl" />

        <div className="relative z-10 grid gap-6 lg:grid-cols-12 lg:items-center">
          {/* Vertical Thumbnail Rail (1 col) */}
          {images.length > 1 && (
            <div className="order-2 flex gap-2 overflow-x-auto lg:order-1 lg:col-span-1 lg:flex-col lg:overflow-visible">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                    selectedImageIdx === idx
                      ? 'border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                      : 'border-slate-700 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img loading="lazy" decoding="async" src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Centered Spotlight Gallery (6 cols or 7 if 1 image) */}
          <div className={`order-1 lg:order-2 ${images.length > 1 ? 'lg:col-span-6' : 'lg:col-span-7'}`}>
            <div className="overflow-hidden rounded-xl border border-slate-700/80 bg-slate-900 p-2">
              <SwipeableProductImage
                images={images}
                selectedIdx={selectedImageIdx}
                onSelectIdx={setSelectedImageIdx}
                alt={product.title}
                mainImageRef={mainImageRef}
              />
            </div>
          </div>

          {/* Dark Command Info Panel (5 cols) */}
          <div className="order-3 space-y-5 lg:col-span-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em]">
                <span className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-0.5 text-cyan-400">
                  <Cpu className="h-3 w-3" /> {product.brand || 'NEXTECH OFFICIAL'}
                </span>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                  SKU: {sku}
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-black leading-tight tracking-tight text-white sm:text-3xl">
                {product.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-3 font-mono text-xs">
                <span className="inline-flex items-center gap-1 text-amber-400">
                  <Star className="h-3.5 w-3.5 fill-amber-400" /> {product.ratingsAvg?.toFixed(1) || '4.9'}
                  <span className="text-slate-400">({product.ratingsCount || 0})</span>
                </span>
                <span className="text-slate-600">|</span>
                <span className={`inline-flex items-center gap-1.5 font-bold ${currentStock > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  <span className={`h-2 w-2 rounded-full ${currentStock > 0 ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                  {currentStock > 0 ? `IN STOCK (${currentStock})` : 'OUT OF STOCK'}
                </span>
              </div>
            </div>

            {/* Dark Price Readout */}
            <div className="flex flex-wrap items-baseline gap-3 rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-3.5">
              <span className="font-mono text-3xl font-bold text-cyan-400">
                {formatPrice(displayPrice)}
              </span>
              {discountPct > 0 && compareAtPrice && (
                <>
                  <span className="font-mono text-sm text-slate-500 line-through">
                    {formatPrice(compareAtPrice)}
                  </span>
                  <span className="rounded bg-[#2563EB] px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                    -{discountPct}%
                  </span>
                </>
              )}
            </div>

            {/* Key Spec Bullet Highlights */}
            {product.specifications?.length > 0 && (
              <ul className="space-y-1.5 text-xs text-slate-300">
                {product.specifications.slice(0, 3).map((s, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                    <span><strong className="text-white">{s.key}:</strong> {s.value}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="[&_label]:text-slate-300 [&_p]:text-slate-300">
              <VariantSelector
                variants={product.variants}
                selectedVariant={selectedVariant}
                onSelectVariant={setSelectedVariant}
              />
            </div>

            {/* Quantity + Actions */}
            <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
              <div className="inline-flex h-12 shrink-0 items-center rounded-lg border border-slate-700 bg-slate-900 px-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-9 w-9 items-center justify-center rounded text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center font-mono text-sm font-bold text-white sm:w-9">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, currentStock), q + 1))}
                  className="flex h-9 w-9 items-center justify-center rounded text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                disabled={currentStock <= 0}
                onClick={onAddToCart}
                className="flex h-12 min-w-[140px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#2563EB] px-3 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-[#1D4ED8] disabled:opacity-40 sm:tracking-wider"
              >
                <ShoppingBag className="h-4 w-4 shrink-0" /> Add to Cart
              </button>
              <button
                type="button"
                onClick={onToggleWishlist}
                aria-label="Save"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400 hover:text-cyan-400"
              >
                <Heart className={`h-5 w-5 ${saved ? 'fill-cyan-400 text-cyan-400' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={onQuickOrder}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-cyan-400/60 bg-cyan-500/10 font-mono text-xs font-bold uppercase tracking-wider text-cyan-400 transition hover:bg-cyan-400 hover:text-slate-950 disabled:opacity-40"
            >
              <Zap className="h-4 w-4" /> Express Buy Now
            </button>

            <div className="pt-1 [&_button]:border-slate-700 [&_button]:bg-slate-900 [&_button]:text-slate-300 [&_span]:text-slate-400">
              <ProductShareBar title={product.title} displayPrice={displayPrice} />
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Engineering Datasheet Tabs */}
      <section className="overflow-hidden rounded-xl border border-slate-300 bg-white">
        <div className="flex flex-wrap border-b border-slate-200 bg-slate-100 font-mono text-xs font-bold">
          {[
            { id: 'specs', label: 'SPECIFICATIONS', icon: Wrench },
            { id: 'overview', label: 'OVERVIEW', icon: FileText },
            { id: 'reviews', label: `REVIEWS (${product.ratingsCount || 0})`, icon: MessageSquare },
            { id: 'warranty', label: 'WARRANTY & SHIPPING', icon: ShieldCheck },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 border-b-2 px-5 py-3.5 transition ${
                activeTab === id
                  ? 'border-[#2563EB] bg-white text-[#2563EB]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'specs' && (
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <tbody className="divide-y divide-slate-200">
                  {specs.map((spec, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-slate-50' : 'bg-white'}>
                      <th className="w-1/3 px-4 py-3 font-mono text-xs font-bold uppercase text-slate-500">
                        {spec.key}
                      </th>
                      <td className="px-4 py-3 font-medium text-slate-900">{spec.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'overview' && <ProductDescription description={product.description} />}

          {activeTab === 'reviews' && (
            <ProductReviews
              productId={product._id}
              ratingsAvg={product.ratingsAvg || 0}
              ratingsCount={product.ratingsCount || 0}
            />
          )}

          {activeTab === 'warranty' && (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
                <h4 className="mt-2 font-bold text-slate-900">Official Warranty</h4>
                <p className="mt-1 text-xs text-slate-600">Every sealed unit is verified before dispatch with authentic warranty support.</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <Truck className="h-5 w-5 text-[#06B6D4]" />
                <h4 className="mt-2 font-bold text-slate-900">Same-Day Dhaka Dispatch</h4>
                <p className="mt-1 text-xs text-slate-600">Fast insured delivery across all 64 districts with Cash on Delivery option.</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <Zap className="h-5 w-5 text-amber-500" />
                <h4 className="mt-2 font-bold text-slate-900">7-Day Instant Swap</h4>
                <p className="mt-1 text-xs text-slate-600">Free replacement for any DOA or transit-damaged product within 7 days.</p>
              </div>
            </div>
          )}
        </div>
      </section>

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
