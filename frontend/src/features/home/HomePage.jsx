import { Suspense, useRef } from 'react';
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

function DefaultBoutiqueHomePage() {
  const storefrontCms = useAdminMockStore((s) => s.storefrontCms);
  const categoryScrollRef = useRef(null);

  const { data: categories = [], isLoading: catsLoading } = useQuery({
    queryKey: ['categories', 'home'],
    queryFn: () => categoryApi.getCategories(),
  });

  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ['products', 'home-for-you'],
    queryFn: () => productApi.getProducts({ sort: 'newest', limit: 8 }),
  });

  const { data: activeCampaigns = [] } = useQuery({
    queryKey: ['campaigns', 'active'],
    queryFn: () => campaignApi.getActiveCampaigns(),
  });

  const homeCampaigns = activeCampaigns.filter((c) => c.showOnHome !== false).slice(0, 3);
  const topCategories = categories.length > 0 ? categories : FALLBACK_CATEGORIES;
  const forYouProducts = productsData?.products || [];

  const scrollCategories = (dir) => {
    if (!categoryScrollRef.current) return;
    categoryScrollRef.current.scrollBy({ left: dir * 280, behavior: 'smooth' });
  };

  return (
    <div className="space-y-10 sm:space-y-14">
      {/* Dynamic Hero Slider (Admin Controlled) */}
      <HeroSlider
        slides={
          storefrontCms.heroSlides?.length ? storefrontCms.heroSlides : DEFAULT_HERO_SLIDES
        }
      />

      {/* Featured Active Campaigns */}
      {homeCampaigns.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tag className="h-5 w-5 text-rose-brand" />
              <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
                Live Campaigns
              </h2>
            </div>
            <Link
              to="/campaigns"
              className="inline-flex items-center gap-1 text-xs font-semibold text-ink transition hover:text-rose-brand sm:text-sm"
            >
              <span>View All Offers</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className={`grid gap-4 ${homeCampaigns.length === 1 ? 'grid-cols-1' : homeCampaigns.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
            {homeCampaigns.map((camp) => {
              const theme = getCampaignTheme(camp.design?.themeId);
              const t = theme.tokens;
              const bannerImg = camp.design?.bannerImageUrl || theme.defaultBanner;
              const chips = summarizeCampaignRules(camp);

              return (
                <Link
                  key={camp._id}
                  to={`/campaign/${camp.slug}`}
                  className="group relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-2xl border border-line bg-ink p-5 text-white transition hover:-translate-y-0.5 hover:shadow-md"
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

      {/* Best Categories */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
            Best Categories
          </h2>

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
        </div>

        {catsLoading ? (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-line/60" />
            ))}
          </div>
        ) : (
          <div
            ref={categoryScrollRef}
            className="no-scrollbar grid grid-flow-col auto-cols-[calc(33.333%-8px)] snap-x gap-3 overflow-x-auto pb-1 sm:auto-cols-[calc(25%-12px)] sm:gap-4 lg:auto-cols-[calc(16.666%-13.5px)]"
          >
            {topCategories.map((cat) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                className="group flex snap-start flex-col items-center rounded-xl border border-line bg-gradient-to-b from-rose-tint/70 to-white p-1.5 text-center transition hover:border-rose-brand/50 hover:from-rose-tint hover:to-rose-tint/30 sm:p-2"
              >
                <div className="aspect-square w-full overflow-hidden rounded-lg bg-white">
                  <img loading="lazy" decoding="async"
                    src={cat.image || HERO_BANNER_IMAGE}
                    alt={cat.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <span className="mt-2 line-clamp-1 text-[11px] font-semibold text-ink group-hover:text-rose-brand sm:text-xs">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* For You Product Grid */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">For You</h2>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1 text-xs font-semibold text-ink transition hover:text-rose-brand sm:text-sm"
          >
            <span>See All Product</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
          {productsLoading
            ? [...Array(8)].map((_, i) => <ProductSkeleton key={i} />)
            : forYouProducts.map((product) => <ProductCard key={product._id} product={product} />)}
        </div>
      </section>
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
