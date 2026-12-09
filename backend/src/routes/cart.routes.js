import { Router } from 'express';
import {
  addCartItem,
  applyCouponToCart,
  clearCart,
  getCart,
  mergeGuestCart,
  removeCartItem,
  removeCouponFromCart,
  updateCartItem,
} from '../controllers/cart.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  addCartItemSchema,
  mergeCartSchema,
  updateCartItemSchema,
} from '../validators/cart.validator.js';

const router = Router();

router.use(protect);

router.get('/', getCart);
router.delete('/', clearCart);
router.post('/items', validate(addCartItemSchema), addCartItem);
router.patch('/items/:itemId', validate(updateCartItemSchema), updateCartItem);
router.delete('/items/:itemId', removeCartItem);
router.post('/merge', validate(mergeCartSchema), mergeGuestCart);
router.post('/coupon', applyCouponToCart);
router.delete('/coupon', removeCouponFromCart);

export default router;
