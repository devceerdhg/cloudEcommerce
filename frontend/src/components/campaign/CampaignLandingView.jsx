import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ShieldCheck,
  Lock,
  Unlock,
  ShoppingBag,
  ArrowRight,
  Gift,
  Zap,
  AlertTriangle,
  CheckCircle2,
  Tag,
  Truck,
  Layers,
} from 'lucide-react';
import { getCampaignTheme, summarizeCampaignRules } from '../../utils/campaignThemes';
import { formatPrice } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { CampaignCountdown } from './CampaignCountdown';

function getDiscountedProductPrice(product, campaign) {
  const base = product.discountPrice ?? product.basePrice ?? 0;
  if (!campaign) return base;
  const offer = campaign.offer || {};
  if (['DISCOUNT', 'FLASH_SALE'].includes(campaign.campaignType)) {
    if (offer.tiers?.length > 0) return base;
    if (offer.discountType === 'PERCENTAGE' && offer.discountValue > 0) {
      let disc = Math.round((base * offer.discountValue) / 100);
      if (offer.maxDiscount) disc = Math.min(disc, offer.maxDiscount);
      return Math.max(0, base - disc);
    }
    if (offer.discountType === 'FIXED' && offer.discountValue > 0) {
      return Math.max(0, base - offer.discountValue);
    }
  }
  return base;
}

export function CampaignLandingView({
  campaign,
  products = [],
  cartEvaluation = null,
  cartSubtotal = 0,
  onAddProduct,
  onClaimSpecial,
  onAddBundle,
  previewMode = false,
  compactPreview = false,
}) {
  const design = campaign?.design || {};
  const offer = campaign?.offer || {};
  const rules = campaign?.rules || {};
  const theme = getCampaignTheme(design.themeId);
  const t = theme.tokens;

  const bannerImg = design.bannerImageUrl || theme.defaultBanner;
  const mobileBannerImg = design.mobileBannerImageUrl || bannerImg;
  const overlayOpacity = Number(design.bannerOverlayOpacity ?? 45) / 100;

  const heightClass = compactPreview
    ? 'min-h-[210px]'
    : design.bannerHeight === 'COMPACT'
      ? 'min-h-[240px] sm:min-h-[280px]'
      : design.bannerHeight === 'TALL'
        ? 'min-h-[380px] sm:min-h-[480px]'
        : 'min-h-[300px] sm:min-h-[380px]';

  const ruleChips = useMemo(() => summarizeCampaignRules(campaign), [campaign]);

  const specialProduct = offer.specialProductId || null;
  const rewardProduct = offer.rewardProductId || null;

  const nominalMatch = cartEvaluation?.nominalUnlocks?.find(
    (n) => String(n.campaignId) === String(campaign?._id)
  );
  const bumpMatch = cartEvaluation?.orderBumps?.find(
    (b) => String(b.campaignId) === String(campaign?._id)
  );
  const activeSpecialState = nominalMatch || bumpMatch || null;

  const minCheckout = Number(rules.minOrderAmountToCheckout || 0);
  const checkoutRemaining = Math.max(0, minCheckout - cartSubtotal);
  const checkoutProgress = minCheckout > 0 ? Math.min(100, Math.round((cartSubtotal / minCheckout) * 100)) : 100;

  const nominalMin = Number(rules.nominalMinQualifyingSpend || 0);
  const nominalCurrent = activeSpecialState ? activeSpecialState.currentQualifyingAmount : cartSubtotal;
  const nominalRemaining = activeSpecialState
    ? activeSpecialState.remainingToUnlock
    : Math.max(0, nominalMin - nominalCurrent);
  const nominalUnlocked = activeSpecialState
    ? activeSpecialState.unlocked
    : nominalMin <= 0 || nominalCurrent >= nominalMin;
  const nominalProgress = nominalMin > 0 ? Math.min(100, Math.round((nominalCurrent / nominalMin) * 100)) : 100;

  const isSplitHero = theme.layoutVariant === 'editorial-split' && !compactPreview;
  const isStackedFunnel = theme.layoutVariant === 'stacked-funnel';

  const scrollToProducts = () => {
    if (previewMode) return;
    const el = document.getElementById('campaign-products-grid');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const renderSpecialOfferCard = () => {
    if (!specialProduct && !rewardProduct) return null;

    const item = specialProduct || rewardProduct;
    const regularPrice = item.discountPrice ?? item.basePrice ?? 0;
    const specialPrice = specialProduct
      ? Number(offer.specialPrice ?? 0)
      : Math.round(regularPrice * (1 - (offer.getDiscountPercent ?? 100) / 100));
    const itemImage = item.images?.find((img) => img.isPrimary)?.url || item.images?.[0]?.url || item.image || DEFAULT_PRODUCT_IMAGE;

    return (
      <section className={`${t.specialPanel} ${compactPreview ? 'p-4' : 'p-5 sm:p-8'}`}>
        <div className={`flex flex-col gap-5 ${compactPreview ? '' : 'md:flex-row md:items-center md:justify-between'}`}>
          <div className="flex items-start gap-4">
            <img
              src={itemImage}
              alt={item.title}
              className={`${compactPreview ? 'h-20 w-20' : 'h-24 w-24 sm:h-28 sm:w-28'} shrink-0 rounded-2xl border border-black/10 bg-white object-cover shadow-sm`}
            />
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${t.logicPill}`}>
                  {nominalUnlocked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                  {campaign.campaignType === 'NOMINAL_UNLOCK'
                    ? nominalUnlocked
                      ? 'Unlocked Special Price'
                      : 'Conditional Nominal Price'
                    : campaign.campaignType === 'BOGO'
                      ? 'BOGO Reward Item'
                      : 'Order Bump Add-On'}
                </span>
                {rules.requiredPaymentMethod && rules.requiredPaymentMethod !== 'ANY' && (
                  <span className="rounded-full bg-black/10 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                    {rules.requiredPaymentMethod === 'SSLCOMMERZ' ? 'Prepaid Online Only' : 'COD Only'}
                  </span>
                )}
              </div>

              <h3 className={`font-serif font-semibold ${compactPreview ? 'text-base' : 'text-xl sm:text-2xl'}`}>
                {offer.bumpHeadline || item.title}
              </h3>
              <p className="text-xs opacity-80 sm:text-sm">
                {offer.bumpDescription ||
                  (nominalMin > 0
                    ? `Available at ৳${specialPrice.toLocaleString()} when you order at least ৳${nominalMin.toLocaleString()} (${rules.nominalConditionMode === 'PAYABLE_TOTAL' ? 'total payable' : 'of other products'}).`
                    : `Special campaign offer for ${item.title}.`)}
              </p>

              <div className="flex items-baseline gap-2.5 pt-1">
                <span className={`text-2xl font-extrabold ${t.productPrice}`}>
                  {specialPrice === 0 ? 'FREE' : formatPrice(specialPrice)}
                </span>
                {regularPrice > specialPrice && (
                  <span className="text-sm line-through opacity-55">
                    {formatPrice(regularPrice)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className={`flex flex-col gap-2.5 ${compactPreview ? 'w-full' : 'md:w-72 md:shrink-0'}`}>
            {nominalMin > 0 && (
              <div className="space-y-1.5 rounded-xl bg-black/5 p-3 text-xs">
                <div className="flex items-center justify-between font-semibold">
                  <span>{nominalUnlocked ? 'Condition Met!' : 'Unlock Progress'}</span>
                  <span>
                    {formatPrice(Math.min(nominalCurrent, nominalMin))} / {formatPrice(nominalMin)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-black/10">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${t.progressFill}`}
                    style={{ width: `${nominalProgress}%` }}
                  />
                </div>
                {!nominalUnlocked && (
                  <p className="text-[11px] opacity-80">
                    Add {formatPrice(nominalRemaining)} more to unlock at {formatPrice(specialPrice)}.
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => onClaimSpecial && onClaimSpecial(item)}
              className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 text-xs font-bold uppercase tracking-wider shadow-sm transition ${t.ctaBtn}`}
            >
              {activeSpecialState?.inCart ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Added to Bag
                </>
              ) : (
                <>
                  <Gift className="h-4 w-4" /> Claim for {specialPrice === 0 ? 'FREE' : formatPrice(specialPrice)}
                </>
              )}
            </button>
          </div>
        </div>
      </section>
    );
  };

  return (
    <div className={`${t.pageWrap} ${compactPreview ? 'rounded-2xl p-3 space-y-4' : 'min-h-[70vh] rounded-3xl p-3 sm:p-6 space-y-7 sm:space-y-10'}`}>
      {/* Announcement Ticker */}
      {design.announcementBarText && (
        <div className={`${t.ticker} rounded-xl px-4 py-2 text-center text-[11px] font-bold uppercase tracking-[0.16em]`}>
          {design.announcementBarText}
        </div>
      )}

      {/* Hero Banner */}
      {isSplitHero ? (
        <section className={`${t.heroShell} overflow-hidden`}>
          <div className="grid items-stretch lg:grid-cols-12">
            <div className="flex flex-col justify-center gap-4 p-6 sm:p-10 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                {design.badgeText && (
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] ${t.badge}`}>
                    <Sparkles className="h-3.5 w-3.5" />
                    {design.badgeText}
                  </span>
                )}
              </div>

              <h1 className={`${t.headline} text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl`}>
                {design.headline || campaign.title}
              </h1>
              {(design.subheadline || campaign.description) && (
                <p className={`${t.subheadline} max-w-xl text-sm leading-relaxed sm:text-base`}>
                  {design.subheadline || campaign.description}
                </p>
              )}

              {design.showCountdown !== false && campaign.endsAt && (
                <div className="pt-1">
                  <CampaignCountdown
                    endsAt={campaign.endsAt}
                    label={design.countdownLabel || 'Offer Ends In'}
                    styleVariant={design.countdownStyle || 'CARDS'}
                    themeTokens={t}
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={scrollToProducts}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-7 text-xs font-bold uppercase tracking-[0.14em] shadow-md transition ${t.ctaBtn}`}
                >
                  <span>{design.ctaText || 'Shop Offer Now'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="relative min-h-[240px] lg:col-span-5">
              <img
                src={bannerImg}
                alt={design.headline || campaign.title}
                className="h-full w-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{ backgroundColor: `rgba(0,0,0,${overlayOpacity * 0.45})` }}
              />
            </div>
          </div>
        </section>
      ) : (
        <section className={`${t.heroShell} relative overflow-hidden ${heightClass} flex items-center`}>
          <picture className="pointer-events-none absolute inset-0 h-full w-full">
            <source media="(max-width: 640px)" srcSet={mobileBannerImg} />
            <img
              src={bannerImg}
              alt={design.headline || campaign.title}
              className="h-full w-full object-cover"
            />
          </picture>
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(120deg, rgba(0,0,0,${Math.min(0.92, overlayOpacity + 0.25)}) 0%, rgba(0,0,0,${overlayOpacity}) 60%, rgba(0,0,0,${Math.max(0.15, overlayOpacity - 0.15)}) 100%)`,
            }}
          />

          <div className={`relative z-10 w-full ${compactPreview ? 'p-5' : 'p-6 sm:p-10 lg:p-12'}`}>
            <div className={`max-w-2xl ${compactPreview ? 'space-y-2.5' : 'space-y-4'}`}>
              {design.badgeText && (
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] ${t.badge}`}>
                  <Zap className="h-3 w-3" />
                  {design.badgeText}
                </span>
              )}

              <h1 className={`${t.headline} leading-tight ${compactPreview ? 'text-xl font-bold' : 'text-2xl font-semibold sm:text-4xl lg:text-5xl'}`}>
                {design.headline || campaign.title}
              </h1>

              {(design.subheadline || campaign.description) && (
                <p className={`${t.subheadline} ${compactPreview ? 'text-xs line-clamp-2' : 'text-sm sm:text-base max-w-xl'}`}>
                  {design.subheadline || campaign.description}
                </p>
              )}

              {design.showCountdown !== false && campaign.endsAt && (
                <div className="pt-1">
                  <CampaignCountdown
                    endsAt={campaign.endsAt}
                    label={design.countdownLabel || 'Offer Ends In'}
                    styleVariant={design.countdownStyle || 'CARDS'}
                    themeTokens={t}
                    compact={compactPreview}
                  />
                </div>
              )}

              <div className="pt-1">
                <button
                  type="button"
                  onClick={scrollToProducts}
                  className={`inline-flex items-center gap-2 rounded-full font-bold uppercase tracking-[0.14em] shadow-md transition ${
                    compactPreview ? 'px-4 py-2 text-[10px]' : 'min-h-[44px] px-7 text-xs'
                  } ${t.ctaBtn}`}
                >
                  <span>{design.ctaText || 'Shop Offer Now'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Logic & Rules Explainer Strip */}
      {design.showLogicBanner !== false && (ruleChips.length > 0 || minCheckout > 0 || offer.tiers?.length > 0) && (
        <section className={`${t.logicCard} ${compactPreview ? 'p-3.5' : 'p-5 sm:p-6'} space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 opacity-80" />
              <h2 className="text-xs font-bold uppercase tracking-[0.14em]">
                Campaign Rules &amp; How It Works
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ruleChips.map((chip) => (
                <span key={chip} className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${t.logicPill}`}>
                  {chip}
                </span>
              ))}
            </div>
          </div>

          {minCheckout > 0 && (
            <div className="rounded-xl bg-black/5 p-3 text-xs space-y-1.5">
              <div className="flex items-center justify-between font-semibold">
                <span className="flex items-center gap-1.5">
                  {checkoutRemaining > 0 ? (
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  )}
                  Minimum Order to Checkout: {formatPrice(minCheckout)}
                </span>
                <span>
                  {formatPrice(Math.min(cartSubtotal, minCheckout))} / {formatPrice(minCheckout)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-black/10">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${t.progressFill}`}
                  style={{ width: `${checkoutProgress}%` }}
                />
              </div>
              {checkoutRemaining > 0 ? (
                <p className="text-[11px] opacity-80">
                  Add {formatPrice(checkoutRemaining)} more in products before checking out.
                </p>
              ) : (
                <p className="text-[11px] font-semibold text-emerald-700">
                  Minimum order requirement satisfied — ready for checkout!
                </p>
              )}
            </div>
          )}

          {offer.tiers?.length > 0 && (
            <div className={`grid gap-2 ${compactPreview ? 'grid-cols-1' : 'sm:grid-cols-3'}`}>
              {offer.tiers.map((tier, idx) => {
                const reached = cartSubtotal >= Number(tier.minSpend);
                return (
                  <div
                    key={idx}
                    className={`rounded-xl border p-3 text-xs transition ${
                      reached ? 'border-emerald-500/60 bg-emerald-500/10' : 'border-black/10 bg-black/[0.02]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>{tier.label || `Tier ${idx + 1}`}</span>
                      <span>
                        {tier.discountType === 'PERCENTAGE'
                          ? `${tier.discountValue}% OFF`
                          : `${formatPrice(tier.discountValue)} OFF`}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] opacity-75">
                      Min Spend: {formatPrice(tier.minSpend)} {reached ? '· Unlocked!' : ''}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Special Unlock / Order Bump / BOGO Reward Box */}
      {isStackedFunnel ? renderSpecialOfferCard() : null}

      {/* Bundle Combo Banner */}
      {campaign.campaignType === 'BUNDLE' && products.length >= 2 && offer.bundlePrice != null && (
        <section className={`${t.specialPanel} ${compactPreview ? 'p-4' : 'p-6'} flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}>
          <div className="space-y-1">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[10px] font-bold uppercase ${t.logicPill}`}>
              <Layers className="h-3 w-3" /> Complete Bundle Combo
            </span>
            <h3 className="font-serif text-xl font-semibold">
              Get all {products.length} items together for {formatPrice(offer.bundlePrice)}
            </h3>
            <p className="text-xs opacity-75">
              Regular total:{' '}
              <span className="line-through">
                {formatPrice(products.reduce((s, p) => s + (p.discountPrice ?? p.basePrice ?? 0), 0))}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onAddBundle && onAddBundle(products)}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-6 text-xs font-bold uppercase tracking-wider ${t.ctaBtn}`}
          >
            <ShoppingBag className="h-4 w-4" /> Add Complete Bundle
          </button>
        </section>
      )}

      {!isStackedFunnel ? renderSpecialOfferCard() : null}

      {/* Highlights Row */}
      {Array.isArray(design.highlights) && design.highlights.filter(Boolean).length > 0 && (
        <div className={`grid gap-2.5 ${compactPreview ? 'grid-cols-1' : 'sm:grid-cols-3'}`}>
          {design.highlights.filter(Boolean).map((item, i) => (
            <div key={i} className={`${t.highlightCard} flex items-center gap-2.5 px-4 py-3 text-xs font-semibold`}>
              <CheckCircle2 className="h-4 w-4 shrink-0 opacity-80" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      )}

      {/* Campaign Products Grid */}
      <section id="campaign-products-grid" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] opacity-70">
              {campaign.targetScope === 'ALL_PRODUCTS' ? 'Storewide Qualifying Collection' : 'Featured Campaign Picks'}
            </p>
            <h2 className={`font-serif font-semibold ${compactPreview ? 'text-lg' : 'text-2xl sm:text-3xl'}`}>
              Eligible Products ({products.length})
            </h2>
          </div>

          {!previewMode && (
            <Link
              to="/checkout"
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-5 text-xs font-bold uppercase tracking-wider ${t.ctaBtn}`}
            >
              <span>Go to Checkout</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {products.length === 0 ? (
          <div className={`${t.logicCard} p-8 text-center text-xs opacity-75`}>
            {campaign.targetScope === 'ALL_PRODUCTS'
              ? 'All active store products qualify for this campaign.'
              : 'Select products or categories in the Offer & Products tab to display them here.'}
          </div>
        ) : (
          <div className={`grid gap-3.5 ${compactPreview ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 sm:gap-5'}`}>
            {products.map((prod) => {
              const regularPrice = prod.discountPrice ?? prod.basePrice ?? 0;
              const campaignPrice = getDiscountedProductPrice(prod, campaign);
              const imgUrl =
                prod.images?.find((img) => img.isPrimary)?.url ||
                prod.images?.[0]?.url ||
                prod.image ||
                DEFAULT_PRODUCT_IMAGE;

              return (
                <div
                  key={prod._id}
                  className={`${t.productCard} group flex flex-col overflow-hidden transition`}
                >
                  <div className="relative aspect-[4/5] overflow-hidden bg-black/5">
                    <img
                      loading="lazy"
                      src={imgUrl}
                      alt={prod.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    {campaign.campaignType === 'BOGO' && (
                      <span className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${t.badge}`}>
                        Buy {offer.buyQty || 1} Get {offer.getQty || 1}
                      </span>
                    )}
                    {campaignPrice < regularPrice && (
                      <span className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${t.badge}`}>
                        Campaign Deal
                      </span>
                    )}
                  </div>

                  <div className={`flex flex-1 flex-col ${compactPreview ? 'p-2.5 space-y-2' : 'p-3.5 sm:p-4 space-y-2.5'}`}>
                    <div className="flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">
                        {prod.brand || 'Featured'}
                      </p>
                      {previewMode ? (
                        <p className="mt-0.5 line-clamp-2 text-xs font-semibold sm:text-sm">
                          {prod.title}
                        </p>
                      ) : (
                        <Link
                          to={`/product/${prod.slug}`}
                          className="mt-0.5 line-clamp-2 block text-xs font-semibold hover:underline sm:text-sm"
                        >
                          {prod.title}
                        </Link>
                      )}
                    </div>

                    <div className="flex items-baseline gap-2">
                      <span className={`text-sm font-bold sm:text-base ${t.productPrice}`}>
                        {formatPrice(campaignPrice)}
                      </span>
                      {campaignPrice < regularPrice && (
                        <span className="text-xs line-through opacity-50">
                          {formatPrice(regularPrice)}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={prod.totalStock <= 0}
                      onClick={() => onAddProduct && onAddProduct(prod)}
                      className={`flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full px-3 text-[11px] font-bold uppercase tracking-wider transition disabled:opacity-45 ${t.productBtn}`}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>{prod.totalStock <= 0 ? 'Out of Stock' : 'Add to Bag'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Free Shipping / Terms */}
      {(rules.freeShippingAbove !== null && rules.freeShippingAbove !== undefined) || design.termsText ? (
        <section className={`rounded-2xl border p-4 text-xs space-y-1.5 ${t.termsBox}`}>
          {rules.freeShippingAbove !== null && rules.freeShippingAbove !== undefined && (
            <p className="flex items-center gap-1.5 font-semibold">
              <Truck className="h-3.5 w-3.5" />
              {rules.freeShippingAbove === 0
                ? 'Complimentary free delivery unlocked on this campaign!'
                : `Free delivery unlocked on orders over ${formatPrice(rules.freeShippingAbove)}.`}
            </p>
          )}
          {design.termsText && (
            <p className="flex items-start gap-1.5 opacity-85">
              <Tag className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{design.termsText}</span>
            </p>
          )}
        </section>
      ) : null}
    </div>
  );
}
