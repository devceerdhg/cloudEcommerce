import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Cpu, Zap, ShieldCheck, Truck, ArrowRight, Layers, Sparkles } from 'lucide-react';
import { categoryApi } from '../../api/category.api';
import { productApi } from '../../api/product.api';
import { ProductCard } from '../../components/shop/ProductCard';
import { ProductSkeleton } from '../../components/shop/ProductSkeleton';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_TECHMALL_CONFIG } from '../../utils/siteThemeDefaults';

export function TechMallHomePage() {
  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.techmall) || DEFAULT_TECHMALL_CONFIG;

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'home-tm'],
    queryFn: () => categoryApi.getCategories(),
  });

  const { data: featuredData, isLoading: featLoading } = useQuery({
    queryKey: ['products', 'home-tm-feat'],
    queryFn: () => productApi.getProducts({ sort: 'popular', limit: 8 }),
  });

  const { data: newData, isLoading: newLoading } = useQuery({
    queryKey: ['products', 'home-tm-new'],
    queryFn: () => productApi.getProducts({ sort: 'newest', limit: 4 }),
  });

  const featured = featuredData?.products || [];
  const newest = newData?.products || [];

  return (
    <div className="space-y-8 pb-10">
      {/* Dark Bento Flagship Hero */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-[#0F172A] p-7 text-white sm:p-12 lg:col-span-8">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#2563EB]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-12 h-64 w-64 rounded-full bg-[#06B6D4]/20 blur-3xl" />
          <div className="relative z-10 grid items-center gap-6 md:grid-cols-12">
            <div className="md:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-400">
                <Cpu className="h-3 w-3" /> {cfg.heroEyebrow}
              </span>
              <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight sm:text-5xl">
                {cfg.heroTitle}
              </h1>
              <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-300 sm:text-sm">
                {cfg.heroSubtitle}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#1D4ED8]"
                >
                  Shop Catalog <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/campaigns"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-200 transition hover:border-cyan-400 hover:text-cyan-400"
                >
                  View Drops
                </Link>
              </div>
            </div>
            <div className="md:col-span-5">
              <div className="overflow-hidden rounded-xl border border-slate-700/80 bg-slate-900">
                <img
                  src={cfg.heroImageUrl}
                  alt={cfg.heroTitle}
                  className="h-52 w-full object-cover opacity-90 sm:h-64"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
          <Link
            to="/campaigns"
            className="flex flex-col justify-between rounded-xl border border-blue-500/30 bg-gradient-to-br from-[#1E3A8A] to-[#0F172A] p-6 text-white transition hover:border-cyan-400"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-400">
                FLASH DROP
              </span>
              <Zap className="h-4 w-4 text-cyan-400" />
            </div>
            <div className="mt-5">
              <p className="text-xl font-black">Weekend Flagship Offers</p>
              <p className="mt-1 text-xs text-slate-300">Up to 40% off verified stock</p>
            </div>
          </Link>

          <div className="flex flex-col justify-between rounded-xl border border-slate-300 bg-white p-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
              <Sparkles className="h-4 w-4" /> NexTech Guarantee
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-slate-100 p-3">
                <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
                <p className="mt-1 font-bold text-slate-900">100% Authentic</p>
              </div>
              <div className="rounded-lg bg-slate-100 p-3">
                <Truck className="h-4 w-4 text-[#06B6D4]" />
                <p className="mt-1 font-bold text-slate-900">Fast COD</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Department Grid */}
      {categories.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-black tracking-tight text-slate-900">
              <Layers className="h-5 w-5 text-[#2563EB]" /> Shop by Department
            </h2>
            <Link to="/shop" className="font-mono text-xs font-bold text-[#2563EB] hover:underline">
              VIEW ALL →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {categories.slice(0, 6).map((cat) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                className="group flex items-center gap-3 rounded-xl border border-slate-300 bg-white p-3 transition hover:border-[#2563EB] hover:shadow-md"
              >
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                  {cat.image && <img src={cat.image} alt={cat.name} className="h-full w-full object-cover" />}
                </div>
                <span className="line-clamp-2 text-xs font-bold text-slate-900 group-hover:text-[#2563EB]">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* New Arrivals Dark Spotlight Strip */}
      <section className="rounded-xl border border-slate-800 bg-[#0F172A] p-5 text-white sm:p-7">
        <div className="mb-5 flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400">
              JUST LAUNCHED
            </p>
            <h2 className="mt-1 text-xl font-black sm:text-2xl">Latest Arrivals</h2>
          </div>
          <Link to="/shop?sort=newest" className="rounded-lg border border-slate-700 px-3.5 py-2 font-mono text-xs font-bold text-slate-200 hover:border-cyan-400 hover:text-cyan-400">
            EXPLORE ALL
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          {newLoading
            ? [...Array(4)].map((_, i) => <ProductSkeleton key={i} />)
            : newest.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>

      {/* Top Rated Marketplace Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black tracking-tight text-slate-900">
            Top Picks &amp; Bestsellers
          </h2>
          <Link to="/shop?sort=popular" className="font-mono text-xs font-bold text-[#2563EB] hover:underline">
            SEE FULL CATALOG →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          {featLoading
            ? [...Array(8)].map((_, i) => <ProductSkeleton key={i} />)
            : featured.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>
    </div>
  );
}
