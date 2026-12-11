import mongoose from 'mongoose';
import slugify from 'slugify';
import { Category } from '../models/category.model.js';
import { Product } from '../models/product.model.js';
import { cleanupUnusedUploadedImages } from '../utils/imageOptimizer.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const getDescendantCategoryIds = async (rootCategoryId) => {
  const allCategories = await Category.find({ isActive: true }).select('_id parentId').lean();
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
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { isActive: true };

  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { brand: regex }];
  }

  if (category) {
    let targetCategory = null;
    if (mongoose.Types.ObjectId.isValid(category)) {
      targetCategory = await Category.findById(category).lean();
    } else {
      targetCategory = await Category.findOne({ slug: category }).lean();
    }

    if (targetCategory) {
      const categoryIds = await getDescendantCategoryIds(targetCategory._id);
      filter.$or = [
        { category: { $in: categoryIds } },
        { categories: { $in: categoryIds } },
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
    const priceExpr = [];
    const effectivePrice = { $ifNull: ['$discountPrice', '$basePrice'] };
    if (minPrice !== undefined && minPrice !== '') {
      priceExpr.push({ $gte: [effectivePrice, Number(minPrice)] });
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      priceExpr.push({ $lte: [effectivePrice, Number(maxPrice)] });
    }
    if (priceExpr.length > 0) {
      filter.$expr = priceExpr.length === 1 ? priceExpr[0] : { $and: priceExpr };
    }
  }

  if (rating) {
    filter.ratingsAvg = { $gte: Number(rating) };
  }

  if (inStock === 'true') {
    filter.totalStock = { $gt: 0 };
  }

  if (featured === 'true') {
    filter.isFeatured = true;
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { basePrice: 1 },
    price_desc: { basePrice: -1 },
    rating: { ratingsAvg: -1, ratingsCount: -1 },
    popular: { soldCount: -1, createdAt: -1 },
  };
  const sortOption = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(48, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [products, total, brands] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .populate('categories', 'name slug')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
    Product.distinct('brand', { isActive: true }),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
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
      },
      'Products fetched'
    )
  );
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, isActive: true })
    .populate('category', 'name slug')
    .lean();

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const relatedProducts = await Product.find({
    category: product.category?._id,
    _id: { $ne: product._id },
    isActive: true,
  })
    .populate('category', 'name slug')
    .limit(4)
    .lean();

  return res
    .status(200)
    .json(new ApiResponse(200, { product, relatedProducts }, 'Product fetched'));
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
  return res.status(201).json(new ApiResponse(201, { product }, 'Product created'));
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const product = await Product.findById(id);

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  if (req.body.category) {
    const categoryExists = await Category.findById(req.body.category);
    if (!categoryExists) {
      throw new ApiError(404, 'Selected category not found');
    }
  }

  Object.assign(product, req.body);
  if (req.body.slug) {
    product.slug = slugify(req.body.slug, { lower: true, strict: true });
  }

  await product.save();
  return res.status(200).json(new ApiResponse(200, { product }, 'Product updated'));
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const deleted = await Product.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new ApiError(404, 'Product not found');
  }

  const imageUrls = (deleted.images || []).map((img) => img.url);
  const cleanup = await cleanupUnusedUploadedImages(imageUrls);

  return res.status(200).json(new ApiResponse(200, { cleanup }, 'Product deleted'));
});
