import { useState } from 'react';
import { RotateCcw } from 'lucide-react';

export function FilterSidebar({
  categories = [],
  brands = [],
  filters,
  onChange,
  onReset,
}) {
  const [minInput, setMinInput] = useState(filters.minPrice || '');
  const [maxInput, setMaxInput] = useState(filters.maxPrice || '');

  const selectedBrands = filters.brand ? filters.brand.split(',').filter(Boolean) : [];

  const toggleBrand = (brandName) => {
    const next = selectedBrands.includes(brandName)
      ? selectedBrands.filter((b) => b !== brandName)
      : [...selectedBrands, brandName];
    onChange({ brand: next.join(','), page: 1 });
  };

  const applyPriceFilter = (e) => {
    e.preventDefault();
    onChange({
      minPrice: minInput,
      maxPrice: maxInput,
      page: 1,
    });
  };

  const handleReset = () => {
    setMinInput('');
    setMaxInput('');
    onReset();
  };

  return (
    <div className="space-y-6 rounded-2xl border border-line bg-white p-5">
      <div className="flex items-center justify-between border-b border-line pb-3.5">
        <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-ink">Refine By</h3>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-brand hover:text-rose-deep"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>

      {/* Categories */}
      <div>
        <h4 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
          Categories
        </h4>
        <ul className="space-y-1 text-sm">
          <li>
            <button
              type="button"
              onClick={() => onChange({ category: '', page: 1 })}
              className={`w-full rounded-xl px-3 py-2 text-left transition ${
                !filters.category
                  ? 'bg-rose-tint font-semibold text-rose-brand'
                  : 'text-ink-muted hover:bg-canvas hover:text-ink'
              }`}
            >
              All Collections
            </button>
          </li>
          {categories.map((cat) => (
            <li key={cat._id}>
              <button
                type="button"
                onClick={() => onChange({ category: cat.slug, page: 1 })}
                className={`w-full rounded-xl px-3 py-2 text-left transition ${
                  filters.category === cat.slug
                    ? 'bg-rose-tint font-semibold text-rose-brand'
                    : 'text-ink-muted hover:bg-canvas hover:text-ink'
                }`}
              >
                {cat.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Price Range */}
      <div>
        <h4 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
          Price Range (৳)
        </h4>
        <form onSubmit={applyPriceFilter} className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="0"
              placeholder="Min"
              value={minInput}
              onChange={(e) => setMinInput(e.target.value)}
              className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-rose-brand"
            />
            <input
              type="number"
              min="0"
              placeholder="Max"
              value={maxInput}
              onChange={(e) => setMaxInput(e.target.value)}
              className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-rose-brand"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-full bg-ink py-2 text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand"
          >
            Apply Price
          </button>
        </form>
      </div>

      {/* Brands */}
      {brands.length > 0 && (
        <div>
          <h4 className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
            Brands
          </h4>
          <div className="max-h-44 space-y-2 overflow-y-auto pr-1 text-sm">
            {brands.map((brandName) => (
              <label key={brandName} className="flex cursor-pointer items-center gap-2.5 text-ink">
                <input
                  type="checkbox"
                  checked={selectedBrands.includes(brandName)}
                  onChange={() => toggleBrand(brandName)}
                  className="h-4 w-4 rounded border-line accent-rose-brand"
                />
                <span>{brandName}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Availability */}
      <div className="border-t border-line pt-4">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
          <input
            type="checkbox"
            checked={filters.inStock === 'true'}
            onChange={(e) => onChange({ inStock: e.target.checked ? 'true' : '', page: 1 })}
            className="h-4 w-4 rounded border-line accent-rose-brand"
          />
          <span>In Stock Only</span>
        </label>
      </div>
    </div>
  );
}
