import { useState } from 'react';
import { Heart, Minus, Plus, ShoppingBag, ShoppingCart, Star, Zap, ShieldCheck, Truck, RotateCcw } from 'lucide-react';
import { formatPrice } from '../../../utils/formatPrice';
import { useAdminMockStore } from '../../../store/adminMockStore';
import { DEFAULT_CITRUS_CONFIG, DEFAULT_ROSE_CONFIG } from '../../../utils/siteThemeDefaults';
import { getThemePageMeta } from '../../../utils/themePageStyles';
import { ProductReviews } from '../../../components/shop/ProductReviews';
import { StickyMobileAddBar } from '../components/StickyMobileAddBar';
import { SwipeableProductImage } from '../components/SwipeableProductImage';
import { ProductLightbox } from '../components/ProductLightbox';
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
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const ctr = useAdminMockStore((s) => s.siteThemeConfig?.citrus) || DEFAULT_CITRUS_CONFIG;
  const def = useAdminMockStore((s) => s.siteThemeConfig?.default) || DEFAULT_ROSE_CONFIG;
  const meta = getThemePageMeta(activeTheme);
  const isRose = activeTheme === 'default';
  const isFashion = activeTheme === 'fashion';
  const isMarketplace = activeTheme === 'marketplace';
  const isOrganic = activeTheme === 'organic';
  const isMint = activeTheme === 'mint';
  const isCitrus = activeTheme === 'citrus';
  const isHarvest = activeTheme === 'harvest';
  const isMegaBazaar = activeTheme === 'megabazaar';
  const isTechMall = activeTheme === 'techmall';
  const isVelvetMart = activeTheme === 'velvetmart';

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const sku = selectedVariant?.sku || product.sku;
  const galleryAspectMode = isCitrus
    ? ctr.productGalleryAspect || 'auto'
    : isRose
    ? def.productGalleryAspect || 'auto'
    : 'fixed';
  const roseGalleryWidthPct = isRose
    ? Math.min(65, Math.max(30, Number(def.productGalleryWidth) || 50))
    : null;
  const shortDesc = product.shortDescription || '';
  const fullDesc = product.description || '';

  const thumbRadius = isFashion
    ? 'rounded-none'
    : isMarketplace || isMegaBazaar
    ? 'rounded-md'
    : isTechMall
    ? 'rounded-lg'
    : isMint || isCitrus || isHarvest || isVelvetMart
    ? 'rounded-2xl'
    : 'rounded-xl';

  const thumbActiveBorder = isFashion
    ? 'border-ink opacity-100'
    : isMegaBazaar
    ? 'border-[#EE4D2D] ring-2 ring-[#FDE047] opacity-100'
    : isTechMall
    ? 'border-[#06B6D4] ring-2 ring-[#2563EB]/40 opacity-100'
    : isVelvetMart
    ? 'border-[#3730A3] ring-2 ring-[#D97706]/40 opacity-100'
    : isHarvest
    ? 'border-[#0D9488] ring-2 ring-[#F59E0B]/40 opacity-100'
    : isCitrus
    ? 'border-[#5F9C3F] ring-2 ring-[#FFE134] opacity-100'
    : 'border-rose-brand opacity-100';

  const priceBoxClass = isFashion
    ? 'rounded-none border-y border-ink/20 bg-transparent px-0 py-4'
    : isMegaBazaar
    ? 'rounded-lg border-l-4 border-[#EE4D2D] bg-[#FFF1EE] px-4 py-3.5'
    : isTechMall
    ? 'rounded-xl border border-slate-800 bg-[#0F172A] px-5 py-4 text-white [&_span.text-ink]:text-white [&_span.text-ink-muted]:text-slate-400'
    : isVelvetMart
    ? 'rounded-[22px] border border-indigo-100 bg-gradient-to-r from-[#EEF2FF] to-[#FFFBEB] px-5 py-4'
    : isMarketplace
    ? 'rounded-xl border border-line bg-canvas px-4 py-3.5'
    : isOrganic
    ? 'rounded-2xl border border-[#DCE4D8] bg-[#EEF5F0] px-5 py-4'
    : isMint
    ? 'rounded-[24px] border border-[#CBE0D5] bg-gradient-to-r from-[#DCEEE6]/80 to-[#ECF5F1] px-5 py-4'
    : isCitrus
    ? 'rounded-[24px] border-2 border-[#D6E4C9] bg-[#FFFCE0] px-5 py-4'
    : isHarvest
    ? 'rounded-[24px] border border-[#FDE68A] bg-gradient-to-r from-[#ECFDF5] via-[#FEF3C7]/75 to-[#FFF1F2]/75 px-5 py-4'
    : 'rounded-2xl border border-line bg-rose-tint/45 px-5 py-4';

  const infoWrapClass = isMegaBazaar
    ? 'space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-6'
    : isTechMall
    ? 'space-y-5 rounded-xl border border-slate-300 bg-white p-5 shadow-xs sm:p-6 lg:col-span-6'
    : isVelvetMart
    ? 'space-y-5 rounded-[28px] border border-indigo-100 bg-white p-5 shadow-[0_18px_40px_-26px_rgba(55,48,163,0.2)] sm:p-7 lg:col-span-6'
    : isMarketplace
    ? 'space-y-5 rounded-xl border border-line bg-white p-5 shadow-2xs lg:col-span-6'
    : isHarvest
    ? 'space-y-5 rounded-[30px] border border-[#E6E2DC] bg-white p-5 shadow-[0_18px_40px_-24px_rgba(13,148,136,0.25)] sm:p-7 lg:col-span-6'
    : isMint
    ? 'space-y-5 rounded-[30px] border border-[#CBE0D5] bg-white/95 p-5 shadow-[0_16px_36px_-22px_rgba(28,91,71,0.22)] sm:p-7 lg:col-span-6'
    : isCitrus
    ? 'rounded-[30px] border-2 border-[#D6E4C9] bg-white p-5 sm:p-7'
    : isOrganic
    ? 'space-y-5 rounded-3xl border border-[#DCE4D8] bg-white p-5 sm:p-7 lg:col-span-6'
    : isRose
    ? 'space-y-5'
    : 'space-y-5 lg:col-span-6';

  const citrusPreset = isCitrus ? ctr.productPagePreset || 'standard' : 'standard';
  const citrusGalleryCol =
    isCitrus && citrusPreset === 'wide-gallery'
      ? 'lg:col-span-7'
      : 'lg:col-span-6';
  const citrusInfoCol =
    isCitrus && citrusPreset === 'wide-gallery'
      ? 'lg:col-span-5'
      : 'lg:col-span-6';
  const citrusGalleryOrder =
    isCitrus && ctr.productGalleryPosition === 'right' ? 'lg:order-2' : '';
  const citrusInfoOrder =
    isCitrus && ctr.productGalleryPosition === 'right' ? 'lg:order-1' : '';
  const citrusThumbClass =
    ctr.productThumbSize === 'sm'
      ? 'h-16 w-14'
      : ctr.productThumbSize === 'lg'
        ? 'h-24 w-20'
        : 'h-20 w-16';
  const citrusBtnRadius = isCitrus ? `${Number(ctr.productButtonRadius ?? 999)}px` : undefined;
  const citrusGalleryRadius = isCitrus ? `${Number(ctr.productGalleryRadius ?? 28)}px` : undefined;
  const citrusAddBtnStyle = isCitrus
    ? {
        borderRadius: citrusBtnRadius,
        backgroundColor: ctr.productAddBtnBg || ctr.primaryColor || '#5F9C3F',
        color: ctr.productAddBtnText || '#FFFFFF',
      }
    : undefined;
  const citrusBuyBtnStyle = isCitrus
    ? {
        borderRadius: citrusBtnRadius,
        backgroundColor: ctr.productBuyBtnBg || ctr.accentColor || '#FFE134',
        color: ctr.productBuyBtnText || ctr.inkColor || '#1F3314',
      }
    : undefined;
  const citrusEffectiveInfoWrapClass = isCitrus
    ? ctr.productInfoBoxStyle === 'flat'
      ? `space-y-5 p-1 ${citrusInfoCol} ${citrusInfoOrder}`
      : `space-y-5 ${infoWrapClass} ${citrusInfoCol} ${citrusInfoOrder}`
    : infoWrapClass;

  const buyNowClass = isFashion
    ? 'rounded-none border border-ink bg-transparent text-ink hover:bg-ink hover:text-canvas'
    : isMegaBazaar
    ? 'rounded-md bg-[#F59E0B] text-slate-900 font-black hover:bg-[#D97706]'
    : isTechMall
    ? 'rounded-lg bg-[#0F172A] text-cyan-400 font-mono font-bold hover:bg-slate-800'
    : isVelvetMart
    ? 'rounded-full bg-[#D97706] text-white font-extrabold hover:bg-[#B45309]'
    : isMarketplace
    ? 'rounded-lg bg-ink text-white hover:bg-ink/90'
    : isOrganic
    ? 'rounded-full bg-[#D97706] text-white hover:bg-[#B45309]'
    : isMint
    ? 'rounded-full border border-[#1C5B47] bg-[#DCEEE6] text-[#1C5B47] hover:bg-[#1C5B47] hover:text-white'
    : isCitrus
    ? 'rounded-full bg-[#FFE134] text-[#1F3314] font-extrabold hover:bg-[#F5BD1E]'
    : isHarvest
    ? 'rounded-full bg-gradient-to-r from-[#F59E0B] to-[#F43F5E] text-white font-extrabold hover:opacity-95'
    : 'rounded-full border border-rose-brand bg-rose-brand text-white hover:bg-rose-deep';

  const wishlistBtnShape = isFashion
    ? 'rounded-none border border-line bg-white hover:border-ink'
    : isMegaBazaar
    ? 'rounded-md border border-slate-200 bg-white hover:border-[#EE4D2D]'
    : isTechMall
    ? 'rounded-lg border border-slate-300 bg-white hover:border-[#2563EB]'
    : isMarketplace
    ? 'rounded-lg border border-line bg-white hover:border-rose-brand'
    : 'rounded-full border border-line bg-white hover:border-rose-brand';

  const themePerks = isMegaBazaar
    ? ['Flash Price Lock', 'COD 64 Districts', '7-Day Easy Return']
    : isTechMall
    ? ['Official Warranty', 'Sealed Genuine Unit', 'Same-Day Dhaka']
    : isVelvetMart
    ? ['Prime Cashback', 'Free Over ৳1,800', 'Verified Seller']
    : isOrganic
    ? ['100% Pure & Lab-Tested', 'Sealed Fresh Jar', 'Cash on Delivery']
    : isCitrus
    ? [
        ctr.productPerk1 ?? 'Farm-Direct Freshness',
        ctr.productPerk2 ?? 'Zero Chemicals',
        ctr.productPerk3 ?? 'Express Delivery',
      ].filter(Boolean)
    : isHarvest
    ? ['Pure Organic Batch', '7-Day Replacement', '64 Districts COD']
    : isFashion
    ? ['Tailored Finish', 'Signature Packaging', '7-Day Exchange']
    : isMint
    ? ['Curated Quality', 'Hygienic Packing', 'Fast COD']
    : isMarketplace
    ? ['100% Authentic', 'Rapid Dispatch', 'Easy Return']
    : [];

  return (
    <div className="space-y-10 pb-36 md:pb-4">
      {(!isCitrus || ctr.productShowBreadcrumb !== false) && <ProductBreadcrumb product={product} />}

      {/* Product Main */}
      <div
        style={roseGalleryWidthPct ? { '--prod-gal-w': `${roseGalleryWidthPct}%` } : undefined}
        className={`grid gap-6 lg:gap-10 ${
          roseGalleryWidthPct
            ? 'lg:grid-cols-[var(--prod-gal-w)_minmax(0,1fr)]'
            : 'lg:grid-cols-12'
        }`}
      >
        {/* Image Gallery */}
        <div
          className={`min-w-0 space-y-3 ${
            isCitrus
              ? `${citrusGalleryCol} ${citrusGalleryOrder} ${citrusPreset === 'sticky-gallery' ? 'lg:sticky lg:top-24 lg:self-start' : ''}`
              : roseGalleryWidthPct
              ? ''
              : 'lg:col-span-6'
          }`}
        >
          <div
            style={
              isCitrus
                ? { borderRadius: citrusGalleryRadius, borderColor: ctr.lineColor || '#D6E4C9' }
                : undefined
            }
            className={`relative ${isFashion ? 'border border-line bg-white p-1' : isMegaBazaar ? 'rounded-lg border border-slate-200 bg-white p-1' : isTechMall ? 'rounded-xl border border-slate-800 bg-[#0F172A] p-1.5' : isVelvetMart ? 'rounded-[28px] border border-indigo-100 bg-white p-1.5 shadow-sm' : isCitrus ? 'border-2 bg-white p-1.5 overflow-hidden' : isHarvest ? 'rounded-[30px] bg-gradient-to-br from-[#059669]/25 via-[#F59E0B]/20 to-[#F43F5E]/25 p-1.5' : ''}`}
          >
            <SwipeableProductImage
              images={images}
              selectedIdx={selectedImageIdx}
              onSelectIdx={setSelectedImageIdx}
              alt={product.title}
              mainImageRef={mainImageRef}
              onImageClick={() => {
                if (isRose && def.productEnableLightbox === false) return;
                setLightboxOpen(true);
              }}
              className={
                galleryAspectMode === 'auto'
                  ? 'w-full rounded-[22px] bg-white'
                  : 'aspect-[4/5] rounded-3xl border border-line bg-white'
              }
              imgClassName={
                galleryAspectMode === 'auto'
                  ? 'block h-auto max-h-[75vh] w-full object-contain'
                  : 'h-full w-full object-cover'
              }
            >
              {(!isCitrus || ctr.productShowWishlistBtn !== false) && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleWishlist();
                  }}
                  aria-label="Save to wishlist"
                  title="Save to wishlist"
                  className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white/95 text-ink shadow-sm backdrop-blur-sm transition hover:border-rose-brand hover:scale-105"
                >
                  <Heart className={`h-4.5 w-4.5 ${saved ? 'fill-rose-brand text-rose-brand' : ''}`} />
                </button>
              )}
            </SwipeableProductImage>
          </div>

          {images.length > 1 && (!isCitrus || ctr.productShowThumbnails !== false) && (
            <div className="flex flex-wrap gap-2 sm:gap-3">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`${isCitrus ? citrusThumbClass : 'h-20 w-16'} shrink-0 overflow-hidden border-2 transition ${thumbRadius} ${
                    selectedImageIdx === idx
                      ? thumbActiveBorder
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
        <div
          style={
            isCitrus && ctr.productInfoBoxStyle !== 'flat'
              ? { borderColor: ctr.lineColor || '#D6E4C9' }
              : undefined
          }
          className={`min-w-0 ${citrusEffectiveInfoWrapClass}`}
        >
          <div>
            {(!isCitrus || ctr.productShowEyebrow !== false) && (
              <div className={`flex flex-wrap items-center gap-2 ${meta.eyebrowClass}`}>
                <span>{product.brand || meta.brandLabel}</span>
                {product.category?.name && (
                  <>
                    <span className="text-line">/</span>
                    <span className="text-ink-muted">{product.category.name}</span>
                  </>
                )}
              </div>
            )}

            <h1
              style={isCitrus ? { fontSize: `clamp(22px, 3vw, ${Number(ctr.productTitleSize) || 32}px)` } : undefined}
              className={`mt-2 text-2xl leading-tight sm:text-4xl ${meta.headingClass}`}
            >
              {product.title}
            </h1>

            {sku && (!isRose || def.productShowSku !== false) && (
              <div className="mt-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                  SKU: <span className="font-mono text-ink">{sku}</span>
                </span>
              </div>
            )}

            {(!isCitrus || ctr.productShowRating !== false || ctr.productShowStockBadge !== false) && (
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                {(!isCitrus || ctr.productShowRating !== false) && (
                  <div className="flex items-center gap-1 font-semibold text-ink">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span>{product.ratingsAvg?.toFixed(1) || '0.0'}</span>
                    <span className="text-ink-muted">({product.ratingsCount || 0} reviews)</span>
                  </div>
                )}
                {(!isCitrus || (ctr.productShowRating !== false && ctr.productShowStockBadge !== false)) && (
                  <span className="text-line">•</span>
                )}
                {(!isCitrus || ctr.productShowStockBadge !== false) && (
                  <StockBadge stock={currentStock} threshold={lowStockThreshold} />
                )}
              </div>
            )}
          </div>

          {/* Price Box */}
          <div
            style={
              isCitrus
                ? {
                    backgroundColor: ctr.productPriceBoxBg || '#FFFCE0',
                    borderColor: ctr.productPriceBoxBorder || ctr.lineColor || '#D6E4C9',
                    borderRadius: `${Number(ctr.productPriceBoxRadius ?? 24)}px`,
                  }
                : undefined
            }
            className={`flex flex-wrap items-baseline gap-3 ${priceBoxClass}`}
          >
            <span
              style={
                isCitrus
                  ? {
                      fontSize: `clamp(22px, 2.6vw, ${Number(ctr.productPriceSize) || 30}px)`,
                      color: ctr.productPriceColor || ctr.inkColor || '#1F3314',
                    }
                  : undefined
              }
              className={`text-2xl text-ink sm:text-3xl ${isFashion ? 'font-serif font-normal' : 'font-extrabold'}`}
            >
              {formatPrice(displayPrice)}
            </span>
            {discountPct > 0 && compareAtPrice && (
              <>
                <span className="text-base text-ink-muted line-through">
                  {formatPrice(compareAtPrice)}
                </span>
                <span className={`px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}>
                  {(isCitrus && ctr.productSaveBadgePrefix) || 'Save'} {discountPct}%
                </span>
              </>
            )}
          </div>

          {/* Theme Trust Perks Strip */}
          {themePerks.length > 0 && (!isCitrus || ctr.productShowInlinePerks !== false) && (
            <div className={`grid gap-2 ${themePerks.length === 1 ? 'grid-cols-1' : themePerks.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
              {themePerks.map((perk, idx) => {
                const Icon = idx === 0 ? ShieldCheck : idx === 1 ? RotateCcw : Truck;
                return (
                  <div
                    key={`${perk}-${idx}`}
                    className={`flex flex-col items-center gap-1 px-2 py-2.5 text-center text-[10px] font-bold text-ink ${meta.softCardClass}`}
                  >
                    <Icon className="h-3.5 w-3.5 text-rose-brand" />
                    <span className="leading-tight">{perk}</span>
                  </div>
                );
              })}
            </div>
          )}

          {(!isCitrus || ctr.productShowDescription !== false) && (!isRose || def.productShowShortDesc !== false) && shortDesc && (
            <ProductDescription description={shortDesc} />
          )}

          <VariantSelector
            variants={product.variants}
            selectedVariant={selectedVariant}
            onSelectVariant={setSelectedVariant}
          />

          {/* Mobile Stacked Quantity + Add to Cart + Order Now */}
          <div className="flex flex-col gap-2.5 sm:hidden">
            <div className={`flex h-11 w-full items-center justify-between px-3 ${meta.qtyWrapClass}`}>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="flex h-8 w-10 items-center justify-center rounded-full text-ink hover:bg-rose-tint"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="text-sm font-bold text-ink tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, currentStock), q + 1))}
                aria-label="Increase quantity"
                className="flex h-8 w-10 items-center justify-center rounded-full text-ink hover:bg-rose-tint"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={onAddToCart}
              style={citrusAddBtnStyle}
              className={`inline-flex h-11 w-full items-center justify-center gap-2 px-4 text-xs font-bold uppercase tracking-[0.12em] transition hover:brightness-95 disabled:opacity-40 ${meta.buttonPrimary}`}
            >
              <ShoppingCart className="h-4 w-4 shrink-0" />
              <span>
                {currentStock > 0
                  ? isCitrus
                    ? ctr.productAddToCartLabel || 'Add to Cart'
                    : 'Add to Cart'
                  : 'Sold Out'}
              </span>
            </button>

            {(!isCitrus || ctr.productShowBuyNow !== false) && (
              <button
                type="button"
                disabled={currentStock <= 0}
                onClick={onQuickOrder}
                style={citrusBuyBtnStyle}
                className={`inline-flex h-11 w-full items-center justify-center gap-2 px-4 text-xs font-bold uppercase tracking-[0.12em] transition hover:brightness-95 disabled:opacity-40 ${buyNowClass}`}
              >
                <Zap className="h-4 w-4 shrink-0" />
                <span>{(isCitrus && ctr.productBuyNowLabel) || 'Order Now'}</span>
              </button>
            )}
          </div>

          {/* Desktop Quantity, Add to Bag, Buy Now & Wishlist */}
          <div className="hidden items-center gap-3 pt-1 sm:flex">
            <div className={`inline-flex h-12 items-center px-2 ${meta.qtyWrapClass}`}>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="flex h-9 w-9 items-center justify-center text-ink hover:text-rose-brand"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold text-ink">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, currentStock), q + 1))}
                aria-label="Increase quantity"
                className="flex h-9 w-9 items-center justify-center text-ink hover:text-rose-brand"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={onAddToCart}
              style={citrusAddBtnStyle}
              className={`inline-flex h-12 flex-1 items-center justify-center gap-2 px-6 text-xs font-semibold uppercase tracking-[0.14em] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40 ${meta.buttonPrimary}`}
            >
              <ShoppingBag className="h-4 w-4" />
              {currentStock > 0
                ? isCitrus
                  ? ctr.productAddToCartLabel || 'Add to Cart'
                  : 'Add to Cart'
                : 'Out of Stock'}
            </button>

            {(!isCitrus || ctr.productShowBuyNow !== false) && (
              <button
                type="button"
                disabled={currentStock <= 0}
                onClick={onQuickOrder}
                style={citrusBuyBtnStyle}
                className={`inline-flex h-12 flex-1 items-center justify-center gap-2 px-6 text-xs font-semibold uppercase tracking-[0.14em] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40 ${buyNowClass}`}
              >
                <Zap className="h-4 w-4" />
                {(isCitrus && ctr.productBuyNowLabel) || 'Buy Now'}
              </button>
            )}
          </div>

          {(!isCitrus || ctr.productShowDeliverySummary !== false) && (!isRose || def.productShowDeliverySummary !== false) && (
            <DeliveryPaymentSummary
              customTexts={
                isCitrus
                  ? {
                      delivery: ctr.productDeliveryLine,
                      returnPolicy: ctr.productReturnLine,
                      payment: ctr.productPaymentLine,
                    }
                  : isRose && (def.productDeliveryLine1 || def.productDeliveryLine2 || def.productDeliveryLine3)
                  ? {
                      delivery: def.productDeliveryLine1 || undefined,
                      returnPolicy: def.productDeliveryLine2 || undefined,
                      payment: def.productDeliveryLine3 || undefined,
                    }
                  : null
              }
            />
          )}

          {(!isCitrus || ctr.productShowShareBar !== false) && (!isRose || def.productShowShareBar !== false) && (
            <ProductShareBar title={product.title} displayPrice={displayPrice} />
          )}
        </div>
      </div>

      {/* Full Description Section Below Main Product Area */}
      {(!isCitrus || ctr.productShowDescription !== false) && fullDesc && (
        <section className={`rounded-3xl border border-line bg-white p-5 sm:p-8 ${isCitrus ? 'border-2' : ''}`}>
          <h2 className="mb-4 font-serif text-xl font-semibold text-ink sm:text-2xl">
            Description
          </h2>
          <ProductDescription description={fullDesc} />
        </section>
      )}

      <ProductLightbox
        open={lightboxOpen}
        images={images}
        initialIndex={selectedImageIdx}
        alt={product.title}
        onClose={() => setLightboxOpen(false)}
      />

      {(!isCitrus || ctr.productShowReviews !== false) && (
        <ProductReviews
          productId={product._id}
          ratingsAvg={product.ratingsAvg || 0}
          ratingsCount={product.ratingsCount || 0}
        />
      )}

      {(!isCitrus || ctr.productShowStickyMobileBar !== false) && (!isRose || def.productShowStickyMobileBar !== false) && (
        <StickyMobileAddBar
          displayPrice={displayPrice}
          quantity={quantity}
          currentStock={currentStock}
          onAddToCart={onAddToCart}
          onQuickOrder={onQuickOrder}
        />
      )}

      {(!isCitrus || ctr.productShowRelated !== false) && (
        <RelatedProductsSection
          products={relatedProducts}
          overrideStyle={isCitrus ? ctr.productRelatedCardStyle || 'theme-default' : null}
        />
      )}

      {(!isCitrus || ctr.productShowRecentlyViewed !== false) && (
        <RecentlyViewedSection
          currentProductId={product._id}
          overrideStyle={isCitrus ? ctr.productRelatedCardStyle || 'theme-default' : null}
        />
      )}
    </div>
  );
}
