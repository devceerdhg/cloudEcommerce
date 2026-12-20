import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Leaf,
  PackageCheck,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { productApi } from '../../api/product.api';
import { categoryApi } from '../../api/category.api';
import { ProductCard } from '../../components/shop/ProductCard';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_ORGANIC_CONFIG } from '../../utils/siteThemeDefaults';

const FILTER_TABS = [
  { id: 'all', label: 'All Pure Foods' },
  { id: 'featured', label: 'Best Sellers' },
  { id: 'newest', label: 'New Harvest' },
  { id: 'value', label: 'Best Value' },
];

function OrganicSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-black/5 bg-white p-3">
      <div className="aspect-square rounded-xl bg-black/5" />
      <div className="mt-3 h-3.5 w-3/4 rounded bg-black/5" />
      <div className="mt-2 h-3 w-1/3 rounded bg-black/5" />
    </div>
  );
}

export function OrganicHomePage() {
  const org = useAdminMockStore((s) => s.siteThemeConfig?.organic) || DEFAULT_ORGANIC_CONFIG;
  const [activeTab, setActiveTab] = useState('all');

  const queryParams = useMemo(() => {
    if (activeTab === 'featured') return { isFeatured: 'true', limit: 8 };
    if (activeTab === 'value') return { sort: 'price_asc', limit: 8 };
    return { sort: 'newest', limit: 8 };
  }, [activeTab]);

  const { data: productRes, isLoading: productsLoading } = useQuery({
    queryKey: ['organic-home-products', queryParams],
    queryFn: () => productApi.getProducts(queryParams),
    staleTime: 60 * 1000,
  });

  const { data: categoryRes } = useQuery({
    queryKey: ['organic-home-categories'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const products = Array.isArray(productRes?.products)
    ? productRes.products
    : Array.isArray(productRes)
    ? productRes
    : [];

  const categories = (Array.isArray(categoryRes?.categories)
    ? categoryRes.categories
    : Array.isArray(categoryRes)
    ? categoryRes
    : []
  ).slice(0, 8);

  const banners =
    Array.isArray(org.promoBanners) && org.promoBanners.length >= 2
      ? org.promoBanners
      : DEFAULT_ORGANIC_CONFIG.promoBanners;

  const canvas = org.canvasColor || '#FAF8F3';
  const primary = org.primaryColor || '#1B4332';
  const accent = org.accentColor || '#D97706';
  const tint = org.tintColor || '#EEF5F0';
  const line = org.lineColor || '#E2E6DE';
  const ink = org.inkColor || '#1B2A22';
  const muted = org.mutedColor || '#56675D';

  return (
    <div style={{ backgroundColor: canvas, color: ink }} className="overflow-x-clip">
      {/* 1. Farm-Direct Hero Section */}
      <section className="mx-auto max-w-[1400px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-7">
        <div
          style={{ backgroundColor: primary }}
          className="relative overflow-hidden rounded-3xl shadow-lg"
        >
          <div className="grid items-center lg:grid-cols-12">
            {/* Left Copy */}
            <div className="relative z-10 p-7 sm:p-11 lg:col-span-7 lg:p-14">
              {org.heroEyebrow && (
                <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-white/10 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-200">
                  <Leaf className="h-3.5 w-3.5" />
                  {org.heroEyebrow}
                </span>
              )}
              <h1 className="mt-4 font-serif text-3xl font-bold leading-[1.12] text-white sm:text-5xl lg:text-[52px]">
                {org.heroTitle || DEFAULT_ORGANIC_CONFIG.heroTitle}
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
                {org.heroSubtitle || DEFAULT_ORGANIC_CONFIG.heroSubtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to={org.heroPrimaryUrl || '/shop'}
                  style={{ backgroundColor: accent }}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full px-7 py-3 text-sm font-bold text-white shadow-md transition hover:opacity-90"
                >
                  <span>{org.heroPrimaryCta || 'Shop Pure Foods'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to={org.heroSecondaryUrl || '/campaigns'}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/35 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
                >
                  <span>{org.heroSecondaryCta || 'View Offers & Combos'}</span>
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-white/85">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-amber-300" /> Zero Preservatives
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-amber-300" /> Hygienic Sealed Jars
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-amber-300" /> Cash on Delivery
                </span>
              </div>
            </div>

            {/* Right Image */}
            <div className="relative min-h-[280px] self-stretch lg:col-span-5 lg:min-h-[460px]">
              <img
                src={org.heroImageUrl || DEFAULT_ORGANIC_CONFIG.heroImageUrl}
                alt={org.heroTitle || 'Organic Food'}
                className="h-full w-full object-cover object-center"
              />
              <div
                className="pointer-events-none absolute inset-0 lg:bg-gradient-to-r lg:from-black/35 lg:to-transparent"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4-Pillar Trust & Purity Strip */}
      {org.showTrustBar !== false && (
        <section className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4 lg:gap-4">
            {[
              { icon: ShieldCheck, title: '100% Authentic', sub: 'Direct farm sourcing' },
              { icon: FlaskConical, title: 'Lab Tested', sub: 'Checked for purity' },
              { icon: Truck, title: 'Fast Delivery', sub: 'All 64 districts' },
              { icon: PackageCheck, title: 'Cash on Delivery', sub: 'Pay after checking' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  style={{ borderColor: line }}
                  className="flex items-center gap-3.5 rounded-2xl border bg-white p-4 shadow-2xs"
                >
                  <span
                    style={{ backgroundColor: tint, color: primary }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold" style={{ color: ink }}>
                      {item.title}
                    </p>
                    <p className="truncate text-xs" style={{ color: muted }}>
                      {item.sub}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Shop by Category Grid */}
      {org.showCategories !== false && categories.length > 0 && (
        <section className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <span
                style={{ color: accent }}
                className="text-[11px] font-bold uppercase tracking-[0.18em]"
              >
                Browse Pantry
              </span>
              <h2 className="mt-1 font-serif text-2xl font-bold sm:text-3xl" style={{ color: primary }}>
                Shop by Category
              </h2>
            </div>
            <Link
              to="/shop"
              style={{ color: primary }}
              className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-5 lg:gap-4">
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                style={{ borderColor: line }}
                className="group flex flex-col items-center rounded-2xl border bg-white p-3.5 text-center shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div
                  style={{ backgroundColor: tint }}
                  className="aspect-square w-full overflow-hidden rounded-xl"
                >
                  {cat.image ? (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      style={{ color: primary }}
                      className="flex h-full w-full items-center justify-center font-serif text-3xl font-bold"
                    >
                      {(cat.name || 'C').charAt(0)}
                    </div>
                  )}
                </div>
                <p className="mt-3 line-clamp-1 text-xs font-bold sm:text-sm" style={{ color: ink }}>
                  {cat.name}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 4. Filterable Pure Bestsellers Grid */}
      <section className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span
              style={{ color: accent }}
              className="text-[11px] font-bold uppercase tracking-[0.18em]"
            >
              Fresh &amp; Authentic
            </span>
            <h2 className="mt-1 font-serif text-2xl font-bold sm:text-3xl" style={{ color: primary }}>
              All-Time Pure Favorites
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {FILTER_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={
                    active
                      ? { backgroundColor: primary, color: '#ffffff', borderColor: primary }
                      : { backgroundColor: '#ffffff', color: ink, borderColor: line }
                  }
                  className="rounded-full border px-4 py-1.5 text-xs font-bold transition hover:opacity-85"
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
          {productsLoading
            ? [...Array(8)].map((_, i) => <OrganicSkeleton key={i} />)
            : products.length > 0
            ? products.map((p) => <ProductCard key={p._id} product={p} />)
            : (
                <div
                  style={{ borderColor: line, color: muted }}
                  className="col-span-full rounded-2xl border border-dashed bg-white py-14 text-center text-sm"
                >
                  No products found in this filter yet.
                </div>
              )}
        </div>

        <div className="mt-8 text-center">
          <Link
            to="/shop"
            style={{ backgroundColor: primary }}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full px-8 py-3 text-xs font-bold text-white shadow-sm transition hover:opacity-90"
          >
            <span>Explore All Pure Products</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 5. Dual Family Saver Combo Banners */}
      {org.showCombos !== false && (
        <section className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
          <div className="grid gap-5 md:grid-cols-2">
            {banners.slice(0, 2).map((b, idx) => (
              <Link
                key={b.id || idx}
                to={b.linkUrl || '/campaigns'}
                className="group relative flex min-h-[260px] flex-col justify-end overflow-hidden rounded-3xl p-7 shadow-md sm:min-h-[300px]"
              >
                <img
                  src={b.imageUrl}
                  alt={b.title}
                  className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      idx === 0
                        ? 'linear-gradient(180deg, rgba(27,67,50,0.18) 0%, rgba(18,46,34,0.88) 100%)'
                        : 'linear-gradient(180deg, rgba(124,45,18,0.16) 0%, rgba(42,33,23,0.88) 100%)',
                  }}
                />
                <div className="relative z-10">
                  <span
                    style={{ backgroundColor: accent }}
                    className="inline-block rounded-full px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
                  >
                    {b.eyebrow}
                  </span>
                  <h3 className="mt-2 font-serif text-2xl font-bold text-white sm:text-3xl">
                    {b.title}
                  </h3>
                  <p className="mt-1 max-w-md text-xs text-white/85 sm:text-sm">
                    {b.subtitle}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                    {b.ctaText || 'Shop Now'} <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 6. Purity & Sourcing Story */}
      {org.showPurityStory !== false && (
        <section className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8 lg:py-14">
          <div
            style={{ backgroundColor: tint, borderColor: line }}
            className="grid items-center gap-8 overflow-hidden rounded-3xl border p-6 sm:p-10 lg:grid-cols-2 lg:gap-12"
          >
            <div className="overflow-hidden rounded-2xl">
              <img
                src={org.storyImageUrl || DEFAULT_ORGANIC_CONFIG.storyImageUrl}
                alt={org.storyTitle || 'Purity Promise'}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            <div>
              <span
                style={{ color: accent }}
                className="text-[11px] font-bold uppercase tracking-[0.2em]"
              >
                {org.storyEyebrow || DEFAULT_ORGANIC_CONFIG.storyEyebrow}
              </span>
              <h2
                style={{ color: primary }}
                className="mt-2 font-serif text-3xl font-bold leading-tight sm:text-4xl"
              >
                {org.storyTitle || DEFAULT_ORGANIC_CONFIG.storyTitle}
              </h2>
              <p style={{ color: muted }} className="mt-3 text-sm leading-relaxed sm:text-base">
                {org.storyBody || DEFAULT_ORGANIC_CONFIG.storyBody}
              </p>
              <Link
                to={org.storyUrl || '/shop'}
                style={{ backgroundColor: primary }}
                className="mt-6 inline-flex min-h-[46px] items-center gap-2 rounded-full px-7 py-3 text-xs font-bold text-white shadow-sm transition hover:opacity-90"
              >
                <span>{org.storyCta || 'Browse All Pure Products'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
