import { Cart } from '../models/cart.model.js';
import { Product } from '../models/product.model.js';
import { evaluateCartAgainstCampaigns } from '../services/campaign.service.js';
import { evaluateCoupon } from '../services/coupon.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const formatCartResponse = async (cartDoc, user = null) => {
  await cartDoc.populate({
    path: 'items.product',
    select: 'title slug brand basePrice discountPrice totalStock images variants category categories isActive',
  });

  const validItems = [];
  const evalInputItems = [];
  let dirty = false;

  for (const item of cartDoc.items) {
    const product = item.product;
    if (!product || !product.isActive) {
      dirty = true;
      continue;
    }

    const variant = item.variantId
      ? product.variants?.find((v) => String(v._id) === String(item.variantId))
      : null;

    if (item.variantId && !variant) {
      dirty = true;
      continue;
    }

    const stock = variant ? variant.stock : product.totalStock;
    const unitPrice = variant?.priceOverride ?? product.discountPrice ?? product.basePrice;
    const clampedQty = Math.min(item.quantity, Math.max(1, stock));
    const primaryImage =
      product.images?.find((img) => img.isPrimary)?.url || product.images?.[0]?.url || '';

    validItems.push({
      _id: item._id,
      productId: product._id,
      slug: product.slug,
      title: product.title,
      brand: product.brand,
      image: primaryImage,
      variantId: variant?._id || null,
      variantLabel: variant ? [variant.color, variant.size].filter(Boolean).join(' · ') : '',
      unitPrice,
      stock,
      quantity: clampedQty,
      lineTotal: unitPrice * clampedQty,
    });

    evalInputItems.push({
      product,
      variantId: variant?._id || null,
      quantity: clampedQty,
      unitPrice,
    });
  }

  if (dirty) {
    cartDoc.items = cartDoc.items.filter((i) =>
      validItems.some((v) => String(v._id) === String(i._id))
    );
    await cartDoc.save();
  }

  const subtotal = validItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const itemCount = validItems.reduce((sum, item) => sum + item.quantity, 0);

  const campaignEval = await evaluateCartAgainstCampaigns(evalInputItems, {
    user,
    checkFirstOrder: Boolean(user),
  });

  let appliedCoupon = null;
  let couponDiscountAmount = 0;
  let couponFreeShipping = false;

  if (cartDoc.couponCode && subtotal > 0) {
    try {
      const evaluated = await evaluateCoupon(cartDoc.couponCode, subtotal, {
        items: evalInputItems,
        user,
        campaignDiscountAmount: campaignEval.campaignDiscountAmount || 0,
        stage: 'CART',
      });
      appliedCoupon = {
        code: evaluated.code,
        title: evaluated.title,
        description: evaluated.description,
        discountType: evaluated.discountType,
        discountValue: evaluated.discountValue,
        maxDiscount: evaluated.maxDiscount,
        discountAmount: evaluated.discountAmount,
        freeShippingUnlocked: evaluated.freeShippingUnlocked,
        pendingConditions: evaluated.pendingConditions,
      };
      couponDiscountAmount = evaluated.discountAmount;
      couponFreeShipping = Boolean(evaluated.freeShippingUnlocked);
    } catch {
      cartDoc.couponCode = null;
      await cartDoc.save();
    }
  }

  const campaignDiscountAmount = campaignEval.campaignDiscountAmount || 0;
  const totalDiscount = Math.min(subtotal, couponDiscountAmount + campaignDiscountAmount);
  const freeShippingUnlocked = Boolean(campaignEval.freeShippingUnlocked || couponFreeShipping);

  return {
    items: validItems,
    itemCount,
    subtotal,
    discountAmount: totalDiscount,
    couponDiscountAmount,
    campaignDiscountAmount,
    appliedCampaigns: campaignEval.appliedCampaigns,
    orderBumps: campaignEval.orderBumps,
    nominalUnlocks: campaignEval.nominalUnlocks,
    bogoNotices: campaignEval.bogoNotices,
    progressNotices: campaignEval.progressNotices,
    checkoutBlockers: campaignEval.checkoutBlockers,
    freeShippingUnlocked,
    itemCampaignDiscounts: campaignEval.itemCampaignDiscounts,
    total: Math.max(0, subtotal - totalDiscount),
    appliedCoupon,
  };
};

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
};

const resolveProductStock = async (productId, variantId) => {
  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  let availableStock = product.totalStock;
  if (variantId) {
    const variant = product.variants?.find((v) => String(v._id) === String(variantId));
    if (!variant) {
      throw new ApiError(404, 'Selected product option not found');
    }
    availableStock = variant.stock;
  }

  return { product, availableStock };
};

export const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  const formatted = await formatCartResponse(cart, req.user);
  return res.status(200).json(new ApiResponse(200, formatted, 'Cart fetched'));
});

export const addCartItem = asyncHandler(async (req, res) => {
  const { productId, variantId = null, quantity = 1 } = req.body;
  const { availableStock } = await resolveProductStock(productId, variantId);

  if (availableStock <= 0) {
    throw new ApiError(400, 'This item is currently out of stock');
  }

  const cart = await getOrCreateCart(req.user._id);
  const existingItem = cart.items.find(
    (item) =>
      String(item.product) === String(productId) &&
      String(item.variantId || '') === String(variantId || '')
  );

  if (existingItem) {
    const nextQty = existingItem.quantity + quantity;
    if (nextQty > availableStock) {
      throw new ApiError(400, `Only ${availableStock} unit(s) available in stock`);
    }
    existingItem.quantity = nextQty;
  } else {
    if (quantity > availableStock) {
      throw new ApiError(400, `Only ${availableStock} unit(s) available in stock`);
    }
    cart.items.push({ product: productId, variantId, quantity });
  }

  await cart.save();
  const formatted = await formatCartResponse(cart, req.user);
  return res.status(200).json(new ApiResponse(200, formatted, 'Item added to bag'));
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const { quantity } = req.body;

  const cart = await getOrCreateCart(req.user._id);
  const item = cart.items.id(itemId);
  if (!item) {
    throw new ApiError(404, 'Cart item not found');
  }

  if (quantity <= 0) {
    item.deleteOne();
  } else {
    const { availableStock } = await resolveProductStock(item.product, item.variantId);
    if (quantity > availableStock) {
      throw new ApiError(400, `Only ${availableStock} unit(s) available in stock`);
    }
    item.quantity = quantity;
  }

  await cart.save();
  const formatted = await formatCartResponse(cart, req.user);
  return res.status(200).json(new ApiResponse(200, formatted, 'Bag updated'));
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  const item = cart.items.id(req.params.itemId);
  if (!item) {
    throw new ApiError(404, 'Cart item not found');
  }

  item.deleteOne();
  await cart.save();
  const formatted = await formatCartResponse(cart, req.user);
  return res.status(200).json(new ApiResponse(200, formatted, 'Item removed from bag'));
});

export const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = [];
  cart.couponCode = null;
  await cart.save();
  const formatted = await formatCartResponse(cart, req.user);
  return res.status(200).json(new ApiResponse(200, formatted, 'Bag cleared'));
});

export const mergeGuestCart = asyncHandler(async (req, res) => {
  const { items = [] } = req.body;
  const cart = await getOrCreateCart(req.user._id);

  for (const guestItem of items) {
    try {
      const { availableStock } = await resolveProductStock(
        guestItem.productId,
        guestItem.variantId || null
      );
      if (availableStock <= 0) continue;

      const existing = cart.items.find(
        (item) =>
          String(item.product) === String(guestItem.productId) &&
          String(item.variantId || '') === String(guestItem.variantId || '')
      );

      if (existing) {
        existing.quantity = Math.min(availableStock, existing.quantity + guestItem.quantity);
      } else {
        cart.items.push({
          product: guestItem.productId,
          variantId: guestItem.variantId || null,
          quantity: Math.min(availableStock, guestItem.quantity),
        });
      }
    } catch {
      // Skip invalid guest items silently during merge
    }
  }

  await cart.save();
  const formatted = await formatCartResponse(cart, req.user);
  return res.status(200).json(new ApiResponse(200, formatted, 'Bag merged'));
});

export const applyCouponToCart = asyncHandler(async (req, res) => {
  const { code } = req.body;
  if (!code) {
    throw new ApiError(400, 'Coupon code is required');
  }

  const cart = await getOrCreateCart(req.user._id);
  const current = await formatCartResponse(cart, req.user);
  if (current.subtotal <= 0) {
    throw new ApiError(400, 'Add items to your bag before applying a coupon');
  }

  await evaluateCoupon(code, current.subtotal, {
    items: current.items,
    user: req.user,
    campaignDiscountAmount: current.campaignDiscountAmount || 0,
    stage: 'CART',
  });
  cart.couponCode = code.trim().toUpperCase();
  await cart.save();

  const updated = await formatCartResponse(cart, req.user);
  return res.status(200).json(new ApiResponse(200, updated, 'Coupon applied'));
});

export const removeCouponFromCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.couponCode = null;
  await cart.save();
  const updated = await formatCartResponse(cart, req.user);
  return res.status(200).json(new ApiResponse(200, updated, 'Coupon removed'));
});
