import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal, X, Search } from 'lucide-react';
import { categoryApi } from '../../api/category.api';
import { productApi } from '../../api/product.api';
import { ProductCard } from '../../components/shop/ProductCard';
import { ProductSkeleton } from '../../components/shop/ProductSkeleton';
import { FilterSidebar } from '../../components/shop/FilterSidebar';
import { SHOP_HEADER_IMAGE } from '../../utils/defaultImages';

export function ShopPage() {
  const { slug: routeCategorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filters = {
    q: searchParams.get('q') || '',
    category: routeCategorySlug || searchParams.get('category') || '',
    brand: searchParams.get('brand') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    inStock: searchParams.get('inStock') || '',
    sort: searchParams.get('sort') || 'newest',
    page: Number(searchParams.get('page')) || 1,
    limit: 12,
  };

  const updateFilters = (patch) => {
    const next = { ...filters, ...patch };
    const params = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (k === 'limit') return;
      if (k === 'category' && routeCategorySlug && v === routeCategorySlug) return;
      if (v !== '' && v !== null && v !== undefined && !(k === 'page' && v === 1)) {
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

  const { data, isLoading, isError } = useQuery({
    queryKey: ['products', filters],
    queryFn: () => productApi.getProducts(filters),
  });

  const products = data?.products || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };
  const brands = data?.filtersMeta?.brands || [];
  const activeCategory = categories.find((c) => c.slug === filters.category);

  return (
    <div className="space-y-6">
      {/* Visual Category / Catalog Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-line bg-ink">
        <img
          src={activeCategory?.image || SHOP_HEADER_IMAGE}
          alt={activeCategory?.name || 'All Products'}
          className="h-36 w-full object-cover opacity-55 sm:h-48"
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

      {/* Controls Bar */}
      <div className="flex items-center justify-end gap-2.5 border-b border-line pb-4">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-line bg-white px-4 text-xs font-semibold uppercase tracking-wider text-ink sm:flex-none lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-rose-brand" /> Filters
          </button>

          <select
            value={filters.sort}
            onChange={(e) => updateFilters({ sort: e.target.value, page: 1 })}
            className="h-10 flex-1 rounded-full border border-line bg-white px-4 text-xs font-semibold text-ink outline-none focus:border-rose-brand sm:flex-none"
          >
            <option value="newest">Newest Arrivals</option>
            <option value="popular">Most Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>

      {/* Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
        <aside className="hidden lg:block">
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
            <div className="grid grid-cols-2 gap-3.5 sm:gap-6 xl:grid-cols-3">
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
              <div className="grid grid-cols-2 gap-3.5 sm:gap-6 xl:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => updateFilters({ page: pagination.page - 1 })}
                    className="rounded-full border border-line bg-white px-5 py-2 text-xs font-semibold uppercase tracking-wider text-ink transition hover:border-ink disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <span className="text-xs font-medium text-ink-muted">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => updateFilters({ page: pagination.page + 1 })}
                    className="rounded-full border border-line bg-white px-5 py-2 text-xs font-semibold uppercase tracking-wider text-ink transition hover:border-ink disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="animate-backdrop-in fixed inset-0 bg-ink/45 backdrop-blur-xs"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="animate-drawer-right relative ml-auto h-full w-80 max-w-[85vw] overflow-y-auto bg-canvas p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
              <span className="font-serif text-lg font-semibold text-ink">Filter Products</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-rose-tint"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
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
        </div>
      )}
    </div>
  );
}
