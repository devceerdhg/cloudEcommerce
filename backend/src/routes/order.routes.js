import { Router } from 'express';
import {
  cancelMyOrder,
  createOrder,
  deleteOrder,
  editOrder,
  getAllOrders,
  getMyOrders,
  getOrderByNumber,
  getUnreadOrders,
  markAllOrdersAsRead,
  markOrderAsRead,
  resendOrderFraudOtp,
  streamAdminOrders,
  updateOrderDetails,
  updateOrderStatus,
  verifyOrderFraudOtp,
} from '../controllers/order.controller.js';
import rateLimit from 'express-rate-limit';
import { trackOrderPublic } from '../controllers/publicTracking.controller.js';
import { createRateLimitStore } from '../config/redis.js';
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

const trackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRateLimitStore('rl:order-track:'),
  message: { success: false, message: 'Too many tracking requests. Please try again shortly.' },
});

router.post('/track', trackLimiter, trackOrderPublic);
router.post('/', optionalProtect, validate(createOrderSchema), createOrder);
router.post('/:orderNumber/verify-fraud-otp', optionalProtect, validate(verifyFraudOtpSchema), verifyOrderFraudOtp);
router.post('/:orderNumber/resend-fraud-otp', optionalProtect, resendOrderFraudOtp);
router.get('/my-orders', protect, getMyOrders);
router.get('/admin/stream', protect, requirePermission('orders.view'), streamAdminOrders);
router.get('/admin/unread', protect, requirePermission('orders.view'), getUnreadOrders);
router.patch('/admin/read-all', protect, requirePermission('orders.view'), markAllOrdersAsRead);
router.get('/admin/all', protect, requirePermission('orders.view'), getAllOrders);
router.get('/:orderNumber', optionalProtect, getOrderByNumber);
router.patch('/:id/read', protect, requirePermission('orders.view'), markOrderAsRead);
router.patch('/:id/cancel', protect, cancelMyOrder);
router.patch('/:id/status', protect, requirePermission('orders.status'), validate(updateOrderStatusSchema), updateOrderStatus);
router.patch('/:id/details', protect, requirePermission('orders.edit'), validate(updateOrderDetailsSchema), updateOrderDetails);
router.patch('/:id/edit', protect, requirePermission('orders.edit'), validate(editOrderSchema), editOrder);
router.delete('/:id', protect, requirePermission('orders.delete'), deleteOrder);

export default router;
