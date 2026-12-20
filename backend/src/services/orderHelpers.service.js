/**
 * Shared order constants & pure helpers extracted from order.controller.js
 * to keep payment method handling, masking, and status transitions consistent.
 */

export const ONLINE_PAYMENT_METHODS = Object.freeze(['SSLCOMMERZ', 'BKASH', 'NAGAD']);

export const isOnlinePaymentMethod = (method) =>
  ONLINE_PAYMENT_METHODS.includes(String(method || '').toUpperCase());

export const getOrderCreationNote = ({ otpRequired, paymentMethod }) => {
  if (otpRequired) return 'Order held pending mobile OTP verification';
  if (paymentMethod === 'COD') return 'Order placed with Cash on Delivery';
  return `Order created, awaiting ${paymentMethod} payment`;
};

export const maskPhone = (phone = '') => {
  const s = String(phone || '').trim();
  if (s.length <= 5) return s;
  return `${s.slice(0, 3)}****${s.slice(-4)}`;
};

export const toCsvCell = (val = '') => {
  const s = String(val ?? '').replace(/\r?\n/g, ' ');
  return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
