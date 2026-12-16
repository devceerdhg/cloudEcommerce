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
import { validate } from '../middlewares/validate.middleware.js';
import {
  createCouponSchema,
  updateCouponSchema,
  validateCouponSchema,
} from '../validators/coupon.validator.js';

const router = Router();

router.get('/public', getPublicCoupons);
router.post('/validate', optionalProtect, validate(validateCouponSchema), validateCoupon);

router.use(protect, requirePermission('coupons.manage'));
router.get('/', getCoupons);
router.post('/', validate(createCouponSchema), createCoupon);
router.post('/:id/duplicate', duplicateCoupon);
router.patch('/:id', validate(updateCouponSchema), updateCoupon);
router.delete('/:id', deleteCoupon);

export default router;
