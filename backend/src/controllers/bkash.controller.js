import { env } from '../config/env.js';
import { Order } from '../models/order.model.js';
import { Payment } from '../models/payment.model.js';
import { logSystemActivity } from '../services/audit.service.js';
import {
  amountsMatch,
  createBkashPayment,
  executeBkashPayment,
  isBkashConfigured,
  queryBkashPayment,
} from '../services/bkash.service.js';
import { restoreStock } from '../services/order.service.js';
import { dispatchOrderPurchaseTracking } from '../services/tracking.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { hasPermission } from '../config/permissions.js';
import { recordCashbookMovement } from '../services/finance.service.js';
import { getBkashCreds } from '../services/paymentConfig.service.js';
import { extractOrderToken, signOrderAccessToken, verifyOrderAccessToken } from '../utils/orderAccessToken.js';

export const initBkashPayment = asyncHandler(async (req, res) => {
  const { orderNumber } = req.body;
  if (!orderNumber) throw new ApiError(400, 'Order number is required');

  if (!(await isBkashConfigured())) {
    throw new ApiError(503, 'bKash direct payment is not configured yet');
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

  const callbackUrl = `${env.serverUrl}/api/v1/payments/bkash/callback`;
  const created = await createBkashPayment({
    amount: order.totalAmount,
    invoiceNumber: order.orderNumber,
    payerReference: order.shippingAddress?.phone || order.orderNumber,
    callbackUrl,
  });

  if (!created?.paymentID || !created?.bkashURL) {
    throw new ApiError(502, created?.statusMessage || 'Failed to initialize bKash payment');
  }

  await Payment.create({
    order: order._id,
    user: req.user?._id || null,
    transactionId: created.paymentID,
    gateway: 'BKASH',
    amount: order.totalAmount,
    currency: 'BDT',
    status: 'INITIATED',
    rawResponse: created,
  });

  const bkashCreds = await getBkashCreds();
  return res.status(200).json(
    new ApiResponse(
      200,
      {
        gatewayUrl: created.bkashURL,
        paymentID: created.paymentID,
        mode: bkashCreds.isLive ? 'LIVE' : 'SANDBOX',
      },
      'bKash payment session initialized'
    )
  );
});

export const bkashCallback = asyncHandler(async (req, res) => {
  const { paymentID, status } = req.query || {};
  if (!paymentID) {
    return res.redirect(`${env.clientUrl}/payment/status?status=failed&reason=missing_payment_id`);
  }

  const payment = await Payment.findOne({ transactionId: String(paymentID), gateway: 'BKASH' });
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

  let txData = null;

  if (status !== 'success') {
    const kind = status === 'cancel' ? 'CANCELLED' : 'FAILED';
    const verified = await queryBkashPayment(String(paymentID)).catch(() => null);

    if (!verified) {
      logSystemActivity({
        actorName: 'bKash Gateway',
        action: 'order.payment_cancel_unverified',
        category: 'order',
        entityType: 'payment',
        entityId: payment._id,
        entityLabel: payment.transactionId,
        summary: `Ignored unverified bKash ${kind.toLowerCase()} callback for order ${order.orderNumber} (gateway unreachable)`,
      });
      return res.redirect(
        `${env.clientUrl}/payment/status?status=failed&reason=unverified&order=${order.orderNumber}`
      );
    }

    const remoteStatus = String(verified.transactionStatus || '');
    if (remoteStatus === 'Completed') {
      // Gateway says Completed despite cancel/failure query param — fall through to server-verified paid flow.
      txData = verified;
    } else if (['Cancelled', 'Failed', 'Expired', 'Declined'].includes(remoteStatus)) {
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
            note:
              kind === 'CANCELLED'
                ? 'bKash payment cancelled (verified with gateway)'
                : 'bKash payment failed (verified with gateway)',
          });
          await order.save();
          await restoreStock(order.items);
        }
      }
      return res.redirect(
        `${env.clientUrl}/payment/status?status=${kind === 'CANCELLED' ? 'cancelled' : 'failed'}&order=${order.orderNumber}`
      );
    } else {
      // Still non-terminal (e.g. Initiated) — do not cancel order so in-progress payments cannot be spoof-cancelled.
      return res.redirect(
        `${env.clientUrl}/payment/status?status=${kind === 'CANCELLED' ? 'cancelled' : 'failed'}&order=${order.orderNumber}`
      );
    }
  }

  // Server-to-server execute; fall back to query if execute timed out or already completed.
  if (!txData) {
    try {
      txData = await executeBkashPayment(String(paymentID));
    } catch {
      txData = await queryBkashPayment(String(paymentID)).catch(() => null);
    }
  }

  const valid =
    txData &&
    txData.transactionStatus === 'Completed' &&
    txData.statusCode === '0000' &&
    (txData.currency || 'BDT') === (payment.currency || 'BDT') &&
    amountsMatch(txData.amount, payment.amount);

  if (!valid) {
    logSystemActivity({
      actorName: 'bKash Gateway',
      action: 'order.payment_verification_failed',
      category: 'order',
      entityType: 'payment',
      entityId: payment._id,
      entityLabel: payment.transactionId,
      summary: `bKash payment verification failed for order ${order.orderNumber}`,
    });
    return res.redirect(`${env.clientUrl}/payment/status?status=failed&reason=verification_failed&order=${order.orderNumber}`);
  }

  await Payment.updateOne(
    { _id: payment._id, status: { $ne: 'VALIDATED' } },
    {
      $set: {
        status: 'VALIDATED',
        valId: txData.trxID || '',
        bankTranId: txData.trxID || '',
        cardType: 'bKash Direct',
        rawResponse: txData,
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
            note: `Payment verified via bKash (${txData.trxID || paymentID})`,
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
      description: `bKash (${txData.trxID || paymentID}) for ${updated.orderNumber}`,
      referenceType: 'GATEWAY_COLLECTION',
      referenceId: updated._id,
    }).catch(() => {});
    logSystemActivity({
      actorName: 'bKash Gateway',
      action: 'order.payment_paid',
      category: 'order',
      entityType: 'order',
      entityId: updated._id,
      entityLabel: updated.orderNumber,
      summary: `Payment verified via bKash (${txData.trxID || paymentID}) for order ${updated.orderNumber}`,
      changes: [{ field: 'paymentStatus', label: 'Payment Status', from: 'PENDING', to: 'PAID' }],
    });
  }

  return res.redirect(`${env.clientUrl}/order-success/${order.orderNumber}?payment=paid&token=${signOrderAccessToken(order.orderNumber)}`);
});
