import slugify from 'slugify';
import { Attribute } from '../models/attribute.model.js';
import { Product } from '../models/product.model.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const normalizeTerms = (rawTerms = []) => {
  if (!Array.isArray(rawTerms)) return [];
  const seen = new Set();
  return rawTerms
    .map((t) => {
      if (typeof t === 'string') {
        const label = t.trim();
        if (!label) return null;
        return {
          label,
          slug: slugify(label, { lower: true, strict: true }) || label.toLowerCase().replace(/\s+/g, '-'),
          colorHex: '',
        };
      }
      if (!t || !t.label || !String(t.label).trim()) return null;
      const label = String(t.label).trim();
      const slug = t.slug
        ? slugify(String(t.slug), { lower: true, strict: true })
        : slugify(label, { lower: true, strict: true });
      return {
        label,
        slug: slug || label.toLowerCase().replace(/\s+/g, '-'),
        colorHex: String(t.colorHex || '').trim(),
      };
    })
    .filter((t) => {
      if (!t || seen.has(t.slug)) return false;
      seen.add(t.slug);
      return true;
    });
};

export const getPublicAttributes = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.query.filterable === 'true') {
    filter.isFilterable = true;
  }
  const attributes = await Attribute.find(filter)
    .sort({ sortOrder: 1, name: 1 })
    .lean();

  res.json({
    success: true,
    attributes,
  });
});

export const getAdminAttributes = asyncHandler(async (_req, res) => {
  const attributes = await Attribute.find({})
    .sort({ sortOrder: 1, name: 1 })
    .lean();

  res.json({
    success: true,
    attributes,
  });
});

export const createAttribute = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) {
    throw new ApiError(400, 'Attribute name is required');
  }
  const slug = req.body.slug
    ? slugify(String(req.body.slug), { lower: true, strict: true })
    : slugify(name, { lower: true, strict: true });

  const exists = await Attribute.findOne({ slug });
  if (exists) {
    throw new ApiError(409, `Attribute "${name}" already exists`);
  }

  const attribute = await Attribute.create({
    name,
    slug,
    terms: normalizeTerms(req.body.terms),
    isFilterable: req.body.isFilterable !== false,
    showOnProduct: req.body.showOnProduct !== false,
    sortOrder: Number(req.body.sortOrder) || 0,
    isActive: req.body.isActive !== false,
  });

  res.status(201).json({
    success: true,
    attribute,
  });
});

export const updateAttribute = asyncHandler(async (req, res) => {
  const attribute = await Attribute.findById(req.params.id);
  if (!attribute) {
    throw new ApiError(404, 'Attribute not found');
  }

  const prevSlug = attribute.slug;
  if (req.body.name !== undefined) {
    const name = String(req.body.name || '').trim();
    if (!name) throw new ApiError(400, 'Attribute name cannot be empty');
    attribute.name = name;
  }
  if (req.body.slug !== undefined) {
    const nextSlug = slugify(String(req.body.slug || attribute.name), { lower: true, strict: true });
    if (nextSlug && nextSlug !== prevSlug) {
      const conflict = await Attribute.findOne({ slug: nextSlug, _id: { $ne: attribute._id } });
      if (conflict) throw new ApiError(409, `Slug "${nextSlug}" is already in use`);
      attribute.slug = nextSlug;
    }
  }
  if (req.body.terms !== undefined) {
    attribute.terms = normalizeTerms(req.body.terms);
  }
  if (req.body.isFilterable !== undefined) attribute.isFilterable = Boolean(req.body.isFilterable);
  if (req.body.showOnProduct !== undefined) attribute.showOnProduct = Boolean(req.body.showOnProduct);
  if (req.body.sortOrder !== undefined) attribute.sortOrder = Number(req.body.sortOrder) || 0;
  if (req.body.isActive !== undefined) attribute.isActive = Boolean(req.body.isActive);

  await attribute.save();

  // Keep denormalized slug/name in sync on products
  if (prevSlug !== attribute.slug || req.body.name !== undefined) {
    await Product.updateMany(
      { 'productAttributes.attribute': attribute._id },
      {
        $set: {
          'productAttributes.$.slug': attribute.slug,
          'productAttributes.$.name': attribute.name,
        },
      }
    );
  }

  res.json({
    success: true,
    attribute,
  });
});

export const deleteAttribute = asyncHandler(async (req, res) => {
  const attribute = await Attribute.findByIdAndDelete(req.params.id);
  if (!attribute) {
    throw new ApiError(404, 'Attribute not found');
  }

  await Product.updateMany(
    { 'productAttributes.attribute': attribute._id },
    { $pull: { productAttributes: { attribute: attribute._id } } }
  );

  res.json({
    success: true,
    message: 'Attribute deleted',
  });
});
