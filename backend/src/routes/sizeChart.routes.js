import { Router } from 'express';
import { SizeChart } from '../models/sizeChart.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import { cached, invalidate, publicCache } from '../utils/memoryCache.js';
import {
  protect,
  requireAnyPermission,
  requireStaff,
} from '../middlewares/auth.middleware.js';

const router = Router();

// Public storefront: fetch matching size chart(s) for a product
router.get(
  '/for-product',
  publicCache(60),
  asyncHandler(async (req, res) => {
    const productId = String(req.query.productId || '').trim();
    const categoryId = String(req.query.categoryId || '').trim();

    const charts = await cached(`sizechart:${productId}:${categoryId}`, 60_000, async () => {
      const orConditions = [{ applyToAll: true }];
      if (/^[0-9a-fA-F]{24}$/.test(productId)) {
        orConditions.push({ products: productId });
      }
      if (/^[0-9a-fA-F]{24}$/.test(categoryId)) {
        orConditions.push({ categories: categoryId });
      }

      const rows = await SizeChart.find({
        isActive: true,
        $or: orConditions,
      })
        .sort({ applyToAll: 1, updatedAt: -1 })
        .lean();

      // Prioritize product-specific over category over applyToAll
      rows.sort((a, b) => {
        const aProd = a.products?.some((p) => String(p) === productId) ? 3 : 0;
        const bProd = b.products?.some((p) => String(p) === productId) ? 3 : 0;
        const aCat = a.categories?.some((c) => String(c) === categoryId) ? 2 : 0;
        const bCat = b.categories?.some((c) => String(c) === categoryId) ? 2 : 0;
        return bProd + bCat - (aProd + aCat);
      });

      return rows;
    });

    return res.status(200).json(new ApiResponse(200, { charts }, 'Size charts loaded'));
  })
);

// Admin CRUD
router.use(protect, requireStaff);

router.get(
  '/',
  requireAnyPermission('products.view', 'products.edit', 'settings.manage'),
  asyncHandler(async (_req, res) => {
    const charts = await SizeChart.find()
      .populate({ path: 'categories', select: 'name slug' })
      .populate({ path: 'products', select: 'title slug sku' })
      .sort({ updatedAt: -1 })
      .lean();
    return res.status(200).json(new ApiResponse(200, { charts }, 'All size charts loaded'));
  })
);

router.post(
  '/',
  requireAnyPermission('products.edit', 'categories.manage', 'settings.manage'),
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    if (!body.title?.trim()) throw new ApiError(400, 'Size chart title is required');
    const chart = await SizeChart.create({
      title: body.title.trim(),
      description: String(body.description || '').trim(),
      unit: ['in', 'cm', 'mm', 'standard'].includes(body.unit) ? body.unit : 'in',
      columns: Array.isArray(body.columns) && body.columns.length ? body.columns : ['Size', 'Measurement'],
      rows: Array.isArray(body.rows) ? body.rows : [],
      note: String(body.note || '').trim(),
      imageUrl: String(body.imageUrl || '').trim(),
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
      applyToAll: Boolean(body.applyToAll),
      categories: Array.isArray(body.categories) ? body.categories : [],
      products: Array.isArray(body.products) ? body.products : [],
    });
    await invalidate('sizechart:');
    return res.status(201).json(new ApiResponse(201, { chart }, 'Size chart created'));
  })
);

router.patch(
  '/:id',
  requireAnyPermission('products.edit', 'categories.manage', 'settings.manage'),
  asyncHandler(async (req, res) => {
    const chart = await SizeChart.findById(req.params.id);
    if (!chart) throw new ApiError(404, 'Size chart not found');
    const body = req.body || {};
    ['title', 'description', 'unit', 'columns', 'rows', 'note', 'imageUrl', 'isActive', 'applyToAll', 'categories', 'products'].forEach(
      (f) => {
        if (body[f] !== undefined) chart[f] = body[f];
      }
    );
    await chart.save();
    await invalidate('sizechart:');
    return res.status(200).json(new ApiResponse(200, { chart }, 'Size chart updated'));
  })
);

router.delete(
  '/:id',
  requireAnyPermission('products.edit', 'categories.manage', 'settings.manage'),
  asyncHandler(async (req, res) => {
    const deleted = await SizeChart.findByIdAndDelete(req.params.id);
    if (!deleted) throw new ApiError(404, 'Size chart not found');
    await invalidate('sizechart:');
    return res.status(200).json(new ApiResponse(200, { deleted: true }, 'Size chart deleted'));
  })
);

export default router;
