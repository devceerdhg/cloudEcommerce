import slugify from 'slugify';
import { Category } from '../models/category.model.js';
import { Product } from '../models/product.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cached } from '../utils/memoryCache.js';
import { diffFields, logActivity } from '../services/audit.service.js';

const buildCategoryTree = (categories, parentId = null) => {
  return categories
    .filter((cat) => String(cat.parentId || '') === String(parentId || ''))
    .map((cat) => ({
      ...cat,
      children: buildCategoryTree(categories, cat._id),
    }));
};

export const getCategories = asyncHandler(async (req, res) => {
  const { tree, includeInactive } = req.query;
  const filter = includeInactive === 'true' ? {} : { isActive: true };

  const loadCategories = async () => {
    const categories = await Category.find(filter).sort({ name: 1 }).lean();
    return tree === 'true' ? buildCategoryTree(categories) : categories;
  };
  // Public lists are cached (invalidated by Category model hooks); admin view stays live.
  const data =
    includeInactive === 'true'
      ? await loadCategories()
      : await cached(`cat:list:${tree === 'true'}`, 60 * 1000, loadCategories);
  return res.status(200).json(new ApiResponse(200, { categories: data }, 'Categories fetched'));
});

export const getCategoryBySlug = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug, isActive: true }).lean();
  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  const subCategories = await Category.find({ parentId: category._id, isActive: true }).lean();
  return res
    .status(200)
    .json(new ApiResponse(200, { category, subCategories }, 'Category fetched'));
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, slug, description, image, parentId, isActive } = req.body;
  const finalSlug = slug
    ? slugify(slug, { lower: true, strict: true })
    : slugify(name, { lower: true, strict: true });

  const existing = await Category.findOne({ slug: finalSlug });
  if (existing) {
    throw new ApiError(409, 'Category with this slug already exists');
  }

  if (parentId) {
    const parentExists = await Category.findById(parentId);
    if (!parentExists) {
      throw new ApiError(404, 'Parent category not found');
    }
  }

  const category = await Category.create({
    name,
    slug: finalSlug,
    description,
    image,
    parentId: parentId || null,
    isActive,
  });

  await logActivity(req, {
    action: 'category.created',
    category: 'category',
    entityType: 'category',
    entityId: category._id,
    entityLabel: category.name,
    summary: `Created category "${category.name}"`,
  });

  return res.status(201).json(new ApiResponse(201, { category }, 'Category created'));
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updates = { ...req.body };

  if (updates.slug) {
    updates.slug = slugify(updates.slug, { lower: true, strict: true });
  } else if (updates.name && !updates.slug) {
    updates.slug = slugify(updates.name, { lower: true, strict: true });
  }

  const before = await Category.findById(id).lean();
  const category = await Category.findByIdAndUpdate(id, updates, {
    returnDocument: 'after',
    runValidators: true,
  });

  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  const changes = diffFields(before || {}, category.toObject(), [
    ['name', 'Name'],
    ['slug', 'Slug'],
    ['isActive', 'Active'],
    ['parentId', 'Parent Category'],
  ]);
  await logActivity(req, {
    action: 'category.updated',
    category: 'category',
    entityType: 'category',
    entityId: category._id,
    entityLabel: category.name,
    summary: `Updated category "${category.name}"`,
    changes,
  });

  return res.status(200).json(new ApiResponse(200, { category }, 'Category updated'));
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const hasChildren = await Category.exists({ parentId: id });
  if (hasChildren) {
    throw new ApiError(400, 'Cannot delete category that has subcategories');
  }

  const hasProducts = await Product.exists({ category: id });
  if (hasProducts) {
    throw new ApiError(400, 'Cannot delete category with assigned products');
  }

  const deleted = await Category.findByIdAndDelete(id);
  if (!deleted) {
    throw new ApiError(404, 'Category not found');
  }

  await logActivity(req, {
    action: 'category.deleted',
    category: 'category',
    entityType: 'category',
    entityId: deleted._id,
    entityLabel: deleted.name,
    summary: `Deleted category "${deleted.name}"`,
  });

  return res.status(200).json(new ApiResponse(200, null, 'Category deleted'));
});
