import { Order } from '../models/order.model.js';
import { normalizePhone } from '../services/notification.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Public guest order tracking by orderNumber + shipping phone.
 * Intentionally masks street address and full contact details.
 */
export const trackOrderPublic = asyncHandler(async (req, res) => {
  const orderNumber = String(req.body?.orderNumber || req.query?.orderNumber || '').trim().toUpperCase();
  const phoneInput = normalizePhone(req.body?.phone || req.query?.phone || '');

  if (!orderNumber || phoneInput.length < 10) {
    throw new ApiError(400, 'Please enter both your order number and mobile number');
  }

  const order = await Order.findOne({ orderNumber }).select(
    'orderNumber orderStatus paymentStatus paymentMethod deliveryMethod totalAmount shippingFee items statusHistory shippingAddress.city shippingAddress.fullName shippingAddress.phone tracking createdAt updatedAt'
  ).lean();

  const orderPhone = normalizePhone(order?.shippingAddress?.phone || '');
  if (!order || !orderPhone || orderPhone !== phoneInput) {
    throw new ApiError(404, 'No order found matching that order number and phone number');
  }

  const nameParts = String(order.shippingAddress?.fullName || '').trim().split(/\s+/);
  const maskedName = nameParts[0] ? `${nameParts[0]} ${nameParts.slice(1).map((p) => `${p[0] || ''}.`).join(' ')}`.trim() : 'Customer';

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        deliveryMethod: order.deliveryMethod,
        totalAmount: order.totalAmount,
        shippingFee: order.shippingFee,
        city: order.shippingAddress?.city || '',
        customerName: maskedName,
        itemCount: (order.items || []).reduce((sum, item) => sum + Number(item.quantity || 1), 0),
        items: (order.items || []).map((item) => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          image: item.image || '',
          variantLabel: item.variantLabel || '',
        })),
        courier: order.tracking?.trackingNumber
          ? {
              name: order.tracking.courierName || '',
              trackingNumber: order.tracking.trackingNumber,
              trackingUrl: order.tracking.trackingUrl || '',
              status: order.tracking.courierStatus || '',
            }
          : null,
        statusHistory: (order.statusHistory || []).map((h) => ({
          status: h.status,
          note: h.note || '',
          at: h.updatedAt || h.createdAt || order.updatedAt,
        })),
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      },
      'Order tracking fetched'
    )
  );
});
