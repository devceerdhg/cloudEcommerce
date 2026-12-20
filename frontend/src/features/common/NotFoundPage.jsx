import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, ArrowRight, Home, Terminal } from 'lucide-react';
import { productApi } from '../../api/product.api';
import { categoryApi } from '../../api/category.api';
import { ProductCard } from '../../components/shop/ProductCard';
import { useActiveThemeParts } from '../../hooks/useActiveThemeParts';
import { useAdminMockStore } from '../../store/adminMockStore';

export function NotFoundPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const activeSiteTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const { getSlotVariant } = useActiveThemeParts();
  const variant =
    getSlotVariant('NOT_FOUND_404', '/404') ||
    (activeSiteTheme === 'circuitpro'
      ? 'electro-yellow'
      : activeSiteTheme === 'techmall'
      ? 'dark-glitch'
      : activeSiteTheme === 'megabazaar'
      ? 'search-rescue'
      : activeSiteTheme === 'velvetmart'
      ? 'bestsellers'
      : activeSiteTheme === 'harvest'
      ? 'playful-gradient'
      : 'minimal-serif');

  const { data: catData = [] } = useQuery({
    queryKey: ['categories', '404-cats'],
    queryFn: () => categoryApi.getCategories(),
    enabled: variant === 'search-rescue' || variant === 'electro-yellow',
  });

  const { data: prodData } = useQuery({
    queryKey: ['products', '404-best'],
    queryFn: () => productApi.getProducts({ sort: 'popular', limit: 4 }),
    enabled: variant === 'bestsellers',
  });

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/shop?q=${encodeURIComponent(q.trim())}` : '/shop');
  };

  if (variant === 'electro-yellow') {
    return (
      <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-[#EAEAEA] border-t-4 border-t-[#FED700] bg-white px-6 py-14 text-center shadow-[0_14px_38px_-24px_rgba(51,62,72,0.2)]">
        <span className="inline-block rounded-full bg-[#FED700] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#333E48]">
          Error 404
        </span>
        <h1 className="text-6xl font-black tracking-tight text-[#333E48] sm:text-7xl">404</h1>
        <p className="text-xl font-bold text-[#333E48]">Oops! That page can&apos;t be found.</p>
        <p className="mx-auto max-w-md text-sm text-[#76808A]">
          It looks like nothing was found at this location. Try searching for a product or browse our departments below.
        </p>
        <form onSubmit={handleSearch} className="mx-auto flex max-w-md overflow-hidden rounded-full border-2 border-[#FED700] bg-white">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search for Products..."
            className="h-11 flex-1 px-5 text-sm text-[#333E48] outline-none"
          />
          <button type="submit" className="inline-flex h-11 items-center gap-1.5 bg-[#FED700] px-6 text-xs font-extrabold text-[#333E48] hover:bg-[#E5C200]">
            <Search className="h-4 w-4" /> Search
          </button>
        </form>
        {catData.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {catData.slice(0, 6).map((c) => (
              <Link key={c._id} to={`/category/${c.slug}`} className="rounded-full border border-[#EAEAEA] bg-[#F8F8F8] px-3.5 py-1.5 text-xs font-bold text-[#333E48] transition hover:border-[#FED700] hover:bg-[#FED700]">
                {c.name}
              </Link>
            ))}
          </div>
        )}
        <div className="pt-2">
          <Link to="/" className="inline-flex items-center gap-2 rounded-full bg-[#333E48] px-7 py-3 text-xs font-extrabold text-white transition hover:bg-[#1E262D]">
            <Home className="h-4 w-4 text-[#FED700]" /> Back to Store Home
          </Link>
        </div>
      </div>
    );
  }

  if (variant === 'dark-glitch') {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-[#0F172A] px-6 py-16 text-center text-white shadow-2xl">
        <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded border border-cyan-500/40 bg-cyan-500/10 px-3 py-1 font-mono text-xs font-bold text-cyan-400">
          <Terminal className="h-3.5 w-3.5" /> STATUS :: 404_NOT_FOUND
        </div>
        <h1 className="font-mono text-7xl font-black tracking-tight text-cyan-400 sm:text-8xl">404</h1>
        <p className="mt-3 text-lg font-bold">Signal Lost in Cyberspace</p>
        <p className="mx-auto mt-1 max-w-md font-mono text-xs text-slate-400">
          Requested route does not exist on this server. Return to base catalog.
        </p>
        <Link to="/" className="mt-7 inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-7 py-3 font-mono text-xs font-bold text-white hover:bg-[#1D4ED8]">
          <Home className="h-4 w-4" /> RETURN_HOME
        </Link>
      </div>
    );
  }

  if (variant === 'search-rescue') {
    return (
      <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-orange-200 bg-[#FFF1EE] px-6 py-12 text-center">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-[#EE4D2D]">Oops · 404</p>
        <h1 className="text-3xl font-black text-slate-900 sm:text-4xl">We couldn&apos;t find that deal.</h1>
        <form onSubmit={handleSearch} className="mx-auto flex max-w-md gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search products, flash deals..."
            className="h-11 flex-1 rounded-md border border-slate-300 bg-white px-4 text-sm outline-none focus:border-[#EE4D2D]"
          />
          <button type="submit" className="inline-flex h-11 items-center gap-1.5 rounded-md bg-[#EE4D2D] px-5 text-xs font-black text-white">
            <Search className="h-4 w-4" /> Search
          </button>
        </form>
        {catData.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {catData.slice(0, 6).map((c) => (
              <Link key={c._id} to={`/category/${c.slug}`} className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#EE4D2D] hover:text-[#EE4D2D]">
                {c.name}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (variant === 'bestsellers') {
    const items = prodData?.products || [];
    return (
      <div className="space-y-8">
        <div className="rounded-[28px] border border-indigo-100 bg-gradient-to-r from-[#EEF2FF] to-[#FFFBEB] px-6 py-10 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D97706]">404 · Page Not Found</p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-zinc-900 sm:text-4xl">
            While you&apos;re here, explore bestsellers
          </h1>
          <Link to="/shop" className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#3730A3] px-6 py-2.5 text-xs font-bold text-white">
            Browse Full Mall <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {items.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {items.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        )}
      </div>
    );
  }

  if (variant === 'playful-gradient') {
    return (
      <div className="mx-auto max-w-xl rounded-[32px] bg-gradient-to-br from-[#059669] via-[#F59E0B] to-[#F43F5E] p-[3px] shadow-xl">
        <div className="rounded-[29px] bg-[#FFFDF8] px-6 py-14 text-center">
          <p className="bg-gradient-to-r from-[#059669] via-[#F59E0B] to-[#F43F5E] bg-clip-text font-serif text-7xl font-black text-transparent">
            404
          </p>
          <h1 className="mt-2 font-serif text-2xl font-bold text-[#1E1B2E]">
            Oops! Nothing grew at this link.
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-[#5B566E]">
            Head back to discover fresh organic picks delivered nationwide.
          </p>
          <Link to="/shop" className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#059669] to-[#F59E0B] px-7 py-3 text-xs font-extrabold uppercase tracking-wider text-white">
            Explore Fresh Picks <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  // 'minimal-serif' default
  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white px-6 py-16 text-center">
      <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-rose-brand">Error 404</p>
      <h1 className="mt-2 font-serif text-7xl font-semibold text-ink">404</h1>
      <p className="mt-3 font-serif text-xl text-ink">This page drifted out of sight.</p>
      <p className="mt-2 text-sm text-ink-muted">
        The link you followed may be outdated or removed.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to="/" className="rounded-full bg-ink px-7 py-3 text-xs font-semibold uppercase tracking-wider text-canvas hover:bg-rose-brand">
          Back to Home
        </Link>
        <Link to="/shop" className="rounded-full border border-line bg-canvas px-7 py-3 text-xs font-semibold uppercase tracking-wider text-ink hover:border-ink">
          Shop Catalog
        </Link>
      </div>
    </div>
  );
}
