import crypto from 'crypto';
import mongoose from 'mongoose';
import { Product } from '../models/product.model.js';
import { PurchaseOrder } from '../models/purchaseOrder.model.js';
import { Supplier } from '../models/supplier.model.js';
import { createExpense } from './finance.service.js';
import {
  adjustWarehouseStock,
  computeWeightedAverageCost,
  ensureDefaultWarehouseAndBackfill,
  formatVariantLabel,
} from './inventory.service.js';
import { ApiError } from '../utils/ApiError.js';

function generatePurchaseNumber() {
  const yr = new Date().getFullYear();
  const rnd = crypto.randomInt(10000, 99999);
  return `PO-${yr}-${rnd}`;
}

function generateGrnNumber() {
  const yr = new Date().getFullYear();
  const rnd = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `GRN-${yr}-${rnd}`;
}

export async function listSuppliers({ q } = {}) {
  const filter = {};
  if (q && String(q).trim()) {
    const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { companyName: rx }, { phone: rx }];
  }
  const suppliers = await Supplier.find(filter).sort({ currentDue: -1, createdAt: -1 }).lean();
  const totalPayable = suppliers.reduce((s, x) => s + Number(x.currentDue || 0), 0);
  return { suppliers, totalPayable };
}

export async function createSupplier(payload = {}) {
  const supplier = await Supplier.create({
    name: String(payload.name || '').trim(),
    companyName: String(payload.companyName || '').trim(),
    phone: String(payload.phone || '').trim(),
    email: String(payload.email || '').trim(),
    address: String(payload.address || '').trim(),
    notes: String(payload.notes || '').trim(),
  });
  return supplier.toObject();
}

export async function updateSupplier(id, payload = {}) {
  const supplier = await Supplier.findById(id);
  if (!supplier) throw new ApiError(404, 'Supplier not found');

  ['name', 'companyName', 'phone', 'email', 'address', 'notes', 'isActive'].forEach((f) => {
    if (payload[f] !== undefined) supplier[f] = payload[f];
  });
  await supplier.save();
  return supplier.toObject();
}

export async function listPurchases({ supplierId, warehouseId, status, paymentStatus, q } = {}) {
  const filter = {};
  if (supplierId) filter.supplierId = supplierId;
  if (warehouseId && mongoose.isValidObjectId(warehouseId)) filter.warehouseId = warehouseId;
  if (status && ['DRAFT', 'ORDERED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED'].includes(status)) {
    filter.status = status;
  }
  if (paymentStatus && ['UNPAID', 'PARTIAL', 'PAID'].includes(paymentStatus)) {
    filter.paymentStatus = paymentStatus;
  }
  if (q && String(q).trim()) {
    const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ purchaseNumber: rx }, { notes: rx }];
  }

  return PurchaseOrder.find(filter)
    .populate('supplierId', 'name companyName phone')
    .populate('warehouseId', 'name code city')
    .sort({ date: -1, createdAt: -1 })
    .limit(150)
    .lean();
}

/**
 * Applies Weighted Average Cost (WAC) or Replace Latest cost update to Product / Variant.
 */
async function applyCostUpdate({ productId, variantId, receivedQty, effectiveUnitCost, costMethod = 'WAC' }) {
  if (!productId || effectiveUnitCost <= 0) return;
  const prodDoc = await Product.findById(productId);
  if (!prodDoc) return;

  const hasVariants = Array.isArray(prodDoc.variants) && prodDoc.variants.length > 0;
  if (variantId && hasVariants) {
    const v = prodDoc.variants.find((x) => String(x._id) === String(variantId));
    if (v) {
      const currentQty = Math.max(0, Number(v.stock || 0));
      const currentCost = Number(v.costPrice ?? prodDoc.costPrice ?? 0);
      v.costPrice =
        costMethod === 'REPLACE_LATEST'
          ? effectiveUnitCost
          : computeWeightedAverageCost(currentQty, currentCost, receivedQty, effectiveUnitCost);
    }
  } else {
    const currentQty = Math.max(0, Number(prodDoc.totalStock || 0));
    const currentCost = Number(prodDoc.costPrice || 0);
    prodDoc.costPrice =
      costMethod === 'REPLACE_LATEST'
        ? effectiveUnitCost
        : computeWeightedAverageCost(currentQty, currentCost, receivedQty, effectiveUnitCost);
  }

  await prodDoc.save();
}

/**
 * Creates a Purchase Order supporting full lifecycle:
 * - status: 'DRAFT' (safe draft, no stock/finance impact)
 * - status: 'ORDERED' (increments incoming PO bucket so Restock engine prevents double-orders)
 * - status: 'RECEIVED' (default backward-compatible immediate receive into WarehouseStock + WAC + Finance)
 */
export async function createPurchase(payload = {}, actor = null) {
  const supplier = await Supplier.findById(payload.supplierId);
  if (!supplier) throw new ApiError(404, 'Supplier not found');

  const defaultWh = await ensureDefaultWarehouseAndBackfill();
  const warehouseId = payload.warehouseId && mongoose.isValidObjectId(payload.warehouseId)
    ? payload.warehouseId
    : defaultWh._id;

  const status = ['DRAFT', 'ORDERED', 'RECEIVED'].includes(String(payload.status || 'RECEIVED').toUpperCase())
    ? String(payload.status || 'RECEIVED').toUpperCase()
    : 'RECEIVED';
  const costMethod = payload.costMethod === 'REPLACE_LATEST' ? 'REPLACE_LATEST' : 'WAC';
  const allocateShippingToCost = Boolean(payload.allocateShippingToCost);

  const rawItems = Array.isArray(payload.items) ? payload.items : [];
  if (rawItems.length === 0) throw new ApiError(400, 'At least one item is required');

  const items = [];
  for (const it of rawItems) {
    const qty = Math.max(1, Number(it.quantity || 1));
    const unitCost = Math.max(0, Number(it.unitCost || 0));
    const taxOrDuty = Math.max(0, Number(it.taxOrDuty || 0));
    let variantId = it.variantId && mongoose.isValidObjectId(it.variantId) ? it.variantId : null;
    let variantLabel = String(it.variantLabel || '').trim();
    let sku = String(it.sku || '').trim();
    let titleSnapshot = String(it.titleSnapshot || 'Item').trim();

    if (it.productId && mongoose.isValidObjectId(it.productId)) {
      const prod = await Product.findById(it.productId).select('title sku variants').lean();
      if (prod) {
        if (!titleSnapshot || titleSnapshot === 'Item') titleSnapshot = prod.title;
        if (variantId && Array.isArray(prod.variants)) {
          const v = prod.variants.find((x) => String(x._id) === String(variantId));
          if (v) {
            variantLabel = variantLabel || formatVariantLabel(v);
            sku = sku || v.sku || prod.sku || '';
          } else {
            variantId = null;
          }
        }
        if (!sku) sku = prod.sku || '';
      }
    }

    items.push({
      productId: it.productId || null,
      variantId,
      variantLabel,
      titleSnapshot,
      sku,
      quantity: qty,
      receivedQty: status === 'RECEIVED' ? qty : 0,
      damagedQty: 0,
      unitCost,
      taxOrDuty,
      lineTotal: qty * unitCost + taxOrDuty,
    });
  }

  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const shippingOrOtherCost = Math.max(0, Number(payload.shippingOrOtherCost || 0));
  const discount = Math.max(0, Number(payload.discount || 0));
  const totalAmount = Math.max(0, subtotal + shippingOrOtherCost - discount);
  const paidAmount =
    status === 'DRAFT' ? 0 : Math.min(totalAmount, Math.max(0, Number(payload.paidAmount || 0)));
  const dueAmount = Math.max(0, totalAmount - paidAmount);
  const paymentStatus = dueAmount === 0 && totalAmount > 0 ? 'PAID' : paidAmount > 0 ? 'PARTIAL' : 'UNPAID';

  const purchaseNumber = generatePurchaseNumber();
  const payments = [];

  if (paidAmount > 0) {
    const exp = await createExpense(
      {
        entryType: 'EXPENSE',
        accountingNature: 'INVENTORY_PURCHASE',
        sourceModule: 'PURCHASE_ORDER',
        title: `Stock Purchase ${purchaseNumber} (${supplier.name})`,
        category: 'Stock Purchase & Inventory',
        amount: paidAmount,
        date: payload.date || new Date(),
        accountId: payload.accountId || undefined,
        paymentMethod: payload.paymentMethod || 'BANK',
        vendorOrParty: supplier.name,
        referenceNo: purchaseNumber,
        status: 'APPROVED',
      },
      actor
    );
    payments.push({
      amount: paidAmount,
      date: payload.date ? new Date(payload.date) : new Date(),
      accountId: payload.accountId || null,
      paymentMethod: payload.paymentMethod || 'BANK',
      financeExpenseId: exp?._id || null,
      notes: 'Initial payment on purchase',
      paidBy: actor?.name || 'Admin',
    });
  }

  const totalUnits = items.reduce((s, i) => s + i.quantity, 0);
  const landedShippingPerUnit =
    allocateShippingToCost && totalUnits > 0 ? shippingOrOtherCost / totalUnits : 0;

  const purchase = await PurchaseOrder.create({
    purchaseNumber,
    supplierId: supplier._id,
    warehouseId,
    status,
    costMethod,
    allocateShippingToCost,
    date: payload.date ? new Date(payload.date) : new Date(),
    expectedDeliveryDate: payload.expectedDeliveryDate ? new Date(payload.expectedDeliveryDate) : null,
    orderedAt: status === 'ORDERED' || status === 'RECEIVED' ? new Date() : null,
    receivedAt: status === 'RECEIVED' ? new Date() : null,
    items,
    receipts:
      status === 'RECEIVED'
        ? [
            {
              grnNumber: generateGrnNumber(),
              receivedAt: new Date(),
              warehouseId,
              receivedBy: { userId: actor?._id || null, name: actor?.name || 'Admin' },
              notes: 'Immediate full receipt on PO creation',
              items: items.map((it) => ({
                productId: it.productId,
                variantId: it.variantId,
                sku: it.sku,
                titleSnapshot: it.titleSnapshot,
                goodQty: it.quantity,
                damagedQty: 0,
                unitCost: it.unitCost,
              })),
            },
          ]
        : [],
    subtotal,
    shippingOrOtherCost,
    discount,
    totalAmount,
    paidAmount,
    dueAmount,
    paymentStatus,
    payments,
    notes: String(payload.notes || '').trim(),
    createdBy: { userId: actor?._id || null, name: actor?.name || 'Admin' },
  });

  if (status === 'ORDERED') {
    for (const it of items) {
      if (!it.productId) continue;
      await adjustWarehouseStock({
        warehouseId,
        productId: it.productId,
        variantId: it.variantId,
        delta: it.quantity,
        bucket: 'incoming',
        type: 'PO_RECEIVE',
        reason: `Ordered on ${purchaseNumber}`,
        referenceType: 'PO',
        referenceId: purchase._id,
        referenceCode: purchaseNumber,
        unitCost: it.unitCost,
        actor,
        syncProduct: false,
      });
    }
  } else if (status === 'RECEIVED') {
    for (const it of items) {
      if (!it.productId) continue;
      const effectiveCost = Number((it.unitCost + landedShippingPerUnit).toFixed(2));
      await applyCostUpdate({
        productId: it.productId,
        variantId: it.variantId,
        receivedQty: it.quantity,
        effectiveUnitCost: effectiveCost,
        costMethod,
      });
      await adjustWarehouseStock({
        warehouseId,
        productId: it.productId,
        variantId: it.variantId,
        delta: it.quantity,
        bucket: 'onHand',
        type: 'PO_RECEIVE',
        reason: `Received from ${purchaseNumber}`,
        referenceType: 'PO',
        referenceId: purchase._id,
        referenceCode: purchaseNumber,
        unitCost: effectiveCost,
        actor,
      });
    }
  }

  // Only update supplier payable balance once ordered or received (not while DRAFT)
  if (status !== 'DRAFT') {
    supplier.totalPurchased = Number(supplier.totalPurchased || 0) + totalAmount;
    supplier.totalPaid = Number(supplier.totalPaid || 0) + paidAmount;
    supplier.currentDue = Number(supplier.currentDue || 0) + dueAmount;
    await supplier.save();
  }

  return PurchaseOrder.findById(purchase._id)
    .populate('supplierId', 'name companyName phone')
    .populate('warehouseId', 'name code city')
    .lean();
}

/**
 * Transitions DRAFT -> ORDERED and updates incoming stock + supplier balance.
 */
export async function markPurchaseOrdered(purchaseId, actor = null) {
  const po = await PurchaseOrder.findById(purchaseId);
  if (!po) throw new ApiError(404, 'Purchase order not found');
  if (po.status !== 'DRAFT') {
    throw new ApiError(400, `Only DRAFT POs can be marked ordered (current: ${po.status})`);
  }

  const defaultWh = await ensureDefaultWarehouseAndBackfill();
  const whId = po.warehouseId || defaultWh._id;
  po.warehouseId = whId;

  for (const it of po.items) {
    if (!it.productId) continue;
    await adjustWarehouseStock({
      warehouseId: whId,
      productId: it.productId,
      variantId: it.variantId,
      delta: it.quantity,
      bucket: 'incoming',
      type: 'PO_RECEIVE',
      reason: `Ordered on ${po.purchaseNumber}`,
      referenceType: 'PO',
      referenceId: po._id,
      referenceCode: po.purchaseNumber,
      unitCost: it.unitCost,
      actor,
      syncProduct: false,
    });
  }

  po.status = 'ORDERED';
  po.orderedAt = new Date();
  po.approvedBy = { userId: actor?._id || null, name: actor?.name || 'Admin' };
  await po.save();

  const supplier = await Supplier.findById(po.supplierId);
  if (supplier) {
    supplier.totalPurchased = Number(supplier.totalPurchased || 0) + Number(po.totalAmount || 0);
    supplier.currentDue = Number(supplier.currentDue || 0) + Number(po.dueAmount || 0);
    await supplier.save();
  }

  return PurchaseOrder.findById(po._id)
    .populate('supplierId', 'name companyName phone')
    .populate('warehouseId', 'name code city')
    .lean();
}

/**
 * Records a full or partial Goods Received Note (GRN) against an ORDERED / PARTIALLY_RECEIVED PO.
 */
export async function receivePurchaseGoods(purchaseId, { items = [], notes = '', warehouseId } = {}, actor = null) {
  const po = await PurchaseOrder.findById(purchaseId);
  if (!po) throw new ApiError(404, 'Purchase order not found');
  if (!['ORDERED', 'PARTIALLY_RECEIVED'].includes(po.status)) {
    throw new ApiError(400, `Cannot receive goods for PO with status ${po.status}`);
  }

  const defaultWh = await ensureDefaultWarehouseAndBackfill();
  const whId = warehouseId && mongoose.isValidObjectId(warehouseId) ? warehouseId : po.warehouseId || defaultWh._id;
  po.warehouseId = whId;

  const inputMap = new Map(
    (Array.isArray(items) ? items : []).map((x) => [String(x.itemId || x._id || x.sku), x])
  );

  const totalUnits = po.items.reduce((s, i) => s + Number(i.quantity || 0), 0);
  const landedShippingPerUnit =
    po.allocateShippingToCost && totalUnits > 0 ? Number(po.shippingOrOtherCost || 0) / totalUnits : 0;

  const receiptItems = [];
  let totalPendingAlerts = 0;
  let allComplete = true;

  for (const it of po.items) {
    const remaining = Math.max(0, Number(it.quantity || 0) - Number(it.receivedQty || 0) - Number(it.damagedQty || 0));
    if (remaining <= 0) continue;

    const input = inputMap.get(String(it._id)) || inputMap.get(it.sku);
    const goodQty = input ? Math.min(remaining, Math.max(0, Number(input.goodQty ?? input.receivedQty ?? 0))) : remaining;
    const damagedQty = input ? Math.min(remaining - goodQty, Math.max(0, Number(input.damagedQty || 0))) : 0;
    const processed = goodQty + damagedQty;

    if (processed > 0 && it.productId) {
      await adjustWarehouseStock({
        warehouseId: whId,
        productId: it.productId,
        variantId: it.variantId,
        delta: -processed,
        bucket: 'incoming',
        type: 'PO_RECEIVE',
        reason: `GRN cleared incoming (${po.purchaseNumber})`,
        referenceType: 'PO',
        referenceId: po._id,
        referenceCode: po.purchaseNumber,
        actor,
        syncProduct: false,
        allowNegative: true,
      });

      const effectiveCost = Number((Number(it.unitCost || 0) + landedShippingPerUnit).toFixed(2));
      if (goodQty > 0) {
        await applyCostUpdate({
          productId: it.productId,
          variantId: it.variantId,
          receivedQty: goodQty,
          effectiveUnitCost: effectiveCost,
          costMethod: po.costMethod || 'WAC',
        });
        const adj = await adjustWarehouseStock({
          warehouseId: whId,
          productId: it.productId,
          variantId: it.variantId,
          delta: goodQty,
          bucket: 'onHand',
          type: 'PO_RECEIVE',
          reason: `GRN received (${po.purchaseNumber})`,
          notes,
          referenceType: 'PO',
          referenceId: po._id,
          referenceCode: po.purchaseNumber,
          unitCost: effectiveCost,
          actor,
        });
        totalPendingAlerts += adj.pendingAlertCount || 0;
      }

      if (damagedQty > 0) {
        await adjustWarehouseStock({
          warehouseId: whId,
          productId: it.productId,
          variantId: it.variantId,
          delta: damagedQty,
          bucket: 'damaged',
          type: 'DAMAGE_WRITEOFF',
          reason: `Damaged on arrival (${po.purchaseNumber})`,
          notes,
          referenceType: 'PO',
          referenceId: po._id,
          referenceCode: po.purchaseNumber,
          unitCost: effectiveCost,
          actor,
          syncProduct: false,
        });
      }

      receiptItems.push({
        productId: it.productId,
        variantId: it.variantId,
        sku: it.sku,
        titleSnapshot: it.titleSnapshot,
        goodQty,
        damagedQty,
        unitCost: effectiveCost,
      });
    }

    it.receivedQty = Number(it.receivedQty || 0) + goodQty;
    it.damagedQty = Number(it.damagedQty || 0) + damagedQty;
    if (it.receivedQty + it.damagedQty < it.quantity) {
      allComplete = false;
    }
  }

  if (receiptItems.length === 0) {
    throw new ApiError(400, 'Enter at least one good or damaged quantity to receive');
  }

  po.receipts.push({
    grnNumber: generateGrnNumber(),
    receivedAt: new Date(),
    warehouseId: whId,
    receivedBy: { userId: actor?._id || null, name: actor?.name || 'Admin' },
    notes: String(notes || '').trim(),
    items: receiptItems,
  });
  po.status = allComplete ? 'RECEIVED' : 'PARTIALLY_RECEIVED';
  if (allComplete) po.receivedAt = new Date();
  await po.save();

  const populated = await PurchaseOrder.findById(po._id)
    .populate('supplierId', 'name companyName phone')
    .populate('warehouseId', 'name code city')
    .lean();

  return { purchase: populated, pendingAlertCount: totalPendingAlerts };
}

export async function cancelPurchase(purchaseId, actor = null) {
  const po = await PurchaseOrder.findById(purchaseId);
  if (!po) throw new ApiError(404, 'Purchase order not found');
  if (!['DRAFT', 'ORDERED'].includes(po.status)) {
    throw new ApiError(400, `Cannot cancel a PO with status ${po.status}`);
  }

  if (po.status === 'ORDERED') {
    for (const it of po.items) {
      if (!it.productId) continue;
      await adjustWarehouseStock({
        warehouseId: po.warehouseId,
        productId: it.productId,
        variantId: it.variantId,
        delta: -Number(it.quantity || 0),
        bucket: 'incoming',
        type: 'MANUAL_ADJUST',
        reason: `Cancelled PO ${po.purchaseNumber}`,
        referenceType: 'PO',
        referenceId: po._id,
        referenceCode: po.purchaseNumber,
        actor,
        syncProduct: false,
        allowNegative: true,
      });
    }
    const supplier = await Supplier.findById(po.supplierId);
    if (supplier) {
      supplier.totalPurchased = Math.max(0, Number(supplier.totalPurchased || 0) - Number(po.totalAmount || 0));
      supplier.currentDue = Math.max(0, Number(supplier.currentDue || 0) - Number(po.dueAmount || 0));
      await supplier.save();
    }
  }

  po.status = 'CANCELLED';
  await po.save();
  return po.toObject();
}

export async function payPurchaseDue(purchaseId, { amount, accountId, paymentMethod = 'BANK', notes = '' }, actor = null) {
  const purchase = await PurchaseOrder.findById(purchaseId).populate('supplierId');
  if (!purchase) throw new ApiError(404, 'Purchase order not found');

  const payAmt = Number(amount || 0);
  if (!(payAmt > 0)) throw new ApiError(400, 'Payment amount must be greater than 0');
  if (payAmt > purchase.dueAmount) {
    throw new ApiError(400, `Payment exceeds remaining due (${purchase.dueAmount})`);
  }

  const supplier = await Supplier.findById(purchase.supplierId?._id || purchase.supplierId);
  const exp = await createExpense(
    {
      entryType: 'EXPENSE',
      accountingNature: 'PAYABLE_SETTLEMENT',
      sourceModule: 'PURCHASE_ORDER',
      title: `Supplier Due Payment: ${purchase.purchaseNumber} (${supplier?.name || 'Supplier'})`,
      category: 'Stock Purchase & Inventory',
      amount: payAmt,
      accountId: accountId || undefined,
      paymentMethod,
      vendorOrParty: supplier?.name || '',
      referenceNo: purchase.purchaseNumber,
      notes,
      status: 'APPROVED',
    },
    actor
  );

  purchase.paidAmount = Number(purchase.paidAmount || 0) + payAmt;
  purchase.dueAmount = Math.max(0, Number(purchase.totalAmount || 0) - purchase.paidAmount);
  purchase.paymentStatus = purchase.dueAmount === 0 ? 'PAID' : 'PARTIAL';
  purchase.payments.push({
    amount: payAmt,
    date: new Date(),
    accountId: accountId || null,
    paymentMethod,
    financeExpenseId: exp?._id || null,
    notes: String(notes || '').trim(),
    paidBy: actor?.name || 'Admin',
  });
  await purchase.save();

  if (supplier) {
    supplier.totalPaid = Number(supplier.totalPaid || 0) + payAmt;
    supplier.currentDue = Math.max(0, Number(supplier.currentDue || 0) - payAmt);
    await supplier.save();
  }

  return PurchaseOrder.findById(purchaseId)
    .populate('supplierId', 'name companyName phone')
    .populate('warehouseId', 'name code city')
    .lean();
}
