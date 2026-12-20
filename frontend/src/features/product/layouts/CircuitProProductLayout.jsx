import { useEffect, useState } from 'react';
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
  CreditCard,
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
} from '../components/ProductSharedBlocks';

export function CircuitProProductLayout({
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
  const [emiMonths, setEmiMonths] = useState(6);
  const [showFloatingBar, setShowFloatingBar] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowFloatingBar(window.scrollY > 560);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const sku = selectedVariant?.sku || product.sku || product._id?.slice(-6)?.toUpperCase();
  const specs = [
    ...(product.specifications || []),
    ...(sku ? [{ key: 'MODEL / SKU', value: sku }] : []),
    { key: 'STOCK STATUS', value: currentStock > 0 ? `VERIFIED IN STOCK (${currentStock} units)` : 'OUT OF STOCK' },
    { key: 'WARRANTY TIER', value: 'Official Sealed Box · 7-Day DOA Swap' },
  ];

  return (
    <div className="space-y-10 pb-24 md:pb-10">
      <ProductBreadcrumb product={product} />

      {/* Top Full-Width Obsidian Hardware Showcase Stage */}
      <section className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-[#09090B] p-5 text-white shadow-2xl cp-dot-grid sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#2563EB]/25 blur-[90px] cp-orb-blue" />
        <div className="pointer-events-none absolute -bottom-24 left-8 h-72 w-72 rounded-full bg-[#00D4FF]/20 blur-[90px] cp-orb-cyan" />

        <div className="relative z-10 grid gap-7 lg:grid-cols-12 lg:items-center">
          {/* Vertical Thumbnail Rail */}
          {images.length > 1 && (
            <div className="order-2 flex gap-2 overflow-x-auto lg:order-1 lg:col-span-1 lg:flex-col lg:overflow-visible">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                    selectedImageIdx === idx
                      ? 'border-[#00D4FF] shadow-[0_0_16px_rgba(0,212,255,0.45)]'
                      : 'border-zinc-800 opacity-55 hover:opacity-100'
                  }`}
                >
                  <img loading="lazy" decoding="async" src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Spotlight Gallery with Scan-Line Effect */}
          <div className={`order-1 lg:order-2 ${images.length > 1 ? 'lg:col-span-6' : 'lg:col-span-7'}`}>
            <div className="cp-scan-wrap overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 p-2 shadow-2xl">
              <SwipeableProductImage
                images={images}
                selectedIdx={selectedImageIdx}
                onSelectIdx={setSelectedImageIdx}
                alt={product.title}
                mainImageRef={mainImageRef}
              />
            </div>
          </div>

          {/* Right Command Panel */}
          <div className="order-3 space-y-5 lg:col-span-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em]">
                <span className="inline-flex items-center gap-1 rounded border border-[#00D4FF]/40 bg-[#00D4FF]/10 px-2.5 py-0.5 text-[#00D4FF]">
                  <Cpu className="h-3 w-3" /> {product.brand || 'CIRCUITPRO'}
                </span>
                <span className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-zinc-300">
                  SKU: {sku}
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-black leading-tight tracking-tight text-white sm:text-3xl">
                {product.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-3 font-mono text-xs">
                <span className="inline-flex items-center gap-1 text-amber-400">
                  <Star className="h-3.5 w-3.5 fill-amber-400" /> {product.ratingsAvg?.toFixed(1) || '4.9'}
                  <span className="text-zinc-400">({product.ratingsCount || 0})</span>
                </span>
                <span className="text-zinc-700">|</span>
                <span className={`inline-flex items-center gap-1.5 font-bold ${currentStock > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  <span className={`h-2 w-2 rounded-full ${currentStock > 0 ? 'bg-emerald-400 cp-led-green' : 'bg-rose-400'}`} />
                  {currentStock > 0 ? `READY TO SHIP (${currentStock})` : 'OUT OF STOCK'}
                </span>
              </div>
            </div>

            {/* Price Readout */}
            <div className="flex flex-wrap items-baseline gap-3 rounded-xl border border-zinc-800 bg-zinc-900/90 px-5 py-4">
              <span className="font-mono text-3xl font-black text-[#00D4FF]">
                {formatPrice(displayPrice)}
              </span>
              {discountPct > 0 && compareAtPrice && (
                <>
                  <span className="font-mono text-sm text-zinc-500 line-through">
                    {formatPrice(compareAtPrice)}
                  </span>
                  <span className="rounded bg-gradient-to-r from-[#2563EB] to-[#00D4FF] px-2 py-0.5 font-mono text-[10px] font-black text-[#09090B]">
                    -{discountPct}%
                  </span>
                </>
              )}
            </div>

            {/* Live Interactive 0% EMI Calculator */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-300">
                  <CreditCard className="h-3.5 w-3.5 text-[#00D4FF]" /> 0% EMI Calculator
                </span>
                <div className="flex gap-1">
                  {[3, 6, 12].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setEmiMonths(m)}
                      className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold transition ${
                        emiMonths === m
                          ? 'bg-[#00D4FF] text-[#09090B]'
                          : 'bg-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {m}M
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-1.5 font-mono text-xs text-zinc-300">
                Est. <strong className="text-white">{formatPrice(Math.ceil(displayPrice / emiMonths))}/mo</strong> for {emiMonths} months
              </p>
            </div>

            {product.specifications?.length > 0 && (
              <ul className="space-y-1.5 text-xs text-zinc-300">
                {product.specifications.slice(0, 3).map((s, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#00D4FF]" />
                    <span><strong className="text-white">{s.key}:</strong> {s.value}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="[&_label]:text-zinc-300 [&_p]:text-zinc-300">
              <VariantSelector
                variants={product.variants}
                selectedVariant={selectedVariant}
                onSelectVariant={setSelectedVariant}
              />
            </div>

            {/* Qty + Actions */}
            <div className="flex items-center gap-2.5">
              <div className="inline-flex h-12 items-center rounded-lg border border-zinc-700 bg-zinc-900 px-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-9 w-9 items-center justify-center rounded text-zinc-300 hover:bg-zinc-800 hover:text-white"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-9 text-center font-mono text-sm font-bold text-white">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, currentStock), q + 1))}
                  className="flex h-9 w-9 items-center justify-center rounded text-zinc-300 hover:bg-zinc-800 hover:text-white"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                disabled={currentStock <= 0}
                onClick={onAddToCart}
                className="cp-sheen-card flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-[#2563EB] text-xs font-black uppercase tracking-wider text-white transition hover:bg-[#1D4ED8] disabled:opacity-40"
              >
                <ShoppingBag className="h-4 w-4 text-[#00D4FF]" /> Add to Cart
              </button>
              <button
                type="button"
                onClick={onToggleWishlist}
                aria-label="Save"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-300 transition hover:border-[#00D4FF] hover:text-[#00D4FF]"
              >
                <Heart className={`h-5 w-5 ${saved ? 'fill-[#00D4FF] text-[#00D4FF]' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={onQuickOrder}
              className="cp-sheen-card flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#00D4FF] font-mono text-xs font-black uppercase tracking-wider text-[#09090B] shadow-[0_0_24px_-6px_rgba(0,212,255,0.55)] transition hover:brightness-110 disabled:opacity-40"
            >
              <Zap className="h-4 w-4" /> Express Buy Now
            </button>

            <div className="pt-1 [&_button]:border-zinc-800 [&_button]:bg-zinc-900 [&_button]:text-zinc-300 [&_span]:text-zinc-400">
              <ProductShareBar title={product.title} displayPrice={displayPrice} />
            </div>
          </div>
        </div>
      </section>

      {/* 4-Tab Engineering Datasheet */}
      <section className="overflow-hidden rounded-2xl border border-[#E2E5EC] bg-white shadow-xs">
        <div className="flex flex-wrap border-b border-slate-200 bg-[#09090B] font-mono text-xs font-bold">
          {[
            { id: 'specs', label: 'SPECIFICATIONS', icon: Wrench },
            { id: 'overview', label: 'OVERVIEW', icon: FileText },
            { id: 'reviews', label: `REVIEWS (${product.ratingsCount || 0})`, icon: MessageSquare },
            { id: 'warranty', label: 'WARRANTY & EMI', icon: ShieldCheck },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 border-b-2 px-5 py-4 transition ${
                activeTab === id
                  ? 'border-[#00D4FF] bg-zinc-900 text-[#00D4FF]'
                  : 'border-transparent text-zinc-400 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'specs' && (
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <tbody className="divide-y divide-slate-200">
                  {specs.map((spec, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-slate-50' : 'bg-white'}>
                      <th className="w-1/3 px-4 py-3 font-mono text-xs font-bold uppercase text-slate-500">
                        {spec.key}
                      </th>
                      <td className="px-4 py-3 font-semibold text-slate-900">{spec.value}</td>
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
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <ShieldCheck className="h-6 w-6 text-[#2563EB]" />
                <h4 className="mt-2 font-black text-slate-900">Serial-Verified Warranty</h4>
                <p className="mt-1 text-xs text-slate-600">Every unit ships sealed and logged for hassle-free official warranty claims.</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <Truck className="h-6 w-6 text-[#00D4FF]" />
                <h4 className="mt-2 font-black text-slate-900">Insured Express Dispatch</h4>
                <p className="mt-1 text-xs text-slate-600">Shockproof anti-static packing with live SMS courier tracking across 64 districts.</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <RotateCcw className="h-6 w-6 text-amber-500" />
                <h4 className="mt-2 font-black text-slate-900">7-Day Instant DOA Swap</h4>
                <p className="mt-1 text-xs text-slate-600">Immediate replacement unit if any factory defect appears within 7 days of delivery.</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Desktop Floating Mini Purchase Bar on Scroll */}
      {showFloatingBar && (
        <div className="fixed bottom-4 left-1/2 z-40 hidden w-[92%] max-w-3xl -translate-x-1/2 items-center justify-between gap-4 rounded-xl border border-[#00D4FF]/40 bg-[#09090B]/95 px-5 py-3 text-white shadow-2xl backdrop-blur-lg md:flex">
          <div className="flex min-w-0 items-center gap-3">
            <img src={images[0]?.url} alt="" className="h-10 w-10 rounded-lg border border-zinc-700 object-cover" />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold">{product.title}</p>
              <p className="font-mono text-xs font-black text-[#00D4FF]">{formatPrice(displayPrice)}</p>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={onAddToCart}
              className="rounded-lg bg-[#2563EB] px-4 py-2 font-mono text-[11px] font-bold text-white hover:bg-[#1D4ED8]"
            >
              ADD TO CART
            </button>
            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={onQuickOrder}
              className="rounded-lg bg-[#00D4FF] px-4 py-2 font-mono text-[11px] font-black text-[#09090B] hover:brightness-110"
            >
              BUY NOW
            </button>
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

      <RelatedProductsSection products={relatedProducts} />
      <RecentlyViewedSection currentProductId={product._id} />
    </div>
  );
}
