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
  deliveryMethodsConfig = null,
  deliveryArea = null
) => {
  const isDhakaArea =
    deliveryArea === 'DHAKA_CITY'
      ? true
      : deliveryArea === 'OUTSIDE_DHAKA'
        ? false
        : city.trim().toLowerCase() === 'dhaka';

  if (Array.isArray(deliveryMethodsConfig) && deliveryMethodsConfig.length > 0) {
    const method =
      deliveryMethodsConfig.find((m) => m.id === deliveryMethod) ||
      deliveryMethodsConfig.find((m) => m.id === 'STANDARD') ||
      deliveryMethodsConfig[0];
    if (method) {
      if (method.freeAbove && subtotal >= Number(method.freeAbove)) return 0;
      return isDhakaArea
        ? Number(method.feeDhaka ?? 70)
        : Number(method.feeOutside ?? 120);
    }
  }
  if (deliveryMethod === 'EXPRESS') return 150;
  if (subtotal >= 2500) return 0;
  return isDhakaArea ? 70 : 120;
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

/**
 * Computes net per-(product, variant) stock deltas when editing an existing order.
 * Returns { toDeduct, toRestore } arrays compatible with deductStockAtomically / restoreStock.
 */
export const computeOrderStockDiff = (oldItems = [], newItems = []) => {
  const buildKey = (item) =>
    `${String(item.product?._id || item.product)}::${item.variantId ? String(item.variantId) : 'SIMPLE'}`;

  const oldMap = new Map();
  for (const item of oldItems) {
    const key = buildKey(item);
    const prev = oldMap.get(key);
    const qty = Number(item.quantity || 0);
    oldMap.set(key, {
      product: item.product?._id || item.product,
      variantId: item.variantId || null,
      titleSnapshot: item.titleSnapshot || prev?.titleSnapshot || 'Product',
      quantity: (prev?.quantity || 0) + qty,
    });
  }

  const newMap = new Map();
  for (const item of newItems) {
    const key = buildKey(item);
    const prev = newMap.get(key);
    const qty = Number(item.quantity || 0);
    newMap.set(key, {
      product: item.product?._id || item.product,
      variantId: item.variantId || null,
      titleSnapshot: item.titleSnapshot || prev?.titleSnapshot || 'Product',
      quantity: (prev?.quantity || 0) + qty,
    });
  }

  const allKeys = new Set([...oldMap.keys(), ...newMap.keys()]);
  const toDeduct = [];
  const toRestore = [];

  for (const key of allKeys) {
    const oldEntry = oldMap.get(key);
    const newEntry = newMap.get(key);
    const delta = (newEntry?.quantity || 0) - (oldEntry?.quantity || 0);
    const meta = newEntry || oldEntry;
    if (delta > 0) {
      toDeduct.push({
        product: meta.product,
        variantId: meta.variantId,
        quantity: delta,
        titleSnapshot: meta.titleSnapshot,
      });
    } else if (delta < 0) {
      toRestore.push({
        product: meta.product,
        variantId: meta.variantId,
        quantity: Math.abs(delta),
        titleSnapshot: meta.titleSnapshot,
      });
    }
  }

  return { toDeduct, toRestore };
};
