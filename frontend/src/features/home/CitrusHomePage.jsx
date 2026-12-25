import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Leaf,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Sun,
  Truck,
} from 'lucide-react';
import { productApi } from '../../api/product.api';
import { categoryApi } from '../../api/category.api';
import { campaignApi } from '../../api/campaign.api';
import { ProductCard } from '../../components/shop/ProductCard';
import { CampaignCountdown } from '../../components/campaign/CampaignCountdown';
import { getCampaignTheme, summarizeCampaignRules } from '../../utils/campaignThemes';
import { getThemeIcon } from '../../components/common/StyledControls';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_CITRUS_CONFIG } from '../../utils/siteThemeDefaults';

const TABS = [
  { id: 'all', label: 'All Fresh' },
  { id: 'featured', label: 'Top Picks' },
  { id: 'value', label: 'Best Value' },
  { id: 'popular', label: 'Popular' },
];

const CAT_COL_CLASSES = {
  3: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-3',
  4: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
  5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5',
  6: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
};

const PROD_COL_CLASSES = {
  2: 'grid-cols-2 sm:grid-cols-2 lg:grid-cols-2',
  3: 'grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3',
  4: 'grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4',
  5: 'grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-5',
};

const CAMP_COL_CLASSES = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
};

export function CitrusHomePage() {
  const ctr = useAdminMockStore((s) => s.siteThemeConfig?.citrus) || DEFAULT_CITRUS_CONFIG;
  const storefrontCms = useAdminMockStore((s) => s.storefrontCms) || {};
  const [activeTab, setActiveTab] = useState('all');
  const [slideIdx, setSlideIdx] = useState(0);
  const catScrollRef = useRef(null);
  const catDragRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });

  const onCatMouseDown = (e) => {
    const el = catScrollRef.current;
    if (!el) return;
    catDragRef.current = {
      active: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const onCatMouseMove = (e) => {
    if (!catDragRef.current.active) return;
    const el = catScrollRef.current;
    if (!el) return;
    const x = e.pageX - el.offsetLeft;
    const walk = x - catDragRef.current.startX;
    if (Math.abs(walk) > 5) {
      catDragRef.current.moved = true;
    }
    el.scrollLeft = catDragRef.current.scrollLeft - walk;
  };

  const onCatMouseUp = () => {
    catDragRef.current.active = false;
  };

  const onCatClickCapture = (e) => {
    if (catDragRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      catDragRef.current.moved = false;
    }
  };

  const prodLimit = Math.max(4, Math.min(24, Number(ctr.prodLimit) || 8));
  const catLimit = Math.max(2, Math.min(20, Number(ctr.catLimit) || 10));

  const filterTabs = useMemo(() => {
    const raw =
      Array.isArray(ctr.prodFilterTabs) && ctr.prodFilterTabs.length > 0
        ? ctr.prodFilterTabs
        : TABS.map((t) => ({
            ...t,
            source: t.id === 'featured' ? 'featured' : t.id === 'value' ? 'price_asc' : t.id === 'popular' ? 'rating' : 'newest',
            enabled: true,
          }));
    return raw.filter((t) => t && t.enabled !== false);
  }, [ctr.prodFilterTabs]);

  const activeTabObj = filterTabs.find((t) => t.id === activeTab) || filterTabs[0] || { source: 'newest' };

  const queryParams = useMemo(() => {
    const src = activeTabObj?.source || 'newest';
    const order = activeTabObj?.order === 'asc' ? 'asc' : activeTabObj?.order === 'desc' ? 'desc' : undefined;
    const base = { limit: prodLimit, ...(order ? { order } : {}) };
    if (src === 'featured') return { isFeatured: 'true', sort: 'newest', ...base };
    if (src === 'price_asc') return { sort: 'price_asc', ...base };
    if (src === 'price_desc') return { sort: 'price_desc', ...base };
    if (src === 'rating') return { sort: 'rating', ...base };
    return { sort: 'newest', ...base };
  }, [activeTabObj?.source, activeTabObj?.order, prodLimit]);

  const { data: productRes, isLoading: productsLoading } = useQuery({
    queryKey: ['citrus-home-products', queryParams],
    queryFn: () => productApi.getProducts(queryParams),
    staleTime: 60 * 1000,
  });

  const { data: categoryRes } = useQuery({
    queryKey: ['citrus-home-categories'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: activeCampaigns = [] } = useQuery({
    queryKey: ['campaigns', 'active'],
    queryFn: () => campaignApi.getActiveCampaigns(),
    staleTime: 60 * 1000,
  });

  const products = Array.isArray(productRes?.products)
    ? productRes.products
    : Array.isArray(productRes)
    ? productRes
    : [];

  const allCategories = Array.isArray(categoryRes?.categories)
    ? categoryRes.categories
    : Array.isArray(categoryRes)
    ? categoryRes
    : [];

  const catDesign = ctr.catDesign || 'card'; // 'card' | 'compact' | 'round'
  const catLayout = ctr.catLayout || 'grid'; // 'grid' | 'one-row' | 'carousel'
  const catColsCount = Number(ctr.catColumns) || 5;

  const categories =
    catLayout === 'carousel'
      ? allCategories
      : catLayout === 'one-row'
      ? allCategories.slice(0, catColsCount)
      : allCategories.slice(0, catLimit);

  const scrollCategories = (dir) => {
    const el = catScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(260, el.clientWidth * 0.72), behavior: 'smooth' });
  };

  const primary = ctr.primaryColor || '#5F9C3F';
  const secondary = ctr.secondaryColor || '#7BB662';
  const accent = ctr.accentColor || '#F5BD1E';
  const sun = ctr.sunColor || '#FFE134';
  const glow = ctr.glowColor || '#FFF347';
  const canvas = ctr.canvasColor || '#FAFBF2';
  const tint = ctr.tintColor || '#EFF5E8';
  const ink = ctr.inkColor || '#1F3314';
  const muted = ctr.mutedColor || '#4E6542';
  const line = ctr.lineColor || '#D6E4C9';

  const HeroEyebrowIcon = ctr.heroEyebrowIcon === 'none' ? null : getThemeIcon(ctr.heroEyebrowIcon || 'sun', Sun);
  const HeroBadgeIcon = ctr.heroBadgeIcon === 'none' ? null : getThemeIcon(ctr.heroBadgeIcon || 'sparkles', Sparkles);
  const TickerIcon = ctr.tickerIcon === 'none' ? null : getThemeIcon(ctr.tickerIcon || 'leaf', Leaf);

  const guaranteeItems =
    Array.isArray(ctr.guaranteeItems) && ctr.guaranteeItems.length > 0
      ? ctr.guaranteeItems
      : [
          { id: 'g1', icon: 'check-circle', title: 'Farm Fresh Daily', desc: 'Zero artificial additives' },
          { id: 'g2', icon: 'truck', title: 'Fast Home Delivery', desc: 'All 64 districts covered' },
          { id: 'g3', icon: 'package-check', title: 'Sealed Packaging', desc: 'Hygienic food-grade jars' },
          { id: 'g4', icon: 'shield', title: 'Cash on Delivery', desc: 'Pay safely at doorstep' },
        ];

  const catColsClass = CAT_COL_CLASSES[Number(ctr.catColumns) || 5] || CAT_COL_CLASSES[5];
  const prodColsClass = PROD_COL_CLASSES[Number(ctr.prodColumns) || 4] || PROD_COL_CLASSES[4];
  const campLayout = ctr.campLayout || 'two-rows';
  const campLimit = campLayout === 'one-row' ? 3 : 4;
  const campaigns = Array.isArray(activeCampaigns) ? activeCampaigns.slice(0, campLimit) : [];
  const campColsClass =
    campLayout === 'one-row'
      ? campaigns.length === 1
        ? 'grid-cols-1'
        : campaigns.length === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-3'
      : 'grid-cols-1 md:grid-cols-2';
  const campRadius = Number(ctr.campCardRadius ?? 28);
  const heroRadius = Number(ctr.heroRadius ?? 30);
  const promoRadius = Number(ctr.promoRadius ?? 28);
  const tickerDuration = Math.max(8, Math.min(80, Number(ctr.tickerSpeedSec) || 28));

  // Resolve selected slider when heroMode === 'slider'
  const heroSliders = Array.isArray(storefrontCms.heroSliders) ? storefrontCms.heroSliders : [];
  const selectedSlider =
    heroSliders.find((s) => s.id === ctr.heroSliderId) ||
    heroSliders[0] ||
    (Array.isArray(storefrontCms.heroSlides) && storefrontCms.heroSlides.length > 0
      ? { id: 'legacy', slides: storefrontCms.heroSlides }
      : null);
  const activeSlides = useMemo(
    () => (selectedSlider?.slides || []).filter((s) => s && s.active !== false && s.imageUrl),
    [selectedSlider]
  );

  useEffect(() => {
    setSlideIdx(0);
  }, [ctr.heroSliderId, activeSlides.length]);

  const sliderSettings = selectedSlider?.settings || {};
  const sliderAutoplay = sliderSettings.autoplay !== false;
  const sliderShowArrows = sliderSettings.showArrows !== false;

  useEffect(() => {
    if (ctr.heroMode !== 'slider' || !sliderAutoplay || activeSlides.length <= 1) return;
    const sec = Math.max(
      2,
      Math.min(15, Number(sliderSettings.intervalSec) || Number(ctr.heroSliderAutoplaySec) || 5)
    );
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % activeSlides.length);
    }, sec * 1000);
    return () => clearInterval(timer);
  }, [ctr.heroMode, sliderAutoplay, sliderSettings.intervalSec, activeSlides.length, ctr.heroSliderAutoplaySec]);

  const heroMode = ctr.heroMode === 'slider' ? 'slider' : 'theme-default';
  const heroVariant = ctr.heroVariant || 'split';

  return (
    <div style={{ backgroundColor: canvas, color: ink }} className="overflow-x-clip">
      {/* 1. Hero Banner (Theme Default 3 Designs OR Custom Slider) */}
      {ctr.showHero !== false && (
        <section className="mx-auto max-w-[1400px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-7">
          {heroMode === 'slider' && activeSlides.length > 0 ? (() => {
            const cur = activeSlides[slideIdx % activeSlides.length] || activeSlides[0];
            return (
              <div
                style={{ borderRadius: `${heroRadius}px`, backgroundColor: cur.bgColor || '#0F172A' }}
                className="group relative overflow-hidden shadow-[0_20px_50px_-24px_rgba(31,51,20,0.35)]"
              >
                <div className="relative aspect-[16/9] max-h-[540px] w-full sm:aspect-[21/9]">
                  <picture>
                    {cur.mobileImageUrl && (
                      <source media="(max-width: 640px)" srcSet={cur.mobileImageUrl} />
                    )}
                    <img
                      src={cur.imageUrl}
                      alt={cur.title || 'Hero slide'}
                      style={{
                        objectFit: cur.imageFit || 'cover',
                        objectPosition: cur.imagePosition || 'center',
                      }}
                      className="h-full w-full transition duration-700"
                    />
                  </picture>

                  {cur.showTextOverlay !== false && (cur.eyebrow || cur.title || cur.subtitle || cur.ctaText) && (
                    <>
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-transparent" />
                      <div className="absolute inset-0 flex items-center p-6 sm:p-12 lg:p-16">
                        <div className="max-w-xl">
                          {cur.eyebrow && (
                            <span
                              style={{ backgroundColor: ctr.heroEyebrowBgColor || sun, color: ctr.heroEyebrowTextColor || ink }}
                              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em]"
                            >
                              {cur.eyebrow}
                            </span>
                          )}
                          {cur.title && (
                            <h1 className="mt-3 font-serif text-2xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
                              {cur.title}
                            </h1>
                          )}
                          {cur.subtitle && (
                            <p className="mt-3 text-xs leading-relaxed text-white/90 sm:text-sm lg:text-base">
                              {cur.subtitle}
                            </p>
                          )}
                          {cur.ctaText && (
                            <Link
                              to={cur.linkUrl || '/shop'}
                              style={{ backgroundColor: ctr.heroPrimaryBgColor || accent, color: ctr.heroPrimaryTextColor || ink }}
                              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-2.5 text-xs font-extrabold shadow-md transition hover:brightness-95 sm:text-sm"
                            >
                              <span>{cur.ctaText}</span>
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                          )}
                        </div>
                      </div>
                    </>
                  )}

                  {sliderShowArrows && activeSlides.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous slide"
                        onClick={() => setSlideIdx((p) => (p - 1 + activeSlides.length) % activeSlides.length)}
                        className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-slate-900 shadow-md transition hover:bg-white"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next slide"
                        onClick={() => setSlideIdx((p) => (p + 1) % activeSlides.length)}
                        className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-slate-900 shadow-md transition hover:bg-white"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2">
                        {activeSlides.map((s, i) => (
                          <button
                            key={s.id || i}
                            type="button"
                            aria-label={`Go to slide ${i + 1}`}
                            onClick={() => setSlideIdx(i)}
                            className={`h-2 rounded-full transition-all ${
                              i === slideIdx % activeSlides.length ? 'w-7 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })() : heroVariant === 'centered' ? (
            /* Theme Default Design 2: Full-Bleed Centered Banner */
            <div
              style={{ borderRadius: `${heroRadius}px` }}
              className="relative overflow-hidden bg-slate-900 shadow-[0_20px_50px_-24px_rgba(31,51,20,0.45)]"
            >
              <img
                src={ctr.heroImageUrl || DEFAULT_CITRUS_CONFIG.heroImageUrl}
                alt={ctr.heroTitle || 'Fresh Organic Harvest'}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />
              <div
                style={{
                  background: `linear-gradient(180deg, rgba(16,32,10,0.62) 0%, rgba(16,32,10,0.78) 100%)`,
                }}
                className="pointer-events-none absolute inset-0"
              />
              <div className="relative z-10 mx-auto flex min-h-[380px] max-w-3xl flex-col items-center justify-center px-6 py-16 text-center sm:min-h-[440px] lg:min-h-[480px]">
                {(ctr.heroEyebrow || DEFAULT_CITRUS_CONFIG.heroEyebrow) && (
                  <span
                    style={{
                      backgroundColor: ctr.heroEyebrowBgColor || sun,
                      color: ctr.heroEyebrowTextColor || ink,
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] shadow-xs"
                  >
                    {HeroEyebrowIcon && <HeroEyebrowIcon className="h-3.5 w-3.5" />}
                    {ctr.heroEyebrow || DEFAULT_CITRUS_CONFIG.heroEyebrow}
                  </span>
                )}
                <h1
                  style={{ color: ctr.heroTitleColor || '#FFFFFF' }}
                  className="mt-4 font-serif text-3xl font-bold leading-[1.1] sm:text-5xl lg:text-[56px]"
                >
                  {ctr.heroTitle || DEFAULT_CITRUS_CONFIG.heroTitle}
                </h1>
                <p
                  style={{ color: ctr.heroSubtitleColor || 'rgba(255,255,255,0.9)' }}
                  className="mt-4 max-w-2xl text-sm leading-relaxed sm:text-base"
                >
                  {ctr.heroSubtitle || DEFAULT_CITRUS_CONFIG.heroSubtitle}
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  {ctr.heroPrimaryCta !== '' && (
                    <Link
                      to={ctr.heroPrimaryUrl || '/shop'}
                      style={{
                        backgroundColor: ctr.heroPrimaryBgColor || accent,
                        color: ctr.heroPrimaryTextColor || ink,
                      }}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-full px-7 py-3 text-sm font-extrabold shadow-md transition hover:brightness-95"
                    >
                      <span>{ctr.heroPrimaryCta || 'Shop Fresh Now'}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                  {ctr.heroSecondaryCta !== '' && (
                    <Link
                      to={ctr.heroSecondaryUrl || '/campaigns'}
                      style={{
                        color: ctr.heroSecondaryTextColor || '#FFFFFF',
                        borderColor: ctr.heroSecondaryBorderColor || 'rgba(255,255,255,0.6)',
                      }}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 bg-white/10 px-6 py-3 text-sm font-bold backdrop-blur-xs transition hover:bg-white/20"
                    >
                      <span>{ctr.heroSecondaryCta || 'Hot Combo Deals'}</span>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ) : heroVariant === 'editorial' ? (
            /* Theme Default Design 3: Clean Meadow Editorial (Image Left, Copy Right) */
            <div
              style={{
                backgroundColor: tint,
                borderColor: line,
                borderRadius: `${heroRadius}px`,
              }}
              className="relative overflow-hidden border-2 shadow-[0_18px_40px_-28px_rgba(31,51,20,0.28)]"
            >
              <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:p-12">
                <div className="relative lg:col-span-5">
                  <div className="overflow-hidden rounded-[22px] border-2 border-white shadow-lg">
                    <img
                      src={ctr.heroImageUrl || DEFAULT_CITRUS_CONFIG.heroImageUrl}
                      alt={ctr.heroTitle || 'Fresh Organic Harvest'}
                      className="aspect-[4/4] w-full object-cover"
                    />
                  </div>
                  {(ctr.heroBadgeText ?? '100% Pure') !== '' && (
                    <div
                      style={{
                        backgroundColor: ctr.heroBadgeBgColor || accent,
                        color: ctr.heroBadgeTextColor || ink,
                      }}
                      className="absolute -right-1 top-4 inline-flex items-center gap-1.5 rounded-full border-2 border-white px-3.5 py-1.5 text-xs font-extrabold shadow-md"
                    >
                      {HeroBadgeIcon && <HeroBadgeIcon className="h-3.5 w-3.5" />}
                      <span>{ctr.heroBadgeText || '100% Pure'}</span>
                    </div>
                  )}
                </div>
                <div className="lg:col-span-7">
                  {(ctr.heroEyebrow || DEFAULT_CITRUS_CONFIG.heroEyebrow) && (
                    <span
                      style={{
                        backgroundColor: ctr.heroEyebrowBgColor || primary,
                        color: ctr.heroEyebrowTextColor || '#FFFFFF',
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em]"
                    >
                      {HeroEyebrowIcon && <HeroEyebrowIcon className="h-3.5 w-3.5" />}
                      {ctr.heroEyebrow || DEFAULT_CITRUS_CONFIG.heroEyebrow}
                    </span>
                  )}
                  <h1
                    style={{ color: ctr.heroTitleColor && ctr.heroTitleColor !== '#FFFFFF' ? ctr.heroTitleColor : ink }}
                    className="mt-4 font-serif text-3xl font-bold leading-[1.12] sm:text-5xl"
                  >
                    {ctr.heroTitle || DEFAULT_CITRUS_CONFIG.heroTitle}
                  </h1>
                  <p
                    style={{ color: muted }}
                    className="mt-4 max-w-xl text-sm leading-relaxed sm:text-base"
                  >
                    {ctr.heroSubtitle || DEFAULT_CITRUS_CONFIG.heroSubtitle}
                  </p>
                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    {ctr.heroPrimaryCta !== '' && (
                      <Link
                        to={ctr.heroPrimaryUrl || '/shop'}
                        style={{
                          backgroundColor: ctr.heroPrimaryBgColor || primary,
                          color: ctr.heroPrimaryTextColor || '#FFFFFF',
                        }}
                        className="inline-flex min-h-[48px] items-center gap-2 rounded-full px-7 py-3 text-sm font-extrabold shadow-md transition hover:opacity-90"
                      >
                        <span>{ctr.heroPrimaryCta || 'Shop Fresh Now'}</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    )}
                    {ctr.heroSecondaryCta !== '' && (
                      <Link
                        to={ctr.heroSecondaryUrl || '/campaigns'}
                        style={{ color: primary, borderColor: primary }}
                        className="inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 bg-white px-6 py-3 text-sm font-bold transition hover:bg-white/70"
                      >
                        <span>{ctr.heroSecondaryCta || 'Hot Combo Deals'}</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Theme Default Design 1: Bold Sunlit Green & Citrus Split Hero */
            <div
              style={{
                background: `linear-gradient(125deg, ${ctr.heroBgStartColor || primary} 0%, ${ctr.heroBgEndColor || secondary} 100%)`,
                borderRadius: `${heroRadius}px`,
              }}
              className="relative overflow-hidden shadow-[0_20px_50px_-24px_rgba(95,156,63,0.45)]"
            >
              {/* Decorative Sunlit Circles */}
              <div
                className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full opacity-25 blur-2xl"
                style={{ backgroundColor: glow }}
              />
              <div
                className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full opacity-20 blur-2xl"
                style={{ backgroundColor: sun }}
              />

              <div className="relative z-10 grid items-center gap-8 p-7 sm:p-11 lg:grid-cols-12 lg:p-14">
                <div className="lg:col-span-7">
                  {(ctr.heroEyebrow || DEFAULT_CITRUS_CONFIG.heroEyebrow) && (
                    <span
                      style={{
                        backgroundColor: ctr.heroEyebrowBgColor || sun,
                        color: ctr.heroEyebrowTextColor || ink,
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] shadow-xs"
                    >
                      {HeroEyebrowIcon && <HeroEyebrowIcon className="h-3.5 w-3.5" />}
                      {ctr.heroEyebrow || DEFAULT_CITRUS_CONFIG.heroEyebrow}
                    </span>
                  )}

                  <h1
                    style={{ color: ctr.heroTitleColor || '#FFFFFF' }}
                    className="mt-4 font-serif text-3xl font-bold leading-[1.1] sm:text-5xl lg:text-[54px]"
                  >
                    {ctr.heroTitle || DEFAULT_CITRUS_CONFIG.heroTitle}
                  </h1>

                  <p
                    style={{ color: ctr.heroSubtitleColor || 'rgba(255,255,255,0.9)' }}
                    className="mt-4 max-w-xl text-sm leading-relaxed sm:text-base"
                  >
                    {ctr.heroSubtitle || DEFAULT_CITRUS_CONFIG.heroSubtitle}
                  </p>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    {ctr.heroPrimaryCta !== '' && (
                      <Link
                        to={ctr.heroPrimaryUrl || '/shop'}
                        style={{
                          backgroundColor: ctr.heroPrimaryBgColor || accent,
                          color: ctr.heroPrimaryTextColor || ink,
                        }}
                        className="inline-flex min-h-[48px] items-center gap-2 rounded-full px-7 py-3 text-sm font-extrabold shadow-md transition hover:brightness-95"
                      >
                        <span>{ctr.heroPrimaryCta || 'Shop Fresh Now'}</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    )}
                    {ctr.heroSecondaryCta !== '' && (
                      <Link
                        to={ctr.heroSecondaryUrl || '/campaigns'}
                        style={{
                          color: ctr.heroSecondaryTextColor || '#FFFFFF',
                          borderColor: ctr.heroSecondaryBorderColor || 'rgba(255,255,255,0.6)',
                        }}
                        className="inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 bg-white/10 px-6 py-3 text-sm font-bold backdrop-blur-xs transition hover:bg-white/20"
                      >
                        <span>{ctr.heroSecondaryCta || 'Hot Combo Deals'}</span>
                      </Link>
                    )}
                  </div>
                </div>

                <div className="relative lg:col-span-5">
                  <div className="relative mx-auto max-w-md overflow-hidden rounded-[26px] border-4 border-white/40 shadow-xl">
                    <img
                      src={ctr.heroImageUrl || DEFAULT_CITRUS_CONFIG.heroImageUrl}
                      alt={ctr.heroTitle || 'Fresh Organic Harvest'}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </div>
                  {(ctr.heroBadgeText ?? '100% Pure') !== '' && (
                    <div
                      style={{
                        backgroundColor: ctr.heroBadgeBgColor || glow,
                        color: ctr.heroBadgeTextColor || ink,
                      }}
                      className="absolute -bottom-3 -left-1 inline-flex items-center gap-1.5 rounded-2xl border-2 border-white px-4 py-2 text-xs font-extrabold shadow-lg sm:left-2"
                    >
                      {HeroBadgeIcon && <HeroBadgeIcon className="h-4 w-4" />}
                      <span>{ctr.heroBadgeText || '100% Pure'}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 2. Vibrant Honey-Gold Ticker */}
      {ctr.showTicker !== false && (
        <div
          style={{
            backgroundColor: ctr.tickerBgColor || accent,
            color: ctr.tickerTextColor || ink,
          }}
          className="mt-7 overflow-hidden py-3 font-extrabold"
        >
          <div
            style={{ animation: `marquee ${tickerDuration}s linear infinite` }}
            className="flex w-max items-center gap-10 whitespace-nowrap text-[11px] uppercase tracking-[0.22em]"
          >
            {[0, 1, 2].map((i) => (
              <span key={i} className="inline-flex items-center gap-2">
                {TickerIcon && <TickerIcon className="h-3.5 w-3.5" />}
                {ctr.tickerText || DEFAULT_CITRUS_CONFIG.tickerText}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 2.5 Active Campaigns Showcase */}
      {ctr.showCampaignsSection !== false && campaigns.length > 0 && (
        <section className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span
                style={{ backgroundColor: sun, color: ink }}
                className="inline-block rounded-full px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.16em]"
              >
                {ctr.campEyebrow || 'Limited Offers'}
              </span>
              <h2
                className="mt-2 font-serif text-2xl font-bold sm:text-3xl"
                style={{ color: ctr.campTitleColor || ink }}
              >
                {ctr.campTitle || 'Active Campaigns & Deals'}
              </h2>
            </div>
            <Link
              to={ctr.campSeeAllUrl || '/campaigns'}
              style={{ color: primary }}
              className="inline-flex items-center gap-1 text-xs font-extrabold hover:underline"
            >
              {ctr.campSeeAllLabel || 'View All Campaigns'} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className={`grid gap-5 ${campColsClass}`}>
            {campaigns.map((camp) => {
              const campTheme = getCampaignTheme(camp.design?.themeId);
              const t = campTheme.tokens;
              const bannerImg = camp.design?.bannerImageUrl || campTheme.defaultBanner;
              const chips = summarizeCampaignRules(camp);

              return (
                <Link
                  key={camp._id}
                  to={`/campaign/${camp.slug}`}
                  style={{ borderRadius: `${campRadius}px`, borderColor: line }}
                  className={`group relative flex flex-col justify-between overflow-hidden border bg-ink text-white shadow-md transition hover:-translate-y-0.5 ${
                    campLayout === 'one-row' ? 'min-h-[175px] p-5 sm:min-h-[190px]' : 'min-h-[260px] p-6 sm:p-8'
                  }`}
                >
                  <img
                    loading="lazy"
                    src={bannerImg}
                    alt={camp.title}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 transition duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/25" />

                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                    <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${t.badge}`}>
                      {camp.design?.badgeText || camp.campaignType}
                    </span>
                    {ctr.campShowCountdown !== false && camp.design?.showCountdown !== false && camp.endsAt && (
                      <CampaignCountdown endsAt={camp.endsAt} label="Ends" styleVariant="MINIMAL" />
                    )}
                  </div>

                  <div className={`relative z-10 ${campLayout === 'one-row' ? 'space-y-2 pt-4' : 'space-y-2.5 pt-8'}`}>
                    <h3 className={`font-serif font-bold text-white ${campLayout === 'one-row' ? 'line-clamp-1 text-lg sm:text-xl' : 'text-2xl sm:text-3xl'}`}>
                      {camp.design?.headline || camp.title}
                    </h3>
                    {(camp.design?.subheadline || camp.description) && (
                      <p className="line-clamp-2 text-xs text-white/85 sm:text-sm">
                        {camp.design?.subheadline || camp.description}
                      </p>
                    )}

                    {chips.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {chips.slice(0, 3).map((chip) => (
                          <span
                            key={chip}
                            className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs"
                          >
                            <ShieldCheck className="h-3 w-3" /> {chip}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="pt-1">
                      <span
                        style={{ backgroundColor: accent, color: ink }}
                        className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider shadow-xs transition group-hover:brightness-95"
                      >
                        {ctr.campCtaLabel || 'View Offer'} <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Fresh Market Categories */}
      {ctr.showCategories !== false && categories.length > 0 && (
        <section className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <span
                style={{ backgroundColor: sun, color: ink }}
                className="inline-block rounded-full px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.16em]"
              >
                {ctr.catEyebrow || 'Browse Market'}
              </span>
              <h2
                className="mt-2 font-serif text-2xl font-bold sm:text-3xl"
                style={{ color: ctr.catTitleColor || primary }}
              >
                {ctr.catTitle || 'Shop by Category'}
              </h2>
            </div>
            {catLayout === 'carousel' ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Scroll categories left"
                  onClick={() => scrollCategories(-1)}
                  style={{ borderColor: line, color: ink }}
                  className="flex h-9 w-9 items-center justify-center rounded-full border bg-white shadow-2xs transition hover:bg-slate-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Scroll categories right"
                  onClick={() => scrollCategories(1)}
                  style={{ borderColor: line, color: ink }}
                  className="flex h-9 w-9 items-center justify-center rounded-full border bg-white shadow-2xs transition hover:bg-slate-50"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to={ctr.catSeeAllUrl || '/shop'}
                style={{ color: primary }}
                className="inline-flex items-center gap-1 text-xs font-extrabold hover:underline"
              >
                {ctr.catSeeAllLabel || 'See All'} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {(() => {
            const renderCategoryItem = (cat) => {
              const isCarousel = catLayout === 'carousel';

              if (catDesign === 'compact') {
                return (
                  <Link
                    key={cat._id}
                    to={`/category/${cat.slug}`}
                    style={{
                      backgroundColor: ctr.catCardBgColor || '#FFFFFF',
                      borderColor: ctr.catCardBorderColor || line,
                      borderRadius: `${Math.min(Number(ctr.catCardRadius ?? 18), 24)}px`,
                    }}
                    className={`group flex items-center gap-3 border-2 p-2.5 transition hover:-translate-y-0.5 hover:border-[#7BB662] ${
                      isCarousel ? 'w-[200px] shrink-0 sm:w-[220px]' : ''
                    }`}
                  >
                    <div
                      style={{ backgroundColor: tint }}
                      className="h-12 w-12 shrink-0 overflow-hidden rounded-xl sm:h-14 sm:w-14"
                    >
                      {cat.image ? (
                        <img
                          src={cat.image}
                          alt={cat.name}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div
                          className="flex h-full w-full items-center justify-center font-serif text-lg font-bold"
                          style={{ color: primary }}
                        >
                          {(cat.name || 'C').charAt(0)}
                        </div>
                      )}
                    </div>
                    <p className="line-clamp-2 text-xs font-bold sm:text-sm" style={{ color: ink }}>
                      {cat.name}
                    </p>
                  </Link>
                );
              }

              if (catDesign === 'round') {
                return (
                  <Link
                    key={cat._id}
                    to={`/category/${cat.slug}`}
                    className={`group flex flex-col items-center p-2 text-center transition hover:-translate-y-0.5 ${
                      isCarousel ? 'w-[132px] shrink-0 sm:w-[156px]' : ''
                    }`}
                  >
                    <div
                      style={{
                        backgroundColor: tint,
                        borderColor: ctr.catCardBorderColor || line,
                      }}
                      className="aspect-square w-full max-w-[140px] overflow-hidden rounded-full border-2 p-1 shadow-xs transition group-hover:border-[#7BB662]"
                    >
                      <div className="h-full w-full overflow-hidden rounded-full bg-white">
                        {cat.image ? (
                          <img
                            src={cat.image}
                            alt={cat.name}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div
                            className="flex h-full w-full items-center justify-center font-serif text-3xl font-bold"
                            style={{ color: primary }}
                          >
                            {(cat.name || 'C').charAt(0)}
                          </div>
                        )}
                      </div>
                    </div>
                    <p className="mt-2.5 line-clamp-1 text-xs font-bold sm:text-sm" style={{ color: ink }}>
                      {cat.name}
                    </p>
                  </Link>
                );
              }

              // Default 'card' design
              return (
                <Link
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  style={{
                    backgroundColor: ctr.catCardBgColor || '#FFFFFF',
                    borderColor: ctr.catCardBorderColor || line,
                    borderRadius: `${Number(ctr.catCardRadius ?? 24)}px`,
                  }}
                  className={`group flex flex-col items-center border-2 p-3 text-center transition hover:-translate-y-0.5 hover:border-[#7BB662] ${
                    isCarousel ? 'w-[165px] shrink-0 sm:w-[195px]' : ''
                  }`}
                >
                  <div
                    style={{ backgroundColor: tint }}
                    className="aspect-square w-full overflow-hidden rounded-2xl"
                  >
                    {cat.image ? (
                      <img
                        src={cat.image}
                        alt={cat.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full items-center justify-center font-serif text-3xl font-bold"
                        style={{ color: primary }}
                      >
                        {(cat.name || 'C').charAt(0)}
                      </div>
                    )}
                  </div>
                  <p className="mt-2.5 line-clamp-1 text-xs font-bold sm:text-sm" style={{ color: ink }}>
                    {cat.name}
                  </p>
                </Link>
              );
            };

            if (catLayout === 'carousel') {
              return (
                <div
                  ref={catScrollRef}
                  onMouseDown={onCatMouseDown}
                  onMouseMove={onCatMouseMove}
                  onMouseUp={onCatMouseUp}
                  onMouseLeave={onCatMouseUp}
                  onClickCapture={onCatClickCapture}
                  onDragStart={(e) => e.preventDefault()}
                  style={{ WebkitOverflowScrolling: 'touch' }}
                  className="flex cursor-grab select-none gap-3.5 overflow-x-auto py-2 active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {categories.map(renderCategoryItem)}
                </div>
              );
            }

            return (
              <div className={`grid gap-3.5 ${catColsClass}`}>
                {categories.map(renderCategoryItem)}
              </div>
            );
          })()}
        </section>
      )}

      {/* 4. Filterable Daily Fresh Picks */}
      {ctr.showProductsSection !== false && (
        <section
          className="citrus-home-products mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12"
          style={{
            '--citrus-prod-title-size': `${Number(ctr.prodCardTitleSize) || 14}px`,
            '--citrus-prod-price-size': `${Number(ctr.prodCardPriceSize) || 15}px`,
          }}
        >
          <style>{`
            .citrus-home-products a h3,
            .citrus-home-products .line-clamp-2,
            .citrus-home-products .line-clamp-1 {
              font-size: var(--citrus-prod-title-size) !important;
            }
            .citrus-home-products .font-bold.text-ink,
            .citrus-home-products .font-extrabold.text-ink {
              font-size: var(--citrus-prod-price-size);
            }
          `}</style>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span
                style={{
                  backgroundColor: tint,
                  color: primary,
                  fontSize: `${Number(ctr.prodEyebrowSize) || 10}px`,
                }}
                className="inline-block rounded-full px-3 py-0.5 font-extrabold uppercase tracking-[0.16em]"
              >
                {ctr.prodEyebrow || 'Daily Harvest'}
              </span>
              <h2
                className="mt-2 font-serif font-bold"
                style={{
                  color: ctr.prodTitleColor || ink,
                  fontSize: `${Number(ctr.prodTitleSize) || 30}px`,
                  lineHeight: 1.2,
                }}
              >
                {ctr.prodTitle || 'Fresh Picks For You'}
              </h2>
            </div>

            {ctr.prodShowTabs !== false && filterTabs.length > 0 && (
              <div
                style={{
                  borderColor: line,
                  backgroundColor: ctr.prodTabBarBg || '#FFFFFF',
                }}
                className="flex flex-wrap items-center gap-1.5 rounded-full border p-1"
              >
                {filterTabs.map((tab) => {
                  const active = (activeTabObj?.id || filterTabs[0]?.id) === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      style={
                        active
                          ? {
                              backgroundColor: ctr.prodTabActiveBg || primary,
                              color: ctr.prodTabActiveText || '#FFFFFF',
                            }
                          : { color: ctr.prodTabText || muted }
                      }
                      className="rounded-full px-4 py-1.5 text-xs font-bold transition"
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className={`grid ${prodColsClass}`}>
            {productsLoading
              ? [...Array(prodLimit)].map((_, i) => (
                  <div
                    key={i}
                    style={{ borderColor: line }}
                    className="animate-pulse rounded-3xl border bg-white p-3"
                  >
                    <div className="aspect-square rounded-2xl" style={{ backgroundColor: tint }} />
                    <div className="mt-3 h-3.5 w-3/4 rounded" style={{ backgroundColor: tint }} />
                    <div className="mt-2 h-3 w-1/3 rounded" style={{ backgroundColor: tint }} />
                  </div>
                ))
              : products.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    overrideStyle={ctr.prodCardStyle || 'theme-default'}
                  />
                ))}
          </div>

          {(ctr.prodCtaLabel ?? 'Shop All Fresh Items') !== '' && (
            <div className="mt-9 text-center">
              <Link
                to={ctr.prodCtaUrl || '/shop'}
                style={{
                  backgroundColor: ctr.prodCtaBgColor || primary,
                  color: ctr.prodCtaTextColor || '#FFFFFF',
                }}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full px-8 py-3 text-xs font-extrabold shadow-sm transition hover:opacity-90"
              >
                <span>{ctr.prodCtaLabel || 'Shop All Fresh Items'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </section>
      )}

      {/* 5. Dual Sunlit & Meadow Promo Cards */}
      {ctr.showPromoCards !== false && (
        <section className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-2">
            {/* Left Promo Card */}
            <Link
              to={ctr.promoLeftUrl || '/campaigns'}
              style={{
                color: ctr.promoLeftTextColor || ink,
                borderRadius: `${promoRadius}px`,
              }}
              className="group relative flex min-h-[220px] flex-col justify-between overflow-hidden p-8 shadow-md transition hover:-translate-y-0.5"
            >
              {ctr.promoLeftBgImage && (
                <img
                  loading="lazy"
                  src={ctr.promoLeftBgImage}
                  alt={ctr.promoLeftTitle || 'Promo'}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
              )}
              <div
                style={{
                  background: `linear-gradient(135deg, ${ctr.promoLeftBgStart || accent} 0%, ${ctr.promoLeftBgEnd || sun} 65%, ${ctr.promoLeftBgEnd ? ctr.promoLeftBgEnd : glow} 100%)`,
                  opacity: ctr.promoLeftBgImage
                    ? Math.max(0, Math.min(100, Number(ctr.promoLeftOverlayOpacity ?? 75))) / 100
                    : 1,
                }}
                className="pointer-events-none absolute inset-0"
              />
              <div className="relative z-10">
                <span className="inline-block rounded-full bg-white/80 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.16em]">
                  {ctr.promoLeftEyebrow || DEFAULT_CITRUS_CONFIG.promoLeftEyebrow}
                </span>
                <h3 className="mt-3 font-serif text-3xl font-bold leading-tight">
                  {ctr.promoLeftTitle || DEFAULT_CITRUS_CONFIG.promoLeftTitle}
                </h3>
                <p className="mt-2 max-w-sm text-sm opacity-90">
                  {ctr.promoLeftSub || DEFAULT_CITRUS_CONFIG.promoLeftSub}
                </p>
              </div>
              <span className="relative z-10 mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider">
                {ctr.promoLeftCta || 'Grab Combo'} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </Link>

            {/* Right Promo Card */}
            <Link
              to={ctr.promoRightUrl || '/shop?sort=newest'}
              style={{
                color: ctr.promoRightTextColor || '#FFFFFF',
                borderRadius: `${promoRadius}px`,
              }}
              className="group relative flex min-h-[220px] flex-col justify-between overflow-hidden p-8 shadow-md transition hover:-translate-y-0.5"
            >
              {ctr.promoRightBgImage && (
                <img
                  loading="lazy"
                  src={ctr.promoRightBgImage}
                  alt={ctr.promoRightTitle || 'Promo'}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
              )}
              <div
                style={{
                  background: `linear-gradient(135deg, ${ctr.promoRightBgStart || primary} 0%, ${ctr.promoRightBgEnd || secondary} 100%)`,
                  opacity: ctr.promoRightBgImage
                    ? Math.max(0, Math.min(100, Number(ctr.promoRightOverlayOpacity ?? 75))) / 100
                    : 1,
                }}
                className="pointer-events-none absolute inset-0"
              />
              <div className="relative z-10">
                <span
                  style={{ backgroundColor: sun, color: ink }}
                  className="inline-block rounded-full px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.16em]"
                >
                  {ctr.promoRightEyebrow || DEFAULT_CITRUS_CONFIG.promoRightEyebrow}
                </span>
                <h3 className="mt-3 font-serif text-3xl font-bold leading-tight">
                  {ctr.promoRightTitle || DEFAULT_CITRUS_CONFIG.promoRightTitle}
                </h3>
                <p className="mt-2 max-w-sm text-sm opacity-90">
                  {ctr.promoRightSub || DEFAULT_CITRUS_CONFIG.promoRightSub}
                </p>
              </div>
              <span
                style={{ color: glow }}
                className="relative z-10 mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider"
              >
                {ctr.promoRightCta || 'Explore Now'} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          </div>
        </section>
      )}

      {/* 5.5 Brand / Logo / Image Showcase (above Guarantee Strip) */}
      {ctr.showLogoShowcase !== false && (() => {
        const items = Array.isArray(ctr.logoShowcaseItems) && ctr.logoShowcaseItems.length > 0
          ? ctr.logoShowcaseItems.filter((x) => x && x.imageUrl)
          : (DEFAULT_CITRUS_CONFIG.logoShowcaseItems || []);
        if (!items.length) return null;
        const styleMode = ctr.logoShowcaseStyle || 'marquee';
        const logoH = Math.max(20, Math.min(120, Number(ctr.logoShowcaseHeight) || 40));
        const grayscale = ctr.logoShowcaseGrayscale !== false;
        const speedSec = Math.max(8, Math.min(80, Number(ctr.logoShowcaseSpeedSec) || 26));
        const defaultBW = styleMode === 'bordered' ? 2 : 0;
        const itemBorderWidth = ctr.logoShowcaseBorderWidth !== undefined && ctr.logoShowcaseBorderWidth !== ''
          ? Number(ctr.logoShowcaseBorderWidth)
          : defaultBW;
        const itemBorderColor = ctr.logoShowcaseBorderColor || line;
        const itemBorderStyle = ctr.logoShowcaseBorderStyle || 'solid';
        const itemBorderRadius = ctr.logoShowcaseBorderRadius !== undefined && ctr.logoShowcaseBorderRadius !== ''
          ? Number(ctr.logoShowcaseBorderRadius)
          : styleMode === 'bordered' ? 16 : 12;
        const itemPadding = ctr.logoShowcaseItemPadding !== undefined && ctr.logoShowcaseItemPadding !== ''
          ? Number(ctr.logoShowcaseItemPadding)
          : styleMode === 'bordered' ? 20 : 8;
        const itemBg = ctr.logoShowcaseItemBg || (styleMode === 'bordered' ? '#FFFFFF' : 'transparent');
        const itemBoxStyle = {
          borderWidth: `${itemBorderWidth}px`,
          borderColor: itemBorderColor,
          borderStyle: itemBorderWidth > 0 ? itemBorderStyle : 'none',
          borderRadius: `${itemBorderRadius}px`,
          padding: `${itemPadding}px`,
          backgroundColor: itemBg,
        };

        const innerImgRadius = Math.max(0, itemBorderRadius - Math.min(itemPadding, itemBorderRadius));
        const renderLogo = (item, key, extraClass = '') => {
          const img = (
            <img
              loading="lazy"
              src={item.imageUrl}
              alt={item.name || 'Partner logo'}
              style={{ height: `${logoH}px`, borderRadius: `${innerImgRadius}px` }}
              className={`w-auto max-w-[160px] object-contain transition duration-300 ${
                grayscale ? 'opacity-70 grayscale hover:opacity-100 hover:grayscale-0' : 'opacity-90 hover:opacity-100'
              }`}
            />
          );
          const inner = item.link ? (
            <a key={key} href={item.link} target={item.link.startsWith('http') ? '_blank' : undefined} rel="noreferrer" style={itemBoxStyle} className={`inline-flex shrink-0 items-center justify-center overflow-hidden transition ${extraClass}`}>
              {img}
            </a>
          ) : (
            <div key={key} style={itemBoxStyle} className={`inline-flex shrink-0 items-center justify-center overflow-hidden transition ${extraClass}`}>
              {img}
            </div>
          );
          return inner;
        };

        return (
          <section
            style={ctr.logoShowcaseBg ? { backgroundColor: ctr.logoShowcaseBg } : undefined}
            className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8"
          >
            {(ctr.logoShowcaseEyebrow || ctr.logoShowcaseTitle) && (
              <div className="mb-6 text-center">
                {ctr.logoShowcaseEyebrow && (
                  <span
                    style={{ backgroundColor: tint, color: primary }}
                    className="inline-block rounded-full px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.16em]"
                  >
                    {ctr.logoShowcaseEyebrow}
                  </span>
                )}
                {ctr.logoShowcaseTitle && (
                  <h2
                    className="mt-2 font-serif text-xl font-bold sm:text-2xl"
                    style={{ color: ctr.logoShowcaseTitleColor || ink }}
                  >
                    {ctr.logoShowcaseTitle}
                  </h2>
                )}
              </div>
            )}

            {styleMode === 'marquee' ? (() => {
              const repeatCount = Math.max(2, Math.ceil(12 / items.length));
              const repeated = Array.from({ length: repeatCount }, () => items).flat();
              const renderTrack = (trackKey) => (
                <div
                  key={trackKey}
                  className="flex shrink-0 items-center justify-around gap-10 pr-10 sm:gap-14 sm:pr-14"
                >
                  {repeated.map((item, idx) =>
                    renderLogo(item, `${trackKey}-${item.id || idx}-${idx}`, 'px-2')
                  )}
                </div>
              );
              return (
                <div className="overflow-hidden py-3">
                  <style>{`
                    @keyframes citrusLogoMarquee {
                      0% { transform: translate3d(0, 0, 0); }
                      100% { transform: translate3d(-50%, 0, 0); }
                    }
                  `}</style>
                  <div
                    style={{ animation: `citrusLogoMarquee ${speedSec}s linear infinite` }}
                    className="flex w-max items-center hover:[animation-play-state:paused]"
                  >
                    {renderTrack('a')}
                    {renderTrack('b')}
                  </div>
                </div>
              );
            })() : styleMode === 'carousel' ? (
              <div
                style={{ WebkitOverflowScrolling: 'touch' }}
                className="flex items-center gap-8 overflow-x-auto py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-12"
              >
                {items.map((item, idx) => renderLogo(item, item.id || idx, 'px-2'))}
              </div>
            ) : styleMode === 'bordered' ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {items.map((item, idx) =>
                  renderLogo(
                    item,
                    item.id || idx,
                    'transition hover:border-[#7BB662]'
                  )
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 items-center justify-items-center gap-6 py-2 sm:grid-cols-3 md:grid-cols-5">
                {items.map((item, idx) => renderLogo(item, item.id || idx))}
              </div>
            )}
          </section>
        );
      })()}

      {/* 6. 4-Pillar Organic Guarantee Row */}
      {ctr.showGuarantees !== false && (
        <section className="mx-auto max-w-[1400px] px-4 pb-14 pt-6 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {guaranteeItems.map((g, idx) => {
              const Icon = getThemeIcon(g.icon || ['check-circle', 'truck', 'package-check', 'shield'][idx % 4], CheckCircle2);
              return (
                <div
                  key={g.id || g.title || idx}
                  style={{
                    backgroundColor: ctr.guaranteeCardBg || '#FFFFFF',
                    borderColor: ctr.guaranteeCardBorderColor || line,
                    borderRadius: `${Number(ctr.guaranteeCardRadius ?? 16)}px`,
                  }}
                  className="flex items-center gap-3 border-2 p-4 shadow-2xs"
                >
                  <span
                    style={{
                      backgroundColor: ctr.guaranteeIconBg || tint,
                      color: ctr.guaranteeIconColor || primary,
                    }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold" style={{ color: ink }}>{g.title}</p>
                    <p className="truncate text-xs" style={{ color: muted }}>{g.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
