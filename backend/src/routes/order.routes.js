import { Router } from 'express';
import {
  cancelMyOrder,
  createAdminOrder,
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
import { requireAnyPermission, optionalProtect, protect } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  createAdminOrderSchema,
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

const orderLookupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRateLimitStore('rl:order-lookup:'),
  message: { success: false, message: 'Too many order lookup requests. Please wait and try again.' },
});

const fraudOtpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRateLimitStore('rl:fraud-otp-verify:'),
  message: { success: false, message: 'Too many OTP verification attempts. Please wait and try again.' },
});

const fraudOtpResendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRateLimitStore('rl:fraud-otp-resend:'),
  message: { success: false, message: 'Too many OTP resend requests. Please wait before trying again.' },
});

router.post('/track', trackLimiter, trackOrderPublic);
router.post('/', optionalProtect, validate(createOrderSchema), createOrder);
router.post('/:orderNumber/verify-fraud-otp', fraudOtpVerifyLimiter, optionalProtect, validate(verifyFraudOtpSchema), verifyOrderFraudOtp);
router.post('/:orderNumber/resend-fraud-otp', fraudOtpResendLimiter, optionalProtect, resendOrderFraudOtp);
router.get('/my-orders', protect, getMyOrders);
router.get('/admin/stream', protect, requireAnyPermission('orders.view'), streamAdminOrders);
router.get('/admin/unread', protect, requireAnyPermission('orders.view'), getUnreadOrders);
router.patch('/admin/read-all', protect, requireAnyPermission('orders.view'), markAllOrdersAsRead);
router.get('/admin/all', protect, requireAnyPermission('orders.view'), getAllOrders);
router.post('/admin/create', protect, requireAnyPermission('orders.create_manual', 'orders.edit'), validate(createAdminOrderSchema), createAdminOrder);
router.get('/:orderNumber', orderLookupLimiter, optionalProtect, getOrderByNumber);
router.patch('/:id/read', protect, requireAnyPermission('orders.view'), markOrderAsRead);
router.patch('/:id/cancel', protect, cancelMyOrder);
router.patch('/:id/status', protect, requireAnyPermission('orders.status_confirm', 'orders.status_dispatch', 'orders.status_complete', 'orders.status_cancel', 'orders.status'), validate(updateOrderStatusSchema), updateOrderStatus);
router.patch('/:id/details', protect, requireAnyPermission('orders.edit_customer', 'orders.notes_manage', 'orders.payment_status', 'orders.edit'), validate(updateOrderDetailsSchema), updateOrderDetails);
router.patch('/:id/edit', protect, requireAnyPermission('orders.edit_items', 'orders.edit_pricing', 'orders.edit_customer', 'orders.edit'), validate(editOrderSchema), editOrder);
router.delete('/:id', protect, requireAnyPermission('orders.delete'), deleteOrder);

export default router;
