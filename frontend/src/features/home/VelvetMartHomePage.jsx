import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Crown, Sparkles, ArrowRight, Gift, ShieldCheck, Truck } from 'lucide-react';
import { categoryApi } from '../../api/category.api';
import { productApi } from '../../api/product.api';
import { ProductCard } from '../../components/shop/ProductCard';
import { ProductSkeleton } from '../../components/shop/ProductSkeleton';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_VELVETMART_CONFIG } from '../../utils/siteThemeDefaults';

export function VelvetMartHomePage() {
  const cfg = useAdminMockStore((s) => s.siteThemeConfig?.velvetmart) || DEFAULT_VELVETMART_CONFIG;

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'home-vm'],
    queryFn: () => categoryApi.getCategories(),
  });

  const { data: memberData, isLoading: memLoading } = useQuery({
    queryKey: ['products', 'home-vm-mem'],
    queryFn: () => productApi.getProducts({ sort: 'popular', limit: 4 }),
  });

  const { data: allData, isLoading: allLoading } = useQuery({
    queryKey: ['products', 'home-vm-all'],
    queryFn: () => productApi.getProducts({ sort: 'newest', limit: 8 }),
  });

  const memberPicks = memberData?.products || [];
  const allProducts = allData?.products || [];

  return (
    <div className="space-y-10 pb-10">
      {/* Elevated Department Hero + Prime Club Card */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#312E81] via-[#3730A3] to-[#6366F1] text-white shadow-[0_24px_50px_-28px_rgba(55,48,163,0.55)] lg:col-span-8">
          <img
            src={cfg.heroImageUrl}
            alt={cfg.heroTitle}
            className="absolute inset-0 h-full w-full object-cover opacity-28 mix-blend-luminosity"
          />
          <div className="relative z-10 flex min-h-[300px] flex-col justify-center p-7 sm:min-h-[360px] sm:p-12">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#FCD34D] backdrop-blur-xs">
              <Crown className="h-3.5 w-3.5" /> {cfg.heroEyebrow}
            </span>
            <h1 className="mt-4 max-w-xl font-serif text-3xl font-bold leading-tight sm:text-5xl">
              {cfg.heroTitle}
            </h1>
            <p className="mt-3 max-w-lg text-xs leading-relaxed text-indigo-100 sm:text-sm">
              {cfg.heroSubtitle}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-[#D97706] px-7 py-3 text-xs font-extrabold uppercase tracking-wider text-white shadow-md transition hover:bg-[#B45309]"
              >
                Explore Mall <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/campaigns"
                className="inline-flex items-center gap-2 rounded-full bg-white/15 px-6 py-3 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-xs hover:bg-white/25"
              >
                Prime Offers
              </Link>
            </div>
          </div>
        </div>

        {/* Prime Membership Card */}
        <div className="flex flex-col justify-between rounded-[28px] border border-indigo-100 bg-white p-7 shadow-[0_18px_40px_-26px_rgba(55,48,163,0.22)] lg:col-span-4">
          <div>
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#3730A3]">
              <Crown className="h-5 w-5 text-[#D97706]" />
            </div>
            <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.18em] text-[#D97706]">
              Member Club
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-zinc-900">
              VelvetMart Prime Perks
            </h2>
            <ul className="mt-4 space-y-2.5 text-xs font-medium text-zinc-600">
              <li className="flex items-center gap-2"><Truck className="h-4 w-4 text-[#3730A3]" /> Free express delivery over ৳1,800</li>
              <li className="flex items-center gap-2"><Gift className="h-4 w-4 text-[#D97706]" /> Use code <strong className="text-zinc-900">PRIME10</strong> for member savings</li>
              <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Verified department store guarantee</li>
            </ul>
          </div>
          <Link
            to="/register"
            className="mt-6 flex h-11 w-full items-center justify-center rounded-full bg-[#3730A3] text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#312E81]"
          >
            Join Free Today
          </Link>
        </div>
      </section>

      {/* Rounded Department Bubbles */}
      {categories.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-bold text-zinc-900">Shop Departments</h2>
            <Link to="/shop" className="text-xs font-bold text-[#3730A3] hover:underline">
              Browse All →
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-8">
            {categories.slice(0, 8).map((cat) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                className="group flex flex-col items-center text-center"
              >
                <div className="h-18 w-18 overflow-hidden rounded-full border-2 border-indigo-100 bg-white p-1 shadow-xs transition group-hover:border-[#3730A3] sm:h-20 sm:w-20">
                  {cat.image && (
                    <img src={cat.image} alt={cat.name} className="h-full w-full rounded-full object-cover transition group-hover:scale-105" />
                  )}
                </div>
                <span className="mt-2 line-clamp-1 text-xs font-semibold text-zinc-700 group-hover:text-[#3730A3]">
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Member Exclusive Deals */}
      <section className="rounded-[28px] border border-[#FDE68A] bg-gradient-to-br from-[#EEF2FF] via-white to-[#FFFBEB] p-5 sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#D97706]">
              <Sparkles className="h-3.5 w-3.5" /> Prime Exclusive Picks
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-zinc-900">Member Favorites</h2>
          </div>
          <Link to="/campaigns" className="rounded-full bg-[#3730A3] px-5 py-2 text-xs font-bold text-white hover:bg-[#312E81]">
            View All Deals
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {memLoading
            ? [...Array(4)].map((_, i) => <ProductSkeleton key={i} />)
            : memberPicks.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>

      {/* Curated New Arrivals */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-bold text-zinc-900">New Across VelvetMart</h2>
          <Link to="/shop" className="text-xs font-bold text-[#3730A3] hover:underline">
            See All Products →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {allLoading
            ? [...Array(8)].map((_, i) => <ProductSkeleton key={i} />)
            : allProducts.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>
    </div>
  );
}
