import { Router } from 'express';
import {
  cancelMyOrder,
  createOrder,
  getAllOrders,
  getMyOrders,
  getOrderByNumber,
  updateOrderStatus,
} from '../controllers/order.controller.js';
import { authorize, optionalProtect, protect } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { createOrderSchema, updateOrderStatusSchema } from '../validators/order.validator.js';

const router = Router();

router.post('/', optionalProtect, validate(createOrderSchema), createOrder);
router.get('/my-orders', protect, getMyOrders);
router.get('/admin/all', protect, authorize('ADMIN'), getAllOrders);
router.get('/:orderNumber', optionalProtect, getOrderByNumber);
router.patch('/:id/cancel', protect, cancelMyOrder);
router.patch('/:id/status', protect, authorize('ADMIN'), validate(updateOrderStatusSchema), updateOrderStatus);

export default router;
