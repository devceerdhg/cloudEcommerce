import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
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
  Flame,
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

function ProductImageLink({ slug, previewMode, className = '', children }) {
  if (previewMode || !slug) {
    return <div className={className}>{children}</div>;
  }
  return (
    <Link to={`/product/${slug}`} className={`block cursor-pointer ${className}`}>
      {children}
    </Link>
  );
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
  const layout = theme.layoutVariant || 'editorial-split';

  const bannerImg = design.bannerImageUrl || theme.defaultBanner;
  const mobileBannerImg = design.mobileBannerImageUrl || bannerImg;
  const overlayOpacity = Number(design.bannerOverlayOpacity ?? 45) / 100;

  const heightClass = compactPreview
    ? 'min-h-[200px]'
    : design.bannerHeight === 'COMPACT'
      ? 'min-h-[240px] sm:min-h-[280px]'
      : design.bannerHeight === 'TALL'
        ? 'min-h-[380px] sm:min-h-[480px]'
        : 'min-h-[300px] sm:min-h-[370px]';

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
  const checkoutProgress =
    minCheckout > 0 ? Math.min(100, Math.round((cartSubtotal / minCheckout) * 100)) : 100;

  const nominalMin = Number(rules.nominalMinQualifyingSpend || 0);
  const nominalCurrent = activeSpecialState
    ? activeSpecialState.currentQualifyingAmount
    : cartSubtotal;
  const nominalRemaining = activeSpecialState
    ? activeSpecialState.remainingToUnlock
    : Math.max(0, nominalMin - nominalCurrent);
  const nominalUnlocked = activeSpecialState
    ? activeSpecialState.unlocked
    : nominalMin <= 0 || nominalCurrent >= nominalMin;
  const nominalProgress =
    nominalMin > 0 ? Math.min(100, Math.round((nominalCurrent / nominalMin) * 100)) : 100;

  const scrollToProducts = () => {
    if (previewMode) return;
    const el = document.getElementById('campaign-products-grid');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  /* ── Shared Sub-Blocks ──────────────────────────────────────────────────────── */

  const renderSpecialOfferCard = () => {
    if (!specialProduct && !rewardProduct) return null;

    const item = specialProduct || rewardProduct;
    const regularPrice = item.discountPrice ?? item.basePrice ?? 0;
    const specialPrice = specialProduct
      ? Number(offer.specialPrice ?? 0)
      : Math.round(regularPrice * (1 - (offer.getDiscountPercent ?? 100) / 100));
    const itemImage =
      item.images?.find((img) => img.isPrimary)?.url ||
      item.images?.[0]?.url ||
      item.image ||
      DEFAULT_PRODUCT_IMAGE;

    return (
      <section className={`${t.specialPanel} ${compactPreview ? 'p-4' : 'p-5 sm:p-8'}`}>
        <div
          className={`flex flex-col gap-5 ${
            compactPreview ? '' : 'md:flex-row md:items-center md:justify-between'
          }`}
        >
          <div className="flex items-start gap-4">
            <ProductImageLink
              slug={item.slug}
              previewMode={previewMode}
              className={`${
                compactPreview ? 'h-20 w-20' : 'h-24 w-24 sm:h-28 sm:w-28'
              } shrink-0 overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm`}
            >
              <img
                src={itemImage}
                alt={item.title}
                className="h-full w-full object-cover transition duration-300 hover:scale-105"
              />
            </ProductImageLink>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${t.logicPill}`}
                >
                  {nominalUnlocked ? (
                    <Unlock className="h-3 w-3" />
                  ) : (
                    <Lock className="h-3 w-3" />
                  )}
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
                    {rules.requiredPaymentMethod === 'SSLCOMMERZ'
                      ? 'Prepaid Online Only'
                      : 'COD Only'}
                  </span>
                )}
              </div>

              <h3
                className={`font-serif font-semibold ${
                  compactPreview ? 'text-base' : 'text-xl sm:text-2xl'
                }`}
              >
                {previewMode || !item.slug ? (
                  offer.bumpHeadline || item.title
                ) : (
                  <Link to={`/product/${item.slug}`} className="hover:underline">
                    {offer.bumpHeadline || item.title}
                  </Link>
                )}
              </h3>
              <p className="text-xs opacity-80 sm:text-sm">
                {offer.bumpDescription ||
                  (nominalMin > 0
                    ? `Available at ৳${specialPrice.toLocaleString()} when you order at least ৳${nominalMin.toLocaleString()} (${
                        rules.nominalConditionMode === 'PAYABLE_TOTAL'
                          ? 'total payable'
                          : 'of other products'
                      }).`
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
                    Add {formatPrice(nominalRemaining)} more to unlock at{' '}
                    {formatPrice(specialPrice)}.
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
                  <Gift className="h-4 w-4" /> Claim for{' '}
                  {specialPrice === 0 ? 'FREE' : formatPrice(specialPrice)}
                </>
              )}
            </button>
          </div>
        </div>
      </section>
    );
  };

  const renderLogicAndProgress = (compactCard = false) => {
    if (
      design.showLogicBanner === false ||
      (ruleChips.length === 0 && minCheckout <= 0 && !(offer.tiers?.length > 0))
    ) {
      return null;
    }

    return (
      <section className={`${t.logicCard} ${compactCard || compactPreview ? 'p-4' : 'p-5 sm:p-6'} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 opacity-80" />
            <h2 className="text-xs font-bold uppercase tracking-[0.14em]">
              Campaign Rules &amp; How It Works
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ruleChips.map((chip) => (
              <span
                key={chip}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${t.logicPill}`}
              >
                {chip}
              </span>
            ))}
          </div>
        </div>

        {minCheckout > 0 && (
          <div className="space-y-1.5 rounded-xl bg-black/5 p-3 text-xs">
            <div className="flex items-center justify-between font-semibold">
              <span className="flex items-center gap-1.5">
                {checkoutRemaining > 0 ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                )}
                Min Checkout: {formatPrice(minCheckout)}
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
                Add {formatPrice(checkoutRemaining)} more before checkout.
              </p>
            ) : (
              <p className="text-[11px] font-semibold text-emerald-700">
                Minimum order satisfied — ready for checkout!
              </p>
            )}
          </div>
        )}

        {offer.tiers?.length > 0 && (
          <div className={`grid gap-2 ${compactCard || compactPreview ? 'grid-cols-1' : 'sm:grid-cols-3'}`}>
            {offer.tiers.map((tier, idx) => {
              const reached = cartSubtotal >= Number(tier.minSpend);
              return (
                <div
                  key={idx}
                  className={`rounded-xl border p-3 text-xs transition ${
                    reached
                      ? 'border-emerald-500/60 bg-emerald-500/10'
                      : 'border-black/10 bg-black/[0.02]'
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
    );
  };

  const renderBundleBanner = () => {
    if (campaign.campaignType !== 'BUNDLE' || products.length < 2 || offer.bundlePrice == null) {
      return null;
    }
    return (
      <section
        className={`${t.specialPanel} ${
          compactPreview ? 'p-4' : 'p-6'
        } flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}
      >
        <div className="space-y-1">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[10px] font-bold uppercase ${t.logicPill}`}
          >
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
    );
  };

  /* ── Layout-Specific Product Cards ──────────────────────────────────────────── */

  const renderProductGrid = () => {
    if (products.length === 0) {
      return (
        <div className={`${t.logicCard} p-8 text-center text-xs opacity-75`}>
          {campaign.targetScope === 'ALL_PRODUCTS'
            ? 'All active store products qualify for this campaign.'
            : 'Select products or categories in the Offer & Products tab to display them here.'}
        </div>
      );
    }

    // Bento Funnel: Horizontal Split Cards (image left, info + action right)
    if (layout === 'bento-funnel' && !compactPreview) {
      return (
        <div className="grid gap-4 md:grid-cols-2">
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
                className={`${t.productCard} group flex overflow-hidden p-3 gap-4 transition`}
              >
                <ProductImageLink
                  slug={prod.slug}
                  previewMode={previewMode}
                  className="relative h-36 w-32 shrink-0 overflow-hidden rounded-xl bg-black/5 sm:h-40 sm:w-36"
                >
                  <img
                    loading="lazy"
                    src={imgUrl}
                    alt={prod.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  {campaign.campaignType === 'BOGO' && (
                    <span
                      className={`absolute left-1.5 top-1.5 rounded-md px-2 py-0.5 text-[9px] font-extrabold uppercase ${t.badge}`}
                    >
                      {offer.buyQty || 1}+{offer.getQty || 1}
                    </span>
                  )}
                </ProductImageLink>

                <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">
                      {prod.brand || 'Campaign Pick'}
                    </p>
                    {previewMode ? (
                      <p className="mt-0.5 line-clamp-2 text-sm font-bold">{prod.title}</p>
                    ) : (
                      <Link
                        to={`/product/${prod.slug}`}
                        className="mt-0.5 line-clamp-2 block text-sm font-bold hover:underline"
                      >
                        {prod.title}
                      </Link>
                    )}
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className={`text-lg font-extrabold ${t.productPrice}`}>
                        {formatPrice(campaignPrice)}
                      </span>
                      {campaignPrice < regularPrice && (
                        <span className="text-xs line-through opacity-50">
                          {formatPrice(regularPrice)}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={prod.totalStock <= 0}
                    onClick={() => onAddProduct && onAddProduct(prod)}
                    className={`mt-3 flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold uppercase tracking-wider transition disabled:opacity-45 ${t.productBtn}`}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>{prod.totalStock <= 0 ? 'Out of Stock' : 'Add to Bag'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    // Magazine Minimal: 3-col spacious numbered lookbook grid
    if (layout === 'magazine-minimal') {
      return (
        <div
          className={`grid gap-5 ${
            compactPreview ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {products.map((prod, idx) => {
            const regularPrice = prod.discountPrice ?? prod.basePrice ?? 0;
            const campaignPrice = getDiscountedProductPrice(prod, campaign);
            const imgUrl =
              prod.images?.find((img) => img.isPrimary)?.url ||
              prod.images?.[0]?.url ||
              prod.image ||
              DEFAULT_PRODUCT_IMAGE;

            return (
              <div key={prod._id} className={`${t.productCard} group flex flex-col overflow-hidden`}>
                <ProductImageLink
                  slug={prod.slug}
                  previewMode={previewMode}
                  className="relative aspect-[4/5] overflow-hidden bg-black/5"
                >
                  <img
                    loading="lazy"
                    src={imgUrl}
                    alt={prod.title}
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 font-mono text-xs font-bold tracking-widest bg-white/90 text-black px-2 py-0.5">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </ProductImageLink>

                <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.16em] opacity-60">
                      <span>{prod.brand || 'Edition'}</span>
                      {campaignPrice < regularPrice && <span>Special Price</span>}
                    </div>
                    {previewMode ? (
                      <p className="mt-1 line-clamp-2 font-serif text-base font-medium">
                        {prod.title}
                      </p>
                    ) : (
                      <Link
                        to={`/product/${prod.slug}`}
                        className="mt-1 line-clamp-2 block font-serif text-base font-medium hover:underline"
                      >
                        {prod.title}
                      </Link>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-black/10 pt-3">
                    <div className="flex items-baseline gap-2">
                      <span className={`text-base font-bold ${t.productPrice}`}>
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
                      className={`inline-flex min-h-[36px] items-center gap-1.5 px-4 text-[11px] font-bold uppercase tracking-wider transition disabled:opacity-45 ${t.productBtn}`}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>{prod.totalStock <= 0 ? 'Sold Out' : 'Add'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    // Spotlight Center: 3-col landscape gallery cards
    if (layout === 'spotlight-center') {
      return (
        <div
          className={`grid gap-4 ${
            compactPreview ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6'
          }`}
        >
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
                <ProductImageLink
                  slug={prod.slug}
                  previewMode={previewMode}
                  className="relative aspect-[4/3] overflow-hidden bg-black/10"
                >
                  <img
                    loading="lazy"
                    src={imgUrl}
                    alt={prod.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  {campaignPrice < regularPrice && (
                    <span
                      className={`absolute right-3 top-3 rounded-full px-3 py-1 text-[10px] font-bold uppercase ${t.badge}`}
                    >
                      VIP Deal
                    </span>
                  )}
                </ProductImageLink>

                <div className="flex flex-1 flex-col p-4 space-y-3 text-center">
                  <div className="flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] opacity-60">
                      {prod.brand || 'Curated'}
                    </p>
                    {previewMode ? (
                      <p className="mt-1 line-clamp-2 font-serif text-base font-semibold">
                        {prod.title}
                      </p>
                    ) : (
                      <Link
                        to={`/product/${prod.slug}`}
                        className="mt-1 line-clamp-2 block font-serif text-base font-semibold hover:underline"
                      >
                        {prod.title}
                      </Link>
                    )}
                  </div>

                  <div className="flex items-baseline justify-center gap-2">
                    <span className={`text-lg font-extrabold ${t.productPrice}`}>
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
                    className={`flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full px-4 text-xs font-bold uppercase tracking-wider transition disabled:opacity-45 ${t.productBtn}`}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>{prod.totalStock <= 0 ? 'Out of Stock' : 'Add to Bag'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    // Default / Editorial Split / Urgency Sidebar grid
    const colsClass =
      layout === 'urgency-sidebar' && !compactPreview
        ? 'grid-cols-2 sm:grid-cols-3 gap-3.5'
        : compactPreview
          ? 'grid-cols-2 gap-3'
          : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5';

    return (
      <div className={`grid ${colsClass}`}>
        {products.map((prod) => {
          const regularPrice = prod.discountPrice ?? prod.basePrice ?? 0;
          const campaignPrice = getDiscountedProductPrice(prod, campaign);
          const imgUrl =
            prod.images?.find((img) => img.isPrimary)?.url ||
            prod.images?.[0]?.url ||
            prod.image ||
            DEFAULT_PRODUCT_IMAGE;
          const stockPct = Math.min(92, Math.max(15, 100 - Math.min(80, (prod.totalStock || 5) * 4)));

          return (
            <div
              key={prod._id}
              className={`${t.productCard} group flex flex-col overflow-hidden transition`}
            >
              <ProductImageLink
                slug={prod.slug}
                previewMode={previewMode}
                className={`relative ${
                  layout === 'urgency-sidebar' ? 'aspect-square' : 'aspect-[4/5]'
                } overflow-hidden bg-black/5`}
              >
                <img
                  loading="lazy"
                  src={imgUrl}
                  alt={prod.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                {campaign.campaignType === 'BOGO' && (
                  <span
                    className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${t.badge}`}
                  >
                    Buy {offer.buyQty || 1} Get {offer.getQty || 1}
                  </span>
                )}
                {campaignPrice < regularPrice && (
                  <span
                    className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${t.badge}`}
                  >
                    Campaign Deal
                  </span>
                )}
              </ProductImageLink>

              <div
                className={`flex flex-1 flex-col ${
                  compactPreview ? 'space-y-2 p-2.5' : 'space-y-2.5 p-3.5 sm:p-4'
                }`}
              >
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

                {layout === 'urgency-sidebar' && prod.totalStock > 0 && (
                  <div className="space-y-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10">
                      <div
                        className={`h-full rounded-full ${t.progressFill}`}
                        style={{ width: `${stockPct}%` }}
                      />
                    </div>
                    <p className="text-[10px] font-bold opacity-75">
                      Only {prod.totalStock} left in drop
                    </p>
                  </div>
                )}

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
    );
  };

  const renderProductsHeader = () => (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] opacity-70">
          {campaign.targetScope === 'ALL_PRODUCTS'
            ? 'Storewide Qualifying Collection'
            : 'Featured Campaign Picks'}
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
  );

  const renderFooterTerms = () =>
    (rules.freeShippingAbove !== null && rules.freeShippingAbove !== undefined) ||
    design.termsText ? (
      <section className={`space-y-1.5 rounded-2xl border p-4 text-xs ${t.termsBox}`}>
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
    ) : null;

  /* ── Main Render per Layout Architecture ────────────────────────────────────── */

  return (
    <div
      className={`${t.pageWrap} ${
        compactPreview
          ? 'space-y-4 rounded-2xl p-3'
          : 'min-h-[70vh] space-y-7 rounded-3xl p-3 sm:space-y-9 sm:p-6'
      }`}
    >
      {/* Announcement Ticker */}
      {design.announcementBarText && (
        <div
          className={`${t.ticker} rounded-xl px-4 py-2 text-center text-[11px] font-bold uppercase tracking-[0.16em]`}
        >
          {design.announcementBarText}
        </div>
      )}

      {/* LAYOUT 1: EDITORIAL SPLIT HERO (7/5) */}
      {layout === 'editorial-split' && (
        <>
          <section className={`${t.heroShell} overflow-hidden`}>
            <div className={`grid items-stretch ${compactPreview ? '' : 'lg:grid-cols-12'}`}>
              <div
                className={`flex flex-col justify-center gap-4 ${
                  compactPreview ? 'p-5' : 'p-6 sm:p-10 lg:col-span-7'
                }`}
              >
                {design.badgeText && (
                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] ${t.badge}`}
                    >
                      <Tag className="h-3.5 w-3.5" />
                      {design.badgeText}
                    </span>
                  </div>
                )}

                <h1
                  className={`${t.headline} font-semibold leading-tight ${
                    compactPreview ? 'text-xl' : 'text-3xl sm:text-4xl lg:text-5xl'
                  }`}
                >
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
                      compact={compactPreview}
                    />
                  </div>
                )}

                <div className="pt-2">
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

              {!compactPreview && (
                <div className="relative min-h-[240px] lg:col-span-5">
                  <img
                    src={bannerImg}
                    alt={design.headline || campaign.title}
                    className="h-full w-full object-cover"
                  />
                  <div
                    className="absolute inset-0"
                    style={{ backgroundColor: `rgba(0,0,0,${overlayOpacity * 0.4})` }}
                  />
                </div>
              )}
            </div>
          </section>

          {renderLogicAndProgress()}
          {renderBundleBanner()}
          {renderSpecialOfferCard()}
        </>
      )}

      {/* LAYOUT 2: CENTERED VIP SPOTLIGHT */}
      {layout === 'spotlight-center' && (
        <>
          <div className="relative pb-6">
            <section
              className={`${t.heroShell} relative flex ${heightClass} items-center justify-center overflow-hidden text-center`}
            >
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
                  background: `radial-gradient(circle at center, rgba(0,0,0,${Math.min(0.88, overlayOpacity + 0.15)}) 0%, rgba(0,0,0,${Math.min(0.94, overlayOpacity + 0.35)}) 100%)`,
                }}
              />
              <div className={`relative z-10 mx-auto max-w-2xl space-y-4 ${compactPreview ? 'p-5' : 'p-8 sm:p-12'}`}>
                {design.badgeText && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-[10px] font-bold uppercase tracking-[0.2em] ${t.badge}`}
                  >
                    <Tag className="h-3 w-3" /> {design.badgeText}
                  </span>
                )}
                <h1
                  className={`${t.headline} font-semibold leading-tight ${
                    compactPreview ? 'text-xl' : 'text-3xl sm:text-5xl'
                  }`}
                >
                  {design.headline || campaign.title}
                </h1>
                {(design.subheadline || campaign.description) && (
                  <p className={`${t.subheadline} mx-auto max-w-lg text-xs sm:text-base`}>
                    {design.subheadline || campaign.description}
                  </p>
                )}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={scrollToProducts}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-8 text-xs font-bold uppercase tracking-[0.16em] shadow-lg transition ${t.ctaBtn}`}
                  >
                    <span>{design.ctaText || 'Enter Collection'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </section>

            {design.showCountdown !== false && campaign.endsAt && (
              <div className="relative z-20 -mt-7 flex justify-center px-3 sm:px-4">
                <div className={`${t.logicCard} max-w-full px-3 py-3 shadow-xl sm:px-5`}>
                  <CampaignCountdown
                    endsAt={campaign.endsAt}
                    label={design.countdownLabel || 'Drop Ends In'}
                    styleVariant={design.countdownStyle || 'PILL'}
                    themeTokens={t}
                    compact={compactPreview}
                  />
                </div>
              </div>
            )}
          </div>

          {renderSpecialOfferCard()}
          {renderBundleBanner()}
          {renderLogicAndProgress()}
        </>
      )}

      {/* LAYOUT 3: BENTO 8/4 FUNNEL */}
      {layout === 'bento-funnel' && (
        <>
          <section className={`grid gap-4 ${compactPreview ? '' : 'lg:grid-cols-12'}`}>
            <div
              className={`${t.heroShell} relative flex ${heightClass} items-end overflow-hidden ${
                compactPreview ? '' : 'lg:col-span-8'
              }`}
            >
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
                  background: `linear-gradient(0deg, rgba(0,0,0,${Math.min(0.92, overlayOpacity + 0.35)}) 0%, rgba(0,0,0,${overlayOpacity * 0.5}) 60%, rgba(0,0,0,0.15) 100%)`,
                }}
              />
              <div className={`relative z-10 w-full space-y-3 ${compactPreview ? 'p-4' : 'p-6 sm:p-8'}`}>
                {design.badgeText && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${t.badge}`}
                  >
                    <Zap className="h-3 w-3" /> {design.badgeText}
                  </span>
                )}
                <h1
                  className={`${t.headline} font-bold leading-tight ${
                    compactPreview ? 'text-xl' : 'text-2xl sm:text-4xl'
                  }`}
                >
                  {design.headline || campaign.title}
                </h1>
                {(design.subheadline || campaign.description) && (
                  <p className={`${t.subheadline} max-w-xl text-xs sm:text-sm`}>
                    {design.subheadline || campaign.description}
                  </p>
                )}
              </div>
            </div>

            {/* Right Bento Funnel Card */}
            <div
              className={`${t.logicCard} flex flex-col justify-between gap-4 p-5 ${
                compactPreview ? '' : 'lg:col-span-4'
              }`}
            >
              <div className="space-y-3">
                <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-bold uppercase ${t.logicPill}`}>
                  Step-by-Step Deal
                </span>

                {design.showCountdown !== false && campaign.endsAt && (
                  <CampaignCountdown
                    endsAt={campaign.endsAt}
                    label={design.countdownLabel || 'Ends In'}
                    styleVariant={design.countdownStyle || 'URGENT'}
                    themeTokens={t}
                    compact
                  />
                )}

                <div className="space-y-2 pt-1 text-xs">
                  {(ruleChips.length > 0 ? ruleChips : ['Pick Qualifying Products', 'Automatic Bag Discount', 'Instant Checkout']).slice(0, 3).map((step, i) => (
                    <div key={i} className="flex items-center gap-2.5 rounded-xl bg-black/5 px-3 py-2 font-semibold">
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${t.ctaBtn}`}>
                        {i + 1}
                      </span>
                      <span className="truncate">{step}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={scrollToProducts}
                className={`flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl text-xs font-bold uppercase tracking-wider ${t.ctaBtn}`}
              >
                <span>{design.ctaText || 'Start Building Bag'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </section>

          {renderSpecialOfferCard()}
          {renderBundleBanner()}
          {renderLogicAndProgress()}
        </>
      )}

      {/* LAYOUT 4: MAGAZINE MINIMAL MASTHEAD */}
      {layout === 'magazine-minimal' && (
        <>
          <section className="space-y-5">
            <div className="flex flex-col justify-between gap-4 border-b border-black/15 pb-5 sm:flex-row sm:items-end">
              <div className="max-w-2xl space-y-2">
                {design.badgeText && (
                  <p className="text-[11px] font-bold uppercase tracking-[0.22em] opacity-65">
                    {design.badgeText}
                  </p>
                )}
                <h1
                  className={`font-serif font-semibold leading-tight ${
                    compactPreview ? 'text-2xl' : 'text-3xl sm:text-5xl'
                  }`}
                >
                  {design.headline || campaign.title}
                </h1>
                {(design.subheadline || campaign.description) && (
                  <p className="text-xs opacity-75 sm:text-sm">
                    {design.subheadline || campaign.description}
                  </p>
                )}
              </div>

              {design.showCountdown !== false && campaign.endsAt && (
                <div className="shrink-0">
                  <CampaignCountdown
                    endsAt={campaign.endsAt}
                    label={design.countdownLabel || 'Closes In'}
                    styleVariant="MINIMAL"
                    themeTokens={t}
                    compact={compactPreview}
                  />
                </div>
              )}
            </div>

            <div className={`relative overflow-hidden ${compactPreview ? 'h-40 rounded-xl' : 'h-56 sm:h-72 rounded-2xl'}`}>
              <picture className="block h-full w-full">
                <source media="(max-width: 640px)" srcSet={mobileBannerImg} />
                <img
                  src={bannerImg}
                  alt={design.headline || campaign.title}
                  className="h-full w-full object-cover"
                />
              </picture>
              <div
                className="absolute inset-0 flex items-end p-5"
                style={{ backgroundColor: `rgba(0,0,0,${overlayOpacity * 0.4})` }}
              >
                <button
                  type="button"
                  onClick={scrollToProducts}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-6 text-xs font-bold uppercase tracking-wider shadow-md ${t.ctaBtn}`}
                >
                  <span>{design.ctaText || 'Explore Edit'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </section>

          {renderLogicAndProgress()}
          {renderBundleBanner()}
          {renderSpecialOfferCard()}
        </>
      )}

      {/* LAYOUT 5: URGENCY SIDEBAR + FLASH GRID */}
      {layout === 'urgency-sidebar' && (
        <>
          <section className={`${t.heroShell} relative flex ${compactPreview ? 'min-h-[190px]' : 'min-h-[250px] sm:min-h-[300px]'} items-center overflow-hidden`}>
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
                background: `linear-gradient(95deg, rgba(0,0,0,${Math.min(0.92, overlayOpacity + 0.3)}) 0%, rgba(0,0,0,${overlayOpacity}) 65%, rgba(0,0,0,0.2) 100%)`,
              }}
            />
            <div className={`relative z-10 flex w-full flex-col justify-between gap-5 ${compactPreview ? 'p-4' : 'p-6 sm:p-10 lg:flex-row lg:items-center'}`}>
              <div className="max-w-xl space-y-2.5">
                {design.badgeText && (
                  <span className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider ${t.badge}`}>
                    <Flame className="h-3.5 w-3.5" /> {design.badgeText}
                  </span>
                )}
                <h1 className={`${t.headline} ${compactPreview ? 'text-xl' : 'text-2xl sm:text-4xl'}`}>
                  {design.headline || campaign.title}
                </h1>
                {(design.subheadline || campaign.description) && (
                  <p className={`${t.subheadline} text-xs sm:text-sm`}>
                    {design.subheadline || campaign.description}
                  </p>
                )}
              </div>

              {design.showCountdown !== false && campaign.endsAt && (
                <div className="shrink-0">
                  <CampaignCountdown
                    endsAt={campaign.endsAt}
                    label={design.countdownLabel || 'Flash Drop Ends'}
                    styleVariant={design.countdownStyle || 'URGENT'}
                    themeTokens={t}
                    compact={compactPreview}
                  />
                </div>
              )}
            </div>
          </section>

          {renderSpecialOfferCard()}
          {renderBundleBanner()}
        </>
      )}

      {/* Highlights Row */}
      {Array.isArray(design.highlights) && design.highlights.filter(Boolean).length > 0 && (
        <div className={`grid gap-2.5 ${compactPreview ? 'grid-cols-1' : 'sm:grid-cols-3'}`}>
          {design.highlights.filter(Boolean).map((item, i) => (
            <div
              key={i}
              className={`${t.highlightCard} flex items-center gap-2.5 px-4 py-3 text-xs font-semibold`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 opacity-80" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      )}

      {/* Products Section (with Sticky Rules Sidebar for urgency-sidebar layout) */}
      {layout === 'urgency-sidebar' && !compactPreview ? (
        <section id="campaign-products-grid" className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {renderProductsHeader()}
            {renderProductGrid()}
          </div>
          <aside className="space-y-4 lg:col-span-4">
            <div className="sticky top-24 space-y-4">
              {renderLogicAndProgress(true)}
              <div className={`${t.logicCard} p-5 space-y-3`}>
                <p className="text-xs font-bold uppercase tracking-wider opacity-75">
                  Fast Flash Checkout
                </p>
                <p className="text-sm font-semibold">
                  Current Bag Subtotal: <span className={t.productPrice}>{formatPrice(cartSubtotal)}</span>
                </p>
                {!previewMode && (
                  <Link
                    to="/checkout"
                    className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl text-xs font-bold uppercase tracking-wider ${t.ctaBtn}`}
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>
          </aside>
        </section>
      ) : (
        <section id="campaign-products-grid" className="space-y-4">
          {renderProductsHeader()}
          {renderProductGrid()}
        </section>
      )}

      {renderFooterTerms()}
    </div>
  );
}
