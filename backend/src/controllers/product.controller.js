import mongoose from 'mongoose';
import slugify from 'slugify';
import { hasPermission } from '../config/permissions.js';
import { Category } from '../models/category.model.js';
import { Attribute } from '../models/attribute.model.js';
import { Product } from '../models/product.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { cleanupUnusedUploadedImages } from '../utils/imageOptimizer.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cached, invalidate } from '../utils/memoryCache.js';
import { diffFields, logActivity } from '../services/audit.service.js';

const CATEGORY_TREE_TTL = 60 * 1000;
const BRANDS_TTL = 60 * 1000;
const LIST_PROJECTION = '-description -specifications -seo';

const getDescendantCategoryIds = async (rootCategoryId) => {
  const allCategories = await cached('cat:descendants-source', CATEGORY_TREE_TTL, () =>
    Category.find({ isActive: true }).select('_id parentId').lean()
  );
  const ids = [String(rootCategoryId)];
  let added = true;

  while (added) {
    added = false;
    for (const cat of allCategories) {
      if (cat.parentId && ids.includes(String(cat.parentId)) && !ids.includes(String(cat._id))) {
        ids.push(String(cat._id));
        added = true;
      }
    }
  }

  return ids.map((id) => new mongoose.Types.ObjectId(id));
};

export const getProducts = asyncHandler(async (req, res) => {
  const {
    q,
    category,
    brand,
    minPrice,
    maxPrice,
    rating,
    inStock,
    featured,
    sort = 'newest',
    order,
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { isActive: true };

  const searchTerm = typeof q === 'string' ? q.trim().slice(0, 100) : '';

  if (category) {
    let targetCategory = null;
    if (mongoose.Types.ObjectId.isValid(category)) {
      targetCategory = await Category.findById(category).lean();
    } else {
      targetCategory = await Category.findOne({ slug: category }).lean();
    }

    if (targetCategory) {
      const categoryIds = await getDescendantCategoryIds(targetCategory._id);
      filter.$and = [
        {
          $or: [
            { category: { $in: categoryIds } },
            { categories: { $in: categoryIds } },
          ],
        },
      ];
    } else {
      return res.status(200).json(
        new ApiResponse(
          200,
          {
            products: [],
            pagination: { page: 1, limit: Number(limit), total: 0, totalPages: 0 },
            filtersMeta: { brands: [] },
          },
          'Products fetched'
        )
      );
    }
  }

  if (brand) {
    const brandList = brand.split(',').map((b) => b.trim()).filter(Boolean);
    if (brandList.length > 0) {
      filter.brand = { $in: brandList };
    }
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    let minVal = minPrice !== undefined && minPrice !== '' ? Number(minPrice) : null;
    let maxVal = maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : null;
    if (minVal !== null && !Number.isFinite(minVal)) minVal = null;
    if (maxVal !== null && !Number.isFinite(maxVal)) maxVal = null;
    if (minVal !== null && maxVal !== null && minVal > maxVal) {
      [minVal, maxVal] = [maxVal, minVal];
    }

    const priceExpr = [];
    const effectivePrice = {
      $cond: [
        { $gt: [{ $ifNull: ['$discountPrice', 0] }, 0] },
        '$discountPrice',
        '$basePrice',
      ],
    };
    if (minVal !== null) {
      priceExpr.push({ $gte: [effectivePrice, minVal] });
    }
    if (maxVal !== null) {
      priceExpr.push({ $lte: [effectivePrice, maxVal] });
    }
    if (priceExpr.length > 0) {
      filter.$expr = priceExpr.length === 1 ? priceExpr[0] : { $and: priceExpr };
    }
  }

  if (rating) {
    filter.ratingsAvg = { $gte: Number(rating) };
  }

  let effectiveInStock = '';
  if (inStock === 'true') {
    effectiveInStock = 'true';
  } else if (inStock === 'false') {
    effectiveInStock = 'false';
  } else {
    const globalHide = await cached('storeconfig:hideOutOfStock', 5 * 1000, async () => {
      const cfg = await StoreConfig.findOne({}).select('storefrontCms.hideOutOfStock').lean();
      return Boolean(cfg?.storefrontCms?.hideOutOfStock);
    });
    if (globalHide) effectiveInStock = 'true';
  }

  if (effectiveInStock === 'true') {
    filter.totalStock = { $gt: 0 };
  }

  if (featured === 'true') {
    filter.isFeatured = true;
  }

  // Global filterable attributes (e.g., ?material=gold,silver&stone-type=ad-stone)
  const activeAttrFilters = {};
  const filterableAttrs = await cached('attr:filterable-slugs', 60 * 1000, () =>
    Attribute.find({ isActive: true, isFilterable: true }).select('slug').lean()
  );
  if (Array.isArray(filterableAttrs) && filterableAttrs.length > 0) {
    const attrConditions = [];
    for (const attr of filterableAttrs) {
      const rawVal = req.query[attr.slug] ?? req.query[`attr_${attr.slug}`];
      if (typeof rawVal === 'string' && rawVal.trim()) {
        const termSlugs = rawVal
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
          .sort();
        if (termSlugs.length > 0) {
          activeAttrFilters[attr.slug] = termSlugs.join(',');
          attrConditions.push({
            productAttributes: {
              $elemMatch: {
                slug: attr.slug,
                values: { $in: termSlugs },
              },
            },
          });
        }
      }
    }
    if (attrConditions.length > 0) {
      filter.$and = [...(filter.$and || []), ...attrConditions];
    }
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { basePrice: 1 },
    price_desc: { basePrice: -1 },
    rating: { ratingsAvg: -1, ratingsCount: -1 },
    popular: { soldCount: -1, createdAt: -1 },
  };
  const rawSort = sortMap[sort] || sortMap.newest;
  const sortOption =
    order === 'asc' || order === 'desc'
      ? {
          ...Object.fromEntries(
            Object.keys(rawSort).map((k) => [k, order === 'asc' ? 1 : -1])
          ),
          _id: order === 'asc' ? 1 : -1,
        }
      : { ...rawSort, _id: -1 };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(48, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  if (searchTerm) {
    // Prefer the indexed $text search; fall back to a partial regex match
    // if the text index is missing or returns no matches (e.g. prefix/Bangla queries).
    let useTextSearch = false;
    try {
      const textFilter = { ...filter, $text: { $search: searchTerm } };
      if (await Product.exists(textFilter)) {
        useTextSearch = true;
      }
    } catch {
      useTextSearch = false;
    }

    if (useTextSearch) {
      Object.assign(filter, { $text: { $search: searchTerm } });
    } else {
      const escaped = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ title: regex }, { brand: regex }, { tags: regex }, { description: regex }] },
      ];
    }
  }

  const cacheKey = `products:list:${JSON.stringify({
    q: searchTerm,
    category: category || '',
    brand: brand || '',
    minPrice: minPrice ?? '',
    maxPrice: maxPrice ?? '',
    rating: rating || '',
    inStock: effectiveInStock,
    featured: featured || '',
    attrs: activeAttrFilters,
    sort,
    order: order === 'asc' || order === 'desc' ? order : '',
    page: pageNum,
    limit: limitNum,
  })}`;

  const payloadData = await cached(cacheKey, 30 * 1000, async () => {
    const [products, total, brands] = await Promise.all([
      Product.find(filter)
        .select(LIST_PROJECTION)
        .populate('category', 'name slug')
        .populate('categories', 'name slug')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Product.countDocuments(filter),
      cached('products:brands', BRANDS_TTL, () => Product.distinct('brand', { isActive: true })),
    ]);

    return {
      products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
      filtersMeta: {
        brands: brands.filter(Boolean).sort(),
      },
    };
  });

  return res.status(200).json(new ApiResponse(200, payloadData, 'Products fetched'));
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const rawSlug = String(req.params.slug || '').trim();
  const slugCandidates = new Set([rawSlug]);
  try {
    const decoded = decodeURIComponent(rawSlug).trim();
    if (decoded) {
      slugCandidates.add(decoded);
      slugCandidates.add(encodeURIComponent(decoded));
      slugCandidates.add(encodeURIComponent(decoded).toLowerCase());
    }
  } catch {
    // ignore malformed URI sequence
  }
  const candidates = [...slugCandidates].filter(Boolean);

  const data = await cached(`products:slug:${rawSlug}`, 30 * 1000, async () => {
    const product = await Product.findOne({ slug: { $in: candidates }, isActive: true })
      .populate('category', 'name slug')
      .lean();

    if (!product) {
      return null;
    }

    const relatedProducts = await Product.find({
      category: product.category?._id,
      _id: { $ne: product._id },
      isActive: true,
    })
      .select(LIST_PROJECTION)
      .populate('category', 'name slug')
      .limit(4)
      .lean();

    return { product, relatedProducts };
  });

  if (!data) {
    throw new ApiError(404, 'Product not found');
  }

  return res
    .status(200)
    .json(new ApiResponse(200, data, 'Product fetched'));
});

export const createProduct = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  const resolvedCategories = Array.isArray(payload.categories) && payload.categories.length > 0
    ? [...new Set(payload.categories)]
    : payload.category
      ? [payload.category]
      : [];

  if (resolvedCategories.length === 0) {
    throw new ApiError(400, 'At least one category is required');
  }
  payload.category = payload.category || resolvedCategories[0];
  payload.categories = resolvedCategories.includes(payload.category)
    ? resolvedCategories
    : [payload.category, ...resolvedCategories];

  const categoryExists = await Category.findById(payload.category);
  if (!categoryExists) {
    throw new ApiError(404, 'Selected category not found');
  }

  payload.slug = payload.slug
    ? slugify(payload.slug, { lower: true, strict: true })
    : slugify(payload.title, { lower: true, strict: true });

  const existingSlug = await Product.findOne({ slug: payload.slug });
  if (existingSlug) {
    payload.slug = `${payload.slug}-${Date.now().toString().slice(-4)}`;
  }

  const product = await Product.create(payload);
  invalidate('products:');
  await logActivity(req, {
    action: 'product.created',
    category: 'product',
    entityType: 'product',
    entityId: product._id,
    entityLabel: product.title,
    summary: `Created product "${product.title}" (৳${product.basePrice})`,
  });
  return res.status(201).json(new ApiResponse(201, { product }, 'Product created'));
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const product = await Product.findById(id);

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  // Field-level RBAC 2.0 checks on product mutations
  const costChanged =
    (req.body.costPrice !== undefined && Number(req.body.costPrice) !== Number(product.costPrice)) ||
    (req.body.buyingPrice !== undefined && Number(req.body.buyingPrice) !== Number(product.buyingPrice)) ||
    (req.body.purchasePrice !== undefined && Number(req.body.purchasePrice) !== Number(product.purchasePrice));
  if (costChanged && !hasPermission(req.user, 'products.edit_cost')) {
    throw new ApiError(403, 'Missing required permission: products.edit_cost');
  }

  const priceChanged =
    (req.body.basePrice !== undefined && Number(req.body.basePrice) !== Number(product.basePrice)) ||
    (req.body.discountPrice !== undefined && Number(req.body.discountPrice ?? 0) !== Number(product.discountPrice ?? 0));
  if (priceChanged && !hasPermission(req.user, 'products.edit_pricing')) {
    throw new ApiError(403, 'Missing required permission: products.edit_pricing');
  }

  if (req.body.isActive !== undefined && Boolean(req.body.isActive) !== Boolean(product.isActive)) {
    if (!hasPermission(req.user, 'products.publish_toggle')) {
      throw new ApiError(403, 'Missing required permission: products.publish_toggle');
    }
  }

  const SPECIAL_FIELDS = new Set(['costPrice', 'buyingPrice', 'purchasePrice', 'basePrice', 'discountPrice', 'isActive']);
  const hasOtherContentMutation = Object.keys(req.body || {}).some((k) => {
    if (SPECIAL_FIELDS.has(k)) return false;
    return JSON.stringify(req.body[k]) !== JSON.stringify(product[k]);
  });
  if (hasOtherContentMutation && !hasPermission(req.user, 'products.edit_content')) {
    throw new ApiError(403, 'Missing required permission: products.edit_content');
  }

  if (req.body.category) {
    const categoryExists = await Category.findById(req.body.category);
    if (!categoryExists) {
      throw new ApiError(404, 'Selected category not found');
    }
  }

  const before = product.toObject();
  Object.assign(product, req.body);
  if (req.body.slug) {
    product.slug = slugify(req.body.slug, { lower: true, strict: true });
  }

  await product.save();
  invalidate('products:');

  const changes = diffFields(before, product.toObject(), [
    ['title', 'Title'],
    ['basePrice', 'Base Price'],
    ['discountPrice', 'Discount Price'],
    ['sku', 'SKU'],
    ['brand', 'Brand'],
    ['totalStock', 'Total Stock'],
    ['isActive', 'Active'],
    ['isFeatured', 'Featured'],
    ['category', 'Category'],
  ]);
  await logActivity(req, {
    action: 'product.updated',
    category: 'product',
    entityType: 'product',
    entityId: product._id,
    entityLabel: product.title,
    summary: `Updated product "${product.title}"`,
    changes,
  });

  return res.status(200).json(new ApiResponse(200, { product }, 'Product updated'));
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const deleted = await Product.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new ApiError(404, 'Product not found');
  }

  const imageUrls = (deleted.images || []).map((img) => img.url);
  invalidate('products:');
  const cleanup = await cleanupUnusedUploadedImages(imageUrls);

  await logActivity(req, {
    action: 'product.deleted',
    category: 'product',
    entityType: 'product',
    entityId: deleted._id,
    entityLabel: deleted.title,
    summary: `Deleted product "${deleted.title}"`,
  });

  return res.status(200).json(new ApiResponse(200, { cleanup }, 'Product deleted'));
});
