import crypto from 'crypto';
import { env } from '../config/env.js';
import { Order } from '../models/order.model.js';
import { Payment } from '../models/payment.model.js';
import { restoreStock } from '../services/order.service.js';
import { dispatchOrderPurchaseTracking } from '../services/tracking.service.js';
import { logSystemActivity } from '../services/audit.service.js';
import { recordCashbookMovement } from '../services/finance.service.js';
import { hasPermission } from '../config/permissions.js';
import { extractOrderToken, signOrderAccessToken, verifyOrderAccessToken } from '../utils/orderAccessToken.js';
import {
  confirmSslcommerzNotPaid,
  isMockGatewayAllowed,
  verifySslcommerzCallback,
} from '../services/sslcommerz.service.js';
import { getSslcommerzCreds } from '../services/paymentConfig.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const initSSLCommerzPayment = asyncHandler(async (req, res) => {
  const { orderNumber } = req.body;
  if (!orderNumber) {
    throw new ApiError(400, 'Order number is required');
  }

  const order = await Order.findOne({ orderNumber });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }
  const isStaff = Boolean(
    req.user && (hasPermission(req.user, 'orders.payment_status') || hasPermission(req.user, 'orders.create_manual'))
  );
  const isOwner = Boolean(req.user && order.user && String(order.user) === String(req.user._id));
  const hasToken = verifyOrderAccessToken(order.orderNumber, extractOrderToken(req));
  if (!isStaff && !isOwner && !hasToken) {
    throw new ApiError(403, 'Not authorized to initialize payment for this order');
  }
  if (order.fraudCheck?.otpRequired && !order.fraudCheck?.otpVerified) {
    throw new ApiError(400, 'Please verify the mobile OTP before proceeding to payment');
  }

  if (order.paymentStatus === 'PAID') {
    throw new ApiError(400, 'This order is already paid');
  }
  if (order.orderStatus === 'CANCELLED') {
    throw new ApiError(400, 'This order has been cancelled');
  }

  const sslCreds = await getSslcommerzCreds();
  const mockAllowed = await isMockGatewayAllowed();
  if (!sslCreds.configured && !mockAllowed) {
    throw new ApiError(503, 'Online payment is not available right now');
  }

  const tranId = `TXN-${order.orderNumber}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  await Payment.create({
    order: order._id,
    user: req.user?._id || null,
    transactionId: tranId,
    gateway: 'SSLCOMMERZ',
    amount: order.totalAmount,
    currency: 'BDT',
    status: 'INITIATED',
  });

  if (sslCreds.configured) {
    const sslUrl = sslCreds.isLive
      ? 'https://securepay.sslcommerz.com/gwprocess/v4/api.php'
      : 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php';

    const customerEmail = req.user?.email || order.shippingAddress?.email || order.guestEmail || 'customer@example.com';

    const formBody = new URLSearchParams({
      store_id: sslCreds.storeId,
      store_passwd: sslCreds.storePasswd,
      total_amount: String(order.totalAmount),
      currency: 'BDT',
      tran_id: tranId,
      success_url: `${env.serverUrl}/api/v1/payments/sslcommerz/success`,
      fail_url: `${env.serverUrl}/api/v1/payments/sslcommerz/fail`,
      cancel_url: `${env.serverUrl}/api/v1/payments/sslcommerz/cancel`,
      ipn_url: `${env.serverUrl}/api/v1/payments/sslcommerz/ipn`,
      shipping_method: order.deliveryMethod || 'Courier',
      product_name: `Order ${order.orderNumber}`,
      product_category: 'eCommerce',
      product_profile: 'general',
      cus_name: order.shippingAddress.fullName,
      cus_email: customerEmail,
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
      value_a: order.orderNumber,
    });

    const response = await fetch(sslUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formBody.toString(),
    });
    const sslData = await response.json().catch(() => null);

    if (sslData?.status !== 'SUCCESS' || !sslData?.GatewayPageURL) {
      throw new ApiError(502, sslData?.failedreason || 'SSLCommerz session initialization failed');
    }

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          gatewayUrl: sslData.GatewayPageURL,
          transactionId: tranId,
          mode: sslCreds.mode,
        },
        'Payment session initialized'
      )
    );
  }

  // Built-in interactive mock sandbox (development only, never in production)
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

/**
 * Idempotently mark a payment + its order as paid. Safe to call from both the browser
 * success redirect and the IPN, in any order, any number of times.
 */
const markPaymentPaid = async ({ payment, gatewayData, actorName }) => {
  const cardType = gatewayData?.card_type || 'Online';

  await Payment.updateOne(
    { _id: payment._id, status: { $ne: 'VALIDATED' } },
    {
      $set: {
        status: 'VALIDATED',
        valId: gatewayData?.val_id || '',
        bankTranId: gatewayData?.bank_tran_id || '',
        cardType,
        rawResponse: gatewayData || null,
      },
    }
  );

  const order = await Order.findOneAndUpdate(
    { _id: payment.order, paymentStatus: { $ne: 'PAID' } },
    { $set: { paymentStatus: 'PAID' } },
    { returnDocument: 'after' }
  );

  if (!order) {
    // Already paid by a previous callback
    return Order.findById(payment.order);
  }

  await Order.updateOne(
    { _id: order._id },
    { $push: { statusHistory: { status: order.orderStatus, note: `Payment verified via SSLCommerz (${cardType})` } } }
  );

  dispatchOrderPurchaseTracking(order, { baseClientUrl: env.clientUrl }).catch(() => {});
  // Record online payment collection into Gateway Settlement Wallet (or default Bank)
  recordCashbookMovement({
    preferType: 'WALLET',
    direction: 'IN',
    amount: Number(order.totalAmount || 0),
    category: 'Online Gateway Collection',
    description: `SSLCommerz (${cardType}) for ${order.orderNumber}`,
    referenceType: 'GATEWAY_COLLECTION',
    referenceId: order._id,
  }).catch(() => {});
  logSystemActivity({
    actorName,
    action: 'order.payment_paid',
    category: 'order',
    entityType: 'order',
    entityId: order._id,
    entityLabel: order.orderNumber,
    summary: `Payment verified via SSLCommerz (${cardType}) for order ${order.orderNumber}`,
    changes: [{ field: 'paymentStatus', label: 'Payment Status', from: 'PENDING', to: 'PAID' }],
  });
  return order;
};

const flagSuspiciousCallback = (payment, reason, body, source) => {
  logSystemActivity({
    actorName: source,
    action: 'order.payment_verification_failed',
    category: 'order',
    entityType: 'payment',
    entityId: payment?._id,
    entityLabel: payment?.transactionId || body?.tran_id || 'unknown',
    summary: `Payment callback rejected (${reason}) for transaction ${payment?.transactionId || body?.tran_id || 'unknown'}`,
  });
};

export const sslcommerzSuccess = asyncHandler(async (req, res) => {
  const { tran_id } = req.body || {};

  const payment = tran_id ? await Payment.findOne({ transactionId: String(tran_id) }) : null;
  if (!payment) {
    return res.redirect(`${env.clientUrl}/payment/status?status=failed&reason=not_found`);
  }

  const order = await Order.findById(payment.order);
  if (!order) {
    return res.redirect(`${env.clientUrl}/payment/status?status=failed&reason=order_missing`);
  }

  if (order.paymentStatus === 'PAID') {
    return res.redirect(`${env.clientUrl}/order-success/${order.orderNumber}?payment=paid&token=${signOrderAccessToken(order.orderNumber)}`);
  }

  const verification = await verifySslcommerzCallback({ payment, body: req.body });
  if (!verification.ok) {
    flagSuspiciousCallback(payment, verification.reason, req.body, 'SSLCommerz Success Callback');
    return res.redirect(
      `${env.clientUrl}/payment/status?status=failed&reason=${encodeURIComponent(verification.reason)}&order=${order.orderNumber}`
    );
  }

  await markPaymentPaid({ payment, gatewayData: verification.data, actorName: 'SSLCommerz Gateway' });
  return res.redirect(`${env.clientUrl}/order-success/${order.orderNumber}?payment=paid&token=${signOrderAccessToken(order.orderNumber)}`);
});

const handleUnsuccessfulPayment = async (req, res, { kind }) => {
  const { tran_id } = req.body || {};
  const statusParam = kind === 'FAILED' ? 'failed' : 'cancelled';
  const payment = tran_id ? await Payment.findOne({ transactionId: String(tran_id) }) : null;

  if (!payment) {
    return res.redirect(`${env.clientUrl}/payment/status?status=${statusParam}`);
  }

  const order = await Order.findById(payment.order);

  // Only an INITIATED payment can transition, and only if the gateway confirms it was not paid.
  const canTransition = payment.status === 'INITIATED' && (await confirmSslcommerzNotPaid(payment.transactionId));
  if (!canTransition) {
    if (payment.status === 'INITIATED') {
      flagSuspiciousCallback(payment, `unconfirmed_${statusParam}`, req.body, 'SSLCommerz Callback');
    }
    return res.redirect(`${env.clientUrl}/payment/status?status=${statusParam}&order=${order?.orderNumber || ''}`);
  }

  await Payment.updateOne(
    { _id: payment._id, status: 'INITIATED' },
    { $set: { status: kind, rawResponse: req.body } }
  );

  if (order && order.paymentStatus !== 'PAID' && order.orderStatus !== 'CANCELLED') {
    // If another newer payment attempt is in flight, do not cancel the order.
    const otherActive = await Payment.exists({
      order: order._id,
      _id: { $ne: payment._id },
      status: { $in: ['INITIATED', 'VALIDATED'] },
      createdAt: { $gt: payment.createdAt },
    });

    if (!otherActive) {
      const note = kind === 'FAILED' ? 'Online payment failed' : 'Online payment cancelled by customer';
      order.paymentStatus = kind;
      order.orderStatus = 'CANCELLED';
      order.statusHistory.push({ status: 'CANCELLED', note });
      await order.save();
      await restoreStock(order.items);
      logSystemActivity({
        actorName: 'SSLCommerz Gateway',
        action: kind === 'FAILED' ? 'order.payment_failed' : 'order.payment_cancelled',
        category: 'order',
        entityType: 'order',
        entityId: order._id,
        entityLabel: order.orderNumber,
        summary: `${note} for order ${order.orderNumber}; order cancelled`,
        changes: [{ field: 'paymentStatus', label: 'Payment Status', from: 'PENDING', to: kind }],
      });
    }
  }

  return res.redirect(`${env.clientUrl}/payment/status?status=${statusParam}&order=${order?.orderNumber || ''}`);
};

export const sslcommerzFail = asyncHandler((req, res) => handleUnsuccessfulPayment(req, res, { kind: 'FAILED' }));

export const sslcommerzCancel = asyncHandler((req, res) => handleUnsuccessfulPayment(req, res, { kind: 'CANCELLED' }));

export const sslcommerzIpn = asyncHandler(async (req, res) => {
  const { tran_id, status } = req.body || {};
  if (!tran_id || !['VALID', 'VALIDATED'].includes(status)) {
    return res.status(200).json({ received: true });
  }

  const payment = await Payment.findOne({ transactionId: String(tran_id) });
  if (!payment || payment.status === 'VALIDATED') {
    return res.status(200).json({ received: true });
  }

  // IPN must never be trusted in mock mode — only a real gateway can confirm via IPN.
  const sslCredsIpn = await getSslcommerzCreds();
  if (!sslCredsIpn.configured) {
    flagSuspiciousCallback(payment, 'ipn_without_gateway', req.body, 'SSLCommerz IPN');
    return res.status(200).json({ received: true });
  }

  const verification = await verifySslcommerzCallback({ payment, body: req.body });
  if (!verification.ok) {
    flagSuspiciousCallback(payment, verification.reason, req.body, 'SSLCommerz IPN');
    return res.status(200).json({ received: true, verified: false });
  }

  await markPaymentPaid({ payment, gatewayData: verification.data, actorName: 'SSLCommerz IPN' });
  return res.status(200).json({ received: true, verified: true });
});
