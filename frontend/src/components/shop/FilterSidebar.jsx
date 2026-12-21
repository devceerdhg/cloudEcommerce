import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useAdminMockStore } from '../../store/adminMockStore';
import { getThemePageMeta } from '../../utils/themePageStyles';

export function FilterSidebar({
  categories = [],
  brands = [],
  filters,
  onChange,
  onReset,
}) {
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const meta = getThemePageMeta(activeTheme);
  const isFashion = activeTheme === 'fashion';
  const [minInput, setMinInput] = useState(filters.minPrice || '');
  const [maxInput, setMaxInput] = useState(filters.maxPrice || '');

  useEffect(() => {
    setMinInput(filters.minPrice || '');
    setMaxInput(filters.maxPrice || '');
  }, [filters.minPrice, filters.maxPrice]);

  const selectedBrands = filters.brand ? filters.brand.split(',').filter(Boolean) : [];

  const toggleBrand = (brandName) => {
    const next = selectedBrands.includes(brandName)
      ? selectedBrands.filter((b) => b !== brandName)
      : [...selectedBrands, brandName];
    onChange({ brand: next.join(','), page: 1 });
  };

  const applyPriceFilter = (e) => {
    e.preventDefault();
    let min = String(minInput).trim();
    let max = String(maxInput).trim();
    if (min !== '' && max !== '' && Number(min) > Number(max)) {
      const tmp = min;
      min = max;
      max = tmp;
      setMinInput(min);
      setMaxInput(max);
    }
    onChange({
      minPrice: min,
      maxPrice: max,
      page: 1,
    });
  };

  const handleReset = () => {
    setMinInput('');
    setMaxInput('');
    onReset();
  };

  return (
    <div className={`space-y-6 p-5 ${meta.filterCardClass}`}>
      <div className="flex items-center justify-between border-b border-line pb-3.5">
        <h3 className={`text-xs font-bold uppercase text-ink ${isFashion ? 'tracking-[0.22em]' : 'tracking-[0.16em]'}`}>
          Refine By
        </h3>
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
              className={`w-full px-3 py-2 text-left transition ${
                !filters.category ? meta.filterItemActive : meta.filterItemInactive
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
                className={`w-full px-3 py-2 text-left transition ${
                  filters.category === cat.slug ? meta.filterItemActive : meta.filterItemInactive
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
              className={`w-full px-3 py-2 text-sm outline-none ${meta.inputClass}`}
            />
            <input
              type="number"
              min="0"
              placeholder="Max"
              value={maxInput}
              onChange={(e) => setMaxInput(e.target.value)}
              className={`w-full px-3 py-2 text-sm outline-none ${meta.inputClass}`}
            />
          </div>
          <button
            type="submit"
            className={`w-full py-2 text-xs font-semibold uppercase tracking-wider transition ${meta.buttonPrimary}`}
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
          />
          <span>In Stock Only</span>
        </label>
      </div>
    </div>
  );
}
