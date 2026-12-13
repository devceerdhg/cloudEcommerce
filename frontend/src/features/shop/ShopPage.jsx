import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { SlidersHorizontal, X, Search } from 'lucide-react';
import { categoryApi } from '../../api/category.api';
import { productApi } from '../../api/product.api';
import { ProductCard } from '../../components/shop/ProductCard';
import { ProductSkeleton } from '../../components/shop/ProductSkeleton';
import { FilterSidebar } from '../../components/shop/FilterSidebar';
import { CustomSelect } from '../../components/common/FormControls';
import { SHOP_HEADER_IMAGE } from '../../utils/defaultImages';
import { trackEvent } from '../../utils/tracker';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_MARKETPLACE_CONFIG } from '../../utils/siteThemeDefaults';

export function ShopPage() {
  const { slug: routeCategorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const loadMoreRef = useRef(null);

  const activeSiteTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const mp = useAdminMockStore((s) => s.siteThemeConfig?.marketplace) || DEFAULT_MARKETPLACE_CONFIG;
  const isMarketplace = activeSiteTheme === 'marketplace';

  const filters = {
    q: searchParams.get('q') || '',
    category: routeCategorySlug || searchParams.get('category') || '',
    brand: searchParams.get('brand') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    inStock: searchParams.get('inStock') || '',
    sort: searchParams.get('sort') || 'newest',
    limit: 12,
  };

  const updateFilters = (patch) => {
    const next = { ...filters, ...patch };
    const params = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (k === 'limit' || k === 'page') return;
      if (k === 'category' && routeCategorySlug && v === routeCategorySlug) return;
      if (v !== '' && v !== null && v !== undefined) {
        params.set(k, String(v));
      }
    });
    setSearchParams(params);
  };

  const resetFilters = () => {
    setSearchParams({});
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

  const shopGridClass = isMarketplace
    ? mp.desktopColumns >= 6
      ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5'
      : 'grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4'
    : 'grid grid-cols-2 gap-3.5 sm:gap-6 xl:grid-cols-3';

  return (
    <div className="space-y-6">
      {/* Visual Category / Catalog Banner */}
      {isMarketplace ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-4 shadow-2xs">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-brand">
              Marketplace Catalog
            </p>
            <h1 className="text-xl font-extrabold text-ink sm:text-2xl">
              {activeCategory?.name || 'All Products'}
            </h1>
            <p className="text-xs text-ink-muted">
              Showing {pagination.total} {pagination.total === 1 ? 'product' : 'products'}
              {filters.q ? ` for "${filters.q}"` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-line bg-canvas px-4 text-xs font-bold text-ink lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-rose-brand" /> Filters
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
      ) : (
        <>
          <div className="relative overflow-hidden rounded-3xl border border-line bg-ink">
            <img
              loading="lazy"
              decoding="async"
              src={activeCategory?.coverImage || activeCategory?.image || SHOP_HEADER_IMAGE}
              alt={activeCategory?.name || 'All Products'}
              style={{ objectPosition: activeCategory?.coverPosition || '50% 50%' }}
              className="h-44 w-full object-cover opacity-60 sm:h-56 lg:h-64"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-ink/85 via-ink/50 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-center px-6 text-canvas sm:px-10">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-rose-tint">
                Maison Rose Catalog
              </p>
              <h1 className="mt-1 font-serif text-3xl font-semibold sm:text-4xl">
                {activeCategory?.name || 'All Products'}
              </h1>
              <p className="mt-1 text-xs text-canvas/80">
                {pagination.total} {pagination.total === 1 ? 'item' : 'items'}
                {filters.q ? ` matching "${filters.q}"` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-b border-line pb-4">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-line bg-white px-4 text-xs font-semibold uppercase tracking-wider text-ink sm:flex-none lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-rose-brand" /> Filters
            </button>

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
          </div>
        </>
      )}

      {/* Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
        <aside className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto lg:pr-1">
          <FilterSidebar
            categories={categories}
            brands={brands}
            filters={filters}
            onChange={updateFilters}
            onReset={resetFilters}
          />
        </aside>

        <div className="lg:col-span-3">
          {isLoading ? (
            <div className={shopGridClass}>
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
              <h3 className="font-serif text-xl font-semibold text-ink">No matching pieces</h3>
              <p className="mt-1 text-sm text-ink-muted">
                Try adjusting your filters or searching with a different keyword.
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
              <div className={shopGridClass}>
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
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
