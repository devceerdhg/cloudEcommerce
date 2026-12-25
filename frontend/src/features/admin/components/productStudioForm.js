export const INITIAL_PRODUCT_FORM = {
  title: '',
  slug: '',
  brand: '',
  category: '',
  categories: [],
  productType: 'SIMPLE',
  sku: '',
  basePrice: '',
  discountPrice: '',
  costPrice: '',
  totalStock: '',
  lowStockThreshold: 5,
  allowBackorder: false,
  isPreOrder: false,
  preOrderDate: '',
  minOrderQty: 1,
  maxOrderQty: '',
  shortDescription: '',
  description: '',
  tagsText: '',
  isFeatured: false,
  isActive: true,
  images: [],
  variationAttributes: [],
  variants: [],
  specifications: [],
  productAttributes: [],
  shipping: {
    weightGrams: '',
    lengthCm: '',
    widthCm: '',
    heightCm: '',
    shippingClass: 'STANDARD',
  },
  seo: {
    metaTitle: '',
    metaDescription: '',
    metaKeywords: '',
  },
};

export function mapProductToForm(product) {
  const primaryCat = product.category?._id || product.category || '';
  const multiCats = Array.isArray(product.categories) && product.categories.length > 0
    ? product.categories.map((c) => c?._id || c).filter(Boolean)
    : primaryCat
      ? [primaryCat]
      : [];
  const dedupedCats = [...new Set(multiCats.map(String))];

  return {
    title: product.title || '',
    slug: product.slug || '',
    brand: product.brand || '',
    category: primaryCat ? String(primaryCat) : dedupedCats[0] || '',
    categories: dedupedCats,
    productType: product.productType || (product.variants?.length > 0 ? 'VARIABLE' : 'SIMPLE'),
    sku: product.sku || '',
    basePrice: product.basePrice ?? '',
    discountPrice: product.discountPrice ?? '',
    costPrice: product.costPrice ?? '',
    totalStock: product.totalStock ?? 0,
    lowStockThreshold: product.lowStockThreshold ?? 5,
    allowBackorder: Boolean(product.allowBackorder),
    isPreOrder: Boolean(product.isPreOrder),
    preOrderDate: product.preOrderDate || '',
    minOrderQty: product.minOrderQty ?? 1,
    maxOrderQty: product.maxOrderQty ?? '',
    shortDescription: product.shortDescription || '',
    description: product.description || '',
    tagsText: Array.isArray(product.tags) ? product.tags.join(', ') : '',
    isFeatured: Boolean(product.isFeatured),
    isActive: product.isActive !== false,
    images: product.images || [],
    variationAttributes: (product.variationAttributes || []).map((a) => ({
      name: a.name || '',
      values: a.values || [],
      valuesText: (a.values || []).join(', '),
    })),
    variants: (product.variants || []).map((v) => ({
      size: v.size || '',
      color: v.color || '',
      colorHex: v.colorHex || '#1F171A',
      material: v.material || '',
      imageUrl: v.imageUrl || '',
      attributes: v.attributes || [],
      sku: v.sku || '',
      priceOverride: v.priceOverride ?? '',
      stock: v.stock ?? 0,
    })),
    specifications: product.specifications || [],
    productAttributes: (product.productAttributes || []).map((a) => ({
      attribute: String(a.attribute?._id || a.attribute || ''),
      slug: a.slug || '',
      name: a.name || '',
      values: Array.isArray(a.values) ? a.values : [],
    })).filter((a) => a.attribute && a.slug && a.values.length > 0),
    shipping: {
      weightGrams: product.shipping?.weightGrams ?? '',
      lengthCm: product.shipping?.lengthCm ?? '',
      widthCm: product.shipping?.widthCm ?? '',
      heightCm: product.shipping?.heightCm ?? '',
      shippingClass: product.shipping?.shippingClass || 'STANDARD',
    },
    seo: {
      metaTitle: product.seo?.metaTitle || '',
      metaDescription: product.seo?.metaDescription || '',
      metaKeywords: product.seo?.metaKeywords || '',
    },
  };
}
