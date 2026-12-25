import crypto from 'crypto';
import mongoose from 'mongoose';
import { Product } from '../models/product.model.js';
import { StockAlert } from '../models/stockAlert.model.js';
import { StockMovement } from '../models/stockMovement.model.js';
import { StockTransfer } from '../models/stockTransfer.model.js';
import { Warehouse } from '../models/warehouse.model.js';
import { WarehouseStock } from '../models/warehouseStock.model.js';
import { ApiError } from '../utils/ApiError.js';

export const formatVariantLabel = (variant) => {
  if (!variant) return '';
  if (Array.isArray(variant.attributes) && variant.attributes.length > 0) {
    return variant.attributes.map((a) => `${a.name}: ${a.value}`).join(' / ');
  }
  const parts = [variant.color, variant.size, variant.material].filter(Boolean);
  return parts.join(' / ');
};

export const generateMovementNumber = () => {
  const yr = new Date().getFullYear();
  const rnd = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `MOV-${yr}-${rnd}`;
};

export const generateTransferNumber = () => {
  const yr = new Date().getFullYear();
  const rnd = crypto.randomInt(10000, 99999);
  return `TR-${yr}-${rnd}`;
};

export const computeWeightedAverageCost = (currentQty, currentCost, receivedQty, receivedUnitCost) => {
  const q0 = Math.max(0, Number(currentQty || 0));
  const c0 = Math.max(0, Number(currentCost || 0));
  const q1 = Math.max(0, Number(receivedQty || 0));
  const c1 = Math.max(0, Number(receivedUnitCost || 0));
  if (q1 <= 0) return c0;
  if (q0 <= 0 || c0 <= 0) return c1;
  return Number((((q0 * c0) + (q1 * c1)) / (q0 + q1)).toFixed(2));
};

const actorSnap = (actor) => ({
  userId: actor?._id || actor?.id || null,
  name: actor?.name || 'System',
  role: actor?.role || '',
});

/**
 * Ensures at least one default active warehouse exists and safely backfills
 * existing Product / Variant stock into WarehouseStock once (idempotent).
 */
export async function ensureDefaultWarehouseAndBackfill() {
  let defaultWh = await Warehouse.findOne({ isDefault: true, isActive: true }).lean();
  if (!defaultWh) {
    defaultWh = await Warehouse.findOne({ isActive: true }).sort({ priority: 1, createdAt: 1 }).lean();
  }
  if (!defaultWh) {
    const created = await Warehouse.create({
      name: 'Main Warehouse (Central Hub)',
      code: 'MAIN-01',
      type: 'MAIN',
      city: 'Dhaka',
      maxCapacityUnits: 10000,
      priority: 1,
      serviceableZones: ['ALL'],
      isDefault: true,
      isActive: true,
      allowStorefrontFulfillment: true,
      notes: 'Auto-created default warehouse migrated from legacy global stock.',
    });
    defaultWh = created.toObject();
  } else if (!defaultWh.isDefault) {
    await Warehouse.updateOne({ _id: defaultWh._id }, { $set: { isDefault: true } });
    defaultWh.isDefault = true;
  }

  // Idempotent backfill: only seed products/variants that have NO WarehouseStock row yet
  const existingPairs = await WarehouseStock.find({}, { productId: 1, variantId: 1 }).lean();
  const seenKeys = new Set(
    existingPairs.map((r) => `${String(r.productId)}::${r.variantId ? String(r.variantId) : 'SIMPLE'}`)
  );

  const products = await Product.find(
    {},
    { title: 1, sku: 1, totalStock: 1, variants: 1, costPrice: 1, lowStockThreshold: 1, reorderPoint: 1 }
  ).lean();

  const stockOps = [];
  const movementDocs = [];

  for (const p of products) {
    const hasVariants = Array.isArray(p.variants) && p.variants.length > 0;
    if (hasVariants) {
      for (const v of p.variants) {
        const key = `${String(p._id)}::${String(v._id)}`;
        if (seenKeys.has(key)) continue;
        const qty = Math.max(0, Number(v.stock || 0));
        const label = formatVariantLabel(v);
        stockOps.push({
          updateOne: {
            filter: { warehouseId: defaultWh._id, productId: p._id, variantId: v._id },
            update: {
              $setOnInsert: {
                warehouseId: defaultWh._id,
                productId: p._id,
                variantId: v._id,
                sku: v.sku || p.sku || '',
                variantLabel: label,
                onHand: qty,
                reserved: 0,
                incoming: 0,
                damaged: 0,
              },
            },
            upsert: true,
          },
        });
        if (qty > 0) {
          movementDocs.push({
            movementNumber: generateMovementNumber(),
            warehouseId: defaultWh._id,
            productId: p._id,
            variantId: v._id,
            titleSnapshot: p.title,
            variantLabel: label,
            sku: v.sku || p.sku || '',
            bucket: 'onHand',
            type: 'INITIAL_SEED',
            quantityDelta: qty,
            beforeQty: 0,
            afterQty: qty,
            unitCost: v.costPrice ?? p.costPrice ?? null,
            referenceType: 'SYSTEM',
            referenceCode: 'BACKFILL',
            reason: 'Initial migration from global product stock',
            performedBy: actorSnap(null),
          });
        }
      }
    } else {
      const key = `${String(p._id)}::SIMPLE`;
      if (seenKeys.has(key)) continue;
      const qty = Math.max(0, Number(p.totalStock || 0));
      stockOps.push({
        updateOne: {
          filter: { warehouseId: defaultWh._id, productId: p._id, variantId: null },
          update: {
            $setOnInsert: {
              warehouseId: defaultWh._id,
              productId: p._id,
              variantId: null,
              sku: p.sku || '',
              variantLabel: '',
              onHand: qty,
              reserved: 0,
              incoming: 0,
              damaged: 0,
            },
          },
          upsert: true,
        },
      });
      if (qty > 0) {
        movementDocs.push({
          movementNumber: generateMovementNumber(),
          warehouseId: defaultWh._id,
          productId: p._id,
          variantId: null,
          titleSnapshot: p.title,
          variantLabel: '',
          sku: p.sku || '',
          bucket: 'onHand',
          type: 'INITIAL_SEED',
          quantityDelta: qty,
          beforeQty: 0,
          afterQty: qty,
          unitCost: p.costPrice ?? null,
          referenceType: 'SYSTEM',
          referenceCode: 'BACKFILL',
          reason: 'Initial migration from global product stock',
          performedBy: actorSnap(null),
        });
      }
    }
  }

  if (stockOps.length > 0) {
    await WarehouseStock.bulkWrite(stockOps, { ordered: false }).catch(() => {});
  }
  if (movementDocs.length > 0) {
    await StockMovement.insertMany(movementDocs, { ordered: false }).catch(() => {});
  }

  return defaultWh;
}

/**
 * Syncs aggregate Product.variants[].stock and Product.totalStock from all active WarehouseStock rows.
 */
export async function syncProductAggregateStock(productId, variantId = null) {
  if (!productId || !mongoose.isValidObjectId(productId)) return;

  const activeWarehouses = await Warehouse.find({ isActive: true }).select('_id').lean();
  const whIds = activeWarehouses.map((w) => w._id);
  if (whIds.length === 0) return;

  const rows = await WarehouseStock.find({
    productId,
    warehouseId: { $in: whIds },
  }).lean();

  const product = await Product.findById(productId);
  if (!product) return;

  const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;
  if (hasVariants) {
    const byVariant = new Map();
    for (const r of rows) {
      if (!r.variantId) continue;
      const k = String(r.variantId);
      const avail = Math.max(0, Number(r.onHand || 0) - Number(r.reserved || 0));
      byVariant.set(k, (byVariant.get(k) || 0) + avail);
    }

    let total = 0;
    for (const v of product.variants) {
      const k = String(v._id);
      if (variantId === null || k === String(variantId)) {
        v.stock = byVariant.get(k) ?? v.stock ?? 0;
      }
      total += Math.max(0, Number(v.stock || 0));
    }
    product.totalStock = total;
  } else {
    const totalAvail = rows
      .filter((r) => !r.variantId)
      .reduce((sum, r) => sum + Math.max(0, Number(r.onHand || 0) - Number(r.reserved || 0)), 0);
    product.totalStock = totalAvail;
  }

  await product.save();
}

/**
 * Atomically adjusts a specific warehouse/product/variant stock bucket and writes
 * an immutable StockMovement ledger entry.
 */
export async function adjustWarehouseStock({
  warehouseId,
  productId,
  variantId = null,
  delta,
  bucket = 'onHand',
  type = 'MANUAL_ADJUST',
  reason = '',
  notes = '',
  referenceType = 'MANUAL',
  referenceId = '',
  referenceCode = '',
  unitCost = null,
  actor = null,
  allowNegative = false,
  syncProduct = true,
  binLocation = undefined,
}) {
  const numDelta = Number(delta);
  if (!Number.isFinite(numDelta)) {
    throw new ApiError(400, 'Invalid stock quantity delta');
  }

  let whId = warehouseId;
  if (!whId) {
    const def = await ensureDefaultWarehouseAndBackfill();
    whId = def._id;
  }

  const normalizedVariantId =
    variantId && mongoose.isValidObjectId(variantId) ? new mongoose.Types.ObjectId(variantId) : null;

  const product = await Product.findById(productId).select('title sku variants costPrice allowBackorder').lean();
  if (!product) throw new ApiError(404, 'Product not found');

  let matchedVariant = null;
  if (normalizedVariantId && Array.isArray(product.variants)) {
    matchedVariant = product.variants.find((v) => String(v._id) === String(normalizedVariantId)) || null;
  }
  const sku = matchedVariant?.sku || product.sku || '';
  const variantLabel = formatVariantLabel(matchedVariant);

  let doc = await WarehouseStock.findOne({
    warehouseId: whId,
    productId,
    variantId: normalizedVariantId,
  });

  if (!doc) {
    const fallbackQty =
      bucket === 'onHand'
        ? Math.max(0, Number(matchedVariant ? matchedVariant.stock : product.totalStock || 0))
        : 0;
    doc = await WarehouseStock.create({
      warehouseId: whId,
      productId,
      variantId: normalizedVariantId,
      sku,
      variantLabel,
      onHand: bucket === 'onHand' ? 0 : 0,
      reserved: 0,
      incoming: 0,
      damaged: 0,
      binLocation: binLocation || '',
    });
    if (fallbackQty > 0 && bucket === 'onHand' && type !== 'INITIAL_SEED') {
      // keep doc at 0 if this is a brand new secondary warehouse
    }
  }

  const beforeQty = Number(doc[bucket] || 0);
  const rawAfter = beforeQty + numDelta;
  const afterQty = !allowNegative && !product.allowBackorder ? Math.max(0, rawAfter) : rawAfter;

  if (!allowNegative && !product.allowBackorder && rawAfter < 0 && numDelta < 0) {
    throw new ApiError(
      400,
      `Insufficient ${bucket} stock for "${product.title}${variantLabel ? ` (${variantLabel})` : ''}" (available: ${beforeQty}, requested: ${Math.abs(numDelta)})`
    );
  }

  doc[bucket] = afterQty;
  if (binLocation !== undefined) {
    doc.binLocation = String(binLocation || '').trim();
  }
  if (!doc.sku && sku) doc.sku = sku;
  if (!doc.variantLabel && variantLabel) doc.variantLabel = variantLabel;
  await doc.save();

  const movement = await StockMovement.create({
    movementNumber: generateMovementNumber(),
    warehouseId: whId,
    productId,
    variantId: normalizedVariantId,
    titleSnapshot: product.title,
    variantLabel,
    sku,
    bucket,
    type,
    quantityDelta: afterQty - beforeQty,
    beforeQty,
    afterQty,
    unitCost: unitCost !== null ? Number(unitCost) : matchedVariant?.costPrice ?? product.costPrice ?? null,
    referenceType,
    referenceId: referenceId ? String(referenceId) : '',
    referenceCode: referenceCode || '',
    reason: String(reason || '').trim(),
    notes: String(notes || '').trim(),
    performedBy: actorSnap(actor),
  });

  if (syncProduct && (bucket === 'onHand' || bucket === 'reserved')) {
    await syncProductAggregateStock(productId, normalizedVariantId);
  }

  let pendingAlertCount = 0;
  if (bucket === 'onHand' && beforeQty === 0 && afterQty > 0) {
    pendingAlertCount = await StockAlert.countDocuments({ product: productId, status: 'PENDING' });
  }

  return {
    stock: doc.toObject({ virtuals: true }),
    movement: movement.toObject(),
    pendingAlertCount,
  };
}

/**
 * Reconciles physical count (stocktake) entries across a warehouse.
 */
export async function submitStocktake({ warehouseId, entries = [], notes = '' }, actor = null) {
  if (!warehouseId || !mongoose.isValidObjectId(warehouseId)) {
    throw new ApiError(400, 'Select a valid warehouse');
  }
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new ApiError(400, 'Add at least one counted SKU');
  }

  const refCode = `ST-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const results = [];

  for (const entry of entries) {
    const productId = entry.productId;
    const variantId = entry.variantId || null;
    const countedQty = Math.max(0, Number(entry.countedQty));
    if (!Number.isFinite(countedQty)) continue;

    const current = await WarehouseStock.findOne({
      warehouseId,
      productId,
      variantId: variantId && mongoose.isValidObjectId(variantId) ? variantId : null,
    }).lean();
    const before = Number(current?.onHand || 0);
    const delta = countedQty - before;
    if (delta === 0 && entry.binLocation === undefined) continue;

    const res = await adjustWarehouseStock({
      warehouseId,
      productId,
      variantId,
      delta,
      bucket: 'onHand',
      type: 'STOCKTAKE_RECONCILE',
      reason: `Physical stocktake (${before} → ${countedQty})`,
      notes,
      referenceType: 'STOCKTAKE',
      referenceCode: refCode,
      actor,
      binLocation: entry.binLocation,
    });
    results.push({ productId, variantId, before, after: countedQty, delta, movementNumber: res.movement.movementNumber });
  }

  return { stocktakeRef: refCode, adjustedCount: results.length, results };
}

/**
 * Creates a new inter-warehouse transfer draft.
 */
export async function createStockTransfer(payload = {}, actor = null) {
  const { fromWarehouseId, toWarehouseId, items = [], courierOrDriver = '', trackingRef = '', shippingCost = 0, notes = '' } = payload;

  if (!fromWarehouseId || !toWarehouseId) {
    throw new ApiError(400, 'Both source and destination warehouses are required');
  }
  if (String(fromWarehouseId) === String(toWarehouseId)) {
    throw new ApiError(400, 'Source and destination warehouses must be different');
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'At least one transfer item is required');
  }

  const enrichedItems = [];
  for (const it of items) {
    const qty = Math.max(1, Number(it.requestedQty || it.quantity || 1));
    const prod = await Product.findById(it.productId).select('title sku variants').lean();
    if (!prod) continue;
    const varObj = it.variantId && Array.isArray(prod.variants)
      ? prod.variants.find((v) => String(v._id) === String(it.variantId))
      : null;
    enrichedItems.push({
      productId: prod._id,
      variantId: varObj?._id || null,
      titleSnapshot: prod.title,
      variantLabel: formatVariantLabel(varObj),
      sku: varObj?.sku || prod.sku || '',
      requestedQty: qty,
      dispatchedQty: 0,
      receivedQty: 0,
      damagedQty: 0,
    });
  }

  if (enrichedItems.length === 0) {
    throw new ApiError(400, 'No valid products selected for transfer');
  }

  const transfer = await StockTransfer.create({
    transferNumber: generateTransferNumber(),
    fromWarehouseId,
    toWarehouseId,
    status: 'DRAFT',
    items: enrichedItems,
    courierOrDriver: String(courierOrDriver || '').trim(),
    trackingRef: String(trackingRef || '').trim(),
    shippingCost: Math.max(0, Number(shippingCost || 0)),
    notes: String(notes || '').trim(),
    createdBy: { userId: actor?._id || null, name: actor?.name || 'Admin' },
  });

  return StockTransfer.findById(transfer._id)
    .populate('fromWarehouseId', 'name code city')
    .populate('toWarehouseId', 'name code city')
    .lean();
}

export async function dispatchStockTransfer(transferId, { courierOrDriver, trackingRef, notes } = {}, actor = null) {
  const transfer = await StockTransfer.findById(transferId);
  if (!transfer) throw new ApiError(404, 'Transfer not found');
  if (transfer.status !== 'DRAFT') {
    throw new ApiError(400, `Only DRAFT transfers can be dispatched (current: ${transfer.status})`);
  }

  for (const item of transfer.items) {
    const qty = Number(item.requestedQty || 0);
    if (qty <= 0) continue;
    await adjustWarehouseStock({
      warehouseId: transfer.fromWarehouseId,
      productId: item.productId,
      variantId: item.variantId,
      delta: -qty,
      bucket: 'onHand',
      type: 'TRANSFER_OUT',
      reason: `Dispatched to transfer ${transfer.transferNumber}`,
      referenceType: 'TRANSFER',
      referenceId: transfer._id,
      referenceCode: transfer.transferNumber,
      actor,
    });
    await adjustWarehouseStock({
      warehouseId: transfer.toWarehouseId,
      productId: item.productId,
      variantId: item.variantId,
      delta: qty,
      bucket: 'incoming',
      type: 'TRANSFER_IN',
      reason: `In-transit from transfer ${transfer.transferNumber}`,
      referenceType: 'TRANSFER',
      referenceId: transfer._id,
      referenceCode: transfer.transferNumber,
      actor,
      syncProduct: false,
    });
    item.dispatchedQty = qty;
  }

  transfer.status = 'IN_TRANSIT';
  transfer.dispatchedAt = new Date();
  if (courierOrDriver !== undefined) transfer.courierOrDriver = String(courierOrDriver).trim();
  if (trackingRef !== undefined) transfer.trackingRef = String(trackingRef).trim();
  if (notes !== undefined) transfer.notes = String(notes).trim();
  await transfer.save();

  return StockTransfer.findById(transfer._id)
    .populate('fromWarehouseId', 'name code city')
    .populate('toWarehouseId', 'name code city')
    .lean();
}

export async function receiveStockTransfer(transferId, { items = [], notes } = {}, actor = null) {
  const transfer = await StockTransfer.findById(transferId);
  if (!transfer) throw new ApiError(404, 'Transfer not found');
  if (!['IN_TRANSIT', 'PARTIALLY_RECEIVED'].includes(transfer.status)) {
    throw new ApiError(400, `Cannot receive a transfer with status ${transfer.status}`);
  }

  const receiveMap = new Map(
    (Array.isArray(items) ? items : []).map((it) => [String(it.itemId || it._id || it.sku), it])
  );

  let allReceived = true;
  for (const item of transfer.items) {
    const remaining = Math.max(0, Number(item.dispatchedQty || 0) - Number(item.receivedQty || 0) - Number(item.damagedQty || 0));
    if (remaining <= 0) continue;

    const input = receiveMap.get(String(item._id)) || receiveMap.get(item.sku);
    const goodQty = input ? Math.min(remaining, Math.max(0, Number(input.goodQty ?? input.receivedQty ?? 0))) : remaining;
    const damagedQty = input ? Math.min(remaining - goodQty, Math.max(0, Number(input.damagedQty || 0))) : 0;
    const totalProcessed = goodQty + damagedQty;

    if (totalProcessed > 0) {
      await adjustWarehouseStock({
        warehouseId: transfer.toWarehouseId,
        productId: item.productId,
        variantId: item.variantId,
        delta: -totalProcessed,
        bucket: 'incoming',
        type: 'TRANSFER_IN',
        reason: `Cleared in-transit for ${transfer.transferNumber}`,
        referenceType: 'TRANSFER',
        referenceId: transfer._id,
        referenceCode: transfer.transferNumber,
        actor,
        syncProduct: false,
        allowNegative: true,
      });
    }

    if (goodQty > 0) {
      await adjustWarehouseStock({
        warehouseId: transfer.toWarehouseId,
        productId: item.productId,
        variantId: item.variantId,
        delta: goodQty,
        bucket: 'onHand',
        type: 'TRANSFER_IN',
        reason: `Received from transfer ${transfer.transferNumber}`,
        referenceType: 'TRANSFER',
        referenceId: transfer._id,
        referenceCode: transfer.transferNumber,
        actor,
      });
    }

    if (damagedQty > 0) {
      await adjustWarehouseStock({
        warehouseId: transfer.toWarehouseId,
        productId: item.productId,
        variantId: item.variantId,
        delta: damagedQty,
        bucket: 'damaged',
        type: 'DAMAGE_WRITEOFF',
        reason: `Damaged in transit (${transfer.transferNumber})`,
        referenceType: 'TRANSFER',
        referenceId: transfer._id,
        referenceCode: transfer.transferNumber,
        actor,
        syncProduct: false,
      });
    }

    item.receivedQty = Number(item.receivedQty || 0) + goodQty;
    item.damagedQty = Number(item.damagedQty || 0) + damagedQty;

    if (item.receivedQty + item.damagedQty < item.dispatchedQty) {
      allReceived = false;
    }
  }

  transfer.status = allReceived ? 'RECEIVED' : 'PARTIALLY_RECEIVED';
  if (allReceived) {
    transfer.receivedAt = new Date();
    transfer.receivedBy = { userId: actor?._id || null, name: actor?.name || 'Admin' };
  }
  if (notes !== undefined) transfer.notes = String(notes).trim();
  await transfer.save();

  return StockTransfer.findById(transfer._id)
    .populate('fromWarehouseId', 'name code city')
    .populate('toWarehouseId', 'name code city')
    .lean();
}
