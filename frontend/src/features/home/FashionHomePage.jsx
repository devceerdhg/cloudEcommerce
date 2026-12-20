import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ChevronRight,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { productApi } from '../../api/product.api';
import { categoryApi } from '../../api/category.api';
import { ProductCard } from '../../components/shop/ProductCard';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_FASHION_CONFIG } from '../../utils/siteThemeDefaults';

const COLLECTION_TABS = [
  { id: 'all', label: 'All Arrivals' },
  { id: 'featured', label: 'Signature Edit' },
  { id: 'popular', label: 'Best Sellers' },
  { id: 'value', label: 'Accessible Luxury' },
];

function FashionProductSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[3/4] w-full rounded-none bg-black/5" />
      <div className="mt-3 h-3.5 w-3/4 rounded bg-black/5" />
      <div className="mt-2 h-3 w-1/3 rounded bg-black/5" />
    </div>
  );
}

export function FashionHomePage() {
  const fsh = useAdminMockStore((s) => s.siteThemeConfig?.fashion) || DEFAULT_FASHION_CONFIG;
  const [activeTab, setActiveTab] = useState('all');

  const queryParams = useMemo(() => {
    if (activeTab === 'featured') return { isFeatured: 'true', limit: 8 };
    if (activeTab === 'popular') return { sort: 'rating', limit: 8 };
    if (activeTab === 'value') return { sort: 'price_asc', limit: 8 };
    return { sort: 'newest', limit: 8 };
  }, [activeTab]);

  const { data: productRes, isLoading: productsLoading } = useQuery({
    queryKey: ['fashion-home-products', queryParams],
    queryFn: () => productApi.getProducts(queryParams),
    staleTime: 60 * 1000,
  });

  const { data: categoryRes } = useQuery({
    queryKey: ['fashion-home-categories'],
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
  ).slice(0, 6);

  const lookbook = Array.isArray(fsh.lookbookCards) && fsh.lookbookCards.length >= 2
    ? fsh.lookbookCards
    : DEFAULT_FASHION_CONFIG.lookbookCards;

  const accent = fsh.accentColor || '#9C7A54';
  const ink = fsh.inkColor || '#141414';
  const canvas = fsh.canvasColor || '#FAF8F5';
  const line = fsh.lineColor || '#E5E0D8';
  const tint = fsh.tintColor || '#F3EDE4';
  const muted = fsh.mutedColor || '#66635E';

  return (
    <div style={{ backgroundColor: canvas, color: ink }} className="overflow-x-clip">
      {/* 1. Asymmetric Editorial Split Hero */}
      <section className="mx-auto max-w-[1400px] px-4 pb-10 pt-5 sm:px-6 lg:px-10 lg:pb-16 lg:pt-8">
        <div className="grid items-stretch gap-5 lg:grid-cols-12 lg:gap-6">
          {/* Main Hero Visual */}
          <div className="relative min-h-[460px] overflow-hidden sm:min-h-[540px] lg:col-span-8 lg:min-h-[600px]">
            <img
              src={fsh.heroImageUrl || DEFAULT_FASHION_CONFIG.heroImageUrl}
              alt={fsh.heroTitle || 'Fashion Collection'}
              className="h-full w-full object-cover object-center transition duration-700 hover:scale-[1.02]"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(16,14,12,0.12) 0%, rgba(16,14,12,0.34) 48%, rgba(16,14,12,0.82) 100%)',
              }}
            />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 lg:p-12">
              {fsh.heroEyebrow && (
                <span
                  className="inline-flex items-center gap-2 border border-white/30 bg-white/10 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.26em] text-white backdrop-blur-sm"
                >
                  <Sparkles className="h-3 w-3" />
                  {fsh.heroEyebrow}
                </span>
              )}
              <h1 className="mt-4 max-w-2xl font-serif text-3xl font-medium leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                {fsh.heroTitle || DEFAULT_FASHION_CONFIG.heroTitle}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
                {fsh.heroSubtitle || DEFAULT_FASHION_CONFIG.heroSubtitle}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to={fsh.heroPrimaryUrl || '/shop'}
                  style={{ backgroundColor: accent }}
                  className="inline-flex min-h-[46px] items-center gap-2 px-7 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:opacity-90"
                >
                  <span>{fsh.heroPrimaryCta || 'Shop Collection'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to={fsh.heroSecondaryUrl || '/campaigns'}
                  className="inline-flex min-h-[46px] items-center gap-2 border border-white/45 bg-white/10 px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white backdrop-blur-xs transition hover:bg-white hover:text-[#141414]"
                >
                  <span>{fsh.heroSecondaryCta || 'Explore Lookbook'}</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Right Editorial Spotlight Column */}
          <div className="flex flex-col gap-5 lg:col-span-4">
            <div className="relative flex-1 overflow-hidden min-h-[300px]">
              <img
                src={fsh.heroSideImageUrl || DEFAULT_FASHION_CONFIG.heroSideImageUrl}
                alt="Seasonal Lookbook"
                className="h-full w-full object-cover object-center transition duration-700 hover:scale-[1.03]"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(20,20,20,0.05) 35%, rgba(20,20,20,0.75) 100%)',
                }}
              />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/80">
                  Featured Capsule
                </p>
                <p className="mt-1 font-serif text-2xl text-white">New Season Silhouettes</p>
                <Link
                  to="/shop?sort=newest"
                  className="mt-3 inline-flex items-center gap-1.5 border-b border-white/70 pb-0.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white transition hover:opacity-80"
                >
                  Discover Now <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div
              style={{ backgroundColor: tint, borderColor: line }}
              className="border p-6"
            >
              <p
                style={{ color: accent }}
                className="text-[10px] font-bold uppercase tracking-[0.24em]"
              >
                Atelier Promise
              </p>
              <p className="mt-2 font-serif text-xl leading-snug">
                Curated fabrics, clean drape &amp; effortless everyday confidence.
              </p>
              <div className="mt-4 flex items-center justify-between border-t pt-3 text-[11px]" style={{ borderColor: line, color: muted }}>
                <span>64 Districts Delivery</span>
                <span className="font-semibold" style={{ color: ink }}>COD Available</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Scrolling Editorial Marquee */}
      {fsh.showMarquee !== false && (
        <div
          style={{ backgroundColor: ink, borderColor: line }}
          className="overflow-hidden border-y py-3 text-white"
        >
          <div className="flex w-max animate-[marquee_28s_linear_infinite] items-center gap-10 whitespace-nowrap text-[10.5px] font-semibold uppercase tracking-[0.28em]">
            {[0, 1, 2].map((i) => (
              <span key={i} className="inline-block">
                {fsh.marqueeText || DEFAULT_FASHION_CONFIG.marqueeText}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 3. Curated Category Strip */}
      {fsh.showCategories !== false && categories.length > 0 && (
        <section className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b pb-4" style={{ borderColor: line }}>
            <div>
              <p
                style={{ color: accent }}
                className="text-[10px] font-bold uppercase tracking-[0.26em]"
              >
                Shop by Department
              </p>
              <h2 className="mt-1.5 font-serif text-2xl font-medium sm:text-4xl">
                Curated Categories
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] transition hover:opacity-70"
              style={{ color: ink }}
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6 lg:gap-4">
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                className="group block border bg-white p-2 transition hover:-translate-y-0.5 hover:shadow-md"
                style={{ borderColor: line }}
              >
                <div className="aspect-[4/5] w-full overflow-hidden bg-black/5">
                  {cat.image ? (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      style={{ backgroundColor: tint, color: accent }}
                      className="flex h-full w-full items-center justify-center font-serif text-3xl"
                    >
                      {(cat.name || 'C').charAt(0)}
                    </div>
                  )}
                </div>
                <p className="mt-2.5 truncate px-1 text-center text-xs font-semibold tracking-wide">
                  {cat.name}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 4. Filterable Seasonal Collection Grid */}
      <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b pb-4" style={{ borderColor: line }}>
          <div>
            <p
              style={{ color: accent }}
              className="text-[10px] font-bold uppercase tracking-[0.26em]"
            >
              The Edit
            </p>
            <h2 className="mt-1.5 font-serif text-2xl font-medium sm:text-4xl">
              Seasonal Collection
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {COLLECTION_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={
                    active
                      ? { backgroundColor: ink, color: '#ffffff', borderColor: ink }
                      : { borderColor: line, color: muted }
                  }
                  className="border bg-transparent px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] transition hover:opacity-80"
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {productsLoading
            ? [...Array(8)].map((_, i) => <FashionProductSkeleton key={i} />)
            : products.length > 0
            ? products.map((product) => <ProductCard key={product._id} product={product} />)
            : (
                <div
                  style={{ borderColor: line, color: muted }}
                  className="col-span-full border border-dashed py-16 text-center text-sm"
                >
                  No products matched this collection yet.
                </div>
              )}
        </div>

        <div className="mt-10 text-center">
          <Link
            to="/shop"
            style={{ borderColor: ink, color: ink }}
            className="inline-flex min-h-[46px] items-center gap-2 border px-8 py-3 text-xs font-semibold uppercase tracking-[0.18em] transition hover:bg-[#141414] hover:text-white"
          >
            <span>View Full Collection</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* 5. Dual Editorial Lookbook Banners */}
      {fsh.showLookbook !== false && (
        <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10 lg:py-16">
          <div className="grid gap-5 md:grid-cols-2">
            {lookbook.slice(0, 2).map((card, idx) => (
              <Link
                key={card.id || idx}
                to={card.linkUrl || '/shop'}
                className="group relative block min-h-[360px] overflow-hidden sm:min-h-[430px]"
              >
                <img
                  src={card.imageUrl}
                  alt={card.title}
                  className="h-full w-full object-cover object-center transition duration-700 group-hover:scale-105"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(16,14,12,0.08) 25%, rgba(16,14,12,0.78) 100%)',
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 p-7 sm:p-9">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-white/80">
                    {card.eyebrow}
                  </p>
                  <h3 className="mt-2 font-serif text-2xl text-white sm:text-3xl">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 max-w-md text-xs text-white/80 sm:text-sm">
                    {card.subtitle}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 border-b border-white/80 pb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white">
                    {card.ctaText || 'Explore'} <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 6. House Story / Philosophy Split */}
      {fsh.showStoryBanner !== false && (
        <section
          style={{ backgroundColor: tint, borderColor: line }}
          className="my-10 border-y"
        >
          <div className="mx-auto grid max-w-[1400px] items-center gap-8 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:px-10 lg:py-20">
            <div className="overflow-hidden">
              <img
                src={fsh.storyImageUrl || DEFAULT_FASHION_CONFIG.storyImageUrl}
                alt={fsh.storyTitle || 'Brand Story'}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            <div>
              <p
                style={{ color: accent }}
                className="text-[10px] font-bold uppercase tracking-[0.28em]"
              >
                {fsh.storyEyebrow || DEFAULT_FASHION_CONFIG.storyEyebrow}
              </p>
              <h2 className="mt-3 font-serif text-3xl font-medium leading-tight sm:text-4xl lg:text-5xl">
                {fsh.storyTitle || DEFAULT_FASHION_CONFIG.storyTitle}
              </h2>
              <p
                style={{ color: muted }}
                className="mt-4 max-w-lg text-sm leading-relaxed sm:text-base"
              >
                {fsh.storyBody || DEFAULT_FASHION_CONFIG.storyBody}
              </p>
              <Link
                to={fsh.storyUrl || '/shop'}
                style={{ backgroundColor: ink }}
                className="mt-7 inline-flex min-h-[46px] items-center gap-2 px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:opacity-90"
              >
                <span>{fsh.storyCta || 'Explore All Pieces'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 7. Trust & Craftsmanship Bar */}
      {fsh.showTrustBar !== false && (
        <section className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
          <div className="grid gap-6 sm:grid-cols-3">
            {[
              {
                icon: Truck,
                title: 'Express Nationwide Delivery',
                desc: 'Fast dispatch to Dhaka & all 64 districts with Cash on Delivery.',
              },
              {
                icon: RefreshCw,
                title: '7-Day Easy Exchange',
                desc: 'Hassle-free size or style exchange on unworn pieces.',
              },
              {
                icon: ShieldCheck,
                title: 'Curated Quality Check',
                desc: 'Every garment is inspected for finish and fabric before shipping.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  style={{ borderColor: line }}
                  className="flex items-start gap-4 border bg-white p-6"
                >
                  <span
                    style={{ backgroundColor: tint, color: accent }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center"
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold">{item.title}</h3>
                    <p style={{ color: muted }} className="mt-1 text-xs leading-relaxed">
                      {item.desc}
                    </p>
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
