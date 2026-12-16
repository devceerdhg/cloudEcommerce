import { Router } from 'express';
import {
  createCoupon,
  deleteCoupon,
  getCoupons,
  updateCoupon,
  validateCoupon,
} from '../controllers/coupon.controller.js';
import { requirePermission, requireStaff, protect } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { createCouponSchema, validateCouponSchema } from '../validators/coupon.validator.js';

const router = Router();

router.post('/validate', validate(validateCouponSchema), validateCoupon);

router.use(protect, requirePermission('coupons.manage'));
router.get('/', getCoupons);
router.post('/', validate(createCouponSchema), createCoupon);
router.patch('/:id', updateCoupon);
router.delete('/:id', deleteCoupon);

export default router;
