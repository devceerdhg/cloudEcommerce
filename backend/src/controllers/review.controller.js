import mongoose from 'mongoose';
import { Product } from '../models/product.model.js';
import { Review } from '../models/review.model.js';
import { hasPermission } from '../config/permissions.js';
import { logActivity } from '../services/audit.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getProductReviews = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 10));
  const skip = (page - 1) * limit;

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, 'Invalid product ID');
  }

  const [rawReviews, total, breakdown] = await Promise.all([
    Review.find({ product: productId })
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments({ product: productId }),
    Review.aggregate([
      { $match: { product: new mongoose.Types.ObjectId(productId) } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]),
  ]);

  const reviews = rawReviews.map((r) =>
    !r.user && r.customerName
      ? { ...r, user: { name: r.customerName, avatar: '' } }
      : r
  );

  const ratingBreakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  breakdown.forEach((b) => {
    ratingBreakdown[b._id] = b.count;
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        reviews,
        ratingBreakdown,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      'Reviews fetched'
    )
  );
});

export const upsertProductReview = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { rating, title, comment } = req.body;

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const review = await Review.findOneAndUpdate(
    { user: req.user._id, product: productId },
    { rating, title, comment },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate('user', 'name avatar');

  await Review.recalculateProductRating(productId);

  return res.status(201).json(new ApiResponse(201, { review }, 'Review submitted'));
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.reviewId);
  if (!review) {
    throw new ApiError(404, 'Review not found');
  }

  const isOwner = Boolean(review.user) && String(review.user) === String(req.user._id);
  if (!isOwner && !hasPermission(req.user, 'reviews.delete')) {
    throw new ApiError(403, 'You are not authorized to delete this review');
  }

  const productId = review.product;
  await review.deleteOne();
  await Review.recalculateProductRating(productId);

  if (['ADMIN', 'STAFF'].includes(req.user.role)) {
    await logActivity(req, {
      action: 'review.deleted',
      category: 'review',
      entityType: 'review',
      entityId: review._id,
      entityLabel: `Review (${review.rating}★)`,
      summary: `Deleted ${review.rating}★ review`,
    });
  }

  return res.status(200).json(new ApiResponse(200, null, 'Review deleted'));
});

export const getMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ user: req.user._id })
    .populate('product', 'title slug images basePrice discountPrice')
    .sort({ createdAt: -1 })
    .lean();

  return res.status(200).json(new ApiResponse(200, { reviews }, 'My reviews fetched'));
});
