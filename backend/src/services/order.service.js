import crypto from 'crypto';
import { Product } from '../models/product.model.js';
import { ApiError } from '../utils/ApiError.js';

export const generateOrderNumber = () => {
  const year = new Date().getFullYear();
  const rand = crypto.randomInt(10000, 99999);
  return `MR-${year}-${rand}`;
};

export const computeShippingFee = (
  subtotal,
  city = '',
  deliveryMethod = 'STANDARD',
  deliveryMethodsConfig = null
) => {
  if (Array.isArray(deliveryMethodsConfig) && deliveryMethodsConfig.length > 0) {
    const method =
      deliveryMethodsConfig.find((m) => m.id === deliveryMethod) ||
      deliveryMethodsConfig.find((m) => m.id === 'STANDARD') ||
      deliveryMethodsConfig[0];
    if (method) {
      if (method.freeAbove && subtotal >= Number(method.freeAbove)) return 0;
      const normalizedCity = city.trim().toLowerCase();
      return normalizedCity === 'dhaka'
        ? Number(method.feeDhaka ?? 70)
        : Number(method.feeOutside ?? 120);
    }
  }
  if (deliveryMethod === 'EXPRESS') return 150;
  if (subtotal >= 2500) return 0;
  const normalizedCity = city.trim().toLowerCase();
  return normalizedCity === 'dhaka' ? 70 : 120;
};

/**
 * Atomically decrements stock for every item in the order.
 * If any item fails the stock constraint, previously deducted items in this batch are rolled back.
 */
export const deductStockAtomically = async (orderItems) => {
  const deducted = [];

  try {
    for (const item of orderItems) {
      let updatedProduct = null;

      if (item.variantId) {
        updatedProduct = await Product.findOneAndUpdate(
          {
            _id: item.product,
            isActive: true,
            variants: {
              $elemMatch: {
                _id: item.variantId,
                stock: { $gte: item.quantity },
              },
            },
          },
          {
            $inc: {
              'variants.$.stock': -item.quantity,
              totalStock: -item.quantity,
              soldCount: item.quantity,
            },
          },
          { new: true }
        );
      } else {
        updatedProduct = await Product.findOneAndUpdate(
          {
            _id: item.product,
            isActive: true,
            totalStock: { $gte: item.quantity },
          },
          {
            $inc: {
              totalStock: -item.quantity,
              soldCount: item.quantity,
            },
          },
          { new: true }
        );
      }

      if (!updatedProduct) {
        throw new ApiError(400, `Insufficient stock for "${item.titleSnapshot}"`);
      }

      deducted.push(item);
    }
  } catch (err) {
    if (deducted.length > 0) {
      await restoreStock(deducted);
    }
    throw err;
  }
};

export const restoreStock = async (orderItems) => {
  for (const item of orderItems) {
    if (item.variantId) {
      await Product.updateOne(
        { _id: item.product, 'variants._id': item.variantId },
        {
          $inc: {
            'variants.$.stock': item.quantity,
            totalStock: item.quantity,
            soldCount: -item.quantity,
          },
        }
      );
    } else {
      await Product.updateOne(
        { _id: item.product },
        {
          $inc: {
            totalStock: item.quantity,
            soldCount: -item.quantity,
          },
        }
      );
    }
  }
};
