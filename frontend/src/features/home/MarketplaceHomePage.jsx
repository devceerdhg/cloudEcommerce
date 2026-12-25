import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronRight,
  Flame,
  ShieldCheck,
  Truck,
  RotateCcw,
  CreditCard,
  LayoutGrid,
  Tag,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';
import { categoryApi } from '../../api/category.api';
import { productApi } from '../../api/product.api';
import { campaignApi } from '../../api/campaign.api';
import { HeroSlider } from '../../components/shop/HeroSlider';
import { ProductCard } from '../../components/shop/ProductCard';
import { ProductSkeleton } from '../../components/shop/ProductSkeleton';
import { CampaignCountdown } from '../../components/campaign/CampaignCountdown';
import { useAdminMockStore, DEFAULT_HERO_SLIDES } from '../../store/adminMockStore';
import { DEFAULT_MARKETPLACE_CONFIG } from '../../utils/siteThemeDefaults';
import { FALLBACK_CATEGORIES, HERO_BANNER_IMAGE, DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { formatPrice, getDiscountPercent } from '../../utils/formatPrice';

const TRUST_ICONS = [ShieldCheck, Truck, RotateCcw, CreditCard];

const GRID_COL_MAP = {
  4: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
  5: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5',
  6: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6',
};

export function MarketplaceHomePage() {
  const storefrontCms = useAdminMockStore((s) => s.storefrontCms);
  const mpRaw = useAdminMockStore((s) => s.siteThemeConfig?.marketplace);
  const mp = mpRaw || DEFAULT_MARKETPLACE_CONFIG;

  const [activeCatTab, setActiveCatTab] = useState('ALL');

  const { data: categories = [], isLoading: catsLoading } = useQuery({
    queryKey: ['categories', 'home'],
    queryFn: () => categoryApi.getCategories(),
  });

  const { data: latestData, isLoading: latestLoading } = useQuery({
    queryKey: ['products', 'mp-latest'],
    queryFn: () => productApi.getProducts({ sort: 'newest', limit: 18 }),
  });

  const { data: popularData, isLoading: popularLoading } = useQuery({
    queryKey: ['products', 'mp-popular'],
    queryFn: () => productApi.getProducts({ sort: 'popular', limit: 10 }),
    enabled: mp.showBestSellersSection !== false || mp.showFlashDealsSection !== false,
  });

  const { data: activeCampaigns = [] } = useQuery({
    queryKey: ['campaigns', 'active'],
    queryFn: () => campaignApi.getActiveCampaigns(),
  });

  const catList = categories.length > 0 ? categories : FALLBACK_CATEGORIES;
  const latestProducts = useMemo(() => latestData?.products || [], [latestData?.products]);
  const popularProducts = useMemo(() => popularData?.products || [], [popularData?.products]);

  const flashDealsProducts = useMemo(() => {
    const combined = [...popularProducts, ...latestProducts];
    const unique = combined.filter(
      (item, idx, arr) => arr.findIndex((p) => p._id === item._id) === idx
    );
    const discounted = unique.filter(
      (p) => p.discountPrice !== null && p.discountPrice < p.basePrice
    );
    return (discounted.length >= 4 ? discounted : unique).slice(0, 6);
  }, [popularProducts, latestProducts]);

  const filteredForYou = useMemo(() => {
    if (activeCatTab === 'ALL') return latestProducts;
    return latestProducts.filter((p) => {
      const catSlug = p.category?.slug;
      return catSlug === activeCatTab;
    });
  }, [latestProducts, activeCatTab]);

  const gridColsClass = GRID_COL_MAP[mp.desktopColumns] || GRID_COL_MAP[5];

  const showLeftCats = mp.showHeroCategorySidebar !== false;
  const showRightPromos = mp.showHeroSidePromos !== false;
  const heroCenterColClass =
    showLeftCats && showRightPromos
      ? 'lg:col-span-6'
      : showLeftCats || showRightPromos
        ? 'lg:col-span-9'
        : 'lg:col-span-12';

  const primaryCampaignEnd =
    activeCampaigns.find((c) => c.endsAt)?.endsAt || mp.flashDealsEndsAt || null;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 1. Marketplace 3-Column Hero Matrix */}
      <section className="grid gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* Left Department Sidebar */}
        {showLeftCats && (
          <aside className="hidden flex-col justify-between overflow-hidden rounded-2xl border border-line bg-white p-3 shadow-2xs lg:col-span-3 lg:flex">
            <div>
              <div className="mb-2 flex items-center gap-2 border-b border-line px-2 pb-2.5 text-xs font-extrabold uppercase tracking-wider text-ink">
                <LayoutGrid className="h-4 w-4 text-rose-brand" />
                <span>Top Departments</span>
              </div>
              <ul className="space-y-0.5">
                {catList.slice(0, 7).map((cat) => (
                  <li key={cat._id || cat.slug}>
                    <Link
                      to={`/category/${cat.slug}`}
                      className="group flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold text-ink transition hover:bg-rose-tint hover:text-rose-brand"
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <img
                          loading="lazy"
                          src={cat.image || HERO_BANNER_IMAGE}
                          alt=""
                          className="h-6 w-6 shrink-0 rounded-md object-cover"
                        />
                        <span className="truncate">{cat.name}</span>
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-ink-muted transition group-hover:translate-x-0.5 group-hover:text-rose-brand" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              to="/shop"
              className="mt-2 flex items-center justify-center gap-1 rounded-xl bg-canvas py-2 text-xs font-bold text-rose-brand hover:bg-rose-tint"
            >
              <span>View All Products</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </aside>
        )}

        {/* Center Main Hero Slider */}
        <div className={`min-w-0 lg:h-full ${heroCenterColClass}`}>
          <HeroSlider
            variant={heroCenterColClass === 'lg:col-span-12' ? 'default' : 'marketplace'}
            slides={
              storefrontCms.heroSlides?.length ? storefrontCms.heroSlides : DEFAULT_HERO_SLIDES
            }
            settings={storefrontCms.heroSliders?.[0]?.settings}
          />
        </div>

        {/* Right Stacked Side Promo Banners */}
        {showRightPromos && (
          <div className="grid grid-cols-2 gap-3 lg:col-span-3 lg:h-full lg:grid-cols-1 lg:grid-rows-2">
            {(mp.sidePromos || []).slice(0, 2).map((promo) => (
              <Link
                key={promo.id}
                to={promo.linkUrl || '/shop'}
                className="group relative flex min-h-[130px] flex-col justify-between overflow-hidden rounded-2xl border border-line bg-slate-900 p-4 text-white shadow-2xs"
              >
                <img
                  loading="lazy"
                  src={promo.imageUrl || HERO_BANNER_IMAGE}
                  alt={promo.title}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 transition duration-500 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/50 to-transparent" />

                <div className="relative z-10">
                  {promo.badge && (
                    <span
                      style={{ backgroundColor: mp.primaryColor }}
                      className="inline-block rounded-md px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white"
                    >
                      {promo.badge}
                    </span>
                  )}
                  <h3 className="mt-1.5 line-clamp-2 text-sm font-extrabold leading-snug text-white sm:text-base">
                    {promo.title}
                  </h3>
                  {promo.subtitle && (
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-200">
                      {promo.subtitle}
                    </p>
                  )}
                </div>

                <span className="relative z-10 mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 group-hover:underline">
                  {promo.ctaText || 'Shop Now'} <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 2. Marketplace Trust & Guarantees Bar */}
      {mp.showTrustBar !== false && (
        <section className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-white p-3.5 shadow-2xs sm:grid-cols-4 sm:p-4">
          {(mp.trustBadges || []).slice(0, 4).map((badge, idx) => {
            const Icon = TRUST_ICONS[idx % TRUST_ICONS.length];
            return (
              <div key={badge.id || idx} className="flex items-center gap-3 px-1">
                <span
                  style={{ backgroundColor: mp.tintColor, color: mp.primaryColor }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-ink sm:text-sm">
                    {badge.title}
                  </p>
                  <p className="truncate text-[11px] text-ink-muted">{badge.subtitle}</p>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* 3. Flash Deals & Live Campaigns Strip */}
      {mp.showFlashDealsSection !== false && (
        <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-gradient-to-r from-rose-tint/80 via-white to-white px-4 py-3.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-3 sm:gap-5">
              <div className="flex items-center gap-2">
                <span
                  style={{ backgroundColor: mp.primaryColor }}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
                >
                  <Flame className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold tracking-tight text-ink sm:text-lg">
                    {mp.flashDealsTitle || 'Flash Deals'}
                  </h2>
                  {mp.flashDealsSubtitle && (
                    <p className="hidden text-[11px] text-ink-muted sm:block">
                      {mp.flashDealsSubtitle}
                    </p>
                  )}
                </div>
              </div>

              {primaryCampaignEnd && (
                <CampaignCountdown
                  endsAt={primaryCampaignEnd}
                  label="Ends In"
                  styleVariant="PILL"
                />
              )}
            </div>

            <Link
              to={activeCampaigns.length > 0 ? '/campaigns' : '/shop'}
              style={{ borderColor: mp.primaryColor, color: mp.primaryColor }}
              className="inline-flex items-center gap-1 rounded-lg border px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider transition hover:bg-rose-tint"
            >
              <span>Shop All Deals</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Active Campaign Pills inside Flash Bar */}
          {activeCampaigns.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-b border-line bg-canvas/60 px-4 py-2.5 sm:px-6">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-ink-muted">
                <Tag className="h-3.5 w-3.5 text-rose-brand" /> Live Campaigns:
              </span>
              {activeCampaigns.slice(0, 4).map((c) => (
                <Link
                  key={c._id}
                  to={`/campaign/${c.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs font-bold text-ink transition hover:border-rose-brand hover:text-rose-brand"
                >
                  <span>{c.title}</span>
                  <ArrowRight className="h-3 w-3 text-rose-brand" />
                </Link>
              ))}
            </div>
          )}

          {/* Flash Deal Cards with Marketplace Stock Progress Bar */}
          <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 md:grid-cols-6 sm:p-5">
            {popularLoading && latestLoading
              ? [...Array(6)].map((_, i) => <ProductSkeleton key={i} />)
              : flashDealsProducts.map((prod) => {
                  const price = prod.discountPrice ?? prod.basePrice;
                  const disc = getDiscountPercent(prod.basePrice, prod.discountPrice);
                  const sold = prod.soldCount || 12;
                  const totalPool = Math.max(sold + (prod.totalStock || 10), 1);
                  const claimedPct = Math.min(94, Math.max(18, Math.round((sold / totalPool) * 100)));
                  const imgUrl =
                    prod.images?.find((i) => i.isPrimary)?.url ||
                    prod.images?.[0]?.url ||
                    DEFAULT_PRODUCT_IMAGE;

                  return (
                    <Link
                      key={prod._id}
                      to={`/product/${prod.slug}`}
                      className="group flex flex-col rounded-xl border border-line bg-white p-2.5 transition hover:border-rose-brand hover:shadow-sm"
                    >
                      <div className="relative aspect-square overflow-hidden rounded-lg bg-slate-100">
                        <img
                          loading="lazy"
                          src={imgUrl}
                          alt={prod.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                        {disc > 0 && (
                          <span
                            style={{ backgroundColor: mp.primaryColor }}
                            className="absolute left-1.5 top-1.5 rounded px-1.5 py-0.5 text-[10px] font-extrabold text-white"
                          >
                            -{disc}%
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2 line-clamp-2 min-h-[2rem] text-xs font-semibold text-ink group-hover:text-rose-brand">
                        {prod.title}
                      </h3>

                      <div className="mt-1.5 flex items-baseline gap-1.5">
                        <span className="text-sm font-extrabold text-rose-brand">
                          {formatPrice(price)}
                        </span>
                        {disc > 0 && (
                          <span className="text-[10px] text-ink-muted line-through">
                            {formatPrice(prod.basePrice)}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 space-y-1">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-rose-tint">
                          <div
                            style={{
                              width: `${claimedPct}%`,
                              backgroundColor: mp.primaryColor,
                            }}
                            className="h-full rounded-full"
                          />
                        </div>
                        <p className="text-[10px] font-bold text-ink-muted">
                          {prod.soldCount || 0} Sold · {prod.totalStock} Left
                        </p>
                      </div>
                    </Link>
                  );
                })}
          </div>
        </section>
      )}

      {/* 4. Dense Marketplace Category Tiles */}
      {mp.showCategoryGrid !== false && (
        <section className="rounded-2xl border border-line bg-white p-4 shadow-2xs sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-extrabold tracking-tight text-ink sm:text-lg">
              Categories
            </h2>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1 text-xs font-bold text-rose-brand hover:underline"
            >
              Browse All <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {catsLoading ? (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
              {catList.map((cat) => (
                <Link
                  key={cat._id || cat.slug}
                  to={`/category/${cat.slug}`}
                  className="group flex flex-col items-center rounded-xl border border-line bg-canvas/50 p-2.5 text-center transition hover:border-rose-brand hover:bg-white hover:shadow-xs"
                >
                  <div className="h-14 w-14 overflow-hidden rounded-xl bg-white p-0.5 shadow-2xs sm:h-16 sm:w-16">
                    <img
                      loading="lazy"
                      src={cat.image || HERO_BANNER_IMAGE}
                      alt={cat.name}
                      className="h-full w-full rounded-lg object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                  <span className="mt-2 line-clamp-1 text-[11px] font-bold text-ink group-hover:text-rose-brand sm:text-xs">
                    {cat.name}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 5. Mid-Page Dual Promotional Banners */}
      {mp.showMidPromoBanners !== false && (
        <section className="grid gap-4 md:grid-cols-2">
          {(mp.midBanners || []).slice(0, 2).map((banner) => (
            <Link
              key={banner.id}
              to={banner.linkUrl || '/shop'}
              className="group relative flex min-h-[170px] flex-col justify-center overflow-hidden rounded-2xl border border-line bg-slate-900 p-6 text-white shadow-2xs sm:min-h-[190px]"
            >
              <img
                loading="lazy"
                src={banner.imageUrl || HERO_BANNER_IMAGE}
                alt={banner.title}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 transition duration-500 group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/55 to-transparent" />

              <div className="relative z-10 max-w-sm space-y-1.5">
                {banner.eyebrow && (
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-amber-300">
                    {banner.eyebrow}
                  </p>
                )}
                <h3 className="text-lg font-extrabold leading-tight text-white sm:text-xl">
                  {banner.title}
                </h3>
                {banner.subtitle && (
                  <p className="text-xs text-slate-200">{banner.subtitle}</p>
                )}
                <div className="pt-2">
                  <span
                    style={{ backgroundColor: mp.primaryColor }}
                    className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white shadow-xs transition group-hover:opacity-95"
                  >
                    <span>{banner.ctaText || 'Explore'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </section>
      )}

      {/* 6. Top Selling Products Shelf */}
      {mp.showBestSellersSection !== false && popularProducts.length > 0 && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-rose-brand" />
              <h2 className="text-base font-extrabold tracking-tight text-ink sm:text-xl">
                Best Selling Products
              </h2>
            </div>
            <Link
              to="/shop?sort=popular"
              className="inline-flex items-center gap-1 text-xs font-bold text-rose-brand hover:underline"
            >
              See More <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className={`grid gap-3 ${gridColsClass}`}>
            {popularProducts.slice(0, mp.desktopColumns || 5).map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 7. Just For You — Full Marketplace Grid with Category Filter Pills */}
      {mp.showNewArrivalsSection !== false && (
        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-3 border-b border-line pb-3 sm:flex-row sm:items-center">
            <h2 className="text-base font-extrabold tracking-tight text-ink sm:text-xl">
              Just For You
            </h2>

            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveCatTab('ALL')}
                style={
                  activeCatTab === 'ALL'
                    ? { backgroundColor: mp.primaryColor, color: '#FFFFFF' }
                    : undefined
                }
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  activeCatTab === 'ALL'
                    ? ''
                    : 'border border-line bg-white text-ink-muted hover:text-ink'
                }`}
              >
                All Picks
              </button>
              {catList.slice(0, 5).map((cat) => (
                <button
                  key={cat._id || cat.slug}
                  type="button"
                  onClick={() => setActiveCatTab(cat.slug)}
                  style={
                    activeCatTab === cat.slug
                      ? { backgroundColor: mp.primaryColor, color: '#FFFFFF' }
                      : undefined
                  }
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    activeCatTab === cat.slug
                      ? ''
                      : 'border border-line bg-white text-ink-muted hover:text-ink'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className={`grid gap-3 ${gridColsClass}`}>
            {latestLoading
              ? [...Array(10)].map((_, i) => <ProductSkeleton key={i} />)
              : filteredForYou.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
          </div>

          <div className="flex justify-center pt-2">
            <Link
              to="/shop"
              style={{ borderColor: mp.primaryColor, color: mp.primaryColor }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 bg-white px-8 text-xs font-extrabold uppercase tracking-wider transition hover:bg-rose-tint"
            >
              <span>Load More Marketplace Products</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
