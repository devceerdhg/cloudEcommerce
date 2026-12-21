import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  Gift,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Sprout,
  Truck,
} from 'lucide-react';
import { productApi } from '../../api/product.api';
import { categoryApi } from '../../api/category.api';
import { ProductCard } from '../../components/shop/ProductCard';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_MINT_CONFIG } from '../../utils/siteThemeDefaults';

const TABS = [
  { id: 'newest', label: 'New In' },
  { id: 'featured', label: 'Featured' },
  { id: 'popular', label: 'Popular' },
  { id: 'value', label: 'Best Value' },
];

export function MintHomePage() {
  const mnt = useAdminMockStore((s) => s.siteThemeConfig?.mint) || DEFAULT_MINT_CONFIG;
  const [activeTab, setActiveTab] = useState('newest');

  const queryParams = useMemo(() => {
    if (activeTab === 'featured') return { isFeatured: 'true', limit: 8 };
    if (activeTab === 'popular') return { sort: 'rating', limit: 8 };
    if (activeTab === 'value') return { sort: 'price_asc', limit: 8 };
    return { sort: 'newest', limit: 8 };
  }, [activeTab]);

  const { data: productRes, isLoading: productsLoading } = useQuery({
    queryKey: ['mint-home-products', queryParams],
    queryFn: () => productApi.getProducts(queryParams),
    staleTime: 60 * 1000,
  });

  const { data: categoryRes } = useQuery({
    queryKey: ['mint-home-categories'],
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

  const canvas = mnt.canvasColor || '#F1F7F4';
  const tint = mnt.tintColor || '#DCEEE6';
  const primary = mnt.primaryColor || '#1C5B47';
  const accent = mnt.accentColor || '#2B9D77';
  const line = mnt.lineColor || '#CBE0D5';
  const ink = mnt.inkColor || '#132A22';
  const muted = mnt.mutedColor || '#4A685D';

  return (
    <div style={{ backgroundColor: canvas, color: ink }} className="overflow-x-clip">
      {/* 1. Modern Airy Mint Bento Hero */}
      <section className="mx-auto max-w-[1400px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-8">
        <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
          {/* Main Soft Mint Hero Card */}
          <div
            style={{ backgroundColor: tint, borderColor: line }}
            className="grid items-center overflow-hidden rounded-[28px] border lg:col-span-9 lg:grid-cols-12"
          >
            <div className="p-7 sm:p-11 lg:col-span-7">
              <span
                style={{ color: primary, borderColor: line }}
                className="inline-flex items-center gap-1.5 rounded-full border bg-white/90 px-3.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.2em]"
              >
                <Sprout className="h-3.5 w-3.5" style={{ color: accent }} />
                {mnt.heroEyebrow || DEFAULT_MINT_CONFIG.heroEyebrow}
              </span>

              <h1
                style={{ color: ink }}
                className="mt-4 font-serif text-3xl font-semibold leading-[1.1] tracking-tight sm:text-5xl"
              >
                {mnt.heroTitle || DEFAULT_MINT_CONFIG.heroTitle}
              </h1>

              <p style={{ color: muted }} className="mt-4 max-w-lg text-sm leading-relaxed sm:text-base">
                {mnt.heroSubtitle || DEFAULT_MINT_CONFIG.heroSubtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to={mnt.heroPrimaryUrl || '/shop'}
                  style={{ backgroundColor: primary }}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full px-7 py-3 text-xs font-bold text-white shadow-sm transition hover:opacity-90"
                >
                  <span>{mnt.heroPrimaryCta || 'Explore Collection'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to={mnt.heroSecondaryUrl || '/campaigns'}
                  style={{ borderColor: line, color: primary }}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full border bg-white px-6 py-3 text-xs font-bold transition hover:bg-black/5"
                >
                  <span>{mnt.heroSecondaryCta || 'View Highlights'}</span>
                </Link>
              </div>
            </div>

            <div className="relative min-h-[260px] self-stretch p-4 lg:col-span-5 lg:p-5">
              <img
                fetchPriority="high"
                decoding="async"
                src={mnt.heroImageUrl || DEFAULT_MINT_CONFIG.heroImageUrl}
                alt={mnt.heroTitle || 'Botanica Collection'}
                className="h-full w-full rounded-[22px] object-cover shadow-md"
              />
            </div>
          </div>

          {/* Right Stacked Bento Highlight Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-3 lg:grid-cols-1">
            <Link
              to={mnt.bentoTopUrl || '/shop?sort=newest'}
              style={{ borderColor: line }}
              className="group flex flex-col justify-between rounded-[24px] border bg-white p-6 shadow-[0_8px_24px_-14px_rgba(28,91,71,0.18)] transition hover:-translate-y-0.5"
            >
              <span
                style={{ backgroundColor: tint, color: primary }}
                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl"
              >
                <Sparkles className="h-5 w-5" style={{ color: accent }} />
              </span>
              <div className="mt-6">
                <h3 className="font-serif text-xl font-semibold" style={{ color: ink }}>
                  {mnt.bentoTopTitle || 'New Arrivals'}
                </h3>
                <p className="mt-1 text-xs" style={{ color: muted }}>
                  {mnt.bentoTopSub || 'Curated weekly drops'}
                </p>
                <span
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold transition group-hover:translate-x-0.5"
                  style={{ color: accent }}
                >
                  Browse <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>

            <Link
              to={mnt.bentoBottomUrl || '/campaigns'}
              style={{ backgroundColor: primary }}
              className="group flex flex-col justify-between rounded-[24px] p-6 text-white shadow-md transition hover:-translate-y-0.5"
            >
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15">
                <Gift className="h-5 w-5 text-emerald-200" />
              </span>
              <div className="mt-6">
                <h3 className="font-serif text-xl font-semibold">
                  {mnt.bentoBottomTitle || 'Best Value Sets'}
                </h3>
                <p className="mt-1 text-xs text-white/80">
                  {mnt.bentoBottomSub || 'Bundle & save up to 25%'}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-emerald-200 transition group-hover:translate-x-0.5">
                  View Offers <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Circular Mint-Ringed Categories */}
      {mnt.showCategories !== false && categories.length > 0 && (
        <section className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>
                Departments
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold sm:text-3xl" style={{ color: ink }}>
                Shop by Category
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1 text-xs font-bold transition hover:opacity-75"
              style={{ color: primary }}
            >
              Full Archive <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-5">
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                style={{ borderColor: line }}
                className="group flex flex-col items-center rounded-[22px] border bg-white p-4 text-center transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div
                  style={{ backgroundColor: tint, borderColor: line }}
                  className="h-24 w-24 overflow-hidden rounded-full border-2 p-1 transition group-hover:border-[#2B9D77] sm:h-28 sm:w-28"
                >
                  {cat.image ? (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="h-full w-full rounded-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full items-center justify-center rounded-full font-serif text-2xl font-bold"
                      style={{ color: primary }}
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

      {/* 3. Fresh Curated Collection Tabs */}
      <section className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>
              Curated Shelf
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold sm:text-3xl" style={{ color: ink }}>
              Fresh Favorites
            </h2>
          </div>

          <div
            style={{ borderColor: line }}
            className="flex flex-wrap items-center gap-1 rounded-full border bg-white p-1"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={
                    active
                      ? { backgroundColor: primary, color: '#ffffff' }
                      : { color: muted }
                  }
                  className="rounded-full px-4 py-1.5 text-xs font-semibold transition"
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          {productsLoading
            ? [...Array(8)].map((_, i) => (
                <div
                  key={i}
                  style={{ borderColor: line }}
                  className="animate-pulse rounded-[22px] border bg-white p-3"
                >
                  <div className="aspect-square rounded-2xl" style={{ backgroundColor: tint }} />
                  <div className="mt-3 h-3.5 w-3/4 rounded" style={{ backgroundColor: tint }} />
                  <div className="mt-2 h-3 w-1/3 rounded" style={{ backgroundColor: tint }} />
                </div>
              ))
            : products.map((product) => <ProductCard key={product._id} product={product} />)}
        </div>

        <div className="mt-10 text-center">
          <Link
            to="/shop"
            style={{ backgroundColor: primary }}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full px-8 py-3 text-xs font-bold text-white shadow-sm transition hover:opacity-90"
          >
            <span>Explore Full Archive</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 4. Botanical Spotlight Split */}
      {mnt.showSpotlight !== false && (
        <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-8">
          <div
            style={{ borderColor: line }}
            className="grid items-center gap-8 overflow-hidden rounded-[28px] border bg-white p-6 shadow-[0_14px_40px_-20px_rgba(28,91,71,0.18)] sm:p-10 lg:grid-cols-2"
          >
            <div className="overflow-hidden rounded-[22px]">
              <img
                src={mnt.spotlightImageUrl || DEFAULT_MINT_CONFIG.spotlightImageUrl}
                alt={mnt.spotlightTitle || 'Signature Pick'}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            <div>
              <span
                style={{ backgroundColor: tint, color: primary }}
                className="inline-block rounded-full px-3.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.2em]"
              >
                {mnt.spotlightEyebrow || DEFAULT_MINT_CONFIG.spotlightEyebrow}
              </span>
              <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight sm:text-4xl" style={{ color: ink }}>
                {mnt.spotlightTitle || DEFAULT_MINT_CONFIG.spotlightTitle}
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed sm:text-base" style={{ color: muted }}>
                {mnt.spotlightBody || DEFAULT_MINT_CONFIG.spotlightBody}
              </p>
              <Link
                to={mnt.spotlightUrl || '/shop'}
                style={{ backgroundColor: accent }}
                className="mt-6 inline-flex min-h-[46px] items-center gap-2 rounded-full px-7 py-3 text-xs font-bold text-white shadow-sm transition hover:opacity-90"
              >
                <span>{mnt.spotlightCta || 'Shop All Items'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 5. Soft Mint Benefits Row */}
      {mnt.showBenefits !== false && (
        <section className="mx-auto max-w-[1400px] px-4 pb-14 pt-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {[
              { icon: CheckCircle2, title: 'Verified Quality', desc: 'Checked before dispatch' },
              { icon: Truck, title: 'Swift Delivery', desc: 'All 64 districts' },
              { icon: ShieldCheck, title: 'Secure Checkout', desc: 'COD, bKash, Nagad & Cards' },
              { icon: HeartHandshake, title: 'Easy Exchange', desc: '7-day friendly support' },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <div
                  key={b.title}
                  style={{ backgroundColor: tint, borderColor: line }}
                  className="flex items-start gap-3 rounded-2xl border p-4"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-2xs" style={{ color: accent }}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold" style={{ color: ink }}>{b.title}</p>
                    <p className="text-xs" style={{ color: muted }}>{b.desc}</p>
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
