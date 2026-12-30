import crypto from 'crypto';
import { env } from '../config/env.js';
import { Order } from '../models/order.model.js';
import { Payment } from '../models/payment.model.js';
import { logSystemActivity } from '../services/audit.service.js';
import { amountsMatch, createNagadPayment, isNagadConfigured, verifyNagadPayment } from '../services/nagad.service.js';
import { restoreStock } from '../services/order.service.js';
import { dispatchOrderPurchaseTracking } from '../services/tracking.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getClientIp } from '../utils/clientIp.js';
import { hasPermission } from '../config/permissions.js';
import { recordCashbookMovement } from '../services/finance.service.js';
import { getNagadCreds } from '../services/paymentConfig.service.js';
import { extractOrderToken, signOrderAccessToken, verifyOrderAccessToken } from '../utils/orderAccessToken.js';

export const initNagadPayment = asyncHandler(async (req, res) => {
  const { orderNumber } = req.body;
  if (!orderNumber) throw new ApiError(400, 'Order number is required');

  if (!(await isNagadConfigured())) {
    throw new ApiError(503, 'Nagad direct payment is not configured yet');
  }

  const order = await Order.findOne({ orderNumber });
  if (!order) throw new ApiError(404, 'Order not found');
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
  if (order.paymentStatus === 'PAID') throw new ApiError(400, 'This order is already paid');
  if (order.orderStatus === 'CANCELLED') throw new ApiError(400, 'This order has been cancelled');

  const nagadOrderId = `${order.orderNumber.replace(/[^A-Za-z0-9]/g, '')}${crypto.randomBytes(2).toString('hex').toUpperCase()}`.slice(0, 20);
  const callbackUrl = `${env.serverUrl}/api/v1/payments/nagad/callback`;
  const clientIp = getClientIp(req) || '127.0.0.1';

  const created = await createNagadPayment({
    orderId: nagadOrderId,
    amount: order.totalAmount,
    callbackUrl,
    clientIp,
  });

  await Payment.create({
    order: order._id,
    user: req.user?._id || null,
    transactionId: created.paymentReferenceId,
    gateway: 'NAGAD',
    amount: order.totalAmount,
    currency: 'BDT',
    status: 'INITIATED',
    rawResponse: { nagadOrderId, ...created.raw },
  });

  const nagadCreds = await getNagadCreds();
  return res.status(200).json(
    new ApiResponse(
      200,
      {
        gatewayUrl: created.callBackUrl,
        paymentReferenceId: created.paymentReferenceId,
        mode: nagadCreds.isLive ? 'LIVE' : 'SANDBOX',
      },
      'Nagad payment session initialized'
    )
  );
});

export const nagadCallback = asyncHandler(async (req, res) => {
  const { payment_ref_id: paymentRefId, status } = req.query || {};
  if (!paymentRefId) {
    return res.redirect(`${env.clientUrl}/payment/status?status=failed&reason=missing_payment_ref`);
  }

  const payment = await Payment.findOne({ transactionId: String(paymentRefId), gateway: 'NAGAD' });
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

  let verifyData = null;

  if (String(status || '').toLowerCase() !== 'success') {
    const kind = String(status || '').toLowerCase() === 'cancelled' ? 'CANCELLED' : 'FAILED';
    const verified = await verifyNagadPayment(String(paymentRefId)).catch(() => null);

    if (!verified) {
      logSystemActivity({
        actorName: 'Nagad Gateway',
        action: 'order.payment_cancel_unverified',
        category: 'order',
        entityType: 'payment',
        entityId: payment._id,
        entityLabel: payment.transactionId,
        summary: `Ignored unverified Nagad ${kind.toLowerCase()} callback for order ${order.orderNumber} (gateway unreachable)`,
      });
      return res.redirect(
        `${env.clientUrl}/payment/status?status=failed&reason=unverified&order=${order.orderNumber}`
      );
    }

    const remoteStatus = String(verified.status || '');
    if (remoteStatus === 'Success') {
      // Gateway reports Success despite cancel/failure query param — fall through to server-verified paid flow.
      verifyData = verified;
    } else if (['Cancelled', 'Failed', 'Aborted', 'Expired', 'Declined', 'Invalid'].includes(remoteStatus)) {
      if (payment.status === 'INITIATED') {
        await Payment.updateOne(
          { _id: payment._id, status: 'INITIATED' },
          { $set: { status: kind, rawResponse: { query: req.query, verified } } }
        );
        const otherActive = await Payment.exists({
          order: order._id,
          _id: { $ne: payment._id },
          status: { $in: ['INITIATED', 'VALIDATED'] },
          createdAt: { $gt: payment.createdAt },
        });
        if (!otherActive && order.orderStatus !== 'CANCELLED') {
          order.paymentStatus = kind;
          order.orderStatus = 'CANCELLED';
          order.statusHistory.push({
            status: 'CANCELLED',
            note: `Nagad payment ${kind.toLowerCase()} (verified with gateway)`,
          });
          await order.save();
          await restoreStock(order.items);
        }
      }
      return res.redirect(
        `${env.clientUrl}/payment/status?status=${kind === 'CANCELLED' ? 'cancelled' : 'failed'}&order=${order.orderNumber}`
      );
    } else {
      // Still non-terminal (e.g. Pending/OrderCreated/Ready) — do not cancel order so in-progress payments cannot be spoof-cancelled.
      return res.redirect(
        `${env.clientUrl}/payment/status?status=${kind === 'CANCELLED' ? 'cancelled' : 'failed'}&order=${order.orderNumber}`
      );
    }
  }

  if (!verifyData) {
    try {
      verifyData = await verifyNagadPayment(String(paymentRefId));
    } catch {
      return res.redirect(`${env.clientUrl}/payment/status?status=failed&reason=verification_unreachable&order=${order.orderNumber}`);
    }
  }

  const valid =
    verifyData &&
    verifyData.status === 'Success' &&
    amountsMatch(verifyData.amount, payment.amount);

  if (!valid) {
    logSystemActivity({
      actorName: 'Nagad Gateway',
      action: 'order.payment_verification_failed',
      category: 'order',
      entityType: 'payment',
      entityId: payment._id,
      entityLabel: payment.transactionId,
      summary: `Nagad verification failed for order ${order.orderNumber}`,
    });
    return res.redirect(`${env.clientUrl}/payment/status?status=failed&reason=verification_failed&order=${order.orderNumber}`);
  }

  await Payment.updateOne(
    { _id: payment._id, status: { $ne: 'VALIDATED' } },
    {
      $set: {
        status: 'VALIDATED',
        valId: verifyData.issuerPaymentRefNo || '',
        bankTranId: verifyData.issuerPaymentRefNo || '',
        cardType: 'Nagad Direct',
        rawResponse: verifyData,
      },
    }
  );

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, paymentStatus: { $ne: 'PAID' } },
    { $set: { paymentStatus: 'PAID' } },
    { returnDocument: 'after' }
  );

  if (updated) {
    await Order.updateOne(
      { _id: updated._id },
      {
        $push: {
          statusHistory: {
            status: updated.orderStatus,
            note: `Payment verified via Nagad (${verifyData.issuerPaymentRefNo || paymentRefId})`,
          },
        },
      }
    );
    dispatchOrderPurchaseTracking(updated, { baseClientUrl: env.clientUrl }).catch(() => {});
    recordCashbookMovement({
      preferType: 'WALLET',
      direction: 'IN',
      amount: Number(updated.totalAmount || 0),
      category: 'Online Gateway Collection',
      description: `Nagad (${verifyData.issuerPaymentRefNo || paymentRefId}) for ${updated.orderNumber}`,
      referenceType: 'GATEWAY_COLLECTION',
      referenceId: updated._id,
    }).catch(() => {});
    logSystemActivity({
      actorName: 'Nagad Gateway',
      action: 'order.payment_paid',
      category: 'order',
      entityType: 'order',
      entityId: updated._id,
      entityLabel: updated.orderNumber,
      summary: `Payment verified via Nagad (${verifyData.issuerPaymentRefNo || paymentRefId}) for order ${updated.orderNumber}`,
      changes: [{ field: 'paymentStatus', label: 'Payment Status', from: 'PENDING', to: 'PAID' }],
    });
  }

  return res.redirect(`${env.clientUrl}/order-success/${order.orderNumber}?payment=paid&token=${signOrderAccessToken(order.orderNumber)}`);
});
