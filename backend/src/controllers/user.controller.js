import { User } from '../models/user.model.js';
import { optimizeBufferToWebp } from '../utils/imageOptimizer.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Update the authenticated customer's profile details and communication preferences.
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, avatar, preferences } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (avatar !== undefined) user.avatar = avatar;
  if (preferences) {
    user.preferences = {
      orderEmails: preferences.orderEmails ?? user.preferences?.orderEmails ?? true,
      orderSms: preferences.orderSms ?? user.preferences?.orderSms ?? true,
      newsletter: preferences.newsletter ?? user.preferences?.newsletter ?? false,
    };
  }

  await user.save();
  return res.status(200).json(new ApiResponse(200, { user: user.toSafeObject() }, 'Profile updated'));
});

/**
 * Upload a new avatar image for the authenticated user.
 */
export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select an image file to upload');
  }

  const optimized = await optimizeBufferToWebp(req.file.buffer, {
    preset: 'avatar',
    quality: 80,
    prefix: 'avatar',
  });

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { avatar: optimized.url },
    { new: true }
  );

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  return res
    .status(200)
    .json(
      new ApiResponse(200, { user: user.toSafeObject(), avatarUrl: optimized.url }, 'Avatar updated')
    );
});

/**
 * Change the authenticated user's password after verifying currentPassword.
 */
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  user.passwordHash = newPassword;
  await user.save();

  return res.status(200).json(new ApiResponse(200, null, 'Password updated successfully'));
});

/**
 * Add a new shipping address to the authenticated user's address book.
 */
export const addAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const payload = { ...req.body };
  const shouldBeDefault = payload.isDefault || user.addresses.length === 0;

  if (shouldBeDefault) {
    user.addresses.forEach((addr) => {
      addr.isDefault = false;
    });
    payload.isDefault = true;
  }

  user.addresses.push(payload);
  await user.save();

  return res
    .status(201)
    .json(new ApiResponse(201, { user: user.toSafeObject() }, 'Address added'));
});

/**
 * Update an existing shipping address in the user's address book.
 */
export const updateAddress = asyncHandler(async (req, res) => {
  const { addressId } = req.params;
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const target = user.addresses.id(addressId);
  if (!target) {
    throw new ApiError(404, 'Address not found');
  }

  if (req.body.isDefault) {
    user.addresses.forEach((addr) => {
      addr.isDefault = false;
    });
  }

  Object.assign(target, req.body);
  if (!user.addresses.some((addr) => addr.isDefault) && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }

  await user.save();
  return res
    .status(200)
    .json(new ApiResponse(200, { user: user.toSafeObject() }, 'Address updated'));
});

/**
 * Delete a shipping address from the user's address book.
 */
export const deleteAddress = asyncHandler(async (req, res) => {
  const { addressId } = req.params;
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const target = user.addresses.id(addressId);
  if (!target) {
    throw new ApiError(404, 'Address not found');
  }

  const wasDefault = target.isDefault;
  target.deleteOne();

  if (wasDefault && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }

  await user.save();
  return res
    .status(200)
    .json(new ApiResponse(200, { user: user.toSafeObject() }, 'Address removed'));
});

/**
 * Set a specific address as the default shipping address.
 */
export const setDefaultAddress = asyncHandler(async (req, res) => {
  const { addressId } = req.params;
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const target = user.addresses.id(addressId);
  if (!target) {
    throw new ApiError(404, 'Address not found');
  }

  user.addresses.forEach((addr) => {
    addr.isDefault = String(addr._id) === String(addressId);
  });

  await user.save();
  return res
    .status(200)
    .json(new ApiResponse(200, { user: user.toSafeObject() }, 'Default address updated'));
});
