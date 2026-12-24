import { memo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { productApi } from '../../api/product.api';
import { Heart, Eye, ShoppingCart, Zap, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useWishlistStore } from '../../store/wishlistStore';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_MARKETPLACE_CONFIG } from '../../utils/siteThemeDefaults';
import { formatPrice, getDiscountPercent } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';

export const ProductCard = memo(function ProductCard({ product, overrideStyle = null }) {
  const queryClient = useQueryClient();
  const prefetchProduct = () => {
    queryClient.prefetchQuery({
      queryKey: ['product', product.slug],
      queryFn: () => productApi.getProductBySlug(product.slug),
      staleTime: 60 * 1000,
    });
  };
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const addItem = useCartStore((s) => s.addItem);
  const triggerFly = useCartStore((s) => s.triggerFly);
  const isWishlisted = useWishlistStore((s) => s.isWishlisted(product._id));
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const storeCardStyle = useAdminMockStore((s) => s.storefrontCms.productCardStyle || 'default');
  const effectiveRaw = overrideStyle && overrideStyle !== 'theme-default' ? overrideStyle : storeCardStyle;
  const cardStyle = effectiveRaw === 'theme-default' ? 'default' : effectiveRaw;
  const activeSiteTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const mp = useAdminMockStore((s) => s.siteThemeConfig?.marketplace) || DEFAULT_MARKETPLACE_CONFIG;

  const images = product.images?.length
    ? product.images
    : [{ url: DEFAULT_PRODUCT_IMAGE, isPrimary: true }];

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [sliderActivated, setSliderActivated] = useState(false);
  const touchStartX = useRef(null);

  const safeImgIdx = activeImgIdx >= images.length ? 0 : activeImgIdx;
  const primaryImage = images[0]?.url || DEFAULT_PRODUCT_IMAGE;

  const effectivePrice = product.discountPrice ?? product.basePrice;
  const discountPct = getDiscountPercent(product.basePrice, product.discountPrice);
  const inStock = product.totalStock > 0;
  const defaultVariant =
    product.variants?.find((v) => v.stock > 0) || product.variants?.[0] || null;
  const categoryLabel = product.category?.name || product.brand || 'Collection';

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const added = await toggleWishlist(product, isAuthenticated);
      toast.success(added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch {
      toast.error('Unable to update wishlist');
    }
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!inStock) return;
    const cardImg = e.currentTarget.closest('a')?.querySelector('img');
    const sourceRect = (cardImg || e.currentTarget).getBoundingClientRect();
    try {
      await addItem({ product, variant: defaultVariant, quantity: 1 }, isAuthenticated);
      triggerFly({ image: primaryImage, sourceRect });
      toast.success('Added to cart');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to add item');
    }
  };

  const handleQuickOrder = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!inStock) return;

    const unitPrice =
      defaultVariant?.priceOverride ?? product.discountPrice ?? product.basePrice;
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

  const handleImageTouchStart = (e) => {
    if (images.length <= 1) return;
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleImageTouchEnd = (e) => {
    if (touchStartX.current === null || images.length <= 1) return;
    const endX = e.changedTouches?.[0]?.clientX;
    if (endX === undefined) return;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 25) {
      e.preventDefault();
      e.stopPropagation();
      setSliderActivated(true);
      setActiveImgIdx((prev) =>
        diff > 0 ? (prev + 1) % images.length : (prev - 1 + images.length) % images.length
      );
    }
    touchStartX.current = null;
  };

  const renderMediaBox = (aspectClass = 'aspect-square', roundedClass = 'rounded-xl', extraOverlay = null) => (
    <div
      onMouseEnter={() => {
        if (images.length > 1) {
          setSliderActivated(true);
          setActiveImgIdx(1);
        }
      }}
      onMouseLeave={() => {
        if (images.length > 1) setActiveImgIdx(0);
      }}
      onTouchStart={(e) => {
        if (images.length > 1) setSliderActivated(true);
        handleImageTouchStart(e);
      }}
      onTouchEnd={handleImageTouchEnd}
      className={`relative ${aspectClass} overflow-hidden ${roundedClass} bg-rose-tint/40`}
    >
      {/* Horizontal Slide Track (only mount secondary slides after hover/touch to keep archive loads 4x faster) */}
      <div
        style={{ transform: `translateX(-${safeImgIdx * 100}%)` }}
        className="flex h-full w-full transition-transform duration-500 ease-out"
      >
        {(sliderActivated ? images : images.slice(0, 1)).map((img, idx) => (
          <img
            key={idx}
            src={img.url || DEFAULT_PRODUCT_IMAGE}
            alt={product.title}
            decoding="async"
            className="h-full w-full shrink-0 object-cover"
          />
        ))}
      </div>

      {discountPct > 0 && (
        <span className="absolute left-2.5 top-2.5 rounded-full bg-gradient-to-r from-rose-brand to-rose-deep px-2.5 py-0.5 text-[11px] font-bold text-white shadow-2xs">
          -{discountPct}%
        </span>
      )}

      <div className="absolute right-2.5 top-2.5 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={handleWishlist}
          aria-label="Toggle wishlist"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white/95 text-ink shadow-2xs transition hover:border-rose-brand"
        >
          <Heart
            className={`h-3.5 w-3.5 transition ${
              isWishlisted ? 'fill-rose-brand text-rose-brand' : 'text-ink'
            }`}
          />
        </button>
        {cardStyle === 'default' && (
          <span
            title="Quick View"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white/95 text-ink shadow-2xs transition hover:border-rose-brand hover:text-rose-brand"
          >
            <Eye className="h-3.5 w-3.5" />
          </span>
        )}
      </div>

      {/* Multiple Image Dots Indicator */}
      {images.length > 1 && (
        <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full bg-ink/30 px-2 py-1 backdrop-blur-xs">
          {images.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`View image ${idx + 1}`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setSliderActivated(true);
                setActiveImgIdx(idx);
              }}
              className={`h-1.5 rounded-full transition-all ${
                idx === safeImgIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/60 hover:bg-white/90'
              }`}
            />
          ))}
        </div>
      )}

      {!inStock && (
        <div className="absolute inset-x-0 bottom-0 z-20 bg-ink/85 py-1.5 text-center text-[10px] font-semibold uppercase tracking-widest text-canvas">
          Sold Out
        </div>
      )}

      {extraOverlay}
    </div>
  );

  const renderPriceGroup = (alignClass = '') => (
    <div className={`flex flex-wrap items-baseline gap-2 ${alignClass}`}>
      {discountPct > 0 && (
        <span className="text-xs text-ink-muted line-through sm:text-sm">
          {formatPrice(product.basePrice)}
        </span>
      )}
      <span className="text-base font-bold text-rose-brand sm:text-lg">
        {formatPrice(effectivePrice)}
      </span>
    </div>
  );

  // Marketplace Pro Theme Card
  if (activeSiteTheme === 'marketplace') {
    const radiusClass =
      mp.cardRadius === 'compact'
        ? 'rounded-lg'
        : mp.cardRadius === 'soft'
          ? 'rounded-2xl'
          : 'rounded-xl';

    return (
      <Link
        to={`/product/${product.slug}`}
        onMouseEnter={prefetchProduct}
        onFocus={prefetchProduct}
        className={`group flex flex-col overflow-hidden ${radiusClass} border border-line bg-white transition duration-200 hover:-translate-y-0.5 hover:border-rose-brand hover:shadow-md`}
      >
        <div
          onMouseEnter={() => {
            if (images.length > 1) {
              setSliderActivated(true);
              setActiveImgIdx(1);
            }
          }}
          onMouseLeave={() => {
            if (images.length > 1) setActiveImgIdx(0);
          }}
          onTouchStart={(e) => {
            if (images.length > 1) setSliderActivated(true);
            handleImageTouchStart(e);
          }}
          onTouchEnd={handleImageTouchEnd}
          className="relative aspect-square overflow-hidden bg-slate-100"
        >
          <div
            style={{ transform: `translateX(-${safeImgIdx * 100}%)` }}
            className="flex h-full w-full transition-transform duration-500 ease-out"
          >
            {(sliderActivated ? images : images.slice(0, 1)).map((img, idx) => (
              <img
                key={idx}
                src={img.url || DEFAULT_PRODUCT_IMAGE}
                alt={product.title}
                decoding="async"
                className="h-full w-full shrink-0 object-cover"
              />
            ))}
          </div>

          {mp.showDiscountBadge !== false && discountPct > 0 && (
            <span
              style={{ backgroundColor: mp.primaryColor }}
              className="absolute left-2 top-2 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-2xs"
            >
              -{discountPct}%
            </span>
          )}

          <button
            type="button"
            onClick={handleWishlist}
            aria-label="Toggle wishlist"
            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-2xs transition hover:text-rose-brand"
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                isWishlisted ? 'fill-rose-brand text-rose-brand' : ''
              }`}
            />
          </button>

          {!inStock && (
            <div className="absolute inset-x-0 bottom-0 bg-slate-900/85 py-1 text-center text-[10px] font-bold uppercase tracking-wider text-white">
              Out of Stock
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col p-2.5 sm:p-3">
          <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            {categoryLabel}
          </p>
          <h3 className="mt-0.5 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-ink transition group-hover:text-rose-brand sm:min-h-[2.75rem] sm:text-[15px]">
            {product.title}
          </h3>

          <div className="mt-1.5 flex flex-wrap items-baseline gap-1.5">
            <span className="text-sm font-extrabold text-rose-brand sm:text-base">
              {formatPrice(effectivePrice)}
            </span>
            {discountPct > 0 && (
              <span className="text-[11px] text-ink-muted line-through">
                {formatPrice(product.basePrice)}
              </span>
            )}
          </div>

          {(mp.showRatingStars !== false || mp.showSoldCount !== false) && (
            <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px] text-ink-muted">
              {mp.showRatingStars !== false ? (
                <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  <span>{(product.ratingsAvg || 4.6).toFixed(1)}</span>
                </span>
              ) : (
                <span />
              )}
              {mp.showSoldCount !== false && (
                <span>{product.soldCount || 0} sold</span>
              )}
            </div>
          )}

          <div className="mt-auto pt-2.5">
            {mp.cardActionStyle === 'add-only' ? (
              <button
                type="button"
                disabled={!inStock}
                onClick={handleAddToCart}
                style={inStock ? { backgroundColor: mp.primaryColor } : undefined}
                className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg text-[11px] font-bold text-white transition hover:opacity-90 disabled:bg-slate-200 disabled:text-slate-400"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                <span>{inStock ? 'Add to Cart' : 'Sold Out'}</span>
              </button>
            ) : mp.cardActionStyle === 'icon' ? (
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-emerald-700">
                  {inStock ? 'In Stock' : 'Out of Stock'}
                </span>
                <button
                  type="button"
                  disabled={!inStock}
                  onClick={handleAddToCart}
                  style={inStock ? { backgroundColor: mp.primaryColor } : undefined}
                  aria-label="Add to cart"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-white transition hover:opacity-90 disabled:bg-slate-200"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={!inStock}
                  onClick={handleAddToCart}
                  className="flex h-8 items-center justify-center gap-1 rounded-lg bg-rose-tint text-[11px] font-bold text-rose-brand transition hover:bg-rose-brand hover:text-white disabled:opacity-40"
                >
                  <ShoppingCart className="h-3 w-3" /> Cart
                </button>
                <button
                  type="button"
                  disabled={!inStock}
                  onClick={handleQuickOrder}
                  style={inStock ? { backgroundColor: mp.primaryColor } : undefined}
                  className="flex h-8 items-center justify-center gap-1 rounded-lg text-[11px] font-bold text-white transition hover:opacity-90 disabled:bg-slate-300"
                >
                  Buy Now
                </button>
              </div>
            )}
          </div>
        </div>
      </Link>
    );
  }

  // Design 2: Add to Cart + Quick Order Stacked Buttons
  if (cardStyle === 'action-buttons') {
    return (
      <Link
        to={`/product/${product.slug}`}
        onMouseEnter={prefetchProduct}
        onFocus={prefetchProduct}
        className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white p-3 transition duration-300 hover:border-rose-brand/45 hover:shadow-[0_12px_30px_-12px_rgba(31,23,26,0.12)] sm:p-3.5"
      >
        {renderMediaBox('aspect-square', 'rounded-xl')}

        <div className="flex flex-1 flex-col pt-3">
          <h3 className="line-clamp-2 min-h-[2.6rem] overflow-hidden text-sm font-semibold leading-snug text-ink transition group-hover:text-rose-brand sm:min-h-[2.85rem] sm:text-[15.5px]">
            {product.title}
          </h3>
          <p className="mt-0.5 truncate text-[9.5px] font-medium uppercase tracking-wide text-ink-muted sm:text-[10px]">{categoryLabel}</p>

          <div className="mt-2">{renderPriceGroup()}</div>

          <div className="mt-auto space-y-2 pt-3">
            <button
              type="button"
              disabled={!inStock}
              onClick={handleAddToCart}
              className="pc-btn-add flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-rose-brand text-[11px] font-semibold text-white transition-all duration-200 hover:bg-ink hover:shadow-sm active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-muted sm:text-xs"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>{inStock ? 'Add To Cart' : 'Out of Stock'}</span>
            </button>
            <button
              type="button"
              disabled={!inStock}
              onClick={handleQuickOrder}
              className="group/quick pc-btn-quick flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-ink/80 bg-white text-[11px] font-semibold text-ink transition-all duration-200 hover:border-ink hover:bg-ink hover:text-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:text-xs"
            >
              <Zap className="h-3.5 w-3.5 text-rose-brand transition-colors group-hover/quick:text-amber-300" />
              <span>Quick Order</span>
            </button>
          </div>
        </div>
      </Link>
    );
  }

  // Design 3: Boutique Editorial (Portrait 4:5 + Hover Quick Add)
  if (cardStyle === 'editorial-overlay') {
    return (
      <Link
        to={`/product/${product.slug}`}
        onMouseEnter={prefetchProduct}
        onFocus={prefetchProduct}
        className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition duration-300 hover:border-rose-brand/50 hover:shadow-[0_14px_32px_-12px_rgba(31,23,26,0.14)]"
      >
        {renderMediaBox(
          'aspect-[4/5]',
          'rounded-none',
          inStock ? (
            <div className="absolute inset-x-3 bottom-8 z-10 translate-y-0 opacity-100 transition duration-300 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100">
              <button
                type="button"
                onClick={handleAddToCart}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-white/95 text-[11px] font-semibold uppercase tracking-wider text-ink shadow-md backdrop-blur-xs transition hover:bg-rose-brand hover:text-white"
              >
                <ShoppingCart className="h-3.5 w-3.5" /> Quick Add
              </button>
            </div>
          ) : null
        )}

        <div className="flex flex-1 flex-col p-3.5 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-rose-brand">
            {categoryLabel}
          </p>
          <h3 className="mt-1 line-clamp-2 min-h-[2.5rem] overflow-hidden font-serif text-sm font-semibold leading-snug text-ink sm:min-h-[2.75rem] sm:text-base">
            {product.title}
          </h3>
          <div className="mt-auto pt-2">{renderPriceGroup('justify-center')}</div>
        </div>
      </Link>
    );
  }

  // Design 4: Detailed Spec + Dual Pill CTA
  if (cardStyle === 'compact-dual') {
    return (
      <Link
        to={`/product/${product.slug}`}
        onMouseEnter={prefetchProduct}
        onFocus={prefetchProduct}
        className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white p-3 transition duration-300 hover:border-rose-brand/45 hover:shadow-md sm:p-3.5"
      >
        {renderMediaBox('aspect-[5/4]', 'rounded-xl')}

        <div className="flex flex-1 flex-col pt-3">
          <div className="flex items-center justify-between gap-2 text-[10px] font-medium text-ink-muted">
            <span className="truncate uppercase tracking-wider">{categoryLabel}</span>
            <span className="flex items-center gap-0.5 font-semibold text-ink">
              <Star className="h-3 w-3 fill-rose-brand text-rose-brand" />
              {(product.ratingsAvg || 4.5).toFixed(1)}
            </span>
          </div>

          <h3 className="mt-1 line-clamp-2 min-h-[2.6rem] overflow-hidden text-sm font-semibold leading-snug text-ink group-hover:text-rose-brand sm:min-h-[2.85rem] sm:text-[15.5px]">
            {product.title}
          </h3>

          <div className="mt-2 flex items-baseline justify-between gap-2">
            {renderPriceGroup()}
            <span className="text-[10px] font-semibold text-ink-muted">
              {inStock ? `${product.totalStock} left` : '0 left'}
            </span>
          </div>

          <div className="mt-auto grid grid-cols-2 gap-2 pt-3">
            <button
              type="button"
              disabled={!inStock}
              onClick={handleAddToCart}
              className="flex h-9 items-center justify-center gap-1 rounded-full bg-rose-tint text-xs font-semibold text-rose-deep transition hover:bg-rose-brand hover:text-white disabled:opacity-40"
            >
              <ShoppingCart className="h-3.5 w-3.5" /> Cart
            </button>
            <button
              type="button"
              disabled={!inStock}
              onClick={handleQuickOrder}
              className="flex h-9 items-center justify-center gap-1 rounded-full bg-ink text-xs font-semibold text-canvas transition hover:bg-rose-brand disabled:opacity-40"
            >
              Buy Now
            </button>
          </div>
        </div>
      </Link>
    );
  }

  // Design 1 (Default): Classic Minimal with Circular Quick Add
  return (
    <Link
      to={`/product/${product.slug}`}
        onMouseEnter={prefetchProduct}
        onFocus={prefetchProduct}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white p-3 transition duration-300 hover:border-rose-brand/45 hover:shadow-[0_12px_30px_-12px_rgba(31,23,26,0.12)] sm:p-3.5"
    >
      {renderMediaBox('aspect-square', 'rounded-xl')}

      <div className="flex flex-1 flex-col pt-3">
        <h3 className="line-clamp-2 min-h-[2.6rem] overflow-hidden text-sm font-semibold leading-snug text-ink transition group-hover:text-rose-brand sm:min-h-[2.85rem] sm:text-[15.5px]">
          {product.title}
        </h3>

        <p className="mt-0.5 truncate text-[9.5px] font-medium uppercase tracking-wide text-ink-muted sm:text-[10px]">{categoryLabel}</p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          {renderPriceGroup()}

          <button
            type="button"
            disabled={!inStock}
            onClick={handleAddToCart}
            aria-label="Quick add to cart"
            className="pc-btn-add flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-brand text-white shadow-2xs transition-all duration-200 hover:scale-105 hover:bg-ink active:scale-95 disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-muted sm:h-10 sm:w-10"
          >
            <ShoppingCart strokeWidth={1.6} className="h-4 w-4" />
          </button>
        </div>
      </div>
    </Link>
  );
});
