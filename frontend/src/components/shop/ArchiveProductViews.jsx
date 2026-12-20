import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Zap, Star, Heart, Cpu, Crown, Flame, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { formatPrice, getDiscountPercent } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';

function useQuickActions(product) {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const addItem = useCartStore((s) => s.addItem);
  const isWishlisted = useWishlistStore((s) => s.isWishlisted(product._id));
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);

  const primaryImage = product.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE;
  const effectivePrice = product.discountPrice ?? product.basePrice;
  const discountPct = getDiscountPercent(product.basePrice, product.discountPrice);
  const inStock = product.totalStock > 0;
  const defaultVariant =
    product.variants?.find((v) => v.stock > 0) || product.variants?.[0] || null;

  const handleAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!inStock) return;
    try {
      await addItem({ product, variant: defaultVariant, quantity: 1 }, isAuthenticated);
      toast.success('Added to cart');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to add item');
    }
  };

  const handleBuy = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!inStock) return;
    const unitPrice = defaultVariant?.priceOverride ?? effectivePrice;
    const quickOrderItem = {
      productId: product._id,
      slug: product.slug,
      title: product.title,
      brand: product.brand,
      image: primaryImage,
      variantId: defaultVariant?._id || null,
      variantLabel: defaultVariant
        ? [defaultVariant.color, defaultVariant.size].filter(Boolean).join(' · ')
        : '',
      unitPrice,
      stock: defaultVariant ? defaultVariant.stock : product.totalStock,
      quantity: 1,
      lineTotal: unitPrice,
    };
    sessionStorage.setItem('maison-rose-quick-order', JSON.stringify(quickOrderItem));
    navigate('/checkout?mode=quick', { state: { quickOrderItem } });
  };

  const handleWish = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const added = await toggleWishlist(product, isAuthenticated);
      toast.success(added ? 'Saved' : 'Removed');
    } catch {
      toast.error('Unable to update wishlist');
    }
  };

  return { primaryImage, effectivePrice, discountPct, inStock, isWishlisted, handleAdd, handleBuy, handleWish };
}

// 6. Folio & Quill: Library Catalog Ledger Horizontal Row (Books & Stationery)
export function FolioLedgerRow({ product }) {
  const { primaryImage, effectivePrice, discountPct, inStock, isWishlisted, handleAdd, handleBuy, handleWish } =
    useQuickActions(product);
  const catName = product.category?.name || product.categories?.[0]?.name || 'Edition';
  const sku = product.sku || product._id?.slice(-6)?.toUpperCase();
  const rating = Number(product.ratingsAvg || 0);

  return (
    <div className="group flex flex-col gap-4 rounded-[3px] border border-[#DFD9CC] bg-white p-4 transition hover:border-[#1E3F35] hover:shadow-[0_14px_30px_-24px_rgba(20,43,36,0.28)] sm:flex-row sm:items-center">
      <Link to={`/product/${product.slug}`} className="folio-book-stage relative h-32 w-24 shrink-0">
        <div className="folio-book-3d h-full w-full overflow-hidden rounded-[2px] border border-[#DFD9CC] bg-white">
          <img loading="lazy" decoding="async" src={primaryImage} alt={product.title} className="h-full w-full object-cover" />
        </div>
        {discountPct > 0 && (
          <span className="folio-ribbon absolute left-2 top-0 px-1.5 pb-2 pt-1 text-[9px] font-bold">
            -{discountPct}%
          </span>
        )}
      </Link>

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2.5 text-[10.5px] font-bold uppercase tracking-[0.18em]">
          <span className="text-[#9B2C2C]">{catName}</span>
          <span className="rounded-[2px] bg-[#F6F1E5] px-2 py-0.5 text-[#1E3F35]">REF {sku}</span>
          {rating > 0 && (
            <span className="inline-flex items-center gap-0.5 text-[#B8863B]">
              <Star className="h-3 w-3 fill-[#B8863B]" /> {rating.toFixed(1)}
            </span>
          )}
        </div>
        <Link to={`/product/${product.slug}`} className="folio-serif line-clamp-2 block text-xl font-bold text-[#1E3F35] hover:text-[#9B2C2C]">
          {product.title}
        </Link>
        <p className={`text-[11.5px] font-semibold ${inStock ? 'text-[#1E3F35]' : 'text-[#9B2C2C]'}`}>
          {inStock ? 'Available on the Shelf · Ready to Ship' : 'Currently Out of Stock'}
        </p>
      </div>

      <div className="flex shrink-0 flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
        <div className="text-left sm:text-right">
          <p className="folio-serif text-2xl font-bold leading-none text-[#1E3F35]">{formatPrice(effectivePrice)}</p>
          {discountPct > 0 && (
            <p className="mt-0.5 text-xs text-[#8E918D] line-through">{formatPrice(product.basePrice)}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleWish}
            aria-label="Save to reading list"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-[2px] border transition ${
              isWishlisted ? 'border-[#9B2C2C] bg-[#9B2C2C] text-white' : 'border-[#DFD9CC] text-[#1E3F35] hover:border-[#9B2C2C]'
            }`}
          >
            <Heart className="h-4 w-4" fill={isWishlisted ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            disabled={!inStock}
            onClick={handleAdd}
            className="inline-flex h-9 items-center gap-1.5 rounded-[2px] bg-[#1E3F35] px-4 text-[11px] font-bold uppercase tracking-[0.14em] text-[#FBF9F4] transition hover:bg-[#9B2C2C] disabled:opacity-40"
          >
            <ShoppingCart className="h-3.5 w-3.5" /> {inStock ? 'Add' : 'Out'}
          </button>
          <button
            type="button"
            disabled={!inStock}
            onClick={handleBuy}
            className="hidden h-9 items-center rounded-[2px] border border-[#9B2C2C] px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#9B2C2C] transition hover:bg-[#9B2C2C] hover:text-white disabled:opacity-40 sm:inline-flex"
          >
            Buy
          </button>
        </div>
      </div>
    </div>
  );
}

// 5. KASA Atelier: Architectural Editorial Gallery Card (Home Decor & Furniture)
export function KasaEditorialCard({ product }) {
  const { primaryImage, effectivePrice, discountPct, inStock, isWishlisted, handleAdd, handleWish } =
    useQuickActions(product);
  const hoverImage = product.images?.[1]?.url || primaryImage;
  const catName = product.category?.name || product.categories?.[0]?.name || 'Atelier Piece';

  return (
    <article className="kasa-card group flex flex-col justify-between overflow-hidden rounded-[6px] border border-[#E5DDD2] bg-[#FFFDF9]">
      <Link to={`/product/${product.slug}`} className="relative block aspect-[4/5] overflow-hidden bg-[#EFE9DF]">
        <img
          loading="lazy"
          decoding="async"
          src={primaryImage}
          alt={product.title}
          className="h-full w-full object-cover transition-all duration-700 group-hover:scale-105 group-hover:opacity-0"
        />
        <img
          loading="lazy"
          decoding="async"
          src={hoverImage}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-700 group-hover:scale-105 group-hover:opacity-100"
        />
        {!inStock ? (
          <span className="absolute left-3 top-3 rounded-[2px] bg-[#231F1B]/85 px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#F7F3ED]">
            Reserved
          </span>
        ) : discountPct > 0 ? (
          <span className="absolute left-3 top-3 rounded-[2px] bg-[#B85D3B] px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#FFFDF9]">
            -{discountPct}%
          </span>
        ) : null}
        <button
          type="button"
          onClick={handleWish}
          aria-label="Save piece"
          className={`absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-xs transition ${
            isWishlisted
              ? 'border-[#B85D3B] bg-[#B85D3B] text-[#FFFDF9]'
              : 'border-white/70 bg-[#FFFDF9]/85 text-[#2A241E] opacity-100 sm:opacity-0 sm:group-hover:opacity-100'
          }`}
        >
          <Heart className="h-3.5 w-3.5" fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>
        <button
          type="button"
          disabled={!inStock}
          onClick={handleAdd}
          className="absolute bottom-3 left-3 right-3 inline-flex translate-y-2 items-center justify-center gap-2 rounded-[3px] bg-[#231F1B]/92 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#F7F3ED] opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 hover:bg-[#B85D3B] disabled:opacity-50"
        >
          <ShoppingCart className="h-3.5 w-3.5" /> {inStock ? 'Add to Selection' : 'Out of Stock'}
        </button>
      </Link>
      <div className="space-y-1 p-4">
        <p className="truncate text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8A7D6F]">{catName}</p>
        <Link to={`/product/${product.slug}`} className="kasa-serif line-clamp-2 block text-[19px] font-medium leading-snug text-[#2A241E] hover:text-[#B85D3B]">
          {product.title}
        </Link>
        <div className="flex items-baseline gap-2.5 pt-1">
          <span className="text-[14px] font-semibold text-[#2A241E]">{formatPrice(effectivePrice)}</span>
          {discountPct > 0 && <span className="text-xs text-[#9D9082] line-through">{formatPrice(product.basePrice)}</span>}
        </div>
      </div>
    </article>
  );
}

// 4. CircuitPro Electro: Crisp White Horizontal List Row with #FED700 Accents
export function ElectroListRow({ product }) {
  const { primaryImage, effectivePrice, discountPct, inStock, isWishlisted, handleAdd, handleBuy, handleWish } =
    useQuickActions(product);
  const catName = product.category?.name || product.brand || 'Electronics';
  const rating = Number(product.ratingsAvg || 0);

  return (
    <div className="cp-electro-card flex flex-col gap-4 rounded-xl p-4 sm:flex-row sm:items-center">
      <Link to={`/product/${product.slug}`} className="relative h-28 w-28 shrink-0 overflow-hidden rounded-lg border border-[#EAEAEA] bg-[#FAFAFA] p-1.5">
        <img loading="lazy" decoding="async" src={primaryImage} alt={product.title} className="h-full w-full object-contain" />
        {discountPct > 0 && (
          <span className="absolute left-1.5 top-1.5 rounded-full bg-[#FED700] px-2 py-0.5 text-[10px] font-black text-[#333E48]">
            -{discountPct}%
          </span>
        )}
      </Link>

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#76808A]">
          <span className="font-semibold">{catName}</span>
          {rating > 0 && (
            <span className="inline-flex items-center gap-0.5 font-bold text-amber-500">
              <Star className="h-3 w-3 fill-amber-400" /> {rating.toFixed(1)}
            </span>
          )}
          <span className={`font-bold ${inStock ? 'text-emerald-600' : 'text-rose-600'}`}>
            {inStock ? 'In Stock' : 'Out of Stock'}
          </span>
        </div>
        <Link to={`/product/${product.slug}`} className="line-clamp-2 text-[15px] font-bold text-[#0062BD] hover:underline">
          {product.title}
        </Link>
        {product.shortDescription && (
          <p className="line-clamp-1 text-xs text-[#6B7680]">{product.shortDescription}</p>
        )}
      </div>

      <div className="flex shrink-0 flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
        <div className="text-left sm:text-right">
          <p className="text-[20px] font-black leading-none text-[#333E48]">{formatPrice(effectivePrice)}</p>
          {discountPct > 0 && (
            <p className="mt-0.5 text-xs text-[#9AA2A9] line-through">{formatPrice(product.basePrice)}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleWish}
            aria-label="Wishlist"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition ${
              isWishlisted ? 'border-[#D9381E] text-[#D9381E]' : 'border-[#EAEAEA] text-[#76808A] hover:border-[#FED700] hover:text-[#333E48]'
            }`}
          >
            <Heart className="h-4 w-4" fill={isWishlisted ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            disabled={!inStock}
            onClick={handleAdd}
            className="cp-btn-electro inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-extrabold disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShoppingCart className="h-3.5 w-3.5" /> {inStock ? 'Add' : 'Sold Out'}
          </button>
          <button
            type="button"
            disabled={!inStock}
            onClick={handleBuy}
            className="hidden h-9 items-center gap-1 rounded-full bg-[#333E48] px-3.5 text-xs font-bold text-white transition hover:bg-[#1E262D] disabled:opacity-40 sm:inline-flex"
          >
            <Zap className="h-3 w-3 text-[#FED700]" /> Buy
          </button>
        </div>
      </div>
    </div>
  );
}

// 1. MegaBazaar: Compact Flash-Deal Horizontal Row (Daraz / AliExpress list mode)
export function MegaBazaarListRow({ product }) {
  const { primaryImage, effectivePrice, discountPct, inStock, handleAdd, handleBuy } =
    useQuickActions(product);

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3 transition hover:border-[#EE4D2D] hover:shadow-sm sm:flex-row sm:items-center">
      <Link to={`/product/${product.slug}`} className="relative h-28 w-28 shrink-0 overflow-hidden rounded-md bg-slate-100">
        <img loading="lazy" decoding="async" src={primaryImage} alt={product.title} className="h-full w-full object-cover" />
        {discountPct > 0 && (
          <span className="absolute left-1.5 top-1.5 rounded bg-[#EE4D2D] px-1.5 py-0.5 text-[10px] font-black text-white">
            -{discountPct}%
          </span>
        )}
      </Link>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
          <span className="inline-flex items-center gap-1 rounded bg-[#FFF1EE] px-1.5 py-0.5 text-[#EE4D2D]">
            <Flame className="h-2.5 w-2.5" /> {product.brand || 'Flash Deal'}
          </span>
          {product.category?.name && <span className="text-slate-400">{product.category.name}</span>}
        </div>
        <Link to={`/product/${product.slug}`} className="line-clamp-2 text-sm font-extrabold text-slate-900 hover:text-[#EE4D2D]">
          {product.title}
        </Link>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 font-bold text-slate-800">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {product.ratingsAvg?.toFixed(1) || '4.9'}
          </span>
          <span>({product.ratingsCount || 0})</span>
          <span className={inStock ? 'font-bold text-emerald-600' : 'font-bold text-rose-500'}>
            {inStock ? `${product.totalStock} left` : 'Sold out'}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 sm:flex-col sm:items-end sm:gap-4 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
        <div className="sm:text-right">
          <p className="text-lg font-black text-[#EE4D2D]">{formatPrice(effectivePrice)}</p>
          {discountPct > 0 && (
            <p className="text-[11px] text-slate-400 line-through">{formatPrice(product.basePrice)}</p>
          )}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={!inStock}
            onClick={handleAdd}
            className="inline-flex h-9 items-center gap-1 rounded-md bg-[#EE4D2D] px-3 text-[11px] font-black text-white hover:bg-[#C83B1F] disabled:opacity-40"
          >
            <ShoppingCart className="h-3.5 w-3.5" /> Add
          </button>
          <button
            type="button"
            disabled={!inStock}
            onClick={handleBuy}
            className="inline-flex h-9 items-center gap-1 rounded-md bg-[#F59E0B] px-3 text-[11px] font-black text-slate-900 hover:bg-[#D97706] disabled:opacity-40"
          >
            <Zap className="h-3.5 w-3.5" /> Buy
          </button>
        </div>
      </div>
    </div>
  );
}

// 2. NexTech Mall: Newegg / B&H Engineering Spec-Sheet Horizontal Row
export function TechMallSpecRow({ product }) {
  const { primaryImage, effectivePrice, discountPct, inStock, isWishlisted, handleAdd, handleBuy, handleWish } =
    useQuickActions(product);
  const sku = product.sku || product._id?.slice(-6)?.toUpperCase();

  return (
    <div className="grid gap-4 rounded-xl border border-slate-300 bg-white p-4 transition hover:border-[#2563EB] hover:shadow-md md:grid-cols-12 md:items-center">
      <Link to={`/product/${product.slug}`} className="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 md:col-span-2">
        <img loading="lazy" decoding="async" src={primaryImage} alt={product.title} className="h-full w-full object-cover" />
        {discountPct > 0 && (
          <span className="absolute left-1.5 top-1.5 rounded bg-[#0F172A] px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-400">
            -{discountPct}%
          </span>
        )}
      </Link>

      <div className="space-y-2 md:col-span-7">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold">
          <span className="inline-flex items-center gap-1 rounded bg-[#0F172A] px-2 py-0.5 text-cyan-400">
            <Cpu className="h-2.5 w-2.5" /> {product.brand || 'NEXTECH'}
          </span>
          <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-slate-600">
            SKU: {sku}
          </span>
          <span className={`inline-flex items-center gap-1 ${inStock ? 'text-emerald-600' : 'text-rose-600'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${inStock ? 'bg-emerald-500' : 'bg-rose-500'}`} />
            {inStock ? 'IN STOCK' : 'OUT OF STOCK'}
          </span>
        </div>

        <Link to={`/product/${product.slug}`} className="block text-base font-black text-[#0F172A] hover:text-[#2563EB]">
          {product.title}
        </Link>

        {product.specifications?.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-600">
            {product.specifications.slice(0, 3).map((s, i) => (
              <span key={i} className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5">
                <strong className="text-slate-800">{s.key}:</strong> {s.value}
              </span>
            ))}
          </div>
        ) : (
          <p className="line-clamp-1 text-xs text-slate-500">
            {product.shortDescription || product.category?.name || 'Verified genuine product with official support.'}
          </p>
        )}

        <div className="flex items-center gap-3 font-mono text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1 font-bold text-slate-900">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {product.ratingsAvg?.toFixed(1) || '4.9'} ({product.ratingsCount || 0})
          </span>
          <span className="inline-flex items-center gap-1 text-[#2563EB]">
            <CheckCircle2 className="h-3 w-3" /> Official Warranty
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 md:col-span-3 md:flex-col md:items-stretch md:border-l md:border-t-0 md:pl-4 md:pt-0">
        <div className="md:text-right">
          <p className="font-mono text-xl font-bold text-[#0F172A]">{formatPrice(effectivePrice)}</p>
          {discountPct > 0 && (
            <p className="font-mono text-xs text-slate-400 line-through">{formatPrice(product.basePrice)}</p>
          )}
        </div>
        <div className="flex gap-1.5 md:flex-col">
          <button
            type="button"
            disabled={!inStock}
            onClick={handleAdd}
            className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-3 text-xs font-bold text-white hover:bg-[#1D4ED8] disabled:opacity-40"
          >
            <ShoppingCart className="h-3.5 w-3.5" /> Add to Cart
          </button>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={!inStock}
              onClick={handleBuy}
              className="flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-[#0F172A] px-3 font-mono text-[11px] font-bold text-cyan-400 hover:bg-slate-800 disabled:opacity-40"
            >
              <Zap className="h-3 w-3" /> Buy
            </button>
            <button
              type="button"
              onClick={handleWish}
              aria-label="Save"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB]"
            >
              <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-[#2563EB] text-[#2563EB]' : ''}`} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// 3. VelvetMart Prime: Editorial Wide Spotlight Feature Card (top 2 items)
export function VelvetMartSpotlightCard({ product }) {
  const { primaryImage, effectivePrice, discountPct, inStock, handleAdd, handleBuy } =
    useQuickActions(product);

  return (
    <div className="group grid overflow-hidden rounded-[28px] border border-indigo-100 bg-white shadow-[0_18px_42px_-26px_rgba(55,48,163,0.22)] sm:grid-cols-12">
      <Link to={`/product/${product.slug}`} className="relative overflow-hidden bg-indigo-50 sm:col-span-5">
        <img
          loading="lazy"
          decoding="async"
          src={primaryImage}
          alt={product.title}
          className="h-56 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-full"
        />
        {discountPct > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-[#D97706] px-3 py-1 text-[10px] font-extrabold text-white shadow-sm">
            SAVE {discountPct}%
          </span>
        )}
      </Link>
      <div className="flex flex-col justify-between p-5 sm:col-span-7 sm:p-6">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#3730A3]">
            <Crown className="h-3 w-3 text-[#D97706]" /> Prime Spotlight
          </span>
          <Link to={`/product/${product.slug}`} className="mt-2 block font-serif text-xl font-bold leading-snug text-zinc-900 hover:text-[#3730A3]">
            {product.title}
          </Link>
          <p className="mt-1.5 line-clamp-2 text-xs text-zinc-500">
            {product.shortDescription || `Curated pick in ${product.category?.name || 'VelvetMart Prime'} with fast express shipping.`}
          </p>
        </div>

        <div className="mt-4 space-y-3">
          <div className="flex items-baseline gap-2.5">
            <span className="font-serif text-2xl font-bold text-[#3730A3]">{formatPrice(effectivePrice)}</span>
            {discountPct > 0 && (
              <span className="text-xs text-zinc-400 line-through">{formatPrice(product.basePrice)}</span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!inStock}
              onClick={handleAdd}
              className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#3730A3] text-xs font-bold text-white hover:bg-[#312E81] disabled:opacity-40"
            >
              <ShoppingCart className="h-3.5 w-3.5 text-[#FCD34D]" /> Add to Bag
            </button>
            <button
              type="button"
              disabled={!inStock}
              onClick={handleBuy}
              className="flex h-10 items-center justify-center gap-1 rounded-full bg-[#D97706] px-4 text-xs font-bold text-white hover:bg-[#B45309] disabled:opacity-40"
            >
              <Zap className="h-3.5 w-3.5" /> Buy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
