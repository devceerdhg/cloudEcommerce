import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Flame, Zap, ChevronRight, Tag, Truck, ShieldCheck, Gift, Clock } from 'lucide-react';
import { categoryApi } from '../../api/category.api';
import { productApi } from '../../api/product.api';
import { ProductCard } from '../../components/shop/ProductCard';
import { ProductSkeleton } from '../../components/shop/ProductSkeleton';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_MEGABAZAAR_CONFIG } from '../../utils/siteThemeDefaults';

export function MegaBazaarHomePage() {
  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.megabazaar) || DEFAULT_MEGABAZAAR_CONFIG;

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'home-mb'],
    queryFn: () => categoryApi.getCategories(),
  });

  const { data: flashData, isLoading: flashLoading } = useQuery({
    queryKey: ['products', 'home-mb-flash'],
    queryFn: () => productApi.getProducts({ sort: 'popular', limit: 5 }),
  });

  const { data: latestData, isLoading: latestLoading } = useQuery({
    queryKey: ['products', 'home-mb-latest'],
    queryFn: () => productApi.getProducts({ sort: 'newest', limit: 10 }),
  });

  const flashProducts = flashData?.products || [];
  const latestProducts = latestData?.products || [];

  return (
    <div className="space-y-6 pb-8">
      {/* Category Sidebar + Hero Banner + Voucher Stack */}
      <section className="grid gap-3 lg:grid-cols-12">
        <aside className="hidden rounded-lg border border-slate-200 bg-white p-2 lg:col-span-2 lg:block">
          <p className="px-2.5 py-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400">
            Categories
          </p>
          <ul className="space-y-0.5 text-xs font-semibold text-slate-700">
            {categories.slice(0, 10).map((cat) => (
              <li key={cat._id}>
                <Link
                  to={`/category/${cat.slug}`}
                  className="flex items-center justify-between rounded px-2.5 py-2 transition hover:bg-[#FFF1EE] hover:text-[#EE4D2D]"
                >
                  <span className="truncate">{cat.name}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-40" />
                </Link>
              </li>
            ))}
          </ul>
        </aside>

        <div className="relative min-h-[260px] overflow-hidden rounded-lg bg-[#1F2937] text-white sm:min-h-[360px] lg:col-span-7">
          <img
            src={cfg.heroImageUrl}
            alt={cfg.heroTitle}
            className="absolute inset-0 h-full w-full object-cover opacity-65"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#111827]/95 via-[#EE4D2D]/45 to-transparent" />
          <div className="relative z-10 flex min-h-[260px] flex-col justify-center p-5 sm:min-h-[360px] sm:p-10">
            <span className="inline-flex w-fit items-center gap-1 rounded bg-[#FDE047] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-900">
              <Zap className="h-3 w-3" /> Super Flash Drop
            </span>
            <h1 className="mt-3 max-w-md text-2xl font-black leading-tight sm:text-4xl">
              {cfg.heroTitle}
            </h1>
            <p className="mt-2 max-w-md text-xs text-white/90 sm:text-sm">
              {cfg.heroSubtitle}
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                to="/shop"
                className="rounded-md bg-[#EE4D2D] px-6 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow hover:bg-[#C83B1F]"
              >
                Shop Flash Deals
              </Link>
              <Link
                to="/campaigns"
                className="rounded-md bg-white/95 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-slate-900 hover:bg-white"
              >
                Claim Vouchers
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:col-span-3 lg:grid-cols-1">
          <Link
            to="/campaigns"
            className="flex flex-col justify-between rounded-lg bg-gradient-to-br from-[#EE4D2D] to-[#F97316] p-5 text-white shadow-xs transition hover:brightness-105"
          >
            <span className="inline-flex w-fit items-center gap-1 rounded bg-white/20 px-2 py-0.5 text-[10px] font-black uppercase">
              <Gift className="h-3 w-3" /> Daily Voucher
            </span>
            <div className="mt-6">
              <p className="text-lg font-black leading-tight">Save Extra 15% Today</p>
              <p className="mt-1 text-[11px] text-white/85">Apply code MEGA10 at checkout</p>
            </div>
          </Link>
          <Link
            to="/shop?sort=newest"
            className="flex flex-col justify-between rounded-lg bg-gradient-to-br from-[#1E293B] to-[#334155] p-5 text-white shadow-xs transition hover:brightness-110"
          >
            <span className="inline-flex w-fit items-center gap-1 rounded bg-[#F59E0B] px-2 py-0.5 text-[10px] font-black uppercase text-slate-900">
              <Truck className="h-3 w-3" /> Fast Dispatch
            </span>
            <div className="mt-6">
              <p className="text-lg font-black leading-tight">New Trending Drops</p>
              <p className="mt-1 text-[11px] text-slate-300">Updated daily across categories</p>
            </div>
          </Link>
        </div>
      </section>

      {/* Quick Utility Strip */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { icon: Flame, label: 'Flash Deals', color: 'bg-[#FFF1EE] text-[#EE4D2D]', to: '/campaigns' },
          { icon: Tag, label: 'Vouchers', color: 'bg-[#FEF3C7] text-[#B45309]', to: '/campaigns' },
          { icon: Truck, label: 'Free Delivery', color: 'bg-emerald-50 text-emerald-700', to: '/shop' },
          { icon: ShieldCheck, label: 'Mall Guarantee', color: 'bg-blue-50 text-blue-700', to: '/shop' },
        ].map(({ icon: Icon, label, color, to }) => (
          <Link
            key={label}
            to={to}
            className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-3.5 transition hover:border-[#EE4D2D]"
          >
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${color}`}>
              <Icon className="h-4.5 w-4.5" />
            </span>
            <span className="text-xs font-extrabold text-slate-800">{label}</span>
          </Link>
        ))}
      </section>

      {/* Flash Sale Section */}
      <section className="rounded-lg border border-[#EE4D2D]/30 bg-white p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 rounded bg-[#EE4D2D] px-2.5 py-1 text-xs font-black uppercase text-white">
              <Zap className="h-3.5 w-3.5 fill-yellow-300 text-yellow-300" /> Flash Sale
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600">
              <Clock className="h-3.5 w-3.5 text-[#EE4D2D]" /> Ending Soon · Hot Stock
            </span>
          </div>
          <Link to="/shop?sort=popular" className="text-xs font-extrabold text-[#EE4D2D] hover:underline">
            SHOP ALL →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {flashLoading
            ? [...Array(5)].map((_, i) => <ProductSkeleton key={i} />)
            : flashProducts.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>

      {/* Category Tiles */}
      {categories.length > 0 && (
        <section className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="mb-4 text-sm font-black uppercase tracking-wider text-slate-800">
            Browse By Category
          </h2>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-8">
            {categories.slice(0, 8).map((cat) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                className="group flex flex-col items-center rounded-md border border-slate-100 p-2 text-center transition hover:border-[#EE4D2D] hover:bg-[#FFF1EE]/50"
              >
                <div className="h-14 w-14 overflow-hidden rounded-full bg-slate-100">
                  {cat.image && (
                    <img src={cat.image} alt={cat.name} className="h-full w-full object-cover transition group-hover:scale-105" />
                  )}
                </div>
                <span className="mt-2 line-clamp-1 text-[11px] font-bold text-slate-700 group-hover:text-[#EE4D2D]">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Just For You Dense 5-Col Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black uppercase tracking-tight text-slate-900">
            Just For You
          </h2>
          <Link to="/shop" className="text-xs font-extrabold text-[#EE4D2D] hover:underline">
            View All →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {latestLoading
            ? [...Array(10)].map((_, i) => <ProductSkeleton key={i} />)
            : latestProducts.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>
    </div>
  );
}
