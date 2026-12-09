import { Product } from '../models/product.model.js';
import { Wishlist } from '../models/wishlist.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getWishlist = asyncHandler(async (req, res) => {
  let wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
    path: 'products',
    match: { isActive: true },
    populate: { path: 'category', select: 'name slug' },
  });

  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, products: [] });
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { products: wishlist.products }, 'Wishlist fetched'));
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  if (!productId) {
    throw new ApiError(400, 'Product ID is required');
  }

  const productExists = await Product.exists({ _id: productId, isActive: true });
  if (!productExists) {
    throw new ApiError(404, 'Product not found');
  }

  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, products: [] });
  }

  const index = wishlist.products.findIndex((id) => String(id) === String(productId));
  let inWishlist = false;

  if (index > -1) {
    wishlist.products.splice(index, 1);
    inWishlist = false;
  } else {
    wishlist.products.push(productId);
    inWishlist = true;
  }

  await wishlist.save();
  await wishlist.populate({
    path: 'products',
    match: { isActive: true },
    populate: { path: 'category', select: 'name slug' },
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      { inWishlist, products: wishlist.products },
      inWishlist ? 'Added to wishlist' : 'Removed from wishlist'
    )
  );
});
