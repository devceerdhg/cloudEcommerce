import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, RotateCcw } from 'lucide-react';
import { attributeApi } from '../../api/attribute.api';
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
  const [expandedCatIds, setExpandedCatIds] = useState(() => new Set());

  const { data: filterableAttributes = [] } = useQuery({
    queryKey: ['attributes', 'filterable'],
    queryFn: () => attributeApi.getPublicAttributes({ filterable: 'true' }),
    staleTime: 60000,
  });

  const toggleAttributeTerm = (attrSlug, termSlug) => {
    const raw = filters[attrSlug] || '';
    const selected = raw ? String(raw).split(',').filter(Boolean) : [];
    const next = selected.includes(termSlug)
      ? selected.filter((s) => s !== termSlug)
      : [...selected, termSlug];
    onChange({ [attrSlug]: next.join(','), page: 1 });
  };

  // Build recursive category tree (supports unlimited nesting depth)
  const categoryTree = useMemo(() => {
    const byId = new Map(categories.map((c) => [String(c._id), c]));
    const childrenMap = new Map();
    const roots = [];

    categories.forEach((c) => {
      const pid = c.parentId ? String(c.parentId._id || c.parentId) : null;
      if (pid && byId.has(pid)) {
        if (!childrenMap.has(pid)) childrenMap.set(pid, []);
        childrenMap.get(pid).push(c);
      } else {
        roots.push(c);
      }
    });

    const buildNodes = (list, visited = new Set()) =>
      list.map((node) => {
        const id = String(node._id);
        if (visited.has(id)) return { ...node, children: [] };
        const nextVisited = new Set(visited);
        nextVisited.add(id);
        return {
          ...node,
          children: buildNodes(childrenMap.get(id) || [], nextVisited),
        };
      });

    return buildNodes(roots);
  }, [categories]);

  // Auto-expand ancestor categories when a nested category is active
  useEffect(() => {
    if (!filters.category || !categories.length) return;
    const bySlug = categories.find((c) => c.slug === filters.category);
    if (!bySlug) return;
    const byId = new Map(categories.map((c) => [String(c._id), c]));
    const ancestors = [];
    let cur = bySlug.parentId ? String(bySlug.parentId._id || bySlug.parentId) : null;
    const guard = new Set();
    while (cur && !guard.has(cur) && byId.has(cur)) {
      guard.add(cur);
      ancestors.push(cur);
      const next = byId.get(cur).parentId;
      cur = next ? String(next._id || next) : null;
    }
    if (ancestors.length > 0) {
      setExpandedCatIds((prev) => {
        const next = new Set(prev);
        ancestors.forEach((id) => next.add(id));
        return next;
      });
    }
  }, [filters.category, categories]);

  const toggleCatExpand = (id) => {
    setExpandedCatIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderCategoryNode = (node, depth = 0) => {
    const id = String(node._id);
    const hasChildren = Array.isArray(node.children) && node.children.length > 0;
    const isExpanded = expandedCatIds.has(id);
    const isActive = filters.category === node.slug;

    return (
      <li key={id}>
        <div
          className="flex items-center gap-0.5"
          style={depth > 0 ? { paddingLeft: `${Math.min(depth * 14, 70)}px` } : undefined}
        >
          {hasChildren ? (
            <button
              type="button"
              onClick={() => toggleCatExpand(id)}
              aria-label={isExpanded ? 'Collapse subcategories' : 'Expand subcategories'}
              className="flex h-7 w-6 shrink-0 items-center justify-center rounded-md text-ink-muted transition hover:bg-black/5 hover:text-ink"
            >
              {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            </button>
          ) : (
            <span className="w-6 shrink-0" />
          )}
          <button
            type="button"
            onClick={() => onChange({ category: node.slug, page: 1 })}
            className={`min-w-0 flex-1 truncate px-2.5 py-1.5 text-left transition ${
              depth > 0 ? 'text-[13px]' : 'text-sm'
            } ${isActive ? meta.filterItemActive : meta.filterItemInactive}`}
          >
            {node.name}
          </button>
        </div>

        {hasChildren && isExpanded && (
          <ul className="mt-0.5 space-y-0.5 border-l border-line/70 pl-1" style={{ marginLeft: `${Math.min(depth * 14, 70) + 12}px` }}>
            {node.children.map((child) => renderCategoryNode(child, 0))}
          </ul>
        )}
      </li>
    );
  };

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
          {categoryTree.map((cat) => renderCategoryNode(cat, 0))}
        </ul>
      </div>

      {/* Global Filterable Attributes (e.g. Material, Stone Type) */}
      {filterableAttributes.map((attr) => {
        const terms = Array.isArray(attr.terms) ? attr.terms : [];
        if (terms.length === 0) return null;
        const rawVal = filters[attr.slug] || '';
        const selected = rawVal ? String(rawVal).split(',').filter(Boolean) : [];
        return (
          <div key={attr._id || attr.slug}>
            <div className="mb-2.5 flex items-center justify-between">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                {attr.name}
              </h4>
              {selected.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChange({ [attr.slug]: '', page: 1 })}
                  className="text-[10px] font-semibold text-rose-brand hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="max-h-48 space-y-2 overflow-y-auto pr-1 text-sm">
              {terms.map((term) => {
                const checked = selected.includes(term.slug);
                return (
                  <label
                    key={term.slug}
                    className="flex cursor-pointer items-center gap-2.5 text-ink hover:text-rose-brand"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAttributeTerm(attr.slug, term.slug)}
                      className="h-4 w-4 rounded accent-rose-brand"
                    />
                    {term.colorHex && (
                      <span
                        className="h-3 w-3 shrink-0 rounded-full border border-black/15"
                        style={{ backgroundColor: term.colorHex }}
                      />
                    )}
                    <span className={checked ? 'font-semibold text-rose-deep' : ''}>
                      {term.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}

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
