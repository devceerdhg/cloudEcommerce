import crypto from 'crypto';
import { env } from '../config/env.js';

const getTokenSecret = () => `${env.jwtAccessSecret}::order-access-v1`;

/**
 * Generates a deterministic stateless HMAC token bound to an orderNumber
 * so guest checkout customers can safely view their receipt & accept upsells
 * without exposing sequential/guessable orders to enumeration.
 */
export const signOrderAccessToken = (orderNumber) => {
  const num = String(orderNumber || '').trim();
  if (!num) return '';
  return crypto
    .createHmac('sha256', getTokenSecret())
    .update(num)
    .digest('hex')
    .slice(0, 32);
};

export const verifyOrderAccessToken = (orderNumber, token) => {
  const num = String(orderNumber || '').trim();
  const given = String(token || '').trim();
  if (!num || !given) return false;
  const expected = signOrderAccessToken(num);
  const expectedBuf = Buffer.from(expected, 'utf8');
  const givenBuf = Buffer.from(given, 'utf8');
  if (expectedBuf.length !== givenBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, givenBuf);
};

export const extractOrderToken = (req) =>
  String(
    req?.query?.token ||
      req?.body?.token ||
      req?.headers?.['x-order-token'] ||
      ''
  ).trim();

/** Strips internal/staff-only fields before returning an order to a customer or guest. */
export const sanitizeOrderForCustomer = (order) => {
  if (!order) return order;
  const obj = typeof order.toObject === 'function' ? order.toObject() : { ...order };
  delete obj.adminNotes;
  if (obj.fraudCheck && typeof obj.fraudCheck === 'object') {
    const fc = { ...obj.fraudCheck };
    delete fc.otpCodeHash;
    delete fc.signals;
    obj.fraudCheck = fc;
  }
  if (obj.attribution && typeof obj.attribution === 'object') {
    const attr = { ...obj.attribution };
    delete attr.clientIp;
    delete attr.userAgent;
    obj.attribution = attr;
  }
  return obj;
};

/** Strips gateway rawResponse & internal fields before returning a payment to a customer. */
export const sanitizePaymentForCustomer = (payment) => {
  if (!payment) return null;
  const obj = typeof payment.toObject === 'function' ? payment.toObject() : { ...payment };
  return {
    _id: obj._id,
    transactionId: obj.transactionId,
    gateway: obj.gateway,
    amount: obj.amount,
    currency: obj.currency,
    status: obj.status,
    cardType: obj.cardType,
    createdAt: obj.createdAt,
  };
};
