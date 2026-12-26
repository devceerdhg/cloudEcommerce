import { Router } from 'express';
import {
  createCoupon,
  deleteCoupon,
  duplicateCoupon,
  getCoupons,
  getPublicCoupons,
  updateCoupon,
  validateCoupon,
} from '../controllers/coupon.controller.js';
import { optionalProtect, protect, requirePermission } from '../middlewares/auth.middleware.js';
import { requireModule, softModuleGate } from '../middlewares/moduleGate.middleware.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  createCouponSchema,
  updateCouponSchema,
  validateCouponSchema,
} from '../validators/coupon.validator.js';

const router = Router();

router.get(
  '/public',
  softModuleGate('campaigns_coupons', (_req, res) =>
    res.status(200).json(new ApiResponse(200, { coupons: [] }, 'OK'))
  ),
  getPublicCoupons
);
router.post(
  '/validate',
  softModuleGate('campaigns_coupons', (_req, _res, next) =>
    next(new ApiError(400, 'Coupon codes are currently unavailable'))
  ),
  optionalProtect,
  validate(validateCouponSchema),
  validateCoupon
);

router.use(protect, requireModule('campaigns_coupons'), requirePermission('coupons.manage'));
router.get('/', getCoupons);
router.post('/', validate(createCouponSchema), createCoupon);
router.post('/:id/duplicate', duplicateCoupon);
router.patch('/:id', validate(updateCouponSchema), updateCoupon);
router.delete('/:id', deleteCoupon);

export default router;
