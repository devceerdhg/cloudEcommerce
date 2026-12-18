import { Router } from 'express';
import {
  cancelMyOrder,
  createOrder,
  deleteOrder,
  editOrder,
  getAllOrders,
  getMyOrders,
  getOrderByNumber,
  resendOrderFraudOtp,
  streamAdminOrders,
  updateOrderDetails,
  updateOrderStatus,
  verifyOrderFraudOtp,
} from '../controllers/order.controller.js';
import { requirePermission, requireStaff, optionalProtect, protect } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  createOrderSchema,
  editOrderSchema,
  updateOrderDetailsSchema,
  updateOrderStatusSchema,
  verifyFraudOtpSchema,
} from '../validators/order.validator.js';

const router = Router();

router.post('/', optionalProtect, validate(createOrderSchema), createOrder);
router.post('/:orderNumber/verify-fraud-otp', optionalProtect, validate(verifyFraudOtpSchema), verifyOrderFraudOtp);
router.post('/:orderNumber/resend-fraud-otp', optionalProtect, resendOrderFraudOtp);
router.get('/my-orders', protect, getMyOrders);
router.get('/admin/stream', protect, requirePermission('orders.view'), streamAdminOrders);
router.get('/admin/all', protect, requirePermission('orders.view'), getAllOrders);
router.get('/:orderNumber', optionalProtect, getOrderByNumber);
router.patch('/:id/cancel', protect, cancelMyOrder);
router.patch('/:id/status', protect, requirePermission('orders.status'), validate(updateOrderStatusSchema), updateOrderStatus);
router.patch('/:id/details', protect, requirePermission('orders.edit'), validate(updateOrderDetailsSchema), updateOrderDetails);
router.patch('/:id/edit', protect, requirePermission('orders.edit'), validate(editOrderSchema), editOrder);
router.delete('/:id', protect, requirePermission('orders.delete'), deleteOrder);

export default router;
