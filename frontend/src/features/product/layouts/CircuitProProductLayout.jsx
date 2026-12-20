import { useEffect, useState } from 'react';
import {
  Heart,
  Minus,
  Plus,
  ShoppingCart,
  Star,
  Zap,
  ShieldCheck,
  Truck,
  Check,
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
  const [activeTab, setActiveTab] = useState('description');
  const [emiMonths, setEmiMonths] = useState(6);
  const [showFloatingBar, setShowFloatingBar] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowFloatingBar(window.scrollY > 560);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const sku = selectedVariant?.sku || product.sku || product._id?.slice(-6)?.toUpperCase();
  const catName = product.category?.name || product.categories?.[0]?.name || 'Electronics';
  const specs = [
    ...(product.specifications || []),
    ...(sku ? [{ key: 'SKU / Model', value: sku }] : []),
    { key: 'Category', value: catName },
    { key: 'Availability', value: currentStock > 0 ? `In Stock (${currentStock} units)` : 'Out of Stock' },
    { key: 'Warranty', value: 'Official Sealed Box · 7-Day Easy Replacement' },
  ];

  return (
    <div className="space-y-10 pb-24 text-[#333E48] md:pb-10">
      <ProductBreadcrumb product={product} />

      {/* Classic Bright 3-Column WordPress Electro PDP Stage */}
      <section className="grid gap-8 rounded-2xl border border-[#EAEAEA] bg-white p-5 shadow-[0_10px_30px_-24px_rgba(51,62,72,0.2)] sm:p-8 lg:grid-cols-12">
        {/* Col 1: Pure White Gallery + Horizontal Thumbnails */}
        <div className="space-y-3 lg:col-span-5">
          <div className="relative overflow-hidden rounded-xl border border-[#EAEAEA] bg-[#FAFAFA]">
            {discountPct > 0 && (
              <span className="absolute left-3 top-3 z-10 rounded-full bg-[#FED700] px-3 py-1 text-[11px] font-black text-[#333E48] shadow-2xs">
                Save {discountPct}%
              </span>
            )}
            <SwipeableProductImage
              mainImageRef={mainImageRef}
              images={images}
              selectedIdx={selectedImageIdx}
              onSelectIdx={setSelectedImageIdx}
              alt={product.title}
              className="aspect-square w-full bg-[#FAFAFA]"
              imgClassName="h-full w-full object-contain p-4"
            />
          </div>

          {images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1 cp-scroll-rail">
              {images.map((img, i) => (
                <button
                  key={img._id || img.url || i}
                  type="button"
                  onClick={() => setSelectedImageIdx(i)}
                  className={`h-18 w-18 shrink-0 overflow-hidden rounded-lg border-2 bg-[#FAFAFA] p-1 transition ${
                    selectedImageIdx === i
                      ? 'border-[#FED700] shadow-xs'
                      : 'border-[#EAEAEA] opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Col 2: Crisp Product Info & Highlights */}
        <div className="space-y-4 lg:col-span-4">
          <div>
            <span className="text-[12px] font-semibold text-[#76808A]">{catName}</span>
            <h1 className="mt-1 text-[24px] font-bold leading-snug tracking-tight text-[#333E48] sm:text-[26px]">
              {product.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b border-[#EAEAEA] pb-3.5 text-[12.5px]">
            <span className="inline-flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`h-3.5 w-3.5 ${
                    (product.ratingsAvg || 0) > 0 && n <= Math.round(product.ratingsAvg || 0)
                      ? 'fill-amber-400 text-amber-400'
                      : 'fill-[#E5E7EB] text-[#E5E7EB]'
                  }`}
                />
              ))}
              <strong className="ml-1 text-[#333E48]">
                {(product.ratingsAvg || 0) > 0 ? Number(product.ratingsAvg).toFixed(1) : 'No reviews'}
              </strong>
            </span>
            <span className="text-[#EAEAEA]">|</span>
            <span className="text-[#76808A]">
              SKU: <strong className="text-[#333E48]">{sku}</strong>
            </span>
          </div>

          {/* Wishlist & Compare Row */}
          <div className="flex items-center gap-5 text-[12.5px] font-semibold text-[#5A6570]">
            <button
              type="button"
              onClick={onToggleWishlist}
              className={`inline-flex items-center gap-1.5 transition hover:text-[#D9381E] ${saved ? 'text-[#D9381E]' : ''}`}
            >
              <Heart className="h-4 w-4" fill={saved ? 'currentColor' : 'none'} />
              {saved ? 'Saved in Wishlist' : 'Add to Wishlist'}
            </button>
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <Check className="h-4 w-4" />
              {currentStock > 0 ? 'Official Warranty Included' : 'Notify on Restock'}
            </span>
          </div>

          {/* Quick Spec Highlights */}
          <ul className="space-y-1.5 text-[13px] text-[#5A6570] list-disc pl-5">
            <li>100% genuine sealed box with serial verification</li>
            <li>Same-day / next-day dispatch inside Dhaka metro</li>
            <li>Cash on Delivery &amp; 0% EMI up to 12 months available</li>
            <li>7-day easy replacement on transit or factory defects</li>
          </ul>

          {product.variants?.length > 0 && (
            <div className="border-t border-[#EAEAEA] pt-4">
              <VariantSelector
                variants={product.variants}
                selectedVariant={selectedVariant}
                onSelectVariant={setSelectedVariant}
              />
            </div>
          )}

          <div className="pt-2">
            <ProductShareBar title={product.title} displayPrice={displayPrice} />
          </div>
        </div>

        {/* Col 3: Signature Bordered Electro Buy Box */}
        <div className="lg:col-span-3">
          <div className="sticky top-28 space-y-4 overflow-hidden rounded-2xl border border-[#EAEAEA] bg-white p-5 shadow-[0_12px_28px_-18px_rgba(51,62,72,0.2)]">
            <div className="-mx-5 -mt-5 h-1.5 bg-[#FED700]" />

            <div className="flex items-center justify-between text-[12px]">
              <span className="font-semibold text-[#76808A]">Availability:</span>
              <span className={`font-extrabold ${currentStock > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {currentStock > 0 ? `${currentStock} in stock` : 'Out of stock'}
              </span>
            </div>

            <div className="border-b border-[#EAEAEA] pb-3">
              <p className="text-[30px] font-black leading-none tracking-tight text-[#333E48]">
                {formatPrice(displayPrice)}
              </p>
              {compareAtPrice && compareAtPrice > displayPrice && (
                <p className="mt-1 text-[14px] text-[#9AA2A9] line-through">
                  {formatPrice(compareAtPrice)}
                </p>
              )}
            </div>

            {/* Quantity Pill */}
            <div className="space-y-1.5">
              <span className="block text-[11.5px] font-bold uppercase tracking-wider text-[#76808A]">
                Quantity
              </span>
              <div className="inline-flex w-full items-center justify-between rounded-full border border-[#DCDCDC] bg-white px-2 py-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#333E48] hover:bg-[#F5F5F5]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="text-[14px] font-extrabold text-[#333E48]">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, currentStock), q + 1))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#333E48] hover:bg-[#F5F5F5]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Action Pills */}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={currentStock <= 0}
                onClick={onAddToCart}
                className="cp-btn-electro inline-flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-[13.5px] font-extrabold disabled:opacity-50"
              >
            <ShoppingCart className="h-4 w-4" strokeWidth={2.3} />
            {currentStock > 0 ? 'Add to Cart' : 'Out of Stock'}
              </button>
              <button
                type="button"
                disabled={currentStock <= 0}
                onClick={onQuickOrder}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#333E48] py-3 text-[13px] font-bold text-white transition hover:bg-[#1E262D] disabled:opacity-50"
              >
                <Zap className="h-4 w-4 text-[#FED700]" />
                Buy Now — Express
              </button>
            </div>

            {/* Interactive 0% EMI Mini Calculator */}
            <div className="space-y-2 rounded-xl border border-[#F2E28A] bg-[#FFFBEB] p-3">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-[#333E48]">
                <span className="inline-flex items-center gap-1">
                  <CreditCard className="h-3.5 w-3.5 text-[#0062BD]" /> 0% EMI Plan
                </span>
                <span className="text-[#0062BD]">{formatPrice(Math.ceil(displayPrice / emiMonths))}/mo</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {[3, 6, 12].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setEmiMonths(m)}
                    className={`rounded-full py-1 text-[10.5px] font-bold transition ${
                      emiMonths === m ? 'bg-[#333E48] text-white' : 'bg-white text-[#5A6570] hover:bg-[#FED700]/40'
                    }`}
                  >
                    {m}M
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-[#EAEAEA] pt-3 text-[12px] text-[#5A6570]">
              <p className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[#0062BD]" /> Free delivery over ৳3,000
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" /> Verified genuine product
              </p>
              <p className="flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-amber-500" /> 7-day easy replacement
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Tabbed Electro Datasheet Section */}
      <section className="rounded-2xl border border-[#EAEAEA] bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-center gap-6 border-b border-[#EAEAEA] px-5 pt-4 sm:gap-10">
          {[
            { id: 'description', label: 'Description' },
            { id: 'specs', label: 'Specification' },
            { id: 'reviews', label: 'Reviews' },
            { id: 'warranty', label: 'Warranty & EMI' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3.5 text-[15px] transition ${
                activeTab === tab.id ? 'cp-tab-active' : 'font-medium text-[#76808A] hover:text-[#333E48]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6 sm:p-8">
          {activeTab === 'description' && (
            <div className="prose max-w-none text-[#4B5563]">
              <ProductDescription description={product.description} />
            </div>
          )}

          {activeTab === 'specs' && (
            <div className="overflow-hidden rounded-xl border border-[#EAEAEA]">
              <table className="w-full text-left text-[13.5px]">
                <tbody>
                  {specs.map((row, idx) => (
                    <tr key={`${row.key}-${idx}`} className={idx % 2 === 0 ? 'bg-[#F8F8F8]' : 'bg-white'}>
                      <th className="w-1/3 px-5 py-3.5 font-bold text-[#333E48]">{row.key}</th>
                      <td className="px-5 py-3.5 text-[#5A6570]">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'reviews' && (
            <ProductReviews
              productId={product._id}
              ratingsAvg={product.ratingsAvg || 0}
              ratingsCount={product.ratingsCount || 0}
            />
          )}

          {activeTab === 'warranty' && (
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { title: 'Official Sealed Warranty', desc: 'Serial-checked genuine units backed by official manufacturer warranty coverage.' },
                { title: '7-Day Instant Swap', desc: 'Report any transit or factory issue within 7 days for free pickup and replacement.' },
                { title: 'Flexible 0% EMI', desc: 'Split eligible purchases into 3, 6, or 12 easy monthly installments via partner banks.' },
              ].map((card) => (
                <div key={card.title} className="rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] p-5">
                  <div className="mb-2 h-1 w-10 rounded-full bg-[#FED700]" />
                  <h4 className="font-extrabold text-[#333E48]">{card.title}</h4>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#5A6570]">{card.desc}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <RelatedProductsSection products={relatedProducts} />
      <RecentlyViewedSection currentProductId={product._id} />

      {/* Desktop Floating Sticky Buy Bar on Scroll */}
      {showFloatingBar && (
        <div className="fixed bottom-4 left-1/2 z-30 hidden w-[92%] max-w-3xl -translate-x-1/2 items-center justify-between gap-4 rounded-full border border-[#EAEAEA] bg-white/95 px-5 py-2.5 shadow-[0_18px_42px_-16px_rgba(51,62,72,0.32)] backdrop-blur-md md:flex">
          <div className="flex min-w-0 items-center gap-3">
            {images[0]?.url && (
              <img src={images[0].url} alt="" className="h-10 w-10 shrink-0 rounded-full border border-[#EAEAEA] object-contain p-0.5" />
            )}
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold text-[#333E48]">{product.title}</p>
              <p className="text-[13px] font-black text-[#0062BD]">{formatPrice(displayPrice)}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={currentStock <= 0}
            onClick={onAddToCart}
            className="cp-btn-electro inline-flex shrink-0 items-center gap-2 rounded-full px-6 py-2.5 text-[12.5px] font-extrabold"
          >
            <ShoppingCart className="h-4 w-4" /> Add to Cart
          </button>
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
