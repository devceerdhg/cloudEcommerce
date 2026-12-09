import { Router } from 'express';
import {
  cancelMyOrder,
  createOrder,
  getAllOrders,
  getMyOrders,
  getOrderByNumber,
  updateOrderStatus,
} from '../controllers/order.controller.js';
import { authorize, protect } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { createOrderSchema, updateOrderStatusSchema } from '../validators/order.validator.js';

const router = Router();

router.use(protect);

router.post('/', validate(createOrderSchema), createOrder);
router.get('/my-orders', getMyOrders);
router.get('/admin/all', authorize('ADMIN'), getAllOrders);
router.get('/:orderNumber', getOrderByNumber);
router.patch('/:id/cancel', cancelMyOrder);
router.patch('/:id/status', authorize('ADMIN'), validate(updateOrderStatusSchema), updateOrderStatus);

export default router;
