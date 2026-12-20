import crypto from 'crypto';
import { GiftCard } from '../models/giftCard.model.js';
import { LoyaltyTransaction } from '../models/loyaltyTransaction.model.js';
import { User } from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';

/** Default: 1 loyalty point earned per 100 BDT spent; 1 point = 1 BDT value. */
export const POINTS_PER_100_BDT = 1;
export const BDT_PER_POINT = 1;

export const generateGiftCardCode = () => {
  const raw = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `MR-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
};

export async function earnPointsForOrder({ userId, orderNumber, orderTotal, createdBy = null }) {
  if (!userId || !orderNumber) return null;
  const points = Math.floor((Number(orderTotal) || 0) / 100) * POINTS_PER_100_BDT;
  if (points <= 0) return null;

  // Idempotent: never award twice for the same order number.
  const already = await LoyaltyTransaction.exists({ orderNumber, type: 'POINTS_EARN' });
  if (already) return null;

  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { loyaltyPoints: points } },
    { returnDocument: 'after' }
  ).select('loyaltyPoints');
  if (!user) return null;

  return LoyaltyTransaction.create({
    user: userId,
    type: 'POINTS_EARN',
    amount: points,
    balanceAfter: user.loyaltyPoints,
    orderNumber,
    reason: `Earned ${points} point(s) on order ${orderNumber}`,
    createdBy,
  });
}

export async function redeemPoints({ userId, points, orderNumber = '', reason = '' }) {
  const qty = Math.floor(Number(points) || 0);
  if (qty <= 0) throw new ApiError(400, 'Points to redeem must be positive');

  const user = await User.findOneAndUpdate(
    { _id: userId, loyaltyPoints: { $gte: qty } },
    { $inc: { loyaltyPoints: -qty } },
    { returnDocument: 'after' }
  ).select('loyaltyPoints');

  if (!user) throw new ApiError(400, 'Insufficient loyalty points');

  const tx = await LoyaltyTransaction.create({
    user: userId,
    type: 'POINTS_REDEEM',
    amount: -qty,
    balanceAfter: user.loyaltyPoints,
    orderNumber,
    reason: reason || `Redeemed ${qty} point(s)${orderNumber ? ` for ${orderNumber}` : ''}`,
  });

  return { redeemedPoints: qty, discountAmount: qty * BDT_PER_POINT, balanceAfter: user.loyaltyPoints, tx };
}

export async function addStoreCredit({ userId, amount, type = 'CREDIT_ADD', orderNumber = '', reason = '', createdBy = null }) {
  const value = Math.round((Number(amount) || 0) * 100) / 100;
  if (value <= 0) throw new ApiError(400, 'Amount must be greater than zero');

  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { storeCredit: value } },
    { returnDocument: 'after' }
  ).select('storeCredit');
  if (!user) throw new ApiError(404, 'User not found');

  const tx = await LoyaltyTransaction.create({
    user: userId,
    type,
    amount: value,
    balanceAfter: user.storeCredit,
    orderNumber,
    reason: reason || `Store credit added (+${value} BDT)`,
    createdBy,
  });

  return { balanceAfter: user.storeCredit, tx };
}

export async function spendStoreCredit({ userId, amount, orderNumber = '', reason = '' }) {
  const value = Math.round((Number(amount) || 0) * 100) / 100;
  if (value <= 0) throw new ApiError(400, 'Amount must be greater than zero');

  const user = await User.findOneAndUpdate(
    { _id: userId, storeCredit: { $gte: value } },
    { $inc: { storeCredit: -value } },
    { returnDocument: 'after' }
  ).select('storeCredit');

  if (!user) throw new ApiError(400, 'Insufficient store credit balance');

  const tx = await LoyaltyTransaction.create({
    user: userId,
    type: 'CREDIT_SPEND',
    amount: -value,
    balanceAfter: user.storeCredit,
    orderNumber,
    reason: reason || `Spent ${value} BDT store credit${orderNumber ? ` on ${orderNumber}` : ''}`,
  });

  return { spent: value, balanceAfter: user.storeCredit, tx };
}

export async function issueGiftCard({ initialBalance, recipientName = '', recipientEmail = '', recipientPhone = '', message = '', expiresAt = null, createdBy = null }) {
  const amount = Math.round((Number(initialBalance) || 0) * 100) / 100;
  if (amount < 1) throw new ApiError(400, 'Gift card balance must be at least 1 BDT');

  let code = generateGiftCardCode();
  for (let i = 0; i < 5; i += 1) {
    if (!(await GiftCard.exists({ code }))) break;
    code = generateGiftCardCode();
  }

  return GiftCard.create({
    code,
    initialBalance: amount,
    balance: amount,
    recipientName,
    recipientEmail,
    recipientPhone,
    message,
    expiresAt,
    createdBy,
  });
}

export async function redeemGiftCardToCredit({ code, userId }) {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) throw new ApiError(400, 'Gift card code is required');

  const existing = await GiftCard.findOne({ code: normalized }).lean();
  if (!existing || !existing.isActive) throw new ApiError(404, 'Gift card not found or inactive');
  if (existing.expiresAt && new Date(existing.expiresAt) < new Date()) {
    throw new ApiError(400, 'This gift card has expired');
  }
  if (existing.balance <= 0) throw new ApiError(400, 'This gift card has already been fully redeemed');

  // Atomically claim the remaining balance so concurrent calls cannot double-redeem.
  const card = await GiftCard.findOneAndUpdate(
    { _id: existing._id, isActive: true, balance: { $gt: 0 } },
    {
      $set: { balance: 0 },
      $push: { redemptions: { user: userId, amount: existing.balance, redeemedAt: new Date() } },
    },
    { returnDocument: 'before' }
  );

  if (!card || card.balance <= 0) {
    throw new ApiError(409, 'Gift card was already redeemed');
  }

  const credit = await addStoreCredit({
    userId,
    amount: card.balance,
    type: 'CREDIT_GIFT_CARD',
    reason: `Redeemed gift card ${card.code}`,
  });

  return { code: card.code, creditedAmount: card.balance, storeCreditBalance: credit.balanceAfter };
}
