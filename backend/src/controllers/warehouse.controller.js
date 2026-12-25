import mongoose from 'mongoose';
import { Product } from '../models/product.model.js';
import { StockMovement } from '../models/stockMovement.model.js';
import { StockTransfer } from '../models/stockTransfer.model.js';
import { Warehouse } from '../models/warehouse.model.js';
import { WarehouseStock } from '../models/warehouseStock.model.js';
import {
  adjustWarehouseStock,
  createStockTransfer,
  dispatchStockTransfer,
  ensureDefaultWarehouseAndBackfill,
  receiveStockTransfer,
  submitStocktake,
} from '../services/inventory.service.js';
import { createDraftPosFromRestock, getRestockSuggestions } from '../services/restock.service.js';
import { canViewProductCost } from '../utils/rbacPolicy.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const getAssignedWarehouseFilter = (user) => {
  if (!user || user.role === 'ADMIN') return null;
  const list = Array.isArray(user.assignedWarehouses)
    ? user.assignedWarehouses.filter((id) => mongoose.isValidObjectId(id))
    : [];
  return list.length > 0 ? list.map((id) => new mongoose.Types.ObjectId(id)) : null;
};

export const listWarehousesHandler = asyncHandler(async (req, res) => {
  await ensureDefaultWarehouseAndBackfill();
  const assigned = getAssignedWarehouseFilter(req.user);
  const whFilter = assigned ? { _id: { $in: assigned } } : {};
  const showCost = canViewProductCost(req.user);

  const [warehouses, aggRows, products] = await Promise.all([
    Warehouse.find(whFilter).sort({ isDefault: -1, priority: 1, createdAt: 1 }).lean(),
    WarehouseStock.aggregate([
      ...(assigned ? [{ $match: { warehouseId: { $in: assigned } } }] : []),
      {
        $group: {
          _id: '$warehouseId',
          skuCount: { $sum: 1 },
          onHandUnits: { $sum: '$onHand' },
          reservedUnits: { $sum: '$reserved' },
          incomingUnits: { $sum: '$incoming' },
          damagedUnits: { $sum: '$damaged' },
          items: { $push: { productId: '$productId', onHand: '$onHand' } },
        },
      },
    ]),
    showCost
      ? Product.find({}, { costPrice: 1 }).lean()
      : Promise.resolve([]),
  ]);

  const costMap = new Map(products.map((p) => [String(p._id), Number(p.costPrice || 0)]));
  const aggMap = new Map(aggRows.map((a) => [String(a._id), a]));

  const enriched = warehouses.map((w) => {
    const stats = aggMap.get(String(w._id)) || {
      skuCount: 0,
      onHandUnits: 0,
      reservedUnits: 0,
      incomingUnits: 0,
      damagedUnits: 0,
      items: [],
    };
    const availableUnits = Math.max(0, stats.onHandUnits - stats.reservedUnits);
    const capacityPct = w.maxCapacityUnits > 0
      ? Math.min(100, Math.round((stats.onHandUnits / w.maxCapacityUnits) * 100))
      : 0;
    const stockValue = showCost
      ? Number(
          stats.items
            .reduce((s, it) => s + Number(it.onHand || 0) * (costMap.get(String(it.productId)) || 0), 0)
            .toFixed(2)
        )
      : null;

    return {
      ...w,
      skuCount: stats.skuCount,
      onHandUnits: stats.onHandUnits,
      reservedUnits: stats.reservedUnits,
      availableUnits,
      incomingUnits: stats.incomingUnits,
      damagedUnits: stats.damagedUnits,
      capacityPct,
      stockValue,
    };
  });

  const kpis = {
    totalWarehouses: enriched.filter((w) => w.isActive).length,
    totalSkus: enriched.reduce((s, w) => s + w.skuCount, 0),
    totalOnHand: enriched.reduce((s, w) => s + w.onHandUnits, 0),
    totalReserved: enriched.reduce((s, w) => s + w.reservedUnits, 0),
    totalAvailable: enriched.reduce((s, w) => s + w.availableUnits, 0),
    totalIncoming: enriched.reduce((s, w) => s + w.incomingUnits, 0),
    totalDamaged: enriched.reduce((s, w) => s + w.damagedUnits, 0),
    totalStockValue: showCost
      ? Number(enriched.reduce((s, w) => s + (w.stockValue || 0), 0).toFixed(2))
      : null,
  };

  return res.status(200).json(new ApiResponse(200, { warehouses: enriched, kpis }, 'Warehouses fetched'));
});

export const createWarehouseHandler = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  const code = String(b.code || '').trim().toUpperCase();
  if (!name || !code) throw new ApiError(400, 'Warehouse name and code are required');

  const exists = await Warehouse.exists({ code });
  if (exists) throw new ApiError(409, `Warehouse code "${code}" already exists`);

  if (b.isDefault) {
    await Warehouse.updateMany({}, { $set: { isDefault: false } });
  }

  const wh = await Warehouse.create({
    name,
    code,
    type: ['MAIN', 'REGIONAL', 'STORE', 'THIRD_PARTY', 'VIRTUAL_DROPSHIP'].includes(b.type)
      ? b.type
      : 'REGIONAL',
    address: String(b.address || '').trim(),
    city: String(b.city || '').trim(),
    division: String(b.division || '').trim(),
    contactPerson: String(b.contactPerson || '').trim(),
    phone: String(b.phone || '').trim(),
    email: String(b.email || '').trim(),
    maxCapacityUnits: Math.max(0, Number(b.maxCapacityUnits || 5000)),
    priority: Math.max(1, Number(b.priority || 2)),
    serviceableZones: Array.isArray(b.serviceableZones) && b.serviceableZones.length ? b.serviceableZones : ['ALL'],
    isDefault: Boolean(b.isDefault),
    isActive: b.isActive !== false,
    allowStorefrontFulfillment: b.allowStorefrontFulfillment !== false,
    notes: String(b.notes || '').trim(),
    createdBy: req.user?._id || null,
  });

  return res.status(201).json(new ApiResponse(201, { warehouse: wh }, 'Warehouse created'));
});

export const updateWarehouseHandler = asyncHandler(async (req, res) => {
  const wh = await Warehouse.findById(req.params.id);
  if (!wh) throw new ApiError(404, 'Warehouse not found');
  const b = req.body || {};

  if (b.isDefault === true) {
    await Warehouse.updateMany({ _id: { $ne: wh._id } }, { $set: { isDefault: false } });
    wh.isDefault = true;
  }

  ['name', 'address', 'city', 'division', 'contactPerson', 'phone', 'email', 'notes'].forEach((f) => {
    if (b[f] !== undefined) wh[f] = String(b[f] || '').trim();
  });
  if (b.code !== undefined) wh.code = String(b.code).trim().toUpperCase();
  if (b.type && ['MAIN', 'REGIONAL', 'STORE', 'THIRD_PARTY', 'VIRTUAL_DROPSHIP'].includes(b.type)) {
    wh.type = b.type;
  }
  if (b.maxCapacityUnits !== undefined) wh.maxCapacityUnits = Math.max(0, Number(b.maxCapacityUnits || 0));
  if (b.priority !== undefined) wh.priority = Math.max(1, Number(b.priority || 1));
  if (Array.isArray(b.serviceableZones)) wh.serviceableZones = b.serviceableZones;
  if (b.isActive !== undefined) {
    if (wh.isDefault && b.isActive === false) {
      throw new ApiError(400, 'Cannot deactivate the default warehouse. Assign another default first.');
    }
    wh.isActive = Boolean(b.isActive);
  }
  if (b.allowStorefrontFulfillment !== undefined) {
    wh.allowStorefrontFulfillment = Boolean(b.allowStorefrontFulfillment);
  }

  await wh.save();
  return res.status(200).json(new ApiResponse(200, { warehouse: wh }, 'Warehouse updated'));
});

export const listWarehouseStockHandler = asyncHandler(async (req, res) => {
  await ensureDefaultWarehouseAndBackfill();
  const { warehouseId = '', q = '', filter = 'all', page = 1, limit = 30 } = req.query;
  const showCost = canViewProductCost(req.user);

  const match = {};
  const assigned = getAssignedWarehouseFilter(req.user);
  if (warehouseId && mongoose.isValidObjectId(warehouseId)) {
    match.warehouseId = new mongoose.Types.ObjectId(warehouseId);
  } else if (assigned) {
    match.warehouseId = { $in: assigned };
  }

  if (q && String(q).trim()) {
    const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const matchedProdIds = await Product.find({ $or: [{ title: rx }, { sku: rx }] }).distinct('_id');
    match.$or = [{ sku: rx }, { variantLabel: rx }, { binLocation: rx }, { productId: { $in: matchedProdIds } }];
  }

  if (filter === 'out_of_stock') match.onHand = { $lte: 0 };
  if (filter === 'low_stock') match.onHand = { $gt: 0, $lte: 10 };
  if (filter === 'incoming') match.incoming = { $gt: 0 };
  if (filter === 'damaged') match.damaged = { $gt: 0 };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(200, Math.max(1, Number(limit) || 30));

  const [rows, total] = await Promise.all([
    WarehouseStock.find(match)
      .populate('warehouseId', 'name code city')
      .populate('productId', 'title sku costPrice totalStock lowStockThreshold images isActive')
      .sort({ onHand: 1, updatedAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    WarehouseStock.countDocuments(match),
  ]);

  const items = rows.map((r) => {
    const avail = Math.max(0, Number(r.onHand || 0) - Number(r.reserved || 0));
    const unitCost = showCost ? Number(r.productId?.costPrice || 0) : null;
    return {
      ...r,
      available: avail,
      productTitle: r.productId?.title || 'Deleted Product',
      productImage: r.productId?.images?.[0]?.url || '',
      lowStockThreshold: r.productId?.lowStockThreshold ?? 5,
      unitCost,
      stockValue: showCost ? Number((avail * unitCost).toFixed(2)) : null,
    };
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        items,
        pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
      },
      'Warehouse stock fetched'
    )
  );
});

export const adjustStockHandler = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const result = await adjustWarehouseStock({
    warehouseId: b.warehouseId,
    productId: b.productId,
    variantId: b.variantId || null,
    delta: Number(b.delta),
    bucket: ['onHand', 'damaged'].includes(b.bucket) ? b.bucket : 'onHand',
    type: ['MANUAL_ADJUST', 'DAMAGE_WRITEOFF', 'STOCKTAKE_RECONCILE'].includes(b.type)
      ? b.type
      : 'MANUAL_ADJUST',
    reason: String(b.reason || 'Manual adjustment').trim(),
    notes: String(b.notes || '').trim(),
    binLocation: b.binLocation,
    actor: req.user,
  });

  return res.status(200).json(new ApiResponse(200, result, 'Stock adjusted successfully'));
});

export const stocktakeHandler = asyncHandler(async (req, res) => {
  const result = await submitStocktake(req.body || {}, req.user);
  return res.status(200).json(new ApiResponse(200, result, 'Stocktake reconciled'));
});

export const listMovementsHandler = asyncHandler(async (req, res) => {
  const { warehouseId = '', type = '', q = '', page = 1, limit = 40 } = req.query;
  const filter = {};
  if (warehouseId && mongoose.isValidObjectId(warehouseId)) filter.warehouseId = warehouseId;
  if (type) filter.type = type;
  if (q && String(q).trim()) {
    const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ titleSnapshot: rx }, { sku: rx }, { referenceCode: rx }, { reason: rx }, { movementNumber: rx }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(200, Math.max(1, Number(limit) || 40));

  const [movements, total] = await Promise.all([
    StockMovement.find(filter)
      .populate('warehouseId', 'name code')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    StockMovement.countDocuments(filter),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        movements,
        pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
      },
      'Stock movements fetched'
    )
  );
});

export const getRestockSuggestionsHandler = asyncHandler(async (req, res) => {
  const showCost = canViewProductCost(req.user);
  const data = await getRestockSuggestions(req.query);
  if (!showCost) {
    data.suggestions = data.suggestions.map((s) => ({ ...s, unitCost: null, estimatedCost: null }));
    data.summary.estimatedReorderCost = null;
  }
  return res.status(200).json(new ApiResponse(200, data, 'Restock recommendations computed'));
});

export const createRestockDraftPoHandler = asyncHandler(async (req, res) => {
  const data = await createDraftPosFromRestock(req.body || {}, req.user);
  return res.status(201).json(new ApiResponse(201, data, `Drafted ${data.createdCount} Purchase Order(s)`));
});

export const listTransfersHandler = asyncHandler(async (req, res) => {
  const { status = '' } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const transfers = await StockTransfer.find(filter)
    .populate('fromWarehouseId', 'name code city')
    .populate('toWarehouseId', 'name code city')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return res.status(200).json(new ApiResponse(200, { transfers }, 'Stock transfers fetched'));
});

export const createTransferHandler = asyncHandler(async (req, res) => {
  const transfer = await createStockTransfer(req.body || {}, req.user);
  return res.status(201).json(new ApiResponse(201, { transfer }, 'Transfer draft created'));
});

export const dispatchTransferHandler = asyncHandler(async (req, res) => {
  const transfer = await dispatchStockTransfer(req.params.id, req.body || {}, req.user);
  return res.status(200).json(new ApiResponse(200, { transfer }, 'Transfer dispatched (In-Transit)'));
});

export const receiveTransferHandler = asyncHandler(async (req, res) => {
  const transfer = await receiveStockTransfer(req.params.id, req.body || {}, req.user);
  return res.status(200).json(new ApiResponse(200, { transfer }, 'Transfer received'));
});
