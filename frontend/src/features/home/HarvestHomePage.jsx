import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Gift,
  Leaf,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { productApi } from '../../api/product.api';
import { categoryApi } from '../../api/category.api';
import { ProductCard } from '../../components/shop/ProductCard';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_HARVEST_CONFIG } from '../../utils/siteThemeDefaults';

const TABS = [
  { id: 'all', label: 'All Fresh' },
  { id: 'featured', label: 'Featured' },
  { id: 'popular', label: 'Popular' },
  { id: 'value', label: 'Sweet Deals' },
];

const RING_GRADIENTS = [
  'linear-gradient(135deg, #059669, #0D9488)',
  'linear-gradient(135deg, #F59E0B, #F97316)',
  'linear-gradient(135deg, #F43F5E, #EC4899)',
  'linear-gradient(135deg, #10B981, #84CC16)',
  'linear-gradient(135deg, #8B5CF6, #EC4899)',
  'linear-gradient(135deg, #06B6D4, #059669)',
];

export function HarvestHomePage() {
  const hrv = useAdminMockStore((s) => s.siteThemeConfig?.harvest) || DEFAULT_HARVEST_CONFIG;
  const [activeTab, setActiveTab] = useState('all');

  const queryParams = useMemo(() => {
    if (activeTab === 'featured') return { isFeatured: 'true', limit: 8 };
    if (activeTab === 'popular') return { sort: 'rating', limit: 8 };
    if (activeTab === 'value') return { sort: 'price_asc', limit: 8 };
    return { sort: 'newest', limit: 8 };
  }, [activeTab]);

  const { data: productRes, isLoading: productsLoading } = useQuery({
    queryKey: ['harvest-home-products', queryParams],
    queryFn: () => productApi.getProducts(queryParams),
    staleTime: 60 * 1000,
  });

  const { data: categoryRes } = useQuery({
    queryKey: ['harvest-home-categories'],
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
  ).slice(0, 10);

  const primary = hrv.primaryColor || '#059669';
  const secondary = hrv.secondaryColor || '#0D9488';
  const accent = hrv.accentColor || '#F59E0B';
  const coral = hrv.coralColor || '#F43F5E';
  const canvas = hrv.canvasColor || '#FFFDF8';
  const ink = hrv.inkColor || '#1E1B2E';
  const muted = hrv.mutedColor || '#5B566E';
  const line = hrv.lineColor || '#E6E2DC';

  const heroGrad = `linear-gradient(125deg, ${primary} 0%, ${secondary} 38%, ${accent} 78%, ${coral} 100%)`;

  return (
    <div style={{ backgroundColor: canvas, color: ink }} className="overflow-x-clip">
      {/* 1. Vibrant Multi-Stop Gradient Organic Hero */}
      <section className="mx-auto max-w-[1400px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-8">
        <div
          style={{ background: heroGrad }}
          className="relative overflow-hidden rounded-[32px] p-7 text-white shadow-[0_24px_56px_-24px_rgba(244,63,94,0.4)] sm:p-11 lg:p-14"
        >
          {/* Floating Glow Orbs */}
          <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-white/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 right-16 h-72 w-72 rounded-full bg-yellow-300/30 blur-3xl" />

          <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/20 px-4 py-1 text-[11px] font-extrabold uppercase tracking-[0.18em] text-white backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5" />
                {hrv.heroEyebrow || DEFAULT_HARVEST_CONFIG.heroEyebrow}
              </span>

              <h1 className="mt-4 font-serif text-3xl font-bold leading-[1.08] drop-shadow-xs sm:text-5xl lg:text-[54px]">
                {hrv.heroTitle || DEFAULT_HARVEST_CONFIG.heroTitle}
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/95 sm:text-base">
                {hrv.heroSubtitle || DEFAULT_HARVEST_CONFIG.heroSubtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to={hrv.heroPrimaryUrl || '/shop'}
                  style={{ color: ink }}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-extrabold shadow-lg transition hover:scale-[1.02]"
                >
                  <span>{hrv.heroPrimaryCta || 'Shop Harvest'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to={hrv.heroSecondaryUrl || '/campaigns'}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 border-white/70 bg-white/15 px-6 py-3 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/25"
                >
                  <span>{hrv.heroSecondaryCta || 'Combo Bundles'}</span>
                </Link>
              </div>
            </div>

            <div className="relative lg:col-span-5">
              <div className="mx-auto max-w-md overflow-hidden rounded-[28px] border-4 border-white/50 shadow-2xl">
                <img
                  src={hrv.heroImageUrl || DEFAULT_HARVEST_CONFIG.heroImageUrl}
                  alt={hrv.heroTitle || 'Colorful Organic Harvest'}
                  className="aspect-[4/3] w-full object-cover transition duration-700 hover:scale-105"
                />
              </div>
              <div className="absolute -bottom-3 left-2 inline-flex items-center gap-2 rounded-2xl border border-white/60 bg-white/90 px-4 py-2 text-xs font-extrabold shadow-xl backdrop-blur-md" style={{ color: ink }}>
                <Leaf className="h-4 w-4" style={{ color: primary }} />
                <span>100% Pure · Fresh Daily</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Gradient-Ringed Categories */}
      {hrv.showCategories !== false && categories.length > 0 && (
        <section className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <span
                style={{
                  backgroundImage: `linear-gradient(90deg, ${primary}, ${accent}, ${coral})`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
                className="text-[11px] font-extrabold uppercase tracking-[0.2em]"
              >
                Explore Colorfully
              </span>
              <h2 className="mt-1 font-serif text-2xl font-bold sm:text-3xl" style={{ color: ink }}>
                Shop by Category
              </h2>
            </div>
            <Link
              to="/shop"
              style={{ color: primary }}
              className="inline-flex items-center gap-1 text-xs font-extrabold hover:underline"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((cat, idx) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                className="group rounded-[26px] p-[2.5px] shadow-[0_10px_28px_-18px_rgba(30,27,46,0.28)] transition hover:-translate-y-1 hover:shadow-lg"
                style={{ background: RING_GRADIENTS[idx % RING_GRADIENTS.length] }}
              >
                <div className="flex h-full flex-col items-center rounded-[23px] bg-white p-3 text-center">
                  <div className="aspect-square w-full overflow-hidden rounded-2xl bg-slate-50">
                    {cat.image ? (
                      <img
                        src={cat.image}
                        alt={cat.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-serif text-3xl font-bold" style={{ color: primary }}>
                        {(cat.name || 'C').charAt(0)}
                      </div>
                    )}
                  </div>
                  <p className="mt-2.5 line-clamp-1 text-xs font-bold sm:text-sm" style={{ color: ink }}>
                    {cat.name}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 3. Colorful Tabbed Product Shelf */}
      <section className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span
              style={{
                backgroundImage: `linear-gradient(90deg, ${secondary}, ${coral})`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
              className="text-[11px] font-extrabold uppercase tracking-[0.2em]"
            >
              Curated Shelf
            </span>
            <h2 className="mt-1 font-serif text-2xl font-bold sm:text-3xl" style={{ color: ink }}>
              Fresh &amp; Vibrant Picks
            </h2>
          </div>

          <div
            style={{ borderColor: line }}
            className="flex flex-wrap items-center gap-1 rounded-full border bg-white p-1 shadow-2xs"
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
                      ? { background: `linear-gradient(90deg, ${primary}, ${secondary}, ${accent})`, color: '#ffffff' }
                      : { color: muted }
                  }
                  className="rounded-full px-4 py-1.5 text-xs font-bold transition"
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
                <div key={i} className="animate-pulse rounded-3xl border border-slate-200 bg-white p-3">
                  <div className="aspect-square rounded-2xl bg-gradient-to-br from-emerald-50 to-amber-50" />
                  <div className="mt-3 h-3.5 w-3/4 rounded bg-slate-100" />
                  <div className="mt-2 h-3 w-1/3 rounded bg-slate-100" />
                </div>
              ))
            : products.map((product) => <ProductCard key={product._id} product={product} />)}
        </div>

        <div className="mt-10 text-center">
          <Link
            to="/shop"
            style={{ background: heroGrad }}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full px-8 py-3 text-xs font-extrabold text-white shadow-lg transition hover:opacity-92"
          >
            <span>Explore Entire Harvest</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 4. Triple Vibrant Gradient Promo Cards */}
      {hrv.showPromoTrio !== false && (
        <section className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                icon: Flame,
                badge: 'TOP DEALS',
                title: 'Family Saver Combos',
                sub: 'Save up to 25% on curated pure bundles.',
                to: '/campaigns',
                grad: `linear-gradient(135deg, ${accent} 0%, #F97316 55%, ${coral} 100%)`,
              },
              {
                icon: Leaf,
                badge: 'PURE SOURCE',
                title: 'Farm-Direct Pantry',
                sub: 'Zero preservatives, hygienically sealed.',
                to: '/shop',
                grad: `linear-gradient(135deg, ${primary} 0%, ${secondary} 100%)`,
              },
              {
                icon: Gift,
                badge: 'FRESH DROPS',
                title: 'Seasonal New Arrivals',
                sub: 'Just restocked & ready for doorstep delivery.',
                to: '/shop?sort=newest',
                grad: `linear-gradient(135deg, ${coral} 0%, #9333EA 100%)`,
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.title}
                  to={card.to}
                  style={{ background: card.grad }}
                  className="group flex min-h-[210px] flex-col justify-between rounded-[28px] p-7 text-white shadow-lg transition hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-white/25 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.16em] backdrop-blur-xs">
                      {card.badge}
                    </span>
                    <Icon className="h-5 w-5 text-white/90" />
                  </div>
                  <div>
                    <h3 className="font-serif text-2xl font-bold leading-tight">{card.title}</h3>
                    <p className="mt-1.5 text-xs text-white/90">{card.sub}</p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold">
                      Shop Now <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. Soft Purity & Delivery Bar */}
      {hrv.showBenefits !== false && (
        <section className="mx-auto max-w-[1400px] px-4 pb-14 pt-6 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {[
              { icon: CheckCircle2, title: '100% Pure Source', desc: 'Authentic & natural', g: `linear-gradient(135deg, ${primary}, ${secondary})` },
              { icon: Truck, title: 'Fast Delivery', desc: 'All 64 districts', g: `linear-gradient(135deg, ${secondary}, #06B6D4)` },
              { icon: PackageCheck, title: 'Sealed Fresh', desc: 'Food-grade packaging', g: `linear-gradient(135deg, ${accent}, #F97316)` },
              { icon: ShieldCheck, title: 'Cash on Delivery', desc: 'COD, bKash & Nagad', g: `linear-gradient(135deg, ${coral}, #EC4899)` },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <div
                  key={b.title}
                  style={{ borderColor: line }}
                  className="flex items-center gap-3 rounded-2xl border bg-white p-4 shadow-2xs"
                >
                  <span
                    style={{ background: b.g }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold" style={{ color: ink }}>{b.title}</p>
                    <p className="truncate text-xs" style={{ color: muted }}>{b.desc}</p>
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
