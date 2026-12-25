import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { SlidersHorizontal, X, Search, LayoutGrid, List, ArrowUpNarrowWide, ArrowDownWideNarrow } from 'lucide-react';
import { categoryApi } from '../../api/category.api';
import { attributeApi } from '../../api/attribute.api';
import { productApi } from '../../api/product.api';
import { ProductCard } from '../../components/shop/ProductCard';
import {
  ElectroListRow,
  FolioLedgerRow,
  KasaEditorialCard,
  MegaBazaarListRow,
  TechMallSpecRow,
  VelvetMartSpotlightCard,
} from '../../components/shop/ArchiveProductViews';
import { ProductSkeleton } from '../../components/shop/ProductSkeleton';
import { FilterSidebar } from '../../components/shop/FilterSidebar';
import { CitrusCategoryChips } from '../../components/shop/CitrusCategoryChips';
import { CustomSelect } from '../../components/common/FormControls';
import { SHOP_HEADER_IMAGE } from '../../utils/defaultImages';
import { trackEvent } from '../../utils/tracker';
import { useAdminMockStore } from '../../store/adminMockStore';
import {
  DEFAULT_CITRUS_CONFIG,
  DEFAULT_FASHION_CONFIG,
  DEFAULT_HARVEST_CONFIG,
  DEFAULT_MARKETPLACE_CONFIG,
  DEFAULT_MINT_CONFIG,
  DEFAULT_ORGANIC_CONFIG,
  DEFAULT_ROSE_CONFIG,
} from '../../utils/siteThemeDefaults';

export function ShopPage() {
  const { slug: routeCategorySlug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [mbView, setMbView] = useState('grid'); // 'grid' | 'list'
  const [tmView, setTmView] = useState('spec'); // 'spec' | 'grid'
  const [cpView, setCpView] = useState('grid'); // 'grid' | 'list'
  const [kasaView, setKasaView] = useState('gallery'); // 'gallery' | 'pair'
  const [kasaFilterOpen, setKasaFilterOpen] = useState(false);
  const [folioView, setFolioView] = useState('ledger'); // 'ledger' | 'grid'
  const loadMoreRef = useRef(null);

  const effectiveTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const storeName = useAdminMockStore((s) => s.generalSettings?.storeName?.trim() || '');
  const mp = useAdminMockStore((s) => s.siteThemeConfig?.marketplace) || DEFAULT_MARKETPLACE_CONFIG;
  const fsh = useAdminMockStore((s) => s.siteThemeConfig?.fashion) || DEFAULT_FASHION_CONFIG;
  const org = useAdminMockStore((s) => s.siteThemeConfig?.organic) || DEFAULT_ORGANIC_CONFIG;
  const mnt = useAdminMockStore((s) => s.siteThemeConfig?.mint) || DEFAULT_MINT_CONFIG;
  const ctr = useAdminMockStore((s) => s.siteThemeConfig?.citrus) || DEFAULT_CITRUS_CONFIG;
  const hrv = useAdminMockStore((s) => s.siteThemeConfig?.harvest) || DEFAULT_HARVEST_CONFIG;
  const def = useAdminMockStore((s) => s.siteThemeConfig?.default) || DEFAULT_ROSE_CONFIG;
  const isRose = effectiveTheme === 'default';
  const isMarketplace = effectiveTheme === 'marketplace';
  const isMint = effectiveTheme === 'mint';
  const isCitrus = effectiveTheme === 'citrus';
  const isHarvest = effectiveTheme === 'harvest';
  const isFashion = effectiveTheme === 'fashion';
  const isOrganic = effectiveTheme === 'organic';
  const isMegaBazaar = effectiveTheme === 'megabazaar';
  const isTechMall = effectiveTheme === 'techmall';
  const isCircuitPro = effectiveTheme === 'circuitpro';
  const isKasa = effectiveTheme === 'kasa';
  const isFolio = effectiveTheme === 'folio';
  const isVelvetMart = effectiveTheme === 'velvetmart';

  const catalogEyebrow = storeName || 'Our Store';

  const { data: filterableAttrs = [] } = useQuery({
    queryKey: ['attributes', 'filterable'],
    queryFn: () => attributeApi.getPublicAttributes({ filterable: 'true' }),
    staleTime: 60000,
  });

  const attrFilterParams = {};
  filterableAttrs.forEach((attr) => {
    const val = searchParams.get(attr.slug);
    if (val) attrFilterParams[attr.slug] = val;
  });

  const filters = {
    q: searchParams.get('q') || '',
    category: routeCategorySlug || searchParams.get('category') || '',
    brand: searchParams.get('brand') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    inStock:
      searchParams.get('inStock') ||
      (isCitrus && ctr.archiveDefaultInStockOnly
        ? 'true'
        : isRose && def.archiveOutOfStock === 'hide'
        ? 'true'
        : isRose && def.archiveOutOfStock === 'show'
        ? 'false'
        : ''),
    sort: searchParams.get('sort') || (isCitrus ? ctr.archiveDefaultSort || 'newest' : isRose ? def.archiveDefaultSort || 'newest' : 'newest'),
    order: searchParams.get('order') || (isCitrus ? ctr.archiveDefaultOrder || 'desc' : isRose ? def.archiveDefaultSortDir || 'desc' : undefined),
    limit: isCitrus ? Math.max(4, Math.min(48, Number(ctr.archiveProductsPerPage) || 12)) : 12,
    ...attrFilterParams,
  };

  const updateFilters = (patch) => {
    const next = { ...filters, ...patch };
    const categoryChanged = Object.prototype.hasOwnProperty.call(patch, 'category');
    const nextCategory = categoryChanged ? String(patch.category || '') : filters.category;

    const params = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (k === 'limit' || k === 'page' || k === 'category') return;
      if (v !== '' && v !== null && v !== undefined) {
        params.set(k, String(v));
      }
    });

    if (categoryChanged) {
      const qs = params.toString();
      const targetPath = nextCategory ? `/category/${encodeURIComponent(nextCategory)}` : '/shop';
      navigate(qs ? `${targetPath}?${qs}` : targetPath);
      return;
    }

    if (!routeCategorySlug && nextCategory) {
      params.set('category', nextCategory);
    }
    setSearchParams(params);
  };

  const resetFilters = () => {
    if (routeCategorySlug) {
      navigate('/shop');
    } else {
      setSearchParams({});
    }
  };

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'all'],
    queryFn: () => categoryApi.getCategories(),
  });

  const {
    data,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['products', 'infinite', filters],
    initialPageParam: 1,
    placeholderData: keepPreviousData,
    queryFn: ({ pageParam }) => productApi.getProducts({ ...filters, page: pageParam }),
    getNextPageParam: (lastPage) => {
      const p = lastPage?.pagination;
      return p && p.page < p.totalPages ? p.page + 1 : undefined;
    },
  });

  useEffect(() => {
    const qTrim = filters.q.trim();
    if (!qTrim) return;
    trackEvent('Search', { searchString: qTrim });
  }, [filters.q]);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: '250px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileFiltersOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileFiltersOpen]);

  const rawProducts = data?.pages.flatMap((page) => page?.products || []) || [];
  const products = rawProducts.filter(
    (item, idx, arr) => arr.findIndex((p) => p._id === item._id) === idx
  );
  const firstPage = data?.pages?.[0];
  const pagination = firstPage?.pagination || { page: 1, totalPages: 1, total: products.length };
  const brands = firstPage?.filtersMeta?.brands || [];
  const activeCategory = categories.find((c) => c.slug === filters.category);

  const shopGridClass = isMarketplace || isMegaBazaar || isCircuitPro
    ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4'
    : isTechMall
    ? 'grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-4'
    : isCitrus
    ? Number(ctr.archiveColumns) === 2
      ? 'grid grid-cols-2 gap-2.5 sm:gap-5'
      : Number(ctr.archiveColumns) === 3
        ? 'grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-5'
        : Number(ctr.archiveColumns) === 5
          ? 'grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 sm:gap-4'
          : 'grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4 sm:gap-5'
    : isRose
    ? `grid ${Number(def.archiveGridColsMobile) === 1 ? 'grid-cols-1' : 'grid-cols-2'} gap-3 sm:grid-cols-3 ${
        Number(def.archiveGridColsDesktop) === 2
          ? 'lg:grid-cols-2'
          : Number(def.archiveGridColsDesktop) === 3
            ? 'lg:grid-cols-3'
            : Number(def.archiveGridColsDesktop) === 5
              ? 'lg:grid-cols-5'
              : 'lg:grid-cols-4'
      }`
    : 'grid grid-cols-2 gap-3.5 sm:gap-6 xl:grid-cols-3';

  return (
    <div className="space-y-6">
      {/* Visual Category / Catalog Banner */}
      {isMegaBazaar ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-gradient-to-r from-[#EE4D2D] to-[#F97316] px-5 py-5 text-white shadow-sm">
            <div>
              <span className="inline-block rounded bg-[#FDE047] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-900">
                {catalogEyebrow}
              </span>
              <h1 className="mt-1.5 text-2xl font-black tracking-tight sm:text-3xl">
                {activeCategory?.name || 'All Flash Deals & Products'}
              </h1>
              <p className="text-xs text-[#FEF3C7]">
                {pagination.total} items live · Use code <strong className="text-white">MEGA10</strong> for instant savings
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-white px-4 text-xs font-black text-[#EE4D2D] lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Filter
              </button>
              <CustomSelect
                variant="pill"
                value={filters.sort}
                onChange={(sort) => updateFilters({ sort })}
                className="min-w-[140px] flex-1 sm:w-48 sm:flex-none"
                options={[
                  { value: 'popular', label: 'Best Selling' },
                  { value: 'newest', label: 'Newest Drops' },
                  { value: 'price_asc', label: 'Price: Low to High' },
                  { value: 'price_desc', label: 'Price: High to Low' },
                  { value: 'rating', label: 'Top Rated' },
                ]}
              />
            </div>
          </div>
          {categories.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <Link to="/shop" className={`shrink-0 rounded-md border px-3.5 py-1.5 text-xs font-extrabold ${!filters.category ? 'border-[#EE4D2D] bg-[#EE4D2D] text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-[#EE4D2D]'}`}>
                All Deals ({pagination.total})
              </Link>
              {categories.map((cat) => (
                <Link key={cat._id} to={`/category/${cat.slug}`} className={`shrink-0 rounded-md border px-3 py-1.5 text-xs font-bold ${filters.category === cat.slug ? 'border-[#EE4D2D] bg-[#FFF1EE] text-[#EE4D2D]' : 'border-slate-200 bg-white text-slate-600 hover:border-[#EE4D2D]'}`}>
                  {cat.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : isCircuitPro ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#EAEAEA] border-t-4 border-t-[#FED700] bg-[#F7F7F7] px-5 py-5 text-[#333E48] sm:px-7">
            <div>
              <span className="inline-block rounded-full bg-[#FED700] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#333E48]">
                {catalogEyebrow}
              </span>
              <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {activeCategory?.name || 'All Electronics & Gadgets'}
              </h1>
              <p className="mt-0.5 text-xs text-[#6B7680]">
                Showing {pagination.total} verified products · Use code <strong className="text-[#333E48]">ELECTRO10</strong>
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-[#FED700] px-4 text-xs font-extrabold text-[#333E48] lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Filter
              </button>
              <CustomSelect
                variant="pill"
                value={filters.sort}
                onChange={(sort) => updateFilters({ sort })}
                className="min-w-[140px] flex-1 sm:w-48 sm:flex-none"
                options={[
                  { value: 'newest', label: 'Latest Releases' },
                  { value: 'popular', label: 'Most Popular' },
                  { value: 'price_asc', label: 'Price: Low to High' },
                  { value: 'price_desc', label: 'Price: High to Low' },
                  { value: 'rating', label: 'Top Rated' },
                ]}
              />
            </div>
          </div>
          {categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 cp-scroll-rail">
              <Link
                to="/shop"
                className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                  !filters.category
                    ? 'border-[#FED700] bg-[#FED700] text-[#333E48]'
                    : 'border-[#EAEAEA] bg-white text-[#5A6570] hover:border-[#FED700]'
                }`}
              >
                All ({pagination.total})
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    filters.category === cat.slug
                      ? 'border-[#333E48] bg-[#333E48] text-white'
                      : 'border-[#EAEAEA] bg-white text-[#5A6570] hover:border-[#FED700]'
                  }`}
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : isKasa ? (
        <div className="space-y-6 border-b border-[#E5DDD2] pb-6 pt-2">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#B85D3B]">
                {catalogEyebrow}
              </p>
              <h1 className="kasa-serif mt-1.5 text-4xl font-light text-[#2A241E] sm:text-5xl">
                {activeCategory?.name || 'All Atelier Pieces'}
              </h1>
              <p className="mt-1.5 text-xs tracking-wide text-[#766A5E]">
                {pagination.total} curated {pagination.total === 1 ? 'piece' : 'pieces'} · Complimentary white-glove delivery over ৳5,000
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setKasaFilterOpen((v) => !v)}
                className={`inline-flex h-10 items-center gap-2 rounded-[3px] border px-4 text-[11px] font-semibold uppercase tracking-[0.18em] transition ${
                  kasaFilterOpen
                    ? 'border-[#231F1B] bg-[#231F1B] text-[#F7F3ED]'
                    : 'border-[#D8CEC0] bg-[#FFFDF9] text-[#2A241E] hover:border-[#B85D3B]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {kasaFilterOpen ? 'Hide Filters' : 'Refine'}
              </button>
              <CustomSelect
                variant="pill"
                value={filters.sort}
                onChange={(sort) => updateFilters({ sort })}
                className="w-48"
                options={[
                  { value: 'newest', label: 'New Editions' },
                  { value: 'popular', label: 'Most Loved' },
                  { value: 'price_asc', label: 'Price: Low to High' },
                  { value: 'price_desc', label: 'Price: High to Low' },
                  { value: 'rating', label: 'Top Rated' },
                ]}
              />
            </div>
          </div>

          {categories.length > 0 && (
            <div className="kasa-no-scrollbar flex items-center gap-6 overflow-x-auto pt-1">
              <Link
                to="/shop"
                className={`shrink-0 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] transition ${
                  !filters.category
                    ? 'border-b-2 border-[#B85D3B] text-[#2A241E]'
                    : 'text-[#8A7D6F] hover:text-[#2A241E]'
                }`}
              >
                All Rooms ({pagination.total})
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  className={`shrink-0 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] transition ${
                    filters.category === cat.slug
                      ? 'border-b-2 border-[#B85D3B] text-[#2A241E]'
                      : 'text-[#8A7D6F] hover:text-[#2A241E]'
                  }`}
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}

          {kasaFilterOpen && (
            <div className="kasa-panel-in rounded-[6px] border border-[#E5DDD2] bg-[#FFFDF9] p-5">
              <FilterSidebar
                categories={categories}
                brands={brands}
                filters={filters}
                onChange={updateFilters}
                onReset={resetFilters}
              />
            </div>
          )}
        </div>
      ) : isFolio ? (
        <div className="space-y-4">
          <div className="folio-plate-frame flex flex-wrap items-center justify-between gap-4 rounded-[3px] bg-[#1E3F35] px-6 py-6 text-[#FBF9F4] sm:px-8">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#E6C380]">
                {catalogEyebrow}
              </span>
              <h1 className="folio-serif mt-1.5 text-3xl font-bold sm:text-4xl">
                {activeCategory?.name || 'All Volumes & Paper Goods'}
              </h1>
              <p className="mt-1 text-xs text-[#DFD4BC]">
                Cataloged {pagination.total} editions &middot; Complimentary bookmark with every order &middot; Code <strong className="text-[#E6C380]">FOLIO10</strong>
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[2px] border border-[#B8863B] bg-[#142B24] px-4 text-xs font-bold text-[#E6C380] lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Filter
              </button>
              <CustomSelect
                variant="pill"
                value={filters.sort}
                onChange={(sort) => updateFilters({ sort })}
                className="min-w-[140px] flex-1 sm:w-48 sm:flex-none"
                options={[
                  { value: 'newest', label: 'New Releases' },
                  { value: 'popular', label: 'Bestsellers' },
                  { value: 'price_asc', label: 'Price: Low to High' },
                  { value: 'price_desc', label: 'Price: High to Low' },
                  { value: 'rating', label: 'Reader Favorites' },
                ]}
              />
            </div>
          </div>
          {categories.length > 0 && (
            <div className="folio-no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
              <Link
                to="/shop"
                className={`shrink-0 rounded-[2px] border px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] transition ${
                  !filters.category
                    ? 'border-[#1E3F35] bg-[#1E3F35] text-[#FBF9F4]'
                    : 'border-[#DFD9CC] bg-white text-[#585E58] hover:border-[#1E3F35]'
                }`}
              >
                All Shelves ({pagination.total})
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  className={`shrink-0 rounded-[2px] border px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition ${
                    filters.category === cat.slug
                      ? 'border-[#9B2C2C] bg-[#9B2C2C] text-[#FBF9F4]'
                      : 'border-[#DFD9CC] bg-white text-[#585E58] hover:border-[#1E3F35]'
                  }`}
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : isTechMall ? (
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0F172A] p-5 text-white sm:p-7">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#2563EB]/25 blur-3xl" />
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-block rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-400">
                  {catalogEyebrow}
                </span>
                <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
                  {activeCategory?.name || 'Verified Hardware & Gear'}
                </h1>
                <p className="mt-0.5 font-mono text-xs text-slate-300">
                  {pagination.total} IN_STOCK_UNITS · OFFICIAL_WARRANTY
                </p>
              </div>
              <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 text-xs font-bold text-cyan-400 lg:hidden"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" /> Specs
                </button>
                <CustomSelect
                  variant="pill"
                  value={filters.sort}
                  onChange={(sort) => updateFilters({ sort })}
                  className="min-w-[140px] flex-1 sm:w-48 sm:flex-none"
                  options={[
                    { value: 'newest', label: 'Latest Releases' },
                    { value: 'popular', label: 'Most Popular' },
                    { value: 'price_asc', label: 'Price: Low to High' },
                    { value: 'price_desc', label: 'Price: High to Low' },
                    { value: 'rating', label: 'Top Rated' },
                  ]}
                />
              </div>
            </div>
          </div>
          {categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <Link to="/shop" className={`shrink-0 rounded-lg border px-3.5 py-1.5 font-mono text-[11px] font-bold ${!filters.category ? 'border-[#2563EB] bg-[#2563EB] text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-[#2563EB]'}`}>
                ALL ({pagination.total})
              </Link>
              {categories.map((cat) => (
                <Link key={cat._id} to={`/category/${cat.slug}`} className={`shrink-0 rounded-lg border px-3 py-1.5 font-mono text-[11px] font-bold ${filters.category === cat.slug ? 'border-cyan-500 bg-[#0F172A] text-cyan-400' : 'border-slate-300 bg-white text-slate-600 hover:border-[#2563EB]'}`}>
                  {cat.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : isVelvetMart ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-4 rounded-[30px] bg-gradient-to-r from-[#312E81] via-[#3730A3] to-[#6366F1] p-5 text-white shadow-[0_20px_44px_-22px_rgba(55,48,163,0.45)] sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div>
              <span className="inline-block rounded-full bg-[#D97706] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-white">
                {catalogEyebrow}
              </span>
              <h1 className="mt-1.5 font-serif text-2xl font-bold sm:text-3xl">
                {activeCategory?.name || 'All VelvetMart Departments'}
              </h1>
              <p className="mt-0.5 text-xs text-indigo-100">
                {pagination.total} curated products · Free Prime delivery over ৳1,800
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-4 text-xs font-bold text-[#3730A3] lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Filter
              </button>
              <CustomSelect
                variant="pill"
                value={filters.sort}
                onChange={(sort) => updateFilters({ sort })}
                className="min-w-[140px] flex-1 sm:w-48 sm:flex-none"
                options={[
                  { value: 'newest', label: 'New Arrivals' },
                  { value: 'popular', label: 'Prime Favorites' },
                  { value: 'price_asc', label: 'Price: Low to High' },
                  { value: 'price_desc', label: 'Price: High to Low' },
                  { value: 'rating', label: 'Top Rated' },
                ]}
              />
            </div>
          </div>
          {categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <Link to="/shop" className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold ${!filters.category ? 'border-[#3730A3] bg-[#3730A3] text-white' : 'border-indigo-100 bg-white text-zinc-700 hover:border-[#3730A3]'}`}>
                All ({pagination.total})
              </Link>
              {categories.map((cat) => (
                <Link key={cat._id} to={`/category/${cat.slug}`} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${filters.category === cat.slug ? 'border-[#D97706] bg-[#FEF3C7] text-[#92400E]' : 'border-indigo-100 bg-white text-zinc-600 hover:border-[#6366F1]'}`}>
                  {cat.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : isHarvest ? (
        <div className="space-y-4">
          <div
            style={{
              background: `linear-gradient(120deg, ${hrv.primaryColor || '#059669'} 0%, ${hrv.secondaryColor || '#0D9488'} 38%, ${hrv.accentColor || '#F59E0B'} 78%, ${hrv.coralColor || '#F43F5E'} 100%)`,
            }}
            className="flex flex-col gap-5 rounded-[28px] p-5 text-white shadow-[0_18px_40px_-22px_rgba(244,63,94,0.45)] sm:flex-row sm:items-center sm:justify-between sm:p-7"
          >
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-white/70 bg-white p-0.5 shadow-md sm:h-20 sm:w-20">
                <img
                  src={activeCategory?.image || SHOP_HEADER_IMAGE}
                  alt={activeCategory?.name || 'Harvest Archive'}
                  className="h-full w-full rounded-[13px] object-cover"
                />
              </div>
              <div>
                <span className="inline-block rounded-full bg-white/25 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-white backdrop-blur-xs">
                  {catalogEyebrow}
                </span>
                <h1 className="mt-1.5 font-serif text-2xl font-bold drop-shadow-xs sm:text-3xl">
                  {activeCategory?.name || 'All Fresh Harvest'}
                </h1>
                <p className="mt-0.5 text-xs text-white/95">
                  {pagination.total} {pagination.total === 1 ? 'vibrant item' : 'vibrant items'}
                  {filters.q ? ` matching "${filters.q}"` : ' ready for doorstep delivery'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-white px-4 text-xs font-extrabold text-slate-900 shadow-xs lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: hrv.primaryColor || '#059669' }} /> Filters
              </button>
              <CustomSelect
                variant="pill"
                value={filters.sort}
                onChange={(sort) => updateFilters({ sort })}
                className="w-48"
                options={[
                  { value: 'newest', label: 'Newest Drops' },
                  { value: 'popular', label: 'Most Popular' },
                  { value: 'price_asc', label: 'Price: Low to High' },
                  { value: 'price_desc', label: 'Price: High to Low' },
                  { value: 'rating', label: 'Top Rated' },
                ]}
              />
            </div>
          </div>

          {categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <Link
                to="/shop"
                style={
                  !filters.category
                    ? { background: `linear-gradient(90deg, ${hrv.primaryColor || '#059669'}, ${hrv.secondaryColor || '#0D9488'}, ${hrv.accentColor || '#F59E0B'})`, color: '#ffffff', borderColor: 'transparent' }
                    : { borderColor: hrv.lineColor || '#E6E2DC', color: hrv.inkColor || '#1E1B2E' }
                }
                className="shrink-0 rounded-full border bg-white px-4 py-1.5 text-xs font-extrabold transition hover:opacity-85"
              >
                All Harvest ({pagination.total})
              </Link>
              {(isCitrus && ctr.archiveOnlyRootChips ? categories.filter((c) => !c.parentId) : categories).map((cat) => {
                const isAct = filters.category === cat.slug;
                return (
                  <Link
                    key={cat._id}
                    to={`/category/${cat.slug}`}
                    style={
                      isAct
                        ? { background: `linear-gradient(90deg, ${hrv.accentColor || '#F59E0B'}, ${hrv.coralColor || '#F43F5E'})`, color: '#ffffff', borderColor: 'transparent' }
                        : { borderColor: hrv.lineColor || '#E6E2DC', color: hrv.mutedColor || '#5B566E' }
                    }
                    className="inline-flex shrink-0 items-center gap-2 rounded-full border bg-white px-3 py-1 text-xs font-bold transition hover:opacity-85"
                  >
                    {cat.image && (
                      <img src={cat.image} alt="" className="h-5 w-5 rounded-full object-cover" />
                    )}
                    <span>{cat.name}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      ) : isCitrus ? (() => {
        const bannerStyle = ctr.archiveBannerStyle || 'gradient';
        const bannerRadius = Number(ctr.archiveBannerRadius ?? 28);
        const bannerBgImg = activeCategory?.image || ctr.archiveBannerImage || SHOP_HEADER_IMAGE;
        const overlayOp = Math.max(0, Math.min(100, Number(ctr.archiveBannerOverlayOpacity ?? 72))) / 100;
        const bgStart = ctr.archiveBannerBgStart || ctr.primaryColor || '#5F9C3F';
        const bgEnd = ctr.archiveBannerBgEnd || ctr.secondaryColor || '#7BB662';
        const bannerTextColor = bannerStyle === 'minimal' ? (ctr.inkColor || '#1F3314') : (ctr.archiveBannerTextColor || '#FFFFFF');
        const eyebrowBg = ctr.archiveEyebrowBgColor || ctr.sunColor || '#FFE134';
        const eyebrowText = ctr.archiveEyebrowTextColor || ctr.inkColor || '#1F3314';

        return (
        <div className="space-y-4">
          {ctr.archiveShowBanner !== false && (
            bannerStyle === 'minimal' ? (
              <div
                style={{ borderColor: ctr.lineColor || '#D6E4C9', color: bannerTextColor }}
                className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-end sm:justify-between"
              >
                <div>
                  <span
                    style={{ backgroundColor: eyebrowBg, color: eyebrowText }}
                    className="inline-block rounded-full px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.16em]"
                  >
                    {ctr.archiveEyebrow || catalogEyebrow}
                  </span>
                  <h1 className="mt-2 font-serif text-2xl font-bold sm:text-3xl">
                    {activeCategory?.name || ctr.archiveTitle || 'All Fresh Items'}
                  </h1>
                  <p className="mt-0.5 text-xs opacity-75">
                    {ctr.archiveShowItemCount !== false && (
                      <>
                        {pagination.total}{' '}
                        {pagination.total === 1
                          ? ctr.archiveItemSingular || 'item'
                          : ctr.archiveItemPlural || 'items'}{' '}
                      </>
                    )}
                    {filters.q
                      ? `matching "${filters.q}"`
                      : ctr.archiveSubtitle ?? 'ready for fast delivery'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {ctr.archiveSidebarPosition !== 'hidden' && (
                    <button
                      type="button"
                      onClick={() => setMobileFiltersOpen(true)}
                      style={{ backgroundColor: ctr.accentColor || '#F5BD1E', color: ctr.inkColor || '#1F3314' }}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-xs font-extrabold shadow-xs lg:hidden"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
                    </button>
                  )}
                  {ctr.archiveShowSort !== false && (
                    <div className="inline-flex items-center gap-1.5">
                      <CustomSelect
                        variant="pill"
                        value={filters.sort}
                        onChange={(sort) => updateFilters({ sort })}
                        className="w-44 sm:w-48"
                        options={[
                          { value: 'newest', label: 'Newest Harvest' },
                          { value: 'popular', label: 'Most Popular' },
                          { value: 'price_asc', label: 'Price: Low to High' },
                          { value: 'price_desc', label: 'Price: High to Low' },
                          { value: 'rating', label: 'Top Rated' },
                        ]}
                      />
                      <button
                        type="button"
                        onClick={() => updateFilters({ order: filters.order === 'asc' ? 'desc' : 'asc' })}
                        title={filters.order === 'asc' ? 'Ascending (click for Descending)' : 'Descending (click for Ascending)'}
                        aria-label={filters.order === 'asc' ? 'Sort ascending' : 'Sort descending'}
                        style={{
                          borderColor: ctr.lineColor || '#D6E4C9',
                          backgroundColor: '#FFFFFF',
                          color: ctr.inkColor || '#1F3314',
                        }}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border shadow-xs transition hover:brightness-95"
                      >
                        {filters.order === 'asc' ? (
                          <ArrowUpNarrowWide className="h-4 w-4" />
                        ) : (
                          <ArrowDownWideNarrow className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div
                style={{ borderRadius: `${bannerRadius}px`, color: bannerTextColor }}
                className="relative flex flex-col gap-5 overflow-hidden p-5 shadow-[0_16px_38px_-20px_rgba(95,156,63,0.45)] sm:flex-row sm:items-center sm:justify-between sm:p-7"
              >
                {bannerStyle === 'image' && (
                  <img
                    src={bannerBgImg}
                    alt={activeCategory?.name || 'Market Archive'}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  />
                )}
                <div
                  style={{
                    background: `linear-gradient(120deg, ${bgStart} 0%, ${bgEnd} 100%)`,
                    opacity: bannerStyle === 'image' ? overlayOp : 1,
                  }}
                  className="pointer-events-none absolute inset-0"
                />
                <div className="relative z-10 flex items-center gap-4">
                  {bannerStyle === 'gradient' && ctr.archiveShowThumb !== false && (
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-white/60 bg-white p-0.5 shadow-sm sm:h-20 sm:w-20">
                      <img
                        src={bannerBgImg}
                        alt={activeCategory?.name || 'Market Archive'}
                        className="h-full w-full rounded-[13px] object-cover"
                      />
                    </div>
                  )}
                  <div>
                    <span
                      style={{ backgroundColor: eyebrowBg, color: eyebrowText }}
                      className="inline-block rounded-full px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.16em]"
                    >
                      {ctr.archiveEyebrow || catalogEyebrow}
                    </span>
                    <h1 className="mt-1.5 font-serif text-2xl font-bold sm:text-3xl">
                      {activeCategory?.name || ctr.archiveTitle || 'All Fresh Items'}
                    </h1>
                    <p className="mt-0.5 text-xs opacity-90">
                      {ctr.archiveShowItemCount !== false && (
                        <>
                          {pagination.total}{' '}
                          {pagination.total === 1
                            ? ctr.archiveItemSingular || 'item'
                            : ctr.archiveItemPlural || 'items'}{' '}
                        </>
                      )}
                      {filters.q
                        ? `matching "${filters.q}"`
                        : ctr.archiveSubtitle ?? 'ready for fast delivery'}
                    </p>
                  </div>
                </div>

                <div className="relative z-10 flex flex-wrap items-center gap-2.5">
                  {ctr.archiveSidebarPosition !== 'hidden' && (
                    <button
                      type="button"
                      onClick={() => setMobileFiltersOpen(true)}
                      style={{ backgroundColor: ctr.accentColor || '#F5BD1E', color: ctr.inkColor || '#1F3314' }}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-xs font-extrabold shadow-xs lg:hidden"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
                    </button>
                  )}
                  {ctr.archiveShowSort !== false && (
                    <div className="inline-flex items-center gap-1.5">
                      <CustomSelect
                        variant="pill"
                        value={filters.sort}
                        onChange={(sort) => updateFilters({ sort })}
                        className="w-44 sm:w-48"
                        options={[
                          { value: 'newest', label: 'Newest Harvest' },
                          { value: 'popular', label: 'Most Popular' },
                          { value: 'price_asc', label: 'Price: Low to High' },
                          { value: 'price_desc', label: 'Price: High to Low' },
                          { value: 'rating', label: 'Top Rated' },
                        ]}
                      />
                      <button
                        type="button"
                        onClick={() => updateFilters({ order: filters.order === 'asc' ? 'desc' : 'asc' })}
                        title={filters.order === 'asc' ? 'Ascending (click for Descending)' : 'Descending (click for Ascending)'}
                        aria-label={filters.order === 'asc' ? 'Sort ascending' : 'Sort descending'}
                        style={{
                          borderColor: ctr.lineColor || '#D6E4C9',
                          backgroundColor: '#FFFFFF',
                          color: ctr.inkColor || '#1F3314',
                        }}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border shadow-xs transition hover:brightness-95"
                      >
                        {filters.order === 'asc' ? (
                          <ArrowUpNarrowWide className="h-4 w-4" />
                        ) : (
                          <ArrowDownWideNarrow className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {(filters.q || filters.brand || filters.minPrice || filters.maxPrice || filters.inStock) && (
            <div className="flex flex-wrap items-center gap-2">
              {filters.q && (
                <button
                  type="button"
                  onClick={() => updateFilters({ q: '' })}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs font-bold text-ink"
                >
                  Search: &ldquo;{filters.q}&rdquo; <X className="h-3 w-3" />
                </button>
              )}
              {filters.brand && (
                <button
                  type="button"
                  onClick={() => updateFilters({ brand: '' })}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs font-bold text-ink"
                >
                  Brand: {filters.brand} <X className="h-3 w-3" />
                </button>
              )}
              {filters.inStock && (
                <button
                  type="button"
                  onClick={() => updateFilters({ inStock: '' })}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs font-bold text-ink"
                >
                  In Stock Only <X className="h-3 w-3" />
                </button>
              )}
              <button
                type="button"
                onClick={resetFilters}
                style={{ color: ctr.primaryColor || '#5F9C3F' }}
                className="text-xs font-extrabold underline underline-offset-2"
              >
                Clear All
              </button>
            </div>
          )}
        </div>
        );
      })() : isMint ? (
        <div className="space-y-4">
          <div
            style={{ backgroundColor: mnt.tintColor || '#DCEEE6', borderColor: mnt.lineColor || '#CBE0D5' }}
            className="flex flex-col gap-5 rounded-[28px] border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7"
          >
            <div className="flex items-center gap-4">
              <div
                style={{ borderColor: mnt.lineColor || '#CBE0D5' }}
                className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border bg-white p-1 shadow-2xs sm:h-20 sm:w-20"
              >
                <img
                  src={activeCategory?.image || SHOP_HEADER_IMAGE}
                  alt={activeCategory?.name || 'Archive'}
                  className="h-full w-full rounded-xl object-cover"
                />
              </div>
              <div>
                <span
                  style={{ color: mnt.primaryColor || '#1C5B47' }}
                  className="inline-block rounded-full bg-white/90 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em]"
                >
                  {catalogEyebrow}
                </span>
                <h1
                  style={{ color: mnt.inkColor || '#132A22' }}
                  className="mt-1.5 font-serif text-2xl font-semibold sm:text-3xl"
                >
                  {activeCategory?.name || 'All Products'}
                </h1>
                <p style={{ color: mnt.mutedColor || '#4A685D' }} className="mt-0.5 text-xs">
                  {pagination.total} {pagination.total === 1 ? 'curated item' : 'curated items'}
                  {filters.q ? ` matching "${filters.q}"` : ' available right now'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                style={{ borderColor: mnt.lineColor || '#CBE0D5', color: mnt.inkColor || '#132A22' }}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full border bg-white px-4 text-xs font-bold shadow-2xs lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: mnt.accentColor || '#2B9D77' }} /> Filters
              </button>
              <CustomSelect
                variant="pill"
                value={filters.sort}
                onChange={(sort) => updateFilters({ sort })}
                className="w-48"
                options={[
                  { value: 'newest', label: 'Newest Arrivals' },
                  { value: 'popular', label: 'Most Popular' },
                  { value: 'price_asc', label: 'Price: Low to High' },
                  { value: 'price_desc', label: 'Price: High to Low' },
                  { value: 'rating', label: 'Top Rated' },
                ]}
              />
            </div>
          </div>

          {/* Archive Quick Category Chips */}
          {categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <Link
                to="/shop"
                style={
                  !filters.category
                    ? { backgroundColor: mnt.primaryColor || '#1C5B47', color: '#ffffff', borderColor: mnt.primaryColor || '#1C5B47' }
                    : { borderColor: mnt.lineColor || '#CBE0D5', color: mnt.inkColor || '#132A22' }
                }
                className="shrink-0 rounded-full border bg-white px-4 py-1.5 text-xs font-semibold transition hover:opacity-85"
              >
                All ({pagination.total})
              </Link>
              {(isCitrus && ctr.archiveOnlyRootChips ? categories.filter((c) => !c.parentId) : categories).map((cat) => {
                const isAct = filters.category === cat.slug;
                return (
                  <Link
                    key={cat._id}
                    to={`/category/${cat.slug}`}
                    style={
                      isAct
                        ? { backgroundColor: mnt.primaryColor || '#1C5B47', color: '#ffffff', borderColor: mnt.primaryColor || '#1C5B47' }
                        : { borderColor: mnt.lineColor || '#CBE0D5', color: mnt.mutedColor || '#4A685D' }
                    }
                    className="inline-flex shrink-0 items-center gap-2 rounded-full border bg-white px-3 py-1 text-xs font-semibold transition hover:opacity-85"
                  >
                    {cat.image && (
                      <img src={cat.image} alt="" className="h-5 w-5 rounded-full object-cover" />
                    )}
                    <span>{cat.name}</span>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Active Filter Pills */}
          {(filters.q || filters.brand || filters.minPrice || filters.maxPrice || filters.inStock) && (
            <div className="flex flex-wrap items-center gap-2">
              {filters.q && (
                <button
                  type="button"
                  onClick={() => updateFilters({ q: '' })}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink border border-line"
                >
                  Search: &ldquo;{filters.q}&rdquo; <X className="h-3 w-3" />
                </button>
              )}
              {filters.brand && (
                <button
                  type="button"
                  onClick={() => updateFilters({ brand: '' })}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink border border-line"
                >
                  Brand: {filters.brand} <X className="h-3 w-3" />
                </button>
              )}
              {filters.inStock && (
                <button
                  type="button"
                  onClick={() => updateFilters({ inStock: '' })}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink border border-line"
                >
                  In Stock Only <X className="h-3 w-3" />
                </button>
              )}
              <button
                type="button"
                onClick={resetFilters}
                style={{ color: mnt.primaryColor || '#1C5B47' }}
                className="text-xs font-bold underline underline-offset-2"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      ) : isFashion ? (
        <div className="space-y-5">
          <div className="grid overflow-hidden border border-line bg-ink text-canvas md:grid-cols-12">
            <div className="flex flex-col justify-center gap-3 p-6 sm:p-10 md:col-span-7">
              <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-rose-tint">
                {catalogEyebrow}
              </p>
              <h1 className="font-serif text-3xl font-normal tracking-tight sm:text-5xl">
                {activeCategory?.name || 'All Collections'}
              </h1>
              <p className="max-w-lg text-xs text-canvas/70 sm:text-sm">
                {pagination.total} {pagination.total === 1 ? 'curated silhouette' : 'curated silhouettes'}
                {filters.q ? ` matching "${filters.q}"` : ' — thoughtfully crafted for effortless elegance.'}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="inline-flex h-10 items-center justify-center gap-2 border border-white/30 px-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-canvas lg:hidden"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" /> Filter
                </button>
                <CustomSelect
                  variant="pill"
                  value={filters.sort}
                  onChange={(sort) => updateFilters({ sort })}
                  className="w-48"
                  options={[
                    { value: 'newest', label: 'New Arrivals' },
                    { value: 'popular', label: 'Most Coveted' },
                    { value: 'price_asc', label: 'Price: Low to High' },
                    { value: 'price_desc', label: 'Price: High to Low' },
                    { value: 'rating', label: 'Top Rated' },
                  ]}
                />
              </div>
            </div>
            <div className="relative hidden min-h-[220px] md:col-span-5 md:block">
              <img
                loading="lazy"
                decoding="async"
                src={activeCategory?.coverImage || activeCategory?.image || fsh.heroImageUrl || SHOP_HEADER_IMAGE}
                alt={activeCategory?.name || 'Atelier Collection'}
                className="h-full w-full object-cover opacity-85"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-ink/70 to-transparent" />
            </div>
          </div>

          {categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto border-b border-line pb-3">
              <Link
                to="/shop"
                className={`shrink-0 border px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] transition ${
                  !filters.category
                    ? 'border-ink bg-ink text-canvas'
                    : 'border-line bg-white text-ink-muted hover:border-ink hover:text-ink'
                }`}
              >
                All ({pagination.total})
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  className={`shrink-0 border px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${
                    filters.category === cat.slug
                      ? 'border-ink bg-ink text-canvas'
                      : 'border-line bg-white text-ink-muted hover:border-ink hover:text-ink'
                  }`}
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : isOrganic ? (
        <div className="space-y-4">
          <div
            style={{
              background: `linear-gradient(125deg, ${org.primaryColor || '#1B4332'} 0%, ${org.primaryDarkColor || '#122E22'} 100%)`,
            }}
            className="flex flex-col gap-5 rounded-3xl p-5 text-[#FAF8F3] shadow-[0_16px_38px_-22px_rgba(27,67,50,0.45)] sm:flex-row sm:items-center sm:justify-between sm:p-7"
          >
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-[#FCD34D]/60 bg-white p-0.5 sm:h-20 sm:w-20">
                <img
                  src={activeCategory?.image || org.heroImageUrl || SHOP_HEADER_IMAGE}
                  alt={activeCategory?.name || 'Pure Pantry'}
                  className="h-full w-full rounded-[13px] object-cover"
                />
              </div>
              <div>
                <span className="inline-block rounded-full bg-[#D97706] px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white">
                  {catalogEyebrow}
                </span>
                <h1 className="mt-1.5 font-serif text-2xl font-semibold sm:text-3xl">
                  {activeCategory?.name || 'All Pure Farm Foods'}
                </h1>
                <p className="mt-0.5 text-xs text-[#D8E9DF]">
                  {pagination.total} {pagination.total === 1 ? 'pure item' : 'pure items'}
                  {filters.q ? ` matching "${filters.q}"` : ' · 100% lab-tested & hygienically sealed'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-white px-4 text-xs font-bold text-[#1B4332] lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
              </button>
              <CustomSelect
                variant="pill"
                value={filters.sort}
                onChange={(sort) => updateFilters({ sort })}
                className="w-48"
                options={[
                  { value: 'newest', label: 'Fresh Arrivals' },
                  { value: 'popular', label: 'Best Sellers' },
                  { value: 'price_asc', label: 'Price: Low to High' },
                  { value: 'price_desc', label: 'Price: High to Low' },
                  { value: 'rating', label: 'Top Rated' },
                ]}
              />
            </div>
          </div>

          {categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <Link
                to="/shop"
                className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                  !filters.category
                    ? 'border-[#1B4332] bg-[#1B4332] text-white'
                    : 'border-[#DCE4D8] bg-white text-[#1B2A22] hover:border-[#1B4332]'
                }`}
              >
                All Pantry ({pagination.total})
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold transition ${
                    filters.category === cat.slug
                      ? 'border-[#D97706] bg-[#D97706] text-white'
                      : 'border-[#DCE4D8] bg-white text-[#56675D] hover:border-[#1B4332] hover:text-[#1B4332]'
                  }`}
                >
                  {cat.image && (
                    <img src={cat.image} alt="" className="h-5 w-5 rounded-full object-cover" />
                  )}
                  <span>{cat.name}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : isMarketplace ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-brand px-5 py-4 text-white shadow-sm">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/85">
                SuperMart Catalog
              </p>
              <h1 className="text-xl font-extrabold sm:text-2xl">
                {activeCategory?.name || 'All Products'}
              </h1>
              <p className="text-xs text-white/85">
                Showing {pagination.total} {pagination.total === 1 ? 'product' : 'products'}
                {filters.q ? ` for "${filters.q}"` : ' · Verified deals & fast delivery'}
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-4 text-xs font-extrabold text-ink lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-rose-brand" /> Filters
              </button>
              <CustomSelect
                variant="pill"
                value={filters.sort}
                onChange={(sort) => updateFilters({ sort })}
                className="min-w-[140px] flex-1 sm:w-48 sm:flex-none"
                options={[
                  { value: 'newest', label: 'Newest Arrivals' },
                  { value: 'popular', label: 'Most Popular' },
                  { value: 'price_asc', label: 'Price: Low to High' },
                  { value: 'price_desc', label: 'Price: High to Low' },
                  { value: 'rating', label: 'Top Rated' },
                ]}
              />
            </div>
          </div>
          {categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <Link
                to="/shop"
                className={`shrink-0 rounded-lg border px-3.5 py-1.5 text-xs font-bold transition ${
                  !filters.category
                    ? 'border-rose-brand bg-rose-brand text-white'
                    : 'border-line bg-white text-ink hover:border-rose-brand hover:text-rose-brand'
                }`}
              >
                All Deals ({pagination.total})
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/category/${cat.slug}`}
                  className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    filters.category === cat.slug
                      ? 'border-rose-brand bg-rose-brand text-white'
                      : 'border-line bg-white text-ink-muted hover:border-rose-brand hover:text-rose-brand'
                  }`}
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : (() => {
        const bannerStyle = isRose ? def.archiveBannerStyle || 'overlay' : 'overlay';
        const showSort = !isRose || def.archiveShowSortDropdown !== false;
        const sortInsideBanner = isRose && showSort && def.archiveSortPosition === 'inside-banner';
        const isLightBanner = bannerStyle === 'minimal' || bannerStyle === 'split' || bannerStyle === 'centered';
        const bannerEyebrow = (isRose && def.archiveEyebrow) || catalogEyebrow;
        const bannerTitle = activeCategory?.name || (isRose && def.archiveTitle) || 'All Products';
        const bannerSubtitle =
          isRose && def.archiveSubtitle
            ? def.archiveSubtitle
            : `${pagination.total} ${pagination.total === 1 ? 'item' : 'items'}${filters.q ? ` matching "${filters.q}"` : ''}`;
        const bannerImage = activeCategory?.coverImage || activeCategory?.image || SHOP_HEADER_IMAGE;

        const sortControls = showSort ? (
          <div className="flex flex-1 items-center gap-1.5 sm:flex-none">
            <CustomSelect
              variant="pill"
              value={filters.sort}
              onChange={(sort) => updateFilters({ sort })}
              className="flex-1 sm:w-52 sm:flex-none"
              options={[
                { value: 'newest', label: 'Newest Arrivals' },
                { value: 'popular', label: 'Most Popular' },
                { value: 'price_asc', label: 'Price: Low to High' },
                { value: 'price_desc', label: 'Price: High to Low' },
                { value: 'rating', label: 'Top Rated' },
              ]}
            />
            {isRose && (
              <button
                type="button"
                onClick={() => updateFilters({ order: filters.order === 'asc' ? 'desc' : 'asc' })}
                title={filters.order === 'asc' ? 'Ascending' : 'Descending'}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition ${
                  sortInsideBanner && !isLightBanner
                    ? 'border-white/30 bg-white/95 text-ink hover:bg-white'
                    : 'border-line bg-white text-ink hover:border-rose-brand hover:text-rose-brand'
                }`}
              >
                {filters.order === 'asc' ? (
                  <ArrowUpNarrowWide className="h-4 w-4" />
                ) : (
                  <ArrowDownWideNarrow className="h-4 w-4" />
                )}
              </button>
            )}
          </div>
        ) : null;

        let bannerContent = null;
        if (bannerStyle === 'minimal') {
          bannerContent = (
            <div className="relative flex flex-col gap-4 rounded-2xl border border-line bg-white px-6 py-7 sm:flex-row sm:items-end sm:justify-between sm:px-8">
              <div className="min-w-0">
                <span className="inline-block rounded-full bg-rose-tint px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-rose-brand">
                  {bannerEyebrow}
                </span>
                <h1 className="mt-2 font-serif text-3xl font-semibold text-ink sm:text-4xl">
                  {bannerTitle}
                </h1>
                <p className="mt-1 text-xs text-ink-muted sm:text-sm">{bannerSubtitle}</p>
              </div>
              {sortInsideBanner && (
                <div className="relative z-30 flex items-center gap-2 sm:shrink-0">
                  {sortControls}
                </div>
              )}
            </div>
          );
        } else if (bannerStyle === 'split') {
          bannerContent = (
            <div className="relative grid rounded-3xl border border-line bg-white sm:grid-cols-12">
              <div className="flex flex-col justify-center gap-4 px-6 py-7 sm:col-span-7 sm:px-10 sm:py-9">
                <div>
                  <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-rose-brand">
                    {bannerEyebrow}
                  </span>
                  <h1 className="mt-1.5 font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl">
                    {bannerTitle}
                  </h1>
                  <p className="mt-2 max-w-md text-xs text-ink-muted sm:text-sm">{bannerSubtitle}</p>
                </div>
                {sortInsideBanner && (
                  <div className="relative z-30 flex items-center gap-2 pt-1">
                    {sortControls}
                  </div>
                )}
              </div>
              <div className="h-44 overflow-hidden rounded-b-3xl sm:col-span-5 sm:h-auto sm:min-h-[210px] sm:rounded-b-none sm:rounded-r-3xl">
                <img
                  loading="lazy"
                  decoding="async"
                  src={bannerImage}
                  alt={bannerTitle}
                  style={{ objectPosition: activeCategory?.coverPosition || '50% 50%' }}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          );
        } else if (bannerStyle === 'centered') {
          bannerContent = (
            <div className="relative rounded-3xl border border-line bg-gradient-to-b from-rose-tint/75 via-white to-canvas px-6 py-10 text-center sm:px-10 sm:py-12">
              <span className="inline-block text-[11px] font-bold uppercase tracking-[0.24em] text-rose-brand">
                {bannerEyebrow}
              </span>
              <h1 className="mx-auto mt-2 max-w-2xl font-serif text-3xl font-semibold text-ink sm:text-4xl lg:text-5xl">
                {bannerTitle}
              </h1>
              <div className="mx-auto mt-3 h-0.5 w-14 rounded-full bg-rose-brand/70" />
              <p className="mx-auto mt-3 max-w-xl text-xs text-ink-muted sm:text-sm">
                {bannerSubtitle}
              </p>
              {sortInsideBanner && (
                <div className="relative z-30 mt-5 flex justify-center">
                  {sortControls}
                </div>
              )}
            </div>
          );
        } else {
          // 'overlay' (Default)
          bannerContent = (
            <div className="relative rounded-3xl border border-line bg-ink">
              <div className="absolute inset-0 overflow-hidden rounded-3xl">
                <img
                  loading="lazy"
                  decoding="async"
                  src={bannerImage}
                  alt={bannerTitle}
                  style={{ objectPosition: activeCategory?.coverPosition || '50% 50%' }}
                  className="h-full w-full object-cover opacity-60"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-ink/85 via-ink/50 to-transparent" />
              </div>

              <div className="relative z-20 flex min-h-[176px] flex-col justify-center gap-4 px-6 py-6 text-canvas sm:min-h-[224px] sm:flex-row sm:items-end sm:justify-between sm:px-10 lg:min-h-[256px]">
                <div className="my-auto">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-rose-tint">
                    {bannerEyebrow}
                  </p>
                  <h1 className="mt-1 font-serif text-3xl font-semibold sm:text-4xl">
                    {bannerTitle}
                  </h1>
                  <p className="mt-1 text-xs text-canvas/80">{bannerSubtitle}</p>
                </div>

                {sortInsideBanner && (
                  <div className="relative z-30 flex items-center gap-2 sm:shrink-0">
                    {sortControls}
                  </div>
                )}
              </div>
            </div>
          );
        }

        return (
          <>
            {bannerContent}

            <div
              className={`flex items-center justify-end gap-2.5 border-b border-line pb-4 ${
                sortInsideBanner ? 'lg:hidden' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-line bg-white px-4 text-xs font-semibold uppercase tracking-wider text-ink sm:flex-none lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-rose-brand" /> Filters
              </button>
              {!sortInsideBanner && sortControls}
            </div>
          </>
        );
      })()}

      {/* Citrus / Rose Sticky Single-Row Multi-Layer Category Chips */}
      {((isCitrus && ctr.archiveShowCategoryChips !== false) ||
        (isRose && def.archiveShowCategoryChips !== false)) &&
        categories.length > 0 && (
          <CitrusCategoryChips
            categories={categories}
            activeCategorySlug={filters.category}
            totalCount={pagination.total}
            ctr={
              isCitrus
                ? ctr
                : {
                    archiveChipStyle: def.archiveChipsDesign || 'pill',
                    archiveChipsSticky: Boolean(def.archiveChipsSticky),
                    archiveChipsStickyBottomRadius: def.archiveChipsStickyBottomRadius ?? 16,
                    archiveAllChipLabel: 'All',
                    archiveChipsStickyBg: def.canvasColor || '#FAF8F6',
                    primaryColor: def.primaryColor || '#BA566F',
                    accentColor: def.primaryDarkColor || '#9C4258',
                    inkColor: def.inkColor || '#272023',
                    mutedColor: def.mutedColor || '#5C4F54',
                    lineColor: def.lineColor || '#E8E0E3',
                  }
            }
          />
        )}

      {/* Layout — Distinct structural architecture per Marketplace theme */}
      {isMegaBazaar ? (
        /* MegaBazaar: NO Sidebar · Full-Width Top Filter Bar + 5-Col Dense Grid OR Flash Deal List */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-black uppercase tracking-wider text-slate-400">Quick:</span>
              {[
                { label: 'Under ৳500', min: '', max: '500' },
                { label: '৳500 – ৳1,500', min: '500', max: '1500' },
                { label: '৳1,500+', min: '1500', max: '' },
              ].map((r) => {
                const active = filters.minPrice === r.min && filters.maxPrice === r.max;
                return (
                  <button
                    key={r.label}
                    type="button"
                    onClick={() =>
                      updateFilters({
                        minPrice: active ? '' : r.min,
                        maxPrice: active ? '' : r.max,
                      })
                    }
                    className={`rounded-md border px-2.5 py-1 font-bold transition ${
                      active
                        ? 'border-[#EE4D2D] bg-[#EE4D2D] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-[#EE4D2D]'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => updateFilters({ inStock: filters.inStock === 'true' ? '' : 'true' })}
                className={`rounded-md border px-2.5 py-1 font-bold transition ${
                  filters.inStock === 'true'
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-500'
                }`}
              >
                In Stock Only
              </button>
              {(filters.minPrice || filters.maxPrice || filters.inStock || filters.q || filters.brand) && (
                <button type="button" onClick={resetFilters} className="ml-1 font-black text-[#EE4D2D] hover:underline">
                  Reset
                </button>
              )}
            </div>
            <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setMbView('grid')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-bold ${
                  mbView === 'grid' ? 'bg-[#EE4D2D] text-white' : 'text-slate-600'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> 5-Col
              </button>
              <button
                type="button"
                onClick={() => setMbView('list')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-bold ${
                  mbView === 'list' ? 'bg-[#EE4D2D] text-white' : 'text-slate-600'
                }`}
              >
                <List className="h-3.5 w-3.5" /> Flash List
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {[...Array(10)].map((_, i) => <ProductSkeleton key={i} />)}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white p-12 text-center">
              <Search className="mx-auto mb-3 h-10 w-10 text-[#EE4D2D]/60" />
              <h3 className="text-lg font-black text-slate-900">No flash deals match</h3>
              <button type="button" onClick={resetFilters} className="mt-4 rounded-md bg-[#EE4D2D] px-6 py-2 text-xs font-black text-white">
                Reset Filters
              </button>
            </div>
          ) : mbView === 'list' ? (
            <div className="space-y-2.5">
              {products.map((product) => <MegaBazaarListRow key={product._id} product={product} />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {products.map((product) => <ProductCard key={product._id} product={product} />)}
            </div>
          )}

          <div ref={loadMoreRef} className="mt-6 flex flex-col items-center justify-center gap-3">
            {hasNextPage && (
              <button type="button" disabled={isFetchingNextPage} onClick={() => fetchNextPage()} className="rounded-md bg-[#EE4D2D] px-7 py-2.5 text-xs font-black uppercase text-white">
                {isFetchingNextPage ? 'Loading...' : 'Load More Flash Deals'}
              </button>
            )}
          </div>
        </div>
      ) : isCircuitPro ? (
        /* CircuitPro Electro: Crisp White Sticky Filter Sidebar + Grid / List Archive */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="hidden lg:sticky lg:top-28 lg:col-span-3 lg:block lg:max-h-[calc(100vh-8rem)] lg:self-start lg:overflow-y-auto lg:pr-1">
            <FilterSidebar
              categories={categories}
              brands={brands}
              filters={filters}
              onChange={updateFilters}
              onReset={resetFilters}
            />
          </aside>

          <div className="space-y-4 lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAEAEA] bg-[#F8F8F8] px-4 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-[#333E48]">
                  Showing {products.length} of {pagination.total} results
                </span>
                {(filters.category || filters.brand || filters.q || filters.minPrice || filters.maxPrice || filters.inStock) && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="rounded-full border border-[#EAEAEA] bg-white px-2.5 py-0.5 font-bold text-[#0062BD] hover:border-[#FED700] hover:bg-[#FFFBEB]"
                  >
                    Clear Filters ×
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1 rounded-full border border-[#EAEAEA] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setCpView('grid')}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-bold transition ${
                    cpView === 'grid' ? 'bg-[#FED700] text-[#333E48]' : 'text-[#5A6570] hover:text-[#333E48]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" /> Grid
                </button>
                <button
                  type="button"
                  onClick={() => setCpView('list')}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-bold transition ${
                    cpView === 'list' ? 'bg-[#FED700] text-[#333E48]' : 'text-[#5A6570] hover:text-[#333E48]'
                  }`}
                >
                  <List className="h-3.5 w-3.5" /> List
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className={shopGridClass}>
                {[...Array(8)].map((_, i) => <ProductSkeleton key={i} />)}
              </div>
            ) : isError ? (
              <div className="rounded-xl border border-[#EAEAEA] bg-[#FFFBEB] p-8 text-center text-sm text-[#333E48]">
                Unable to load products right now. Please try refreshing the page.
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-2xl border border-[#EAEAEA] bg-white p-12 text-center">
                <Search className="mx-auto mb-3 h-10 w-10 text-[#FED700]" />
                <h3 className="text-lg font-extrabold text-[#333E48]">No matching products found</h3>
                <p className="mt-1 text-sm text-[#76808A]">
                  Try adjusting your category, price range, or search keyword.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="cp-btn-electro mt-5 rounded-full px-6 py-2.5 text-xs font-extrabold"
                >
                  Reset All Filters
                </button>
              </div>
            ) : cpView === 'list' ? (
              <div className="space-y-3">
                {products.map((product) => (
                  <ElectroListRow key={product._id} product={product} />
                ))}
              </div>
            ) : (
              <>
                <div className={shopGridClass}>
                  {products.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>
                {isFetchingNextPage && (
                  <div className={`mt-5 ${shopGridClass}`}>
                    {[...Array(4)].map((_, i) => (
                      <ProductSkeleton key={`cp-next-${i}`} />
                    ))}
                  </div>
                )}
              </>
            )}

            <div ref={loadMoreRef} className="mt-6 flex flex-col items-center justify-center gap-3">
              {hasNextPage ? (
                <button
                  type="button"
                  disabled={isFetchingNextPage}
                  onClick={() => fetchNextPage()}
                  className="cp-btn-electro rounded-full px-7 py-2.5 text-xs font-extrabold uppercase tracking-wider disabled:opacity-50"
                >
                  {isFetchingNextPage ? 'Loading more...' : 'Load More Products'}
                </button>
              ) : products.length > 0 ? (
                <p className="text-xs font-medium text-[#76808A]">
                  Showing all {products.length} {products.length === 1 ? 'product' : 'products'}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : isKasa ? (
        /* KASA Atelier: Sidebar-less Full-Width Editorial Gallery / Pair Switcher */
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 text-[11px]">
            <div className="flex items-center gap-3 text-[#766A5E]">
              <span className="font-semibold uppercase tracking-[0.18em]">
                {products.length} of {pagination.total} Pieces Displayed
              </span>
              {(filters.category || filters.brand || filters.q || filters.minPrice || filters.maxPrice || filters.inStock) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="border-b border-[#B85D3B] font-semibold uppercase tracking-[0.14em] text-[#B85D3B]"
                >
                  Clear All
                </button>
              )}
            </div>
            <div className="flex items-center gap-1 rounded-[3px] border border-[#E5DDD2] bg-[#FFFDF9] p-0.5">
              <button
                type="button"
                onClick={() => setKasaView('gallery')}
                className={`inline-flex items-center gap-1.5 rounded-[2px] px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition ${
                  kasaView === 'gallery' ? 'bg-[#231F1B] text-[#F7F3ED]' : 'text-[#766A5E] hover:text-[#2A241E]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Gallery
              </button>
              <button
                type="button"
                onClick={() => setKasaView('pair')}
                className={`inline-flex items-center gap-1.5 rounded-[2px] px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] transition ${
                  kasaView === 'pair' ? 'bg-[#231F1B] text-[#F7F3ED]' : 'text-[#766A5E] hover:text-[#2A241E]'
                }`}
              >
                <List className="h-3.5 w-3.5" /> Editorial 2-Col
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="aspect-[4/5] animate-pulse rounded-[6px] bg-[#EFE9DF]" />
              ))}
            </div>
          ) : isError ? (
            <div className="rounded-[6px] border border-[#E5DDD2] bg-[#FFFDF9] p-10 text-center text-sm text-[#6E6256]">
              Unable to load our collection right now. Please refresh in a moment.
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-[6px] border border-dashed border-[#D8CEC0] bg-[#FFFDF9] p-14 text-center">
              <p className="kasa-serif text-3xl font-light text-[#2A241E]">No pieces match your filter.</p>
              <p className="mt-2 text-xs text-[#766A5E]">Explore other rooms or reset your selections.</p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 rounded-[3px] bg-[#231F1B] px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F7F3ED] hover:bg-[#B85D3B]"
              >
                View All Pieces
              </button>
            </div>
          ) : (
            <>
              <div className={kasaView === 'pair' ? 'grid grid-cols-1 gap-8 sm:grid-cols-2' : 'grid grid-cols-2 gap-5 sm:gap-7 lg:grid-cols-3'}>
                {products.map((product) => (
                  <KasaEditorialCard key={product._id} product={product} />
                ))}
              </div>
              {isFetchingNextPage && (
                <div className="mt-6 grid grid-cols-2 gap-6 lg:grid-cols-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="aspect-[4/5] animate-pulse rounded-[6px] bg-[#EFE9DF]" />
                  ))}
                </div>
              )}
            </>
          )}

          <div ref={loadMoreRef} className="mt-8 flex justify-center">
            {hasNextPage ? (
              <button
                type="button"
                disabled={isFetchingNextPage}
                onClick={() => fetchNextPage()}
                className="rounded-[3px] border border-[#2A241E] px-9 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#2A241E] transition hover:bg-[#231F1B] hover:text-[#F7F3ED] disabled:opacity-50"
              >
                {isFetchingNextPage ? 'Loading...' : 'Load More Editions'}
              </button>
            ) : products.length > 0 ? (
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#8A7D6F]">
                End of Archive · {products.length} Pieces
              </p>
            ) : null}
          </div>
        </div>
      ) : isFolio ? (
        /* Folio & Quill: Library Index Sidebar + Catalog Ledger (default) / Bookshelf Grid Toggle */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="hidden lg:sticky lg:top-28 lg:col-span-3 lg:block lg:max-h-[calc(100vh-8rem)] lg:self-start lg:overflow-y-auto lg:pr-1">
            <FilterSidebar
              categories={categories}
              brands={brands}
              filters={filters}
              onChange={updateFilters}
              onReset={resetFilters}
            />
          </aside>

          <div className="space-y-4 lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-[#DFD9CC] bg-[#F6F1E5] px-4 py-2.5 text-xs">
              <div className="flex items-center gap-3">
                <span className="font-bold uppercase tracking-[0.14em] text-[#1E3F35]">
                  Showing {products.length} of {pagination.total} Editions
                </span>
                {(filters.category || filters.brand || filters.q || filters.minPrice || filters.maxPrice || filters.inStock) && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="font-bold text-[#9B2C2C] hover:underline"
                  >
                    Clear ×
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1 rounded-[2px] border border-[#DFD9CC] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setFolioView('ledger')}
                  className={`inline-flex items-center gap-1 rounded-[2px] px-3 py-1 font-bold uppercase tracking-[0.12em] transition ${
                    folioView === 'ledger' ? 'bg-[#1E3F35] text-[#FBF9F4]' : 'text-[#585E58] hover:text-[#1E3F35]'
                  }`}
                >
                  <List className="h-3.5 w-3.5" /> Ledger
                </button>
                <button
                  type="button"
                  onClick={() => setFolioView('grid')}
                  className={`inline-flex items-center gap-1 rounded-[2px] px-3 py-1 font-bold uppercase tracking-[0.12em] transition ${
                    folioView === 'grid' ? 'bg-[#1E3F35] text-[#FBF9F4]' : 'text-[#585E58] hover:text-[#1E3F35]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" /> Shelf
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => <div key={i} className="h-36 animate-pulse rounded-[3px] bg-[#EDE7D9]" />)}
              </div>
            ) : isError ? (
              <div className="rounded-[3px] border border-[#DFD9CC] bg-[#F6F1E5] p-8 text-center text-sm text-[#1E3F35]">
                Unable to reach the catalog shelves right now. Please refresh shortly.
              </div>
            ) : products.length === 0 ? (
              <div className="folio-plate-frame rounded-[3px] bg-white p-12 text-center">
                <p className="folio-serif text-2xl font-bold text-[#1E3F35]">No volumes matched your query.</p>
                <p className="mt-1 text-xs text-[#666B66]">Try clearing filters or browsing another genre.</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 rounded-[2px] bg-[#1E3F35] px-6 py-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#FBF9F4] hover:bg-[#9B2C2C]"
                >
                  Reset Catalog Filters
                </button>
              </div>
            ) : folioView === 'ledger' ? (
              <div className="space-y-3">
                {products.map((product) => (
                  <FolioLedgerRow key={product._id} product={product} />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            )}

            <div ref={loadMoreRef} className="mt-6 flex justify-center">
              {hasNextPage ? (
                <button
                  type="button"
                  disabled={isFetchingNextPage}
                  onClick={() => fetchNextPage()}
                  className="rounded-[2px] bg-[#1E3F35] px-7 py-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#FBF9F4] hover:bg-[#9B2C2C] disabled:opacity-50"
                >
                  {isFetchingNextPage ? 'Fetching Shelves...' : 'Load More Editions'}
                </button>
              ) : products.length > 0 ? (
                <p className="folio-serif text-xs italic text-[#666B66]">
                  Showing all {products.length} cataloged {products.length === 1 ? 'edition' : 'editions'}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : isTechMall ? (
        /* NexTech Mall: Dark Sticky Left Spec Sidebar + Spec-Sheet Comparison Rows (default) / Grid toggle */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="hidden lg:sticky lg:top-28 lg:col-span-3 lg:block lg:self-start">
            <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0F172A] p-4 text-slate-200 [&_button]:text-slate-300 [&_div.bg-white]:border-0 [&_div.bg-white]:bg-transparent [&_div.bg-white]:p-0 [&_h3]:text-cyan-400 [&_h4]:text-slate-400 [&_input]:border-slate-700 [&_input]:bg-slate-900 [&_input]:text-white [&_label]:text-slate-300">
              <FilterSidebar
                categories={categories}
                brands={brands}
                filters={filters}
                onChange={updateFilters}
                onReset={resetFilters}
              />
            </div>
          </aside>

          <div className="space-y-4 lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-mono text-xs">
              <span className="font-bold text-slate-700">
                DISPLAYING {products.length} / {pagination.total} UNITS
              </span>
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setTmView('spec')}
                  className={`inline-flex items-center gap-1 rounded-md px-3 py-1 font-bold ${
                    tmView === 'spec' ? 'bg-[#0F172A] text-cyan-400' : 'text-slate-600'
                  }`}
                >
                  <List className="h-3.5 w-3.5" /> Spec Sheet
                </button>
                <button
                  type="button"
                  onClick={() => setTmView('grid')}
                  className={`inline-flex items-center gap-1 rounded-md px-3 py-1 font-bold ${
                    tmView === 'grid' ? 'bg-[#0F172A] text-cyan-400' : 'text-slate-600'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" /> Grid
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => <div key={i} className="h-40 animate-pulse rounded-xl bg-slate-200" />)}
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-xl border border-slate-300 bg-white p-12 text-center">
                <Search className="mx-auto mb-3 h-10 w-10 text-[#2563EB]/60" />
                <h3 className="font-mono text-base font-bold text-[#0F172A]">NO_MATCHING_SPECS</h3>
                <button type="button" onClick={resetFilters} className="mt-4 rounded-lg bg-[#2563EB] px-6 py-2 font-mono text-xs font-bold text-white">
                  RESET_QUERY
                </button>
              </div>
            ) : tmView === 'spec' ? (
              <div className="space-y-3">
                {products.map((product) => <TechMallSpecRow key={product._id} product={product} />)}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
                {products.map((product) => <ProductCard key={product._id} product={product} />)}
              </div>
            )}

            <div ref={loadMoreRef} className="mt-6 flex justify-center">
              {hasNextPage && (
                <button type="button" disabled={isFetchingNextPage} onClick={() => fetchNextPage()} className="rounded-lg bg-[#0F172A] px-7 py-2.5 font-mono text-xs font-bold text-cyan-400">
                  {isFetchingNextPage ? 'LOADING...' : 'LOAD_MORE_UNITS'}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : isVelvetMart ? (
        /* VelvetMart Prime: NO Sidebar · Visual Circular Strip + 2-Col Spotlight Featured + 4-Col Grid */
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-full border border-indigo-100 bg-white px-5 py-2.5 shadow-2xs text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => updateFilters({ inStock: filters.inStock === 'true' ? '' : 'true' })}
                className={`rounded-full px-3.5 py-1 font-bold transition ${
                  filters.inStock === 'true' ? 'bg-[#3730A3] text-white' : 'bg-[#F8F9FC] text-zinc-700 hover:bg-[#EEF2FF]'
                }`}
              >
                Ready to Ship
              </button>
              <button
                type="button"
                onClick={() => updateFilters({ sort: 'popular' })}
                className={`rounded-full px-3.5 py-1 font-bold transition ${
                  filters.sort === 'popular' ? 'bg-[#D97706] text-white' : 'bg-[#F8F9FC] text-zinc-700 hover:bg-[#FEF3C7]'
                }`}
              >
                Prime Favorites
              </button>
              <button
                type="button"
                onClick={() => updateFilters({ sort: 'price_asc' })}
                className={`rounded-full px-3.5 py-1 font-bold transition ${
                  filters.sort === 'price_asc' ? 'bg-[#3730A3] text-white' : 'bg-[#F8F9FC] text-zinc-700 hover:bg-[#EEF2FF]'
                }`}
              >
                Lowest Price
              </button>
            </div>
            <span className="font-semibold text-zinc-500">{pagination.total} Curated Picks</span>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[...Array(8)].map((_, i) => <ProductSkeleton key={i} />)}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-[28px] border border-indigo-100 bg-white p-12 text-center">
              <Search className="mx-auto mb-3 h-10 w-10 text-[#3730A3]/50" />
              <h3 className="font-serif text-xl font-bold text-zinc-900">No items match your search</h3>
              <button type="button" onClick={resetFilters} className="mt-4 rounded-full bg-[#3730A3] px-6 py-2.5 text-xs font-bold text-white">
                Show All Picks
              </button>
            </div>
          ) : (
            <>
              {/* First 2 items displayed as Wide Editorial Spotlight Cards */}
              {products.length >= 2 && (
                <div className="grid gap-5 lg:grid-cols-2">
                  {products.slice(0, 2).map((product) => (
                    <VelvetMartSpotlightCard key={product._id} product={product} />
                  ))}
                </div>
              )}

              {/* Remaining items in spacious 4-column boutique grid */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {(products.length >= 2 ? products.slice(2) : products).map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            </>
          )}

          <div ref={loadMoreRef} className="mt-6 flex justify-center">
            {hasNextPage && (
              <button type="button" disabled={isFetchingNextPage} onClick={() => fetchNextPage()} className="rounded-full bg-[#3730A3] px-8 py-3 text-xs font-bold uppercase tracking-wider text-white">
                {isFetchingNextPage ? 'Loading...' : 'Explore More'}
              </button>
            )}
          </div>
        </div>
      ) : (
      <div
        className={`grid grid-cols-1 gap-8 ${(isCitrus && ctr.archiveSidebarPosition === 'hidden') || (isRose && def.archiveShowFilterSidebar === false) ? 'lg:grid-cols-1' : 'lg:grid-cols-4'}`}
        style={
          isCitrus
            ? {
                '--citrus-arch-title-size': `${Number(ctr.archiveCardTitleSize) || 14}px`,
                '--citrus-arch-price-size': `${Number(ctr.archiveCardPriceSize) || 15}px`,
                '--citrus-arch-gap-mobile': `${Math.min(10, Math.max(4, Number(ctr.archiveGridGap ?? 20)))}px`,
                '--citrus-arch-gap-desktop': `${Math.max(6, Number(ctr.archiveGridGap ?? 20))}px`,
              }
            : isRose
            ? {
                '--rose-arch-gap-mobile': `${Math.min(14, Math.max(4, Number(def.archiveGridGap ?? 20)))}px`,
                '--rose-arch-gap-desktop': `${Math.max(6, Number(def.archiveGridGap ?? 20))}px`,
              }
            : undefined
        }
      >
        {isRose && (
          <style>{`
            .rose-archive-grid {
              gap: var(--rose-arch-gap-mobile, 12px) !important;
            }
            @media (min-width: 640px) {
              .rose-archive-grid {
                gap: var(--rose-arch-gap-desktop, 20px) !important;
              }
            }
          `}</style>
        )}
        {isCitrus && (
          <style>{`
            .citrus-archive-grid {
              gap: var(--citrus-arch-gap-mobile, 10px) !important;
            }
            @media (min-width: 640px) {
              .citrus-archive-grid {
                gap: var(--citrus-arch-gap-desktop, 20px) !important;
              }
            }
            .citrus-archive-grid a h3,
            .citrus-archive-grid .line-clamp-2,
            .citrus-archive-grid .line-clamp-1 {
              font-size: var(--citrus-arch-title-size) !important;
            }
            .citrus-archive-grid .font-bold.text-ink,
            .citrus-archive-grid .font-extrabold.text-ink {
              font-size: var(--citrus-arch-price-size);
            }
          `}</style>
        )}
        {!(isCitrus && ctr.archiveSidebarPosition === 'hidden') && !(isRose && def.archiveShowFilterSidebar === false) && (
          <aside className={`hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto lg:pr-1 ${isCitrus && ctr.archiveSidebarPosition === 'right' ? 'lg:order-2' : ''}`}>
            <FilterSidebar
              categories={categories}
              brands={brands}
              filters={filters}
              onChange={updateFilters}
              onReset={resetFilters}
            />
          </aside>
        )}

        <div className={(isCitrus && ctr.archiveSidebarPosition === 'hidden') || (isRose && def.archiveShowFilterSidebar === false) ? 'lg:col-span-1' : isCitrus && ctr.archiveSidebarPosition === 'right' ? 'lg:order-1 lg:col-span-3' : 'lg:col-span-3'}>
          {isLoading ? (
            <div className={`${shopGridClass} ${isCitrus ? 'citrus-archive-grid' : isRose ? 'rose-archive-grid' : ''}`}>
              {[...Array(6)].map((_, i) => (
                <ProductSkeleton key={i} />
              ))}
            </div>
          ) : isError ? (
            <div className="rounded-2xl border border-line bg-rose-tint/40 p-8 text-center text-sm text-ink">
              Unable to load products. Make sure your backend server and MongoDB are connected.
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-white p-12 text-center">
              <Search className="mb-3 h-10 w-10 text-rose-brand/50" />
              <h3 className="font-serif text-xl font-semibold text-ink">
                {(isCitrus && ctr.archiveEmptyTitle) || 'No matching pieces'}
              </h3>
              <p className="mt-1 text-sm text-ink-muted">
                {(isCitrus && ctr.archiveEmptySubtitle) || 'Try adjusting your filters or searching with a different keyword.'}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-full bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <>
              <div
                className={`${shopGridClass} ${isCitrus ? 'citrus-archive-grid' : isRose ? 'rose-archive-grid' : ''}`}
              >
                {products.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    overrideStyle={
                      isCitrus
                        ? ctr.archiveCardStyle || 'theme-default'
                        : isRose
                        ? def.archiveProductCardStyle || 'theme-default'
                        : null
                    }
                  />
                ))}
              </div>

              {isFetchingNextPage && (
                <div className={`mt-6 ${shopGridClass}`}>
                  {[...Array(3)].map((_, i) => (
                    <ProductSkeleton key={`next-${i}`} />
                  ))}
                </div>
              )}

              <div ref={loadMoreRef} className="mt-8 flex flex-col items-center justify-center gap-3">
                {hasNextPage ? (
                  <button
                    type="button"
                    disabled={isFetchingNextPage}
                    onClick={() => fetchNextPage()}
                    className="rounded-full border border-line bg-white px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink transition hover:border-rose-brand hover:text-rose-brand disabled:opacity-50"
                  >
                    {isFetchingNextPage ? 'Loading more...' : 'Load More Products'}
                  </button>
                ) : (
                  <p className="text-xs font-medium text-ink-muted">
                    Showing all {products.length} {products.length === 1 ? 'item' : 'items'}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      )}

      {/* Mobile Filter Drawer via Portal */}
      {mobileFiltersOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[9998] flex lg:hidden">
            <div
              className="animate-backdrop-in fixed inset-0 bg-ink/50 backdrop-blur-xs"
              onClick={() => setMobileFiltersOpen(false)}
            />
            <aside className="animate-drawer-right relative ml-auto flex h-full w-80 max-w-[85vw] flex-col bg-canvas shadow-2xl">
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-canvas/95 px-4 py-3.5 backdrop-blur-sm">
                <span className="font-serif text-lg font-semibold text-ink">Filter Products</span>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink hover:border-rose-brand hover:text-rose-brand"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 pb-10">
                <FilterSidebar
                  categories={categories}
                  brands={brands}
                  filters={filters}
                  onChange={(patch) => {
                    updateFilters(patch);
                    setMobileFiltersOpen(false);
                  }}
                  onReset={() => {
                    resetFilters();
                    setMobileFiltersOpen(false);
                  }}
                />
              </div>
            </aside>
          </div>,
          document.body
        )}
    </div>
  );
}
