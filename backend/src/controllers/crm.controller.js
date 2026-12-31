import { Coupon } from '../models/coupon.model.js';
import { CustomerProfile } from '../models/customerProfile.model.js';
import { User } from '../models/user.model.js';
import { getCustomer360, listUnifiedCustomers } from '../services/crm.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getCrmCustomers = asyncHandler(async (req, res) => {
  const result = await listUnifiedCustomers(req.query);
  return res.status(200).json(new ApiResponse(200, result, 'CRM customers fetched'));
});

export const getCrmCustomerDetails = asyncHandler(async (req, res) => {
  const key = decodeURIComponent(req.params.key || '');
  const details = await getCustomer360(key);
  if (!details) {
    throw new ApiError(404, 'Customer profile not found');
  }
  return res.status(200).json(new ApiResponse(200, details, 'Customer 360 profile fetched'));
});

export const updateCrmCustomer = asyncHandler(async (req, res) => {
  const key = decodeURIComponent(req.params.key || '');
  const details = await getCustomer360(key);
  if (!details) {
    throw new ApiError(404, 'Customer profile not found');
  }

  const { tags, riskLevel, codRestricted, isActive } = req.body;
  const updateFields = {
    userId: details.customer.userId || null,
    phone: details.customer.phone || '',
    email: details.customer.email || '',
  };

  if (Array.isArray(tags)) {
    updateFields.tags = [...new Set(tags.map((t) => String(t).trim()).filter(Boolean))];
  }
  if (riskLevel && ['NORMAL', 'WATCH', 'HIGH_RISK', 'BLOCKED'].includes(riskLevel)) {
    updateFields.riskLevel = riskLevel;
  }
  if (typeof codRestricted === 'boolean') {
    updateFields.codRestricted = codRestricted;
  }

  await CustomerProfile.findOneAndUpdate(
    { customerKey: key },
    { $set: updateFields, $setOnInsert: { customerKey: key } },
    { upsert: true, returnDocument: 'after' }
  );

  if (typeof isActive === 'boolean' && details.customer.userId) {
    await User.findByIdAndUpdate(details.customer.userId, {
      isActive,
      ...(isActive === false ? { refreshTokenHash: undefined, refreshSessions: [] } : {}),
    });
  }

  const refreshed = await getCustomer360(key);
  return res.status(200).json(new ApiResponse(200, refreshed, 'Customer CRM profile updated'));
});

export const addCrmCustomerNote = asyncHandler(async (req, res) => {
  const key = decodeURIComponent(req.params.key || '');
  const details = await getCustomer360(key);
  if (!details) {
    throw new ApiError(404, 'Customer profile not found');
  }

  const { text, outcome = 'NOTE', nextFollowUpAt = null } = req.body;
  if (!text || !String(text).trim()) {
    throw new ApiError(400, 'Note text is required');
  }

  await CustomerProfile.findOneAndUpdate(
    { customerKey: key },
    {
      $setOnInsert: {
        customerKey: key,
        userId: details.customer.userId || null,
        phone: details.customer.phone || '',
        email: details.customer.email || '',
      },
      $push: {
        notes: {
          text: String(text).trim(),
          outcome,
          nextFollowUpAt: nextFollowUpAt ? new Date(nextFollowUpAt) : null,
          authorName: req.user?.name || 'Admin',
          authorId: req.user?._id || null,
        },
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  const refreshed = await getCustomer360(key);
  return res.status(201).json(new ApiResponse(201, refreshed, 'Follow-up note added'));
});

export const deleteCrmCustomerNote = asyncHandler(async (req, res) => {
  const key = decodeURIComponent(req.params.key || '');
  const { noteId } = req.params;

  await CustomerProfile.updateOne(
    { customerKey: key },
    { $pull: { notes: { _id: noteId } } }
  );

  const refreshed = await getCustomer360(key);
  return res.status(200).json(new ApiResponse(200, refreshed, 'Note deleted'));
});

export const createCustomerVipCoupon = asyncHandler(async (req, res) => {
  const key = decodeURIComponent(req.params.key || '');
  const details = await getCustomer360(key);
  if (!details) {
    throw new ApiError(404, 'Customer profile not found');
  }

  const {
    code,
    discountType = 'PERCENTAGE',
    discountValue = 10,
    minOrderAmount = 0,
    freeShipping = false,
    validDays = 14,
  } = req.body;

  const cleanCode = (
    code ||
    `VIP${Math.random().toString(36).slice(2, 7).toUpperCase()}`
  )
    .trim()
    .toUpperCase();

  if (await Coupon.exists({ code: cleanCode })) {
    throw new ApiError(409, `Coupon code "${cleanCode}" already exists`);
  }

  const expiresAt = new Date(Date.now() + Math.max(1, Number(validDays || 14)) * 86400000);
  const coupon = await Coupon.create({
    code: cleanCode,
    title: `VIP Reward for ${details.customer.name}`,
    description: `Exclusive personal voucher for ${details.customer.name}`,
    discountType,
    discountValue: discountType === 'FREE_SHIPPING' ? 0 : Number(discountValue || 10),
    freeShipping: Boolean(freeShipping || discountType === 'FREE_SHIPPING'),
    minOrderAmount: Math.max(0, Number(minOrderAmount || 0)),
    perUserLimit: 1,
    usageLimit: 1,
    allowedPhones: details.customer.phone ? [details.customer.phone] : [],
    allowedEmails: details.customer.email ? [details.customer.email] : [],
    expiresAt,
    isActive: true,
    showOnCheckout: false,
  });

  return res.status(201).json(new ApiResponse(201, { coupon }, `VIP coupon ${cleanCode} created`));
});

export const bulkTagCrmCustomers = asyncHandler(async (req, res) => {
  const { customerKeys = [], tag, action = 'add' } = req.body;
  if (!Array.isArray(customerKeys) || customerKeys.length === 0) {
    throw new ApiError(400, 'Select at least one customer');
  }
  const cleanTag = String(tag || '').trim();
  if (!cleanTag) {
    throw new ApiError(400, 'Tag name is required');
  }

  await Promise.all(
    customerKeys.map((key) =>
      CustomerProfile.findOneAndUpdate(
        { customerKey: key },
        action === 'remove'
          ? { $pull: { tags: cleanTag } }
          : { $setOnInsert: { customerKey: key }, $addToSet: { tags: cleanTag } },
        { upsert: action !== 'remove' }
      )
    )
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { updated: customerKeys.length },
        `Tag "${cleanTag}" ${action === 'remove' ? 'removed from' : 'added to'} ${customerKeys.length} customer(s)`
      )
    );
});
