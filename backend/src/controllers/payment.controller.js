import crypto from 'crypto';
import { env } from '../config/env.js';
import { Order } from '../models/order.model.js';
import { Payment } from '../models/payment.model.js';
import { restoreStock } from '../services/order.service.js';
import { dispatchOrderPurchaseTracking } from '../services/tracking.service.js';
import { logSystemActivity } from '../services/audit.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const initSSLCommerzPayment = asyncHandler(async (req, res) => {
  const { orderNumber } = req.body;
  if (!orderNumber) {
    throw new ApiError(400, 'Order number is required');
  }

  const query = req.user ? { orderNumber, user: req.user._id } : { orderNumber, user: null };
  const order = await Order.findOne(query);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.paymentStatus === 'PAID') {
    throw new ApiError(400, 'This order is already paid');
  }

  const tranId = `TXN-${order.orderNumber}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  await Payment.create({
    order: order._id,
    user: req.user?._id || null,
    transactionId: tranId,
    gateway: 'SSLCOMMERZ',
    amount: order.totalAmount,
    currency: 'BDT',
    status: 'INITIATED',
  });

  // If real SSLCommerz store credentials are configured in .env, call SSLCommerz API
  if (env.sslczStoreId && env.sslczStorePasswd) {
    const sslUrl = env.sslczIsLive
      ? 'https://securepay.sslcommerz.com/gwprocess/v4/api.php'
      : 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php';

    const formBody = new URLSearchParams({
      store_id: env.sslczStoreId,
      store_passwd: env.sslczStorePasswd,
      total_amount: String(order.totalAmount),
      currency: 'BDT',
      tran_id: tranId,
      success_url: `${env.serverUrl}/api/v1/payments/sslcommerz/success`,
      fail_url: `${env.serverUrl}/api/v1/payments/sslcommerz/fail`,
      cancel_url: `${env.serverUrl}/api/v1/payments/sslcommerz/cancel`,
      ipn_url: `${env.serverUrl}/api/v1/payments/sslcommerz/ipn`,
      shipping_method: order.deliveryMethod,
      product_name: `Maison Rose Order ${order.orderNumber}`,
      product_category: 'eCommerce',
      product_profile: 'general',
      cus_name: order.shippingAddress.fullName,
      cus_email: req.user.email,
      cus_add1: order.shippingAddress.street,
      cus_city: order.shippingAddress.city,
      cus_postcode: order.shippingAddress.postalCode || '1200',
      cus_country: order.shippingAddress.country || 'Bangladesh',
      cus_phone: order.shippingAddress.phone,
      ship_name: order.shippingAddress.fullName,
      ship_add1: order.shippingAddress.street,
      ship_city: order.shippingAddress.city,
      ship_postcode: order.shippingAddress.postalCode || '1200',
      ship_country: order.shippingAddress.country || 'Bangladesh',
    });

    const response = await fetch(sslUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formBody.toString(),
    });
    const sslData = await response.json();

    if (sslData?.status !== 'SUCCESS' || !sslData?.GatewayPageURL) {
      throw new ApiError(502, sslData?.failedreason || 'SSLCommerz session initialization failed');
    }

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          gatewayUrl: sslData.GatewayPageURL,
          transactionId: tranId,
          mode: env.sslczIsLive ? 'LIVE' : 'SANDBOX',
        },
        'Payment session initialized'
      )
    );
  }

  // Built-in interactive Mock SSLCommerz Sandbox when store credentials are omitted in dev
  const mockParams = new URLSearchParams({
    tran_id: tranId,
    order: order.orderNumber,
    amount: String(order.totalAmount),
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        gatewayUrl: `${env.clientUrl}/payment/mock-gateway?${mockParams.toString()}`,
        transactionId: tranId,
        mode: 'MOCK_SANDBOX',
      },
      'Sandbox payment session initialized'
    )
  );
});

export const sslcommerzSuccess = asyncHandler(async (req, res) => {
  const { tran_id, val_id = 'MOCK_VAL_ID', bank_tran_id = '', card_type = 'bKash/Card' } = req.body;

  const payment = await Payment.findOne({ transactionId: tran_id });
  if (!payment) {
    return res.redirect(`${env.clientUrl}/payment/status?status=failed&reason=not_found`);
  }

  const order = await Order.findById(payment.order);
  if (!order) {
    return res.redirect(`${env.clientUrl}/payment/status?status=failed&reason=order_missing`);
  }

  payment.status = 'VALIDATED';
  payment.valId = val_id;
  payment.bankTranId = bank_tran_id;
  payment.cardType = card_type;
  payment.rawResponse = req.body;
  await payment.save();

  if (order.paymentStatus !== 'PAID') {
    order.paymentStatus = 'PAID';
    if (order.orderStatus === 'PENDING') {
      order.orderStatus = 'CONFIRMED';
    }
    order.statusHistory.push({
      status: order.orderStatus,
      note: `Payment verified via SSLCommerz (${card_type})`,
    });
    await order.save();
    dispatchOrderPurchaseTracking(order, { baseClientUrl: env.clientUrl }).catch(() => {});
    logSystemActivity({
      actorName: 'SSLCommerz Gateway',
      action: 'order.payment_paid',
      category: 'order',
      entityType: 'order',
      entityId: order._id,
      entityLabel: order.orderNumber,
      summary: `Payment verified via SSLCommerz (${card_type || 'Online'}) for order ${order.orderNumber}`,
      changes: [{ field: 'paymentStatus', label: 'Payment Status', from: 'PENDING', to: 'PAID' }],
    });
  }

  return res.redirect(`${env.clientUrl}/order-success/${order.orderNumber}?payment=paid`);
});

export const sslcommerzFail = asyncHandler(async (req, res) => {
  const { tran_id } = req.body;
  const payment = await Payment.findOne({ transactionId: tran_id });

  if (payment) {
    payment.status = 'FAILED';
    payment.rawResponse = req.body;
    await payment.save();

    const order = await Order.findById(payment.order);
    if (order && order.paymentStatus !== 'PAID') {
      order.paymentStatus = 'FAILED';
      order.orderStatus = 'CANCELLED';
      order.statusHistory.push({
        status: 'CANCELLED',
        note: 'Online payment failed',
      });
      await order.save();
      await restoreStock(order.items);
      logSystemActivity({
        actorName: 'SSLCommerz Gateway',
        action: 'order.payment_failed',
        category: 'order',
        entityType: 'order',
        entityId: order._id,
        entityLabel: order.orderNumber,
        summary: `Online payment failed for order ${order.orderNumber}; order cancelled`,
        changes: [{ field: 'paymentStatus', label: 'Payment Status', from: 'PENDING', to: 'FAILED' }],
      });
    }
    return res.redirect(
      `${env.clientUrl}/payment/status?status=failed&order=${order?.orderNumber || ''}`
    );
  }

  return res.redirect(`${env.clientUrl}/payment/status?status=failed`);
});

export const sslcommerzCancel = asyncHandler(async (req, res) => {
  const { tran_id } = req.body;
  const payment = await Payment.findOne({ transactionId: tran_id });

  if (payment) {
    payment.status = 'CANCELLED';
    payment.rawResponse = req.body;
    await payment.save();

    const order = await Order.findById(payment.order);
    if (order && order.paymentStatus !== 'PAID') {
      order.paymentStatus = 'CANCELLED';
      order.orderStatus = 'CANCELLED';
      order.statusHistory.push({
        status: 'CANCELLED',
        note: 'Online payment cancelled by customer',
      });
      await order.save();
      await restoreStock(order.items);
      logSystemActivity({
        actorName: 'SSLCommerz Gateway',
        action: 'order.payment_cancelled',
        category: 'order',
        entityType: 'order',
        entityId: order._id,
        entityLabel: order.orderNumber,
        summary: `Online payment cancelled by customer for order ${order.orderNumber}`,
        changes: [{ field: 'paymentStatus', label: 'Payment Status', from: 'PENDING', to: 'CANCELLED' }],
      });
    }
    return res.redirect(
      `${env.clientUrl}/payment/status?status=cancelled&order=${order?.orderNumber || ''}`
    );
  }

  return res.redirect(`${env.clientUrl}/payment/status?status=cancelled`);
});

export const sslcommerzIpn = asyncHandler(async (req, res) => {
  const { tran_id, status } = req.body;
  if (tran_id && status === 'VALID') {
    const payment = await Payment.findOne({ transactionId: tran_id });
    if (payment && payment.status !== 'VALIDATED') {
      payment.status = 'VALIDATED';
      payment.rawResponse = req.body;
      await payment.save();

      const updatedOrder = await Order.findByIdAndUpdate(
        payment.order,
        {
          paymentStatus: 'PAID',
          orderStatus: 'CONFIRMED',
        },
        { returnDocument: 'after' }
      );
      if (updatedOrder) {
        dispatchOrderPurchaseTracking(updatedOrder, { baseClientUrl: env.clientUrl }).catch(() => {});
        logSystemActivity({
          actorName: 'SSLCommerz IPN',
          action: 'order.payment_paid',
          category: 'order',
          entityType: 'order',
          entityId: updatedOrder._id,
          entityLabel: updatedOrder.orderNumber,
          summary: `IPN confirmed online payment for order ${updatedOrder.orderNumber}`,
          changes: [{ field: 'paymentStatus', label: 'Payment Status', from: 'PENDING', to: 'PAID' }],
        });
      }
    }
  }
  return res.status(200).json({ received: true });
});
