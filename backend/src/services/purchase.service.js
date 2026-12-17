import { Product } from '../models/product.model.js';
import { PurchaseOrder } from '../models/purchaseOrder.model.js';
import { Supplier } from '../models/supplier.model.js';
import { createExpense } from './finance.service.js';
import { ApiError } from '../utils/ApiError.js';

function generatePurchaseNumber() {
  const yr = new Date().getFullYear();
  const rnd = Math.floor(10000 + Math.random() * 90000);
  return `PO-${yr}-${rnd}`;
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

export async function listPurchases({ supplierId, paymentStatus, q } = {}) {
  const filter = {};
  if (supplierId) filter.supplierId = supplierId;
  if (paymentStatus && ['UNPAID', 'PARTIAL', 'PAID'].includes(paymentStatus)) {
    filter.paymentStatus = paymentStatus;
  }
  if (q && String(q).trim()) {
    const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ purchaseNumber: rx }, { notes: rx }];
  }

  return PurchaseOrder.find(filter)
    .populate('supplierId', 'name companyName phone')
    .sort({ date: -1, createdAt: -1 })
    .limit(150)
    .lean();
}

export async function createPurchase(payload = {}, actor = null) {
  const supplier = await Supplier.findById(payload.supplierId);
  if (!supplier) throw new ApiError(404, 'Supplier not found');

  const rawItems = Array.isArray(payload.items) ? payload.items : [];
  if (rawItems.length === 0) throw new ApiError(400, 'At least one item is required');

  const items = rawItems.map((it) => {
    const qty = Math.max(1, Number(it.quantity || 1));
    const unitCost = Math.max(0, Number(it.unitCost || 0));
    return {
      productId: it.productId || null,
      titleSnapshot: String(it.titleSnapshot || 'Item').trim(),
      sku: String(it.sku || '').trim(),
      quantity: qty,
      unitCost,
      lineTotal: qty * unitCost,
    };
  });

  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const shippingOrOtherCost = Math.max(0, Number(payload.shippingOrOtherCost || 0));
  const discount = Math.max(0, Number(payload.discount || 0));
  const totalAmount = Math.max(0, subtotal + shippingOrOtherCost - discount);
  const paidAmount = Math.min(totalAmount, Math.max(0, Number(payload.paidAmount || 0)));
  const dueAmount = Math.max(0, totalAmount - paidAmount);
  const paymentStatus = dueAmount === 0 ? 'PAID' : paidAmount > 0 ? 'PARTIAL' : 'UNPAID';

  const purchaseNumber = generatePurchaseNumber();
  const payments = [];

  if (paidAmount > 0) {
    const exp = await createExpense(
      {
        entryType: 'EXPENSE',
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

  const purchase = await PurchaseOrder.create({
    purchaseNumber,
    supplierId: supplier._id,
    date: payload.date ? new Date(payload.date) : new Date(),
    items,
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

  // Update Product totalStock & costPrice automatically
  for (const it of items) {
    if (it.productId) {
      const prodDoc = await Product.findById(it.productId);
      if (prodDoc) {
        prodDoc.totalStock = Number(prodDoc.totalStock || 0) + it.quantity;
        if (Array.isArray(prodDoc.variants) && prodDoc.variants.length > 0) {
          prodDoc.variants[0].stock = Number(prodDoc.variants[0].stock || 0) + it.quantity;
        }
        if (it.unitCost > 0) {
          prodDoc.costPrice = it.unitCost;
        }
        await prodDoc.save();
      }
    }
  }

  supplier.totalPurchased = Number(supplier.totalPurchased || 0) + totalAmount;
  supplier.totalPaid = Number(supplier.totalPaid || 0) + paidAmount;
  supplier.currentDue = Number(supplier.currentDue || 0) + dueAmount;
  await supplier.save();

  return PurchaseOrder.findById(purchase._id)
    .populate('supplierId', 'name companyName phone')
    .lean();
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
    .lean();
}
