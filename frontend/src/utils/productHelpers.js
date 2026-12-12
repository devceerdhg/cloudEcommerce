const RECENTLY_VIEWED_KEY = 'maison-rose-recently-viewed';
const MAX_RECENT_ITEMS = 8;

export function getVariantLabel(variant) {
  if (!variant) return '';
  if (Array.isArray(variant.attributes) && variant.attributes.length > 0) {
    return variant.attributes
      .map((a) => a.value)
      .filter(Boolean)
      .join(' · ');
  }
  return [variant.color, variant.size, variant.material].filter(Boolean).join(' · ');
}

export function getRecentlyViewed(excludeId) {
  if (typeof window === 'undefined') return [];
  try {
    const stored = JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) || '[]');
    return stored.filter((i) => i?._id && i._id !== excludeId).slice(0, 4);
  } catch {
    return [];
  }
}

export function recordRecentlyViewed(product) {
  if (!product?._id || typeof window === 'undefined') return;
  try {
    const existing = JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) || '[]');
    const summary = {
      _id: product._id,
      slug: product.slug,
      title: product.title,
      brand: product.brand,
      basePrice: product.basePrice,
      discountPrice: product.discountPrice,
      images: (product.images || []).slice(0, 2),
      totalStock: product.totalStock,
      category: product.category,
      ratingsAvg: product.ratingsAvg,
      ratingsCount: product.ratingsCount,
      variants: (product.variants || []).slice(0, 2),
    };
    const next = [summary, ...existing.filter((item) => item._id !== product._id)].slice(
      0,
      MAX_RECENT_ITEMS
    );
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}
