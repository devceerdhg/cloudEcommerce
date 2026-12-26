import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { createRateLimitStore } from '../config/redis.js';
import { GiftCard } from '../models/giftCard.model.js';
import { LoyaltyTransaction } from '../models/loyaltyTransaction.model.js';
import { User } from '../models/user.model.js';
import { protect, requireAnyPermission } from '../middlewares/auth.middleware.js';
import { requireModule, softModuleGate } from '../middlewares/moduleGate.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { logActivity } from '../services/audit.service.js';
import {
  addStoreCredit,
  BDT_PER_POINT,
  issueGiftCard,
  POINTS_PER_100_BDT,
  redeemGiftCardToCredit,
} from '../services/loyalty.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const cardCheckLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRateLimitStore('rl:giftcard:'),
});

router.get(
  '/me',
  protect,
  softModuleGate('campaigns_coupons', (_req, res) =>
    res.status(200).json(
      new ApiResponse(200, {
        loyaltyPoints: 0,
        storeCredit: 0,
        rules: { pointsPer100Bdt: 0, bdtPerPoint: 0 },
        transactions: [],
      })
    )
  ),
  asyncHandler(async (req, res) => {
    const [user, transactions] = await Promise.all([
      User.findById(req.user._id).select('loyaltyPoints storeCredit').lean(),
      LoyaltyTransaction.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).lean(),
    ]);

    return res.status(200).json(
      new ApiResponse(200, {
        loyaltyPoints: user?.loyaltyPoints || 0,
        storeCredit: user?.storeCredit || 0,
        rules: { pointsPer100Bdt: POINTS_PER_100_BDT, bdtPerPoint: BDT_PER_POINT },
        transactions,
      })
    );
  })
);

router.use(requireModule('campaigns_coupons'));

router.post(
  '/gift-cards/check',
  cardCheckLimiter,
  asyncHandler(async (req, res) => {
    const code = String(req.body?.code || '').trim().toUpperCase();
    if (!code) throw new ApiError(400, 'Gift card code is required');

    const card = await GiftCard.findOne({ code }).select('code balance initialBalance currency isActive expiresAt').lean();
    if (!card || !card.isActive) throw new ApiError(404, 'Gift card not found or inactive');
    if (card.expiresAt && new Date(card.expiresAt) < new Date()) {
      throw new ApiError(400, 'This gift card has expired');
    }

    return res.status(200).json(new ApiResponse(200, card, 'Gift card valid'));
  })
);

router.post(
  '/gift-cards/redeem',
  protect,
  cardCheckLimiter,
  asyncHandler(async (req, res) => {
    const result = await redeemGiftCardToCredit({ code: req.body?.code, userId: req.user._id });
    return res.status(200).json(new ApiResponse(200, result, `Added ${result.creditedAmount} BDT to your store credit`));
  })
);

const createCardSchema = z.object({
  body: z.object({
    initialBalance: z.coerce.number().min(1).max(1000000),
    recipientName: z.string().trim().max(80).optional(),
    recipientEmail: z.string().trim().email().optional().or(z.literal('')),
    recipientPhone: z.string().trim().max(20).optional(),
    message: z.string().trim().max(300).optional(),
    expiresAt: z.string().datetime().optional().or(z.literal('')),
  }),
});

router.get(
  '/admin/gift-cards',
  protect,
  requireAnyPermission('coupons.manage', 'customers.wallet_adjust', 'loyalty_feeds.manage'),
  asyncHandler(async (_req, res) => {
    const cards = await GiftCard.find({}).sort({ createdAt: -1 }).limit(200).lean();
    return res.status(200).json(new ApiResponse(200, { giftCards: cards }));
  })
);

router.post(
  '/admin/gift-cards',
  protect,
  requireAnyPermission('coupons.manage', 'customers.wallet_adjust'),
  validate(createCardSchema),
  asyncHandler(async (req, res) => {
    const card = await issueGiftCard({
      ...req.body,
      expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null,
      createdBy: req.user._id,
    });
    logActivity(req, {
      action: 'gift_card.created',
      category: 'finance',
      entityType: 'gift_card',
      entityId: card._id,
      entityLabel: card.code,
      summary: `Issued gift card ${card.code} for ৳${card.initialBalance}`,
    });
    return res.status(201).json(new ApiResponse(201, { giftCard: card }, 'Gift card created'));
  })
);

const adjustSchema = z.object({
  body: z.object({
    userId: z.string().min(10),
    kind: z.enum(['POINTS', 'CREDIT']),
    amount: z.coerce.number().refine((v) => v !== 0, 'Amount cannot be zero'),
    reason: z.string().trim().min(3).max(300),
    orderNumber: z.string().trim().max(60).optional(),
  }),
});

router.post(
  '/admin/adjust',
  protect,
  requireAnyPermission('customers.wallet_adjust'),
  validate(adjustSchema),
  asyncHandler(async (req, res) => {
    const { userId, kind, amount, reason, orderNumber = '' } = req.body;
    if (String(userId) === String(req.user._id) && req.user.role !== 'ADMIN') {
      throw new ApiError(403, 'You cannot adjust your own loyalty points or store credit');
    }
    if (kind === 'CREDIT' && amount > 0) {
      const result = await addStoreCredit({
        userId,
        amount,
        type: 'CREDIT_ADD',
        orderNumber,
        reason,
        createdBy: req.user._id,
      });
      logActivity(req, {
        action: 'loyalty.adjusted',
        category: 'finance',
        entityType: 'user',
        entityId: userId,
        entityLabel: `Store Credit +৳${amount}`,
        summary: `Added ৳${amount} store credit (${reason})`,
      });
      return res.status(200).json(new ApiResponse(200, result, 'Store credit updated'));
    }

    const field = kind === 'POINTS' ? 'loyaltyPoints' : 'storeCredit';
    const delta = kind === 'POINTS' ? Math.round(amount) : Math.round(amount * 100) / 100;
    const filter = delta < 0 ? { _id: userId, [field]: { $gte: Math.abs(delta) } } : { _id: userId };
    const updated = await User.findOneAndUpdate(filter, { $inc: { [field]: delta } }, { returnDocument: 'after' }).select(
      'loyaltyPoints storeCredit'
    );
    if (!updated) throw new ApiError(400, 'User not found or insufficient balance');

    const tx = await LoyaltyTransaction.create({
      user: userId,
      type: kind === 'POINTS' ? 'POINTS_ADJUST' : delta > 0 ? 'CREDIT_ADD' : 'CREDIT_SPEND',
      amount: delta,
      balanceAfter: updated[field],
      orderNumber,
      reason,
      createdBy: req.user._id,
    });

    logActivity(req, {
      action: 'loyalty.adjusted',
      category: 'finance',
      entityType: 'user',
      entityId: userId,
      entityLabel: `${kind} ${delta > 0 ? `+${delta}` : delta}`,
      summary: `Adjusted ${kind} by ${delta} (${reason})`,
    });

    return res.status(200).json(new ApiResponse(200, { balanceAfter: updated[field], tx }, 'Balance adjusted'));
  })
);

export default router;
