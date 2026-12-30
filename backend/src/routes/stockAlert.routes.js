import { Router } from 'express';
import { z } from 'zod';
import { Product } from '../models/product.model.js';
import { StockAlert } from '../models/stockAlert.model.js';
import { optionalProtect, protect, requireAnyPermission } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { isValidBdPhone, normalizePhone, sendAccountEmail, sendAccountSms } from '../services/notification.service.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const createAlertSchema = z.object({
  body: z
    .object({
      productId: z.string().min(10),
      variantId: z.string().max(80).optional(),
      email: z.string().trim().email().toLowerCase().optional().or(z.literal('')),
      phone: z.string().trim().max(20).optional().or(z.literal('')),
    })
    .refine((b) => Boolean(b.email || b.phone), 'Provide an email or mobile number'),
});

router.post(
  '/',
  optionalProtect,
  validate(createAlertSchema),
  asyncHandler(async (req, res) => {
    const { productId, variantId = '' } = req.body;
    const email = String(req.body.email || req.user?.email || '').trim().toLowerCase();
    const rawPhone = String(req.body.phone || req.user?.phone || '').trim();
    const phone = rawPhone ? normalizePhone(rawPhone) : '';

    if (phone && !isValidBdPhone(phone)) {
      throw new ApiError(400, 'Enter a valid Bangladeshi mobile number');
    }

    const product = await Product.findById(productId).select('title slug totalStock').lean();
    if (!product) throw new ApiError(404, 'Product not found');

    const existing = await StockAlert.findOne({
      product: product._id,
      variantId,
      email,
      phone,
      status: 'PENDING',
    });

    if (existing) {
      return res.status(200).json(new ApiResponse(200, { id: existing._id }, 'You are already subscribed for this alert'));
    }

    const alert = await StockAlert.create({
      product: product._id,
      variantId,
      email,
      phone,
      user: req.user?._id || null,
    });

    return res.status(201).json(new ApiResponse(201, { id: alert._id }, "We'll notify you as soon as this item is back in stock"));
  })
);

router.get(
  '/admin',
  protect,
  requireAnyPermission('products.view', 'loyalty_feeds.manage', 'inventory.view'),
  asyncHandler(async (_req, res) => {
    const alerts = await StockAlert.find({})
      .populate('product', 'title slug totalStock sku images')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    return res.status(200).json(new ApiResponse(200, { alerts }, 'Stock alerts fetched'));
  })
);

router.post(
  '/admin/notify/:productId',
  protect,
  requireAnyPermission('loyalty_feeds.manage', 'inventory.view'),
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.productId).select('title slug totalStock').lean();
    if (!product) throw new ApiError(404, 'Product not found');

    const pending = await StockAlert.find({ product: product._id, status: 'PENDING' });
    const link = `${env.clientUrl}/product/${product.slug}`;
    let sent = 0;

    for (const alert of pending) {
      if (alert.email) {
        await sendAccountEmail(
          alert.email,
          `${env.appName}: ${product.title} is back in stock!`,
          `Good news! ${product.title} is back in stock.\n\nOrder now before it sells out again: ${link}`
        ).catch(() => {});
      }
      if (alert.phone) {
        await sendAccountSms(alert.phone, `${env.appName}: "${product.title}" is back in stock! Shop now: ${link}`).catch(() => {});
      }
      alert.status = 'NOTIFIED';
      alert.notifiedAt = new Date();
      await alert.save();
      sent += 1;
    }

    return res.status(200).json(new ApiResponse(200, { notifiedCount: sent }, `Notified ${sent} customer(s)`));
  })
);

export default router;
