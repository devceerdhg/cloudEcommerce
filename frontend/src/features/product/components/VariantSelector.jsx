import { useMemo } from 'react';

/**
 * Renders dynamic attribute groups (e.g. RAM, ROM, Color, Size, Material)
 * when variants use `attributes`, or falls back cleanly to legacy variant pills.
 */
export function VariantSelector({ variants = [], selectedVariant, onSelectVariant }) {
  const attributeGroups = useMemo(() => {
    const groupMap = new Map();
    variants.forEach((v) => {
      if (Array.isArray(v.attributes) && v.attributes.length > 0) {
        v.attributes.forEach((attr) => {
          if (!attr?.name || !attr?.value) return;
          if (!groupMap.has(attr.name)) {
            groupMap.set(attr.name, new Set());
          }
          groupMap.get(attr.name).add(attr.value);
        });
      }
    });
    return [...groupMap.entries()].map(([name, valSet]) => ({
      name,
      values: [...valSet],
    }));
  }, [variants]);

  if (!variants || variants.length === 0) return null;

  const getAttrValue = (variant, attrName) =>
    variant?.attributes?.find((a) => a.name === attrName)?.value || '';

  const handleSelectAttribute = (attrName, attrValue) => {
    const currentAttrs = {};
    attributeGroups.forEach((g) => {
      const val = getAttrValue(selectedVariant, g.name);
      if (val) currentAttrs[g.name] = val;
    });
    currentAttrs[attrName] = attrValue;

    // 1. Exact match for all currently selected attributes
    let match = variants.find((v) =>
      attributeGroups.every((g) => {
        const wanted = currentAttrs[g.name];
        return !wanted || getAttrValue(v, g.name) === wanted;
      })
    );

    // 2. Fallback: first in-stock variant with that attribute value, or any variant with it
    if (!match) {
      match =
        variants.find((v) => getAttrValue(v, attrName) === attrValue && v.stock > 0) ||
        variants.find((v) => getAttrValue(v, attrName) === attrValue);
    }

    if (match) {
      onSelectVariant(match);
    }
  };

  if (attributeGroups.length > 0) {
    return (
      <div className="space-y-4">
        {attributeGroups.map((group) => {
          const activeVal = getAttrValue(selectedVariant, group.name);
          const isColorGroup = /color|colour/i.test(group.name);

          return (
            <div key={group.name}>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink">
                {group.name}
                {activeVal ? `: ${activeVal}` : ''}
              </p>
              <div className="flex flex-wrap gap-2">
                {group.values.map((val) => {
                  const isSelected = activeVal === val;
                  const sampleVariant = variants.find((v) => getAttrValue(v, group.name) === val);
                  const hasAnyStock = variants.some(
                    (v) => getAttrValue(v, group.name) === val && v.stock > 0
                  );

                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleSelectAttribute(group.name, val)}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                        isSelected
                          ? 'border-ink bg-ink text-canvas'
                          : 'border-line bg-white text-ink hover:border-rose-brand'
                      } ${!hasAnyStock ? 'opacity-50' : ''}`}
                    >
                      {isColorGroup && sampleVariant?.colorHex && (
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-line"
                          style={{ backgroundColor: sampleVariant.colorHex }}
                        />
                      )}
                      <span>{val}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Legacy fallback (color / size / material)
  return (
    <div>
      <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-ink">Select Option</p>
      <div className="flex flex-wrap gap-2">
        {variants.map((variant) => {
          const isSelected = selectedVariant?._id === variant._id;
          const label =
            [variant.color, variant.size, variant.material].filter(Boolean).join(' · ') ||
            variant.sku;

          return (
            <button
              key={variant._id}
              type="button"
              disabled={variant.stock <= 0}
              onClick={() => onSelectVariant(variant)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                isSelected
                  ? 'border-ink bg-ink text-canvas'
                  : 'border-line bg-white text-ink hover:border-rose-brand'
              } disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {variant.colorHex && (
                <span
                  className="h-3.5 w-3.5 rounded-full border border-line"
                  style={{ backgroundColor: variant.colorHex }}
                />
              )}
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
