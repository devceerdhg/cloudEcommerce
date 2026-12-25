import { Suspense, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Tag, ArrowRight } from 'lucide-react';
import { categoryApi } from '../../api/category.api';
import { productApi } from '../../api/product.api';
import { campaignApi } from '../../api/campaign.api';
import { HeroSlider } from '../../components/shop/HeroSlider';
import { ProductCard } from '../../components/shop/ProductCard';
import { ProductSkeleton } from '../../components/shop/ProductSkeleton';
import { useAdminMockStore, DEFAULT_HERO_SLIDES } from '../../store/adminMockStore';
import { FALLBACK_CATEGORIES, HERO_BANNER_IMAGE } from '../../utils/defaultImages';
import { getCampaignTheme, summarizeCampaignRules } from '../../utils/campaignThemes';
import { CampaignCountdown } from '../../components/campaign/CampaignCountdown';
import { DEFAULT_ROSE_CONFIG } from '../../utils/siteThemeDefaults';
import { getThemeIcon } from '../../components/common/StyledControls';
import { lazyWithRetry } from '../../utils/lazyWithRetry';
import { apiClient } from '../../api/axios';
import { PageBuilderRenderer } from '../cms/builder/PageBuilderRenderer';
import { getInstalledThemeIds, isThemeInstalled } from '../../themes/registry';

const MarketplaceHomePage = lazyWithRetry(() =>
  import('./MarketplaceHomePage').then((m) => ({ default: m.MarketplaceHomePage }))
);
const FashionHomePage = lazyWithRetry(() =>
  import('./FashionHomePage').then((m) => ({ default: m.FashionHomePage }))
);
const OrganicHomePage = lazyWithRetry(() =>
  import('./OrganicHomePage').then((m) => ({ default: m.OrganicHomePage }))
);
const MintHomePage = lazyWithRetry(() =>
  import('./MintHomePage').then((m) => ({ default: m.MintHomePage }))
);
const CitrusHomePage = lazyWithRetry(() =>
  import('./CitrusHomePage').then((m) => ({ default: m.CitrusHomePage }))
);
const HarvestHomePage = lazyWithRetry(() =>
  import('./HarvestHomePage').then((m) => ({ default: m.HarvestHomePage }))
);
const MegaBazaarHomePage = lazyWithRetry(() =>
  import('./MegaBazaarHomePage').then((m) => ({ default: m.MegaBazaarHomePage }))
);
const TechMallHomePage = lazyWithRetry(() =>
  import('./TechMallHomePage').then((m) => ({ default: m.TechMallHomePage }))
);
const VelvetMartHomePage = lazyWithRetry(() =>
  import('./VelvetMartHomePage').then((m) => ({ default: m.VelvetMartHomePage }))
);
const CircuitProHomePage = lazyWithRetry(() =>
  import('./CircuitProHomePage').then((m) => ({ default: m.CircuitProHomePage }))
);
const KasaHomePage = lazyWithRetry(() =>
  import('./KasaHomePage').then((m) => ({ default: m.KasaHomePage }))
);
const FolioHomePage = lazyWithRetry(() =>
  import('./FolioHomePage').then((m) => ({ default: m.FolioHomePage }))
);

function hexToRgba(hex, opacityPct = 45) {
  const alpha = Math.max(0, Math.min(1, Number(opacityPct ?? 45) / 100));
  const raw = String(hex || '#272023').trim().replace('#', '');
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
  if (!/^[0-9a-f]{6}$/i.test(full)) return `rgba(39, 32, 35, ${alpha})`;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const DESKTOP_GRID_COLS = {
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
  5: 'lg:grid-cols-5',
};

const MOBILE_GRID_COLS = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
};

const HOME_FILTER_TABS = [
  { id: 'newest', label: 'New Arrivals' },
  { id: 'popular', label: 'Best Selling' },
  { id: 'price_asc', label: 'Price: Low → High' },
  { id: 'price_desc', label: 'Price: High → Low' },
];

function DefaultBoutiqueHomePage() {
  const storefrontCms = useAdminMockStore((s) => s.storefrontCms);
  const def = useAdminMockStore((s) => s.siteThemeConfig?.default) || DEFAULT_ROSE_CONFIG;
  const categoryScrollRef = useRef(null);
  const [activeProductSort, setActiveProductSort] = useState(null);

  const productSort = activeProductSort || def.homeProductsSort || 'newest';
  const productLimit = Math.max(4, Math.min(24, Number(def.homeProductsLimit) || 8));
  const homeInStockParam =
    def.homeProductsOutOfStock === 'hide'
      ? 'true'
      : def.homeProductsOutOfStock === 'show'
      ? 'false'
      : storefrontCms?.hideOutOfStock
      ? 'true'
      : undefined;

  const { data: categories = [], isLoading: catsLoading } = useQuery({
    queryKey: ['categories', 'home'],
    queryFn: () => categoryApi.getCategories(),
  });

  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ['products', 'home-for-you', productSort, productLimit, homeInStockParam || 'global'],
    queryFn: () =>
      productApi.getProducts({
        sort: productSort,
        limit: productLimit,
        ...(homeInStockParam ? { inStock: homeInStockParam } : {}),
      }),
  });

  const { data: activeCampaigns = [] } = useQuery({
    queryKey: ['campaigns', 'active'],
    queryFn: () => campaignApi.getActiveCampaigns(),
  });

  // Resolve hero slider slides
  const heroSliders = Array.isArray(storefrontCms.heroSliders) ? storefrontCms.heroSliders : [];
  const selectedSlider = useMemo(() => {
    if (def.homeHeroSliderId) {
      return heroSliders.find((s) => s.id === def.homeHeroSliderId) || null;
    }
    return null;
  }, [def.homeHeroSliderId, heroSliders]);

  const sliderSlides =
    selectedSlider?.slides?.length
      ? selectedSlider.slides.filter((s) => s && s.active !== false)
      : storefrontCms.heroSlides?.length
      ? storefrontCms.heroSlides
      : DEFAULT_HERO_SLIDES;

  const campaignsLayout = def.homeCampaignsLayout || 'single-row';
  const maxCampaigns = campaignsLayout === 'two-row' ? 4 : 3;
  const homeCampaigns = activeCampaigns.filter((c) => c.showOnHome !== false).slice(0, maxCampaigns);
  const topCategories = categories.length > 0 ? categories : FALLBACK_CATEGORIES;
  const forYouProducts = productsData?.products || [];

  const catDesign = def.homeCategoriesDesign || 'card'; // 'card' | 'small' | 'round'
  const catLayout = def.homeCategoriesLayout || 'carousel'; // 'carousel' | 'grid-1row' | 'grid-wrap'

  const desktopColsClass = DESKTOP_GRID_COLS[Number(def.homeProductsColsDesktop) || 4] || 'lg:grid-cols-4';
  const mobileColsClass = MOBILE_GRID_COLS[Number(def.homeProductsColsMobile) || 2] || 'grid-cols-2';
  const productCardStyle = def.homeProductsCardStyle || 'theme-default';

  const scrollCategories = (dir) => {
    if (!categoryScrollRef.current) return;
    categoryScrollRef.current.scrollBy({ left: dir * 280, behavior: 'smooth' });
  };

  const renderCategoryItem = (cat, idx) => {
    const imgSrc = cat.image || HERO_BANNER_IMAGE;
    if (catDesign === 'round') {
      return (
        <Link
          key={cat._id || cat.slug || idx}
          to={`/category/${cat.slug}`}
          className="group flex snap-start flex-col items-center text-center transition hover:-translate-y-0.5"
        >
          <div className="aspect-square w-full max-w-[128px] overflow-hidden rounded-full border-2 border-line bg-white p-1 transition group-hover:border-rose-brand">
            <img
              loading="lazy"
              decoding="async"
              src={imgSrc}
              alt={cat.name}
              className="h-full w-full rounded-full object-cover transition duration-300 group-hover:scale-105"
            />
          </div>
          <span className="mt-2 line-clamp-1 text-[11px] font-semibold text-ink group-hover:text-rose-brand sm:text-xs">
            {cat.name}
          </span>
        </Link>
      );
    }

    if (catDesign === 'small') {
      return (
        <Link
          key={cat._id || cat.slug || idx}
          to={`/category/${cat.slug}`}
          className="group flex snap-start items-center gap-2.5 rounded-xl border border-line bg-white p-2 transition hover:-translate-y-0.5 hover:border-rose-brand/50"
        >
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-rose-tint/50">
            <img
              loading="lazy"
              decoding="async"
              src={imgSrc}
              alt={cat.name}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          </div>
          <span className="line-clamp-2 text-left text-[11px] font-semibold leading-tight text-ink group-hover:text-rose-brand sm:text-xs">
            {cat.name}
          </span>
        </Link>
      );
    }

    return (
      <Link
        key={cat._id || cat.slug || idx}
        to={`/category/${cat.slug}`}
        className="group flex snap-start flex-col items-center rounded-xl border border-line bg-gradient-to-b from-rose-tint/70 to-white p-1.5 text-center transition hover:-translate-y-0.5 hover:border-rose-brand/50 hover:from-rose-tint hover:to-rose-tint/30 sm:p-2"
      >
        <div className="aspect-square w-full overflow-hidden rounded-lg bg-white">
          <img
            loading="lazy"
            decoding="async"
            src={imgSrc}
            alt={cat.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        </div>
        <span className="mt-2 line-clamp-1 text-[11px] font-semibold text-ink group-hover:text-rose-brand sm:text-xs">
          {cat.name}
        </span>
      </Link>
    );
  };

  const renderEditorialHero = () => {
    const variant = def.homeHeroEditorialVariant || 'split';
    const eyebrow = def.homeHeroEyebrow || 'Season Edit · 2026';
    const title = def.homeHeroTitle || 'Timeless elegance for everyday living.';
    const subtitle =
      def.homeHeroSubtitle ||
      'Thoughtfully curated fashion, beauty, and home essentials delivered across Bangladesh.';
    const ctaText = def.homeHeroCtaText || 'Explore Collection';
    const ctaUrl = def.homeHeroCtaUrl || '/shop';
    const heroImg = def.homeHeroImageUrl || HERO_BANNER_IMAGE;

    if (variant === 'fullbleed') {
      const overlayBg = hexToRgba(def.homeHeroOverlayColor || '#272023', def.homeHeroOverlayOpacity ?? 45);
      return (
        <section className="relative overflow-hidden rounded-3xl border border-line bg-ink">
          <img
            src={heroImg}
            alt={title}
            className="h-[340px] w-full object-cover sm:h-[460px]"
          />
          <div className="absolute inset-0" style={{ backgroundColor: overlayBg }} />
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-white">
            {eyebrow && (
              <span className="mb-3 rounded-full bg-white/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] backdrop-blur-xs">
                {eyebrow}
              </span>
            )}
            <h1 className="max-w-3xl font-serif text-3xl font-semibold leading-tight text-white sm:text-5xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-3 max-w-xl text-sm text-white/90 sm:text-base">{subtitle}</p>
            )}
            <Link
              to={ctaUrl}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-rose-brand px-7 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-rose-deep"
            >
              <span>{ctaText}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      );
    }

    if (variant === 'centered') {
      return (
        <section className="overflow-hidden rounded-3xl border border-line bg-gradient-to-b from-rose-tint/80 via-white to-canvas px-6 py-12 text-center sm:px-12 sm:py-16">
          {eyebrow && (
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-rose-brand">
              {eyebrow}
            </p>
          )}
          <h1 className="mx-auto mt-3 max-w-3xl font-serif text-3xl font-semibold leading-tight text-ink sm:text-5xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
              {subtitle}
            </p>
          )}
          <div className="mt-6 flex justify-center">
            <Link
              to={ctaUrl}
              className="inline-flex items-center gap-2 rounded-full bg-rose-brand px-7 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-xs transition hover:bg-rose-deep"
            >
              <span>{ctaText}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {def.homeHeroImageUrl && (
            <div className="mx-auto mt-8 max-w-4xl overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
              <img src={def.homeHeroImageUrl} alt={title} className="max-h-[380px] w-full object-cover" />
            </div>
          )}
        </section>
      );
    }

    // Default 'split'
    return (
      <section className="overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-white via-canvas to-rose-tint/70">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="space-y-4 px-6 py-10 sm:px-10 lg:col-span-6 lg:py-14">
            {eyebrow && (
              <span className="inline-block rounded-full bg-rose-tint px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-rose-deep">
                {eyebrow}
              </span>
            )}
            <h1 className="font-serif text-3xl font-semibold leading-tight text-ink sm:text-5xl">
              {title}
            </h1>
            {subtitle && (
              <p className="max-w-lg text-sm leading-relaxed text-ink-muted sm:text-base">
                {subtitle}
              </p>
            )}
            <Link
              to={ctaUrl}
              className="inline-flex items-center gap-2 rounded-full bg-rose-brand px-7 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-xs transition hover:bg-rose-deep"
            >
              <span>{ctaText}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="h-[280px] overflow-hidden sm:h-[380px] lg:col-span-6 lg:h-[440px]">
            <img src={heroImg} alt={title} className="h-full w-full object-cover" />
          </div>
        </div>
      </section>
    );
  };

  const dualPromos = Array.isArray(def.homeDualPromos) && def.homeDualPromos.length > 0
    ? def.homeDualPromos
    : DEFAULT_ROSE_CONFIG.homeDualPromos;

  const logoItems = Array.isArray(def.homeLogoShowcaseItems)
    ? def.homeLogoShowcaseItems.filter((it) => it?.imageUrl)
    : [];
  const logoBorderW = Math.max(0, Number(def.homeLogoShowcaseBorderWidth ?? 1));
  const logoBorderColor = def.homeLogoShowcaseBorderColor || '#E8E0E3';
  const logoRadius = Math.max(0, Number(def.homeLogoShowcaseRadius ?? 12));

  const guaranteeItems =
    Array.isArray(def.homeGuaranteeItems) && def.homeGuaranteeItems.length > 0
      ? def.homeGuaranteeItems
      : DEFAULT_ROSE_CONFIG.homeGuaranteeItems;

  return (
    <div className="space-y-10 sm:space-y-14">
      {/* 1. Hero Banner (Slider or Built-in Editorial) */}
      {def.homeHeroMode === 'editorial' ? (
        renderEditorialHero()
      ) : (
        <HeroSlider
          slides={sliderSlides}
          settings={selectedSlider?.settings || heroSliders[0]?.settings}
        />
      )}

      {/* 2. Featured Active Campaigns */}
      {def.homeShowCampaigns !== false && homeCampaigns.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tag className="h-5 w-5 text-rose-brand" />
              <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
                {def.homeCampaignsTitle || 'Live Campaigns'}
              </h2>
            </div>
            {def.homeCampaignsShowViewAll !== false && (
              <Link
                to="/campaigns"
                className="inline-flex items-center gap-1 text-xs font-semibold text-ink transition hover:text-rose-brand sm:text-sm"
              >
                <span>{def.homeCampaignsViewAllLabel || 'View All Offers'}</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          <div
            className={`grid gap-4 ${
              campaignsLayout === 'two-row'
                ? 'grid-cols-1 md:grid-cols-2'
                : homeCampaigns.length === 1
                ? 'grid-cols-1'
                : homeCampaigns.length === 2
                ? 'grid-cols-1 md:grid-cols-2'
                : 'grid-cols-1 md:grid-cols-3'
            }`}
          >
            {homeCampaigns.map((camp) => {
              const theme = getCampaignTheme(camp.design?.themeId);
              const t = theme.tokens;
              const bannerImg = camp.design?.bannerImageUrl || theme.defaultBanner;
              const chips = summarizeCampaignRules(camp);

              return (
                <Link
                  key={camp._id}
                  to={`/campaign/${camp.slug}`}
                  className="group relative flex min-h-[200px] flex-col justify-between overflow-hidden rounded-2xl border border-line bg-ink p-5 text-white transition hover:-translate-y-0.5"
                >
                  <img
                    loading="lazy"
                    src={bannerImg}
                    alt={camp.title}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50 transition duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/25" />

                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${t.badge}`}>
                      {camp.design?.badgeText || camp.campaignType}
                    </span>
                    {camp.design?.showCountdown !== false && camp.endsAt && (
                      <CampaignCountdown endsAt={camp.endsAt} label="Ends" styleVariant="MINIMAL" />
                    )}
                  </div>

                  <div className="relative z-10 space-y-2 pt-6">
                    <h3 className="font-serif text-xl font-semibold text-white">
                      {camp.design?.headline || camp.title}
                    </h3>
                    {chips.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {chips.slice(0, 2).map((ch) => (
                          <span key={ch} className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold">
                            {ch}
                          </span>
                        ))}
                      </div>
                    )}
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-tint group-hover:underline">
                      {camp.design?.ctaText || 'Shop Campaign'} <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Best Categories */}
      {def.homeShowCategories !== false && (
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
              {def.homeCategoriesTitle || 'Best Categories'}
            </h2>

            {catLayout === 'carousel' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollCategories(-1)}
                  aria-label="Scroll categories left"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-ink"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCategories(1)}
                  aria-label="Scroll categories right"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-rose-brand to-rose-deep text-white shadow-2xs transition hover:from-rose-deep hover:to-ink"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            ) : (
              def.homeCategoriesShowViewAll !== false && (
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-ink transition hover:text-rose-brand sm:text-sm"
                >
                  <span>{def.homeCategoriesViewAllLabel || 'View All'}</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              )
            )}
          </div>

          {catsLoading ? (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-line/60" />
              ))}
            </div>
          ) : catLayout === 'grid-wrap' ? (
            <div
              className={`grid gap-3 pt-1 sm:gap-4 ${
                catDesign === 'small'
                  ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
                  : 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-6'
              }`}
            >
              {topCategories.map(renderCategoryItem)}
            </div>
          ) : catLayout === 'grid-1row' ? (
            <div
              className={`grid gap-3 pt-1 sm:gap-4 ${
                catDesign === 'small'
                  ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
                  : 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-6'
              }`}
            >
              {topCategories.slice(0, catDesign === 'small' ? 5 : 6).map(renderCategoryItem)}
            </div>
          ) : (
            <div
              ref={categoryScrollRef}
              className={`no-scrollbar grid grid-flow-col gap-3 overflow-x-auto pb-1 pt-1 sm:gap-4 ${
                catDesign === 'small'
                  ? 'auto-cols-[calc(55%-6px)] sm:auto-cols-[calc(33.333%-10px)] lg:auto-cols-[calc(20%-13px)]'
                  : 'auto-cols-[calc(33.333%-8px)] sm:auto-cols-[calc(25%-12px)] lg:auto-cols-[calc(16.666%-13.5px)]'
              }`}
            >
              {topCategories.map(renderCategoryItem)}
            </div>
          )}
        </section>
      )}

      {/* 4. Dual Editorial Promo Cards */}
      {def.homeShowDualPromos && dualPromos.length > 0 && (
        <section className="grid gap-4 md:grid-cols-2">
          {dualPromos.map((promo, idx) => {
            const overlayBg = hexToRgba(promo.overlayColor || '#272023', promo.overlayOpacity ?? 45);
            return (
              <Link
                key={promo.id || idx}
                to={promo.ctaUrl || '/shop'}
                className="group relative flex min-h-[210px] flex-col justify-end overflow-hidden rounded-2xl border border-line bg-ink p-6 text-white transition hover:-translate-y-0.5 sm:min-h-[250px] sm:p-8"
              >
                {promo.imageUrl && (
                  <img
                    loading="lazy"
                    src={promo.imageUrl}
                    alt={promo.title || 'Promo'}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                )}
                <div className="pointer-events-none absolute inset-0" style={{ backgroundColor: overlayBg }} />
                <div className="relative z-10 space-y-2">
                  {promo.eyebrow && (
                    <span className="inline-block text-[10px] font-bold uppercase tracking-[0.2em] text-rose-tint">
                      {promo.eyebrow}
                    </span>
                  )}
                  <h3 className="font-serif text-2xl font-semibold text-white sm:text-3xl">
                    {promo.title}
                  </h3>
                  {promo.subtitle && (
                    <p className="max-w-sm text-xs text-white/85 sm:text-sm">{promo.subtitle}</p>
                  )}
                  <span className="inline-flex items-center gap-1.5 pt-1 text-xs font-bold uppercase tracking-wider text-white group-hover:underline">
                    <span>{promo.ctaText || 'Shop Now'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </section>
      )}

      {/* 5. For You Product Grid */}
      {def.homeShowProducts !== false && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
              {def.homeProductsTitle || 'For You'}
            </h2>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1 text-xs font-semibold text-ink transition hover:text-rose-brand sm:text-sm"
            >
              <span>{def.homeProductsSeeAllLabel || 'See All Product'}</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {def.homeProductsShowFilterTabs && (
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
              {HOME_FILTER_TABS.map((ft) => {
                const isActive = productSort === ft.id;
                return (
                  <button
                    key={ft.id}
                    type="button"
                    onClick={() => setActiveProductSort(ft.id)}
                    className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-rose-brand text-white shadow-2xs'
                        : 'border border-line bg-white text-ink-muted hover:border-rose-brand hover:text-ink'
                    }`}
                  >
                    {ft.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className={`grid ${mobileColsClass} gap-3 sm:gap-5 ${desktopColsClass}`}>
            {productsLoading
              ? [...Array(productLimit)].map((_, i) => <ProductSkeleton key={i} />)
              : forYouProducts.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    overrideStyle={productCardStyle}
                  />
                ))}
          </div>
        </section>
      )}

      {/* 6. Logo / Brand Showcase */}
      {def.homeShowLogoShowcase && logoItems.length > 0 && (
        <section className="space-y-5">
          {def.homeLogoShowcaseTitle && (
            <h2 className="text-center font-serif text-2xl font-semibold text-ink sm:text-3xl">
              {def.homeLogoShowcaseTitle}
            </h2>
          )}
          {def.homeLogoShowcaseStyle === 'grid' ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {logoItems.map((it, idx) => (
                <div
                  key={it.id || idx}
                  className="flex h-20 items-center justify-center overflow-hidden bg-white p-2"
                  style={{
                    border: `${logoBorderW}px solid ${logoBorderColor}`,
                    borderRadius: `${logoRadius}px`,
                  }}
                >
                  <img
                    loading="lazy"
                    src={it.imageUrl}
                    alt={it.name || 'Brand'}
                    className="max-h-full max-w-full object-contain"
                    style={{ borderRadius: `${Math.max(0, logoRadius - 2)}px` }}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="relative overflow-hidden py-1">
              <style>{`
                @keyframes roseLogoMarquee {
                  0% { transform: translateX(0); }
                  100% { transform: translateX(-50%); }
                }
              `}</style>
              <div
                className="flex w-max items-center gap-4 hover:[animation-play-state:paused]"
                style={{ animation: 'roseLogoMarquee 26s linear infinite' }}
              >
                {[...logoItems, ...logoItems, ...logoItems, ...logoItems].map((it, idx) => (
                  <div
                    key={`${it.id || idx}-${idx}`}
                    className="flex h-20 w-36 shrink-0 items-center justify-center overflow-hidden bg-white p-2"
                    style={{
                      border: `${logoBorderW}px solid ${logoBorderColor}`,
                      borderRadius: `${logoRadius}px`,
                    }}
                  >
                    <img
                      loading="lazy"
                      src={it.imageUrl}
                      alt={it.name || 'Brand'}
                      className="max-h-full max-w-full object-contain"
                      style={{ borderRadius: `${Math.max(0, logoRadius - 2)}px` }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 7. Guarantee / Trust Strip */}
      {def.homeShowGuaranteeStrip && guaranteeItems.length > 0 && (
        <section className="grid grid-cols-1 gap-3.5 rounded-2xl border border-line bg-white p-5 sm:grid-cols-2 lg:grid-cols-4 lg:p-6">
          {guaranteeItems.map((item, idx) => {
            const Icon = getThemeIcon(item.icon || 'ShieldCheck');
            const inner = (
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-tint text-rose-brand">
                  {Icon && <Icon className="h-5 w-5" />}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink">{item.title}</p>
                  {item.subtitle && (
                    <p className="mt-0.5 text-xs text-ink-muted">{item.subtitle}</p>
                  )}
                </div>
              </div>
            );
            return item.url ? (
              /^https?:\/\//i.test(item.url) ? (
                <a key={item.id || idx} href={item.url} target="_blank" rel="noopener noreferrer" className="transition hover:opacity-80">
                  {inner}
                </a>
              ) : (
                <Link key={item.id || idx} to={item.url} className="transition hover:opacity-80">
                  {inner}
                </Link>
              )
            ) : (
              <div key={item.id || idx}>{inner}</div>
            );
          })}
        </section>
      )}
    </div>
  );
}

export function HomePage() {
  const rawActiveTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const activeTheme = isThemeInstalled(rawActiveTheme)
    ? rawActiveTheme
    : getInstalledThemeIds()[0] || 'default';
  const { data: cmsHome } = useQuery({
    queryKey: ['cms', 'public', 'homepage'],
    queryFn: async () => {
      try {
        const { data } = await apiClient.get('/cms/public/homepage');
        return data?.data?.page || null;
      } catch {
        return null;
      }
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  if (
    cmsHome &&
    cmsHome.status === 'PUBLISHED' &&
    Array.isArray(cmsHome.builderData?.sections) &&
    cmsHome.builderData.sections.length > 0
  ) {
    return <PageBuilderRenderer builderData={cmsHome.builderData} />;
  }

  if (activeTheme === 'marketplace') {
    return (
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <MarketplaceHomePage />
      </Suspense>
    );
  }
  if (activeTheme === 'fashion') {
    return (
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <FashionHomePage />
      </Suspense>
    );
  }
  if (activeTheme === 'organic') {
    return (
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <OrganicHomePage />
      </Suspense>
    );
  }
  if (activeTheme === 'mint') {
    return (
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <MintHomePage />
      </Suspense>
    );
  }
  if (activeTheme === 'citrus') {
    return (
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <CitrusHomePage />
      </Suspense>
    );
  }
  if (activeTheme === 'harvest') {
    return (
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <HarvestHomePage />
      </Suspense>
    );
  }
  if (activeTheme === 'megabazaar') {
    return (
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <MegaBazaarHomePage />
      </Suspense>
    );
  }
  if (activeTheme === 'techmall') {
    return (
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <TechMallHomePage />
      </Suspense>
    );
  }
  if (activeTheme === 'velvetmart') {
    return (
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <VelvetMartHomePage />
      </Suspense>
    );
  }
  if (activeTheme === 'circuitpro') {
    return (
      <Suspense fallback={<div className="min-h-[60vh] bg-white" />}>
        <CircuitProHomePage />
      </Suspense>
    );
  }
  if (activeTheme === 'kasa') {
    return (
      <Suspense fallback={<div className="min-h-[60vh] bg-[#F7F3ED]" />}>
        <KasaHomePage />
      </Suspense>
    );
  }
  if (activeTheme === 'folio') {
    return (
      <Suspense fallback={<div className="min-h-[60vh] bg-[#FBF9F4]" />}>
        <FolioHomePage />
      </Suspense>
    );
  }
  return <DefaultBoutiqueHomePage />;
}
