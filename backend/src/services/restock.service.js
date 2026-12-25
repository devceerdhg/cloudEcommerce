import mongoose from 'mongoose';
import { Order } from '../models/order.model.js';
import { Product } from '../models/product.model.js';
import { StockAlert } from '../models/stockAlert.model.js';
import { Supplier } from '../models/supplier.model.js';
import { Warehouse } from '../models/warehouse.model.js';
import { WarehouseStock } from '../models/warehouseStock.model.js';
import { ensureDefaultWarehouseAndBackfill, formatVariantLabel } from './inventory.service.js';
import { createPurchase } from './purchase.service.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Smart Restock Forecasting Engine.
 * Calculates real sales velocity across 7d/14d/30d/60d windows, stockout ETA (Days Left),
 * urgency score, incoming PO deduction, pending customer stock alerts, and cross-warehouse
 * transfer suggestions.
 */
export async function getRestockSuggestions({
  warehouseId = '',
  velocityDays = 30,
  coverageDays = 30,
  safetyDays = 5,
  urgency = '',
  q = '',
} = {}) {
  const defaultWh = await ensureDefaultWarehouseAndBackfill();
  const vDays = Math.min(180, Math.max(7, Number(velocityDays) || 30));
  const covDays = Math.min(180, Math.max(7, Number(coverageDays) || 30));
  const safDays = Math.min(60, Math.max(0, Number(safetyDays) ?? 5));

  const activeWarehouses = await Warehouse.find({ isActive: true }).select('_id name code isDefault').lean();
  const whMap = new Map(activeWarehouses.map((w) => [String(w._id), w]));

  const targetWhId =
    warehouseId && mongoose.isValidObjectId(warehouseId) ? new mongoose.Types.ObjectId(warehouseId) : null;

  const since = new Date(Date.now() - vDays * 24 * 60 * 60 * 1000);

  const [products, allStockRows, salesAgg, alertAgg, suppliers] = await Promise.all([
    Product.find({ isActive: true })
      .select('title sku totalStock costPrice lowStockThreshold reorderPoint reorderQty leadTimeDays safetyStockDays defaultSupplierId variants soldCount')
      .lean(),
    WarehouseStock.find({ warehouseId: { $in: activeWarehouses.map((w) => w._id) } }).lean(),
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: since },
          orderStatus: { $nin: ['CANCELLED'] },
        },
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: {
            productId: '$items.product',
            variantId: { $ifNull: ['$items.variantId', null] },
          },
          soldQty: { $sum: '$items.quantity' },
        },
      },
    ]),
    StockAlert.aggregate([
      { $match: { status: 'PENDING' } },
      { $group: { _id: '$product', count: { $sum: 1 } } },
    ]),
    Supplier.find({ isActive: { $ne: false } }).select('name companyName phone').lean(),
  ]);

  const supplierMap = new Map(suppliers.map((s) => [String(s._id), s]));
  const salesMap = new Map(
    salesAgg.map((row) => [
      `${String(row._id.productId)}::${row._id.variantId ? String(row._id.variantId) : 'SIMPLE'}`,
      Number(row.soldQty || 0),
    ])
  );
  const alertMap = new Map(alertAgg.map((a) => [String(a._id), Number(a.count || 0)]));

  // Group stock rows by product+variant across warehouses
  const stockByKey = new Map();
  for (const r of allStockRows) {
    const key = `${String(r.productId)}::${r.variantId ? String(r.variantId) : 'SIMPLE'}`;
    if (!stockByKey.has(key)) stockByKey.set(key, []);
    stockByKey.get(key).push(r);
  }

  const suggestions = [];
  const searchRx = q && String(q).trim()
    ? new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    : null;

  for (const p of products) {
    const hasVariants = Array.isArray(p.variants) && p.variants.length > 0;
    const entries = hasVariants
      ? p.variants.map((v) => ({
          productId: p._id,
          variantId: v._id,
          title: p.title,
          variantLabel: formatVariantLabel(v),
          sku: v.sku || p.sku || '',
          unitCost: Number(v.costPrice ?? p.costPrice ?? 0),
          threshold: Number(v.lowStockThreshold ?? p.lowStockThreshold ?? 5),
          reorderPoint: v.reorderPoint ?? p.reorderPoint ?? null,
          leadTimeDays: Number(p.leadTimeDays || 7),
          safetyStockDays: Number(p.safetyStockDays ?? safDays),
          defaultSupplierId: p.defaultSupplierId || null,
          fallbackQty: Number(v.stock || 0),
        }))
      : [
          {
            productId: p._id,
            variantId: null,
            title: p.title,
            variantLabel: '',
            sku: p.sku || '',
            unitCost: Number(p.costPrice ?? 0),
            threshold: Number(p.lowStockThreshold ?? 5),
            reorderPoint: p.reorderPoint ?? null,
            leadTimeDays: Number(p.leadTimeDays || 7),
            safetyStockDays: Number(p.safetyStockDays ?? safDays),
            defaultSupplierId: p.defaultSupplierId || null,
            fallbackQty: Number(p.totalStock || 0),
          },
        ];

    for (const item of entries) {
      if (searchRx && !searchRx.test(item.title) && !searchRx.test(item.sku) && !searchRx.test(item.variantLabel)) {
        continue;
      }

      const key = `${String(item.productId)}::${item.variantId ? String(item.variantId) : 'SIMPLE'}`;
      const rows = stockByKey.get(key) || [];

      const relevantRows = targetWhId
        ? rows.filter((r) => String(r.warehouseId) === String(targetWhId))
        : rows;

      const onHand = relevantRows.length > 0
        ? relevantRows.reduce((s, r) => s + Number(r.onHand || 0), 0)
        : targetWhId
          ? 0
          : item.fallbackQty;
      const reserved = relevantRows.reduce((s, r) => s + Number(r.reserved || 0), 0);
      const incoming = relevantRows.reduce((s, r) => s + Number(r.incoming || 0), 0);
      const available = Math.max(0, onHand - reserved);
      const effectiveStock = available + incoming;

      const soldInWindow = salesMap.get(key) || 0;
      const avgDailySales = soldInWindow / vDays;
      const daysLeft = avgDailySales > 0 ? Number((effectiveStock / avgDailySales).toFixed(1)) : null;

      const alertCount = alertMap.get(String(item.productId)) || 0;
      const effectiveReorderPoint =
        item.reorderPoint !== null && item.reorderPoint !== undefined
          ? Number(item.reorderPoint)
          : Math.max(item.threshold, Math.ceil(avgDailySales * (item.leadTimeDays + item.safetyStockDays)));

      const needsRestock =
        available === 0 ||
        available <= effectiveReorderPoint ||
        (daysLeft !== null && daysLeft <= item.leadTimeDays + item.safetyStockDays) ||
        alertCount > 0;

      if (!needsRestock) continue;

      // Cross-warehouse transfer suggestion if filtered to one hub
      let transferHint = null;
      if (targetWhId) {
        const donor = rows
          .filter((r) => String(r.warehouseId) !== String(targetWhId))
          .map((r) => ({
            warehouseId: r.warehouseId,
            warehouseName: whMap.get(String(r.warehouseId))?.name || 'Other Hub',
            warehouseCode: whMap.get(String(r.warehouseId))?.code || '',
            available: Math.max(0, Number(r.onHand || 0) - Number(r.reserved || 0)),
          }))
          .sort((a, b) => b.available - a.available)[0];
        if (donor && donor.available >= 10) {
          transferHint = donor;
        }
      }

      let level = 'LOW';
      if (available === 0 || (daysLeft !== null && daysLeft <= 3) || alertCount >= 3) {
        level = 'CRITICAL';
      } else if (daysLeft !== null && daysLeft <= item.leadTimeDays) {
        level = 'HIGH';
      } else if (available <= item.threshold || (daysLeft !== null && daysLeft <= item.leadTimeDays + item.safetyStockDays)) {
        level = 'MEDIUM';
      }

      if (urgency && level !== urgency.toUpperCase()) continue;

      const targetQty =
        avgDailySales > 0
          ? Math.ceil(avgDailySales * (item.leadTimeDays + covDays + item.safetyStockDays))
          : Math.max(item.threshold * 3, 15);
      const suggestedQty = Math.max(
        p.reorderQty ? Number(p.reorderQty) : 0,
        Math.max(5, targetQty - effectiveStock)
      );

      const sup = item.defaultSupplierId ? supplierMap.get(String(item.defaultSupplierId)) : null;

      suggestions.push({
        key,
        productId: item.productId,
        variantId: item.variantId,
        title: item.title,
        variantLabel: item.variantLabel,
        sku: item.sku,
        warehouseId: targetWhId || defaultWh._id,
        onHand,
        reserved,
        available,
        incoming,
        soldInWindow,
        velocityDays: vDays,
        avgDailySales: Number(avgDailySales.toFixed(2)),
        daysLeft,
        reorderPoint: effectiveReorderPoint,
        leadTimeDays: item.leadTimeDays,
        suggestedQty,
        estimatedCost: Number((suggestedQty * item.unitCost).toFixed(2)),
        unitCost: item.unitCost,
        urgency: level,
        pendingAlerts: alertCount,
        defaultSupplierId: sup?._id || null,
        defaultSupplierName: sup?.name || '',
        transferHint,
      });
    }
  }

  const urgencyRank = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
  suggestions.sort((a, b) => {
    const rDiff = (urgencyRank[a.urgency] ?? 9) - (urgencyRank[b.urgency] ?? 9);
    if (rDiff !== 0) return rDiff;
    const dA = a.daysLeft ?? 9999;
    const dB = b.daysLeft ?? 9999;
    if (dA !== dB) return dA - dB;
    return b.soldInWindow - a.soldInWindow;
  });

  const summary = {
    totalItems: suggestions.length,
    criticalCount: suggestions.filter((s) => s.urgency === 'CRITICAL').length,
    highCount: suggestions.filter((s) => s.urgency === 'HIGH').length,
    mediumCount: suggestions.filter((s) => s.urgency === 'MEDIUM').length,
    totalSuggestedUnits: suggestions.reduce((s, x) => s + x.suggestedQty, 0),
    estimatedReorderCost: Number(suggestions.reduce((s, x) => s + x.estimatedCost, 0).toFixed(2)),
  };

  return { suggestions, summary, defaultWarehouseId: defaultWh._id };
}

/**
 * Bulk-creates DRAFT Purchase Orders grouped by supplier from restock suggestions.
 */
export async function createDraftPosFromRestock({ items = [], warehouseId, fallbackSupplierId }, actor = null) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'Select at least one restock item');
  }

  const defaultWh = await ensureDefaultWarehouseAndBackfill();
  const targetWhId = warehouseId || defaultWh._id;

  const grouped = new Map();
  for (const it of items) {
    const supplierId = it.supplierId || fallbackSupplierId;
    if (!supplierId) {
      throw new ApiError(400, 'Select a fallback supplier for items without a default supplier');
    }
    const key = String(supplierId);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push({
      productId: it.productId,
      variantId: it.variantId || null,
      variantLabel: it.variantLabel || '',
      titleSnapshot: it.titleSnapshot || it.title || 'Product',
      sku: it.sku || '',
      quantity: Math.max(1, Number(it.quantity || it.suggestedQty || 1)),
      unitCost: Math.max(0, Number(it.unitCost || 0)),
    });
  }

  const createdPos = [];
  for (const [supplierId, groupItems] of grouped.entries()) {
    const po = await createPurchase(
      {
        supplierId,
        warehouseId: targetWhId,
        status: 'DRAFT',
        costMethod: 'WAC',
        items: groupItems,
        notes: 'Auto-drafted from Smart Restock Recommendations',
      },
      actor
    );
    createdPos.push(po);
  }

  return { createdCount: createdPos.length, purchaseOrders: createdPos };
}
