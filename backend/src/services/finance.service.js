import { FinanceAccount } from '../models/financeAccount.model.js';
import { FinanceExpense } from '../models/financeExpense.model.js';
import { FinanceTransaction } from '../models/financeTransaction.model.js';
import { HrAdvance } from '../models/hrAdvance.model.js';
import { HrPayroll } from '../models/hrPayroll.model.js';
import { BillStatement } from '../models/operations.model.js';
import { Order } from '../models/order.model.js';
import { Product } from '../models/product.model.js';
import { RmaRequest } from '../models/rmaRequest.model.js';
import { StockMovement } from '../models/stockMovement.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { Supplier } from '../models/supplier.model.js';
import { User } from '../models/user.model.js';
import { getEffectivePolicies } from '../config/permissions.js';
import { ApiError } from '../utils/ApiError.js';

export const EXPENSE_CATEGORIES = [
  'Office Rent',
  'Utilities & Internet',
  'Marketing & Ads',
  'Packaging & Supplies',
  'Staff Salary & Bonus',
  'Transport & Conveyance',
  'Software & Hosting',
  'Food & Refreshment',
  'Maintenance & Repairs',
  'Courier & Return Loss',
  'Owner Drawing',
  'Stock Purchase & Inventory',
  'Supplier & Vendor Bills',
  'Staff Advance (Recoverable)',
  'Other Expense',
];

export const INCOME_CATEGORIES = [
  'Other Income',
  'Asset / Scrap Sale',
  'Refund Received',
  'Capital Injection',
  'Courier Settlement Deposit',
  'Staff Advance Repayment',
];

export const NON_PNL_NATURES = new Set([
  'INVENTORY_PURCHASE',
  'PAYABLE_SETTLEMENT',
  'SETTLEMENT_COLLECTION',
  'EQUITY_CAPITAL',
  'OWNER_DRAWING',
  'LOAN_OR_ADVANCE',
  'OTHER_NON_PNL',
]);

/**
 * Classifies any finance entry (including legacy rows without accountingNature)
 * so Purchases, Capital Injections, Settlements & Advances never double-count in P&L.
 */
export function inferAccountingNature(entryType, category, explicitNature = null) {
  if (explicitNature) return explicitNature;
  const cat = String(category || '').trim().toLowerCase();

  if (entryType === 'INCOME') {
    if (cat.includes('capital') || cat.includes('equity') || cat.includes('invest')) return 'EQUITY_CAPITAL';
    if (cat.includes('settlement') || cat.includes('courier deposit')) return 'SETTLEMENT_COLLECTION';
    if (cat.includes('advance repay')) return 'LOAN_OR_ADVANCE';
    return 'OPERATING_INCOME';
  }

  if (cat.includes('stock purchase') || cat.includes('inventory purchase')) return 'INVENTORY_PURCHASE';
  if (cat.includes('supplier') && cat.includes('bill')) return 'PAYABLE_SETTLEMENT';
  if (cat.includes('drawing') || cat.includes('owner withdraw')) return 'OWNER_DRAWING';
  if (cat.includes('advance') || cat.includes('loan')) return 'LOAN_OR_ADVANCE';
  if (cat.includes('customer refund') || cat.includes('rma refund')) return 'REFUND_PAYOUT';
  return 'OPERATING_EXPENSE';
}

export async function ensureDefaultFinanceAccounts() {
  const count = await FinanceAccount.countDocuments();
  if (count > 0) return;

  await FinanceAccount.insertMany([
    {
      name: 'Office Petty Cash',
      type: 'CASH',
      openingBalance: 0,
      currentBalance: 0,
      isDefault: true,
      notes: 'Default cash-in-hand account for daily office expenses',
    },
    {
      name: 'Primary Bank Account',
      type: 'BANK',
      openingBalance: 0,
      currentBalance: 0,
      isDefault: false,
      notes: 'Business bank account for settlements and vendor payments',
    },
    {
      name: 'bKash Merchant',
      type: 'MFS',
      openingBalance: 0,
      currentBalance: 0,
      isDefault: false,
      notes: 'Mobile financial service wallet',
    },
    {
      name: 'Gateway Settlement Wallet',
      type: 'WALLET',
      openingBalance: 0,
      currentBalance: 0,
      isDefault: false,
      notes: 'Holds online gateway (SSLCommerz/bKash) collections pending bank payout',
    },
  ]);
}

/**
 * Reusable cashbook helper for Courier Settlements, Gateway Receipts, RMA Refunds & Advance Repayments.
 * Directly updates FinanceAccount balance and appends an immutable FinanceTransaction entry
 * WITHOUT creating false P&L double-counting entries.
 */
export async function recordCashbookMovement({
  accountId,
  preferType = null,
  direction = 'IN',
  amount,
  date = new Date(),
  category = 'Settlement',
  description = '',
  referenceType = 'SETTLEMENT',
  referenceId = null,
  user = null,
}) {
  const amt = Number(amount || 0);
  if (!(amt > 0)) return null;

  await ensureDefaultFinanceAccounts();
  let account = null;
  if (accountId) {
    account = await FinanceAccount.findById(accountId);
  }
  if (!account && preferType) {
    account = await FinanceAccount.findOne({ type: preferType, isActive: true }).sort({ isDefault: -1 });
  }
  if (!account) {
    account = await FinanceAccount.findOne({ isActive: true }).sort({ isDefault: -1, createdAt: 1 });
  }
  if (!account) return null;

  const delta = direction === 'OUT' ? -amt : amt;
  account.currentBalance = Number(account.currentBalance || 0) + delta;
  await account.save();

  const tx = await FinanceTransaction.create({
    accountId: account._id,
    type: direction === 'OUT' ? 'EXPENSE' : 'INCOME',
    amount: amt,
    balanceAfter: account.currentBalance,
    date: date ? new Date(date) : new Date(),
    category,
    description: String(description || category).trim(),
    referenceType,
    referenceId: referenceId || null,
    createdBy: { userId: user?._id || null, name: user?.name || 'System' },
  });

  return { account: account.toObject(), transaction: tx.toObject() };
}

export async function listAccounts() {
  await ensureDefaultFinanceAccounts();
  return FinanceAccount.find().sort({ isDefault: -1, createdAt: 1 }).lean();
}

export async function createAccount(payload = {}, user = null) {
  await ensureDefaultFinanceAccounts();
  const opening = Number(payload.openingBalance || 0);
  if (Number.isNaN(opening)) throw new ApiError(400, 'Invalid opening balance');

  if (payload.isDefault) {
    await FinanceAccount.updateMany({}, { $set: { isDefault: false } });
  }

  const account = await FinanceAccount.create({
    name: String(payload.name || '').trim(),
    type: payload.type || 'CASH',
    bankName: String(payload.bankName || '').trim(),
    accountNumber: String(payload.accountNumber || '').trim(),
    openingBalance: opening,
    currentBalance: opening,
    isDefault: Boolean(payload.isDefault),
    isActive: payload.isActive !== false,
    notes: String(payload.notes || '').trim(),
  });

  if (opening !== 0) {
    await FinanceTransaction.create({
      accountId: account._id,
      type: 'OPENING',
      amount: Math.abs(opening),
      balanceAfter: opening,
      date: new Date(),
      category: 'Opening Balance',
      description: `Opening balance for ${account.name}`,
      referenceType: 'ACCOUNT',
      referenceId: account._id,
      createdBy: { userId: user?._id || null, name: user?.name || 'Admin' },
    });
  }

  return account.toObject();
}

export async function updateAccount(id, payload = {}) {
  const account = await FinanceAccount.findById(id);
  if (!account) throw new ApiError(404, 'Finance account not found');

  if (payload.isDefault) {
    await FinanceAccount.updateMany({ _id: { $ne: id } }, { $set: { isDefault: false } });
  }

  const allowed = ['name', 'type', 'bankName', 'accountNumber', 'isDefault', 'isActive', 'notes'];
  allowed.forEach((field) => {
    if (payload[field] !== undefined) {
      account[field] = payload[field];
    }
  });

  await account.save();
  return account.toObject();
}

export async function transferBetweenAccounts({ fromAccountId, toAccountId, amount, date, notes }, user = null) {
  const amt = Number(amount || 0);
  if (!fromAccountId || !toAccountId) {
    throw new ApiError(400, 'Both source and destination accounts are required');
  }
  if (String(fromAccountId) === String(toAccountId)) {
    throw new ApiError(400, 'Source and destination accounts must be different');
  }
  if (!(amt > 0)) {
    throw new ApiError(400, 'Transfer amount must be greater than 0');
  }

  const [fromAcc, toAcc] = await Promise.all([
    FinanceAccount.findById(fromAccountId),
    FinanceAccount.findById(toAccountId),
  ]);
  if (!fromAcc || !toAcc) {
    throw new ApiError(404, 'One or both accounts not found');
  }

  const txDate = date ? new Date(date) : new Date();
  fromAcc.currentBalance = Number(fromAcc.currentBalance || 0) - amt;
  toAcc.currentBalance = Number(toAcc.currentBalance || 0) + amt;

  await Promise.all([fromAcc.save(), toAcc.save()]);

  const cleanNotes = String(notes || '').trim();
  const [outTx, inTx] = await Promise.all([
    FinanceTransaction.create({
      accountId: fromAcc._id,
      type: 'TRANSFER_OUT',
      amount: amt,
      balanceAfter: fromAcc.currentBalance,
      date: txDate,
      category: 'Internal Transfer',
      description: cleanNotes || `Transferred to ${toAcc.name}`,
      referenceType: 'TRANSFER',
      referenceId: toAcc._id,
      createdBy: { userId: user?._id || null, name: user?.name || 'Admin' },
    }),
    FinanceTransaction.create({
      accountId: toAcc._id,
      type: 'TRANSFER_IN',
      amount: amt,
      balanceAfter: toAcc.currentBalance,
      date: txDate,
      category: 'Internal Transfer',
      description: cleanNotes || `Received from ${fromAcc.name}`,
      referenceType: 'TRANSFER',
      referenceId: fromAcc._id,
      createdBy: { userId: user?._id || null, name: user?.name || 'Admin' },
    }),
  ]);

  return {
    fromAccount: fromAcc.toObject(),
    toAccount: toAcc.toObject(),
    transactions: [outTx.toObject(), inTx.toObject()],
  };
}

async function postExpenseToLedger(expense, user = null) {
  const account = await FinanceAccount.findById(expense.accountId);
  if (!account) throw new ApiError(404, 'Selected finance account not found');

  const delta = expense.entryType === 'INCOME' ? expense.amount : -expense.amount;
  account.currentBalance = Number(account.currentBalance || 0) + delta;
  await account.save();

  await FinanceTransaction.create({
    accountId: account._id,
    type: expense.entryType === 'INCOME' ? 'INCOME' : 'EXPENSE',
    amount: expense.amount,
    balanceAfter: account.currentBalance,
    date: expense.date || new Date(),
    category: expense.category,
    description: expense.title,
    referenceType: expense.accountingNature || 'EXPENSE_ENTRY',
    referenceId: expense._id,
    createdBy: { userId: user?._id || null, name: user?.name || 'Admin' },
  });
}

async function reverseExpenseFromLedger(expense, user = null) {
  const account = await FinanceAccount.findById(expense.accountId);
  if (!account) return;

  const reverseDelta = expense.entryType === 'INCOME' ? -expense.amount : expense.amount;
  account.currentBalance = Number(account.currentBalance || 0) + reverseDelta;
  await account.save();

  await FinanceTransaction.create({
    accountId: account._id,
    type: 'ADJUSTMENT',
    amount: expense.amount,
    balanceAfter: account.currentBalance,
    date: new Date(),
    category: expense.category,
    description: `Reversed: ${expense.title}`,
    referenceType: 'EXPENSE_REVERSAL',
    referenceId: expense._id,
    createdBy: { userId: user?._id || null, name: user?.name || 'Admin' },
  });
}

export async function listExpenses(query = {}) {
  await ensureDefaultFinanceAccounts();
  const { entryType, category, status, accountId, accountingNature, from, to, q, limit = 100 } = query;
  const filter = {};
  if (entryType && ['EXPENSE', 'INCOME'].includes(entryType)) filter.entryType = entryType;
  if (category) filter.category = category;
  if (status && ['PENDING', 'APPROVED', 'REJECTED'].includes(status)) filter.status = status;
  if (accountId) filter.accountId = accountId;
  if (accountingNature) filter.accountingNature = accountingNature;
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }
  if (q && String(q).trim()) {
    const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: rx }, { vendorOrParty: rx }, { referenceNo: rx }, { notes: rx }];
  }

  const rawExpenses = await FinanceExpense.find(filter)
    .populate('accountId', 'name type')
    .sort({ date: -1, createdAt: -1 })
    .limit(Math.min(Number(limit) || 100, 300))
    .lean();

  const expenses = rawExpenses.map((e) => ({
    ...e,
    accountingNature: inferAccountingNature(e.entryType, e.category, e.accountingNature),
    affectsPnl: !NON_PNL_NATURES.has(inferAccountingNature(e.entryType, e.category, e.accountingNature)),
  }));

  const summary = expenses.reduce(
    (acc, item) => {
      if (item.status === 'APPROVED') {
        if (item.entryType === 'INCOME') {
          if (item.affectsPnl) acc.approvedIncome += item.amount;
          else acc.nonPnlCashIn += item.amount;
        } else {
          if (item.affectsPnl) acc.approvedExpense += item.amount;
          else acc.nonPnlCashOut += item.amount;
        }
      } else if (item.status === 'PENDING') {
        acc.pendingCount += 1;
        acc.pendingAmount += item.amount;
      }
      return acc;
    },
    { approvedExpense: 0, approvedIncome: 0, nonPnlCashIn: 0, nonPnlCashOut: 0, pendingCount: 0, pendingAmount: 0 }
  );

  return { expenses, summary };
}

export async function createExpense(payload = {}, user = null) {
  await ensureDefaultFinanceAccounts();
  let accountId = payload.accountId;
  if (!accountId) {
    const defAcc = await FinanceAccount.findOne({ isActive: true }).sort({ isDefault: -1 }).lean();
    accountId = defAcc?._id;
  }
  if (!accountId) throw new ApiError(400, 'Finance account is required');

  const amount = Number(payload.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new ApiError(400, 'Amount must be greater than zero');
  }

  // Enforce RBAC 2.0 maxExpenseApprovalAmount guardrail for non-admin staff
  let status = payload.status === 'PENDING' ? 'PENDING' : 'APPROVED';
  if (user && user.role !== 'ADMIN' && !payload.sourceModule) {
    const maxApprove = getEffectivePolicies(user).limits?.maxExpenseApprovalAmount;
    if (typeof maxApprove === 'number' && amount > maxApprove) {
      status = 'PENDING';
    }
  }

  const entryType = payload.entryType === 'INCOME' ? 'INCOME' : 'EXPENSE';
  const category = String(payload.category || (entryType === 'INCOME' ? 'Other Income' : 'Other Expense')).trim();
  const accountingNature = inferAccountingNature(entryType, category, payload.accountingNature);

  const expense = await FinanceExpense.create({
    entryType,
    accountingNature,
    sourceModule: String(payload.sourceModule || 'MANUAL').trim(),
    referenceId: String(payload.referenceId || '').trim(),
    title: String(payload.title || '').trim(),
    category,
    amount,
    date: payload.date ? new Date(payload.date) : new Date(),
    accountId,
    paymentMethod: payload.paymentMethod || 'CASH',
    vendorOrParty: String(payload.vendorOrParty || '').trim(),
    referenceNo: String(payload.referenceNo || '').trim(),
    receiptUrl: String(payload.receiptUrl || '').trim(),
    notes: String(payload.notes || '').trim(),
    status,
    isRecurring: Boolean(payload.isRecurring),
    recurringInterval: payload.recurringInterval || 'NONE',
    createdBy: { userId: user?._id || null, name: user?.name || 'Admin' },
    approvedBy: status === 'APPROVED' ? { userId: user?._id || null, name: user?.name || 'Admin' } : { userId: null, name: '' },
    approvedAt: status === 'APPROVED' ? new Date() : null,
  });

  if (status === 'APPROVED') {
    await postExpenseToLedger(expense, user);
  }

  return FinanceExpense.findById(expense._id).populate('accountId', 'name type').lean();
}

export async function updateExpenseStatus(id, nextStatus, user = null) {
  if (!['APPROVED', 'REJECTED'].includes(nextStatus)) {
    throw new ApiError(400, 'Invalid status');
  }
  const expense = await FinanceExpense.findById(id);
  if (!expense) throw new ApiError(404, 'Expense entry not found');

  const prevStatus = expense.status;
  if (prevStatus === nextStatus) {
    return FinanceExpense.findById(id).populate('accountId', 'name type').lean();
  }

  expense.status = nextStatus;
  if (nextStatus === 'APPROVED') {
    expense.approvedBy = { userId: user?._id || null, name: user?.name || 'Admin' };
    expense.approvedAt = new Date();
  }
  await expense.save();

  if (prevStatus !== 'APPROVED' && nextStatus === 'APPROVED') {
    await postExpenseToLedger(expense, user);
  } else if (prevStatus === 'APPROVED' && nextStatus === 'REJECTED') {
    await reverseExpenseFromLedger(expense, user);
  }

  return FinanceExpense.findById(id).populate('accountId', 'name type').lean();
}

export async function deleteExpense(id, user = null) {
  const expense = await FinanceExpense.findById(id);
  if (!expense) throw new ApiError(404, 'Expense entry not found');

  if (expense.status === 'APPROVED') {
    await reverseExpenseFromLedger(expense, user);
  }
  await FinanceExpense.deleteOne({ _id: id });
  return { deletedId: id };
}

export async function listTransactions(query = {}) {
  await ensureDefaultFinanceAccounts();
  const { accountId, type, from, to, limit = 120 } = query;
  const filter = {};
  if (accountId) filter.accountId = accountId;
  if (type) filter.type = type;
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }

  return FinanceTransaction.find(filter)
    .populate('accountId', 'name type')
    .sort({ date: -1, createdAt: -1 })
    .limit(Math.min(Number(limit) || 120, 300))
    .lean();
}

/**
 * True Accrual P&L Engine (Finance 2.0):
 * - Excludes Non-P&L cashflows (Inventory Purchases, Capital Injections, Courier Deposits, Staff Advances)
 * - Uses historical Order item `unitCostSnapshot` first (fallback: variant cost -> product WAC cost)
 * - Includes Courier Return Loss on returned/cancelled dispatched orders
 * - Includes RMA Refunds and Damaged Inventory Write-offs
 * - Supports `dateBasis` = 'delivered' (default/accrual) or 'created'
 * - Supports configurable gateway fee rates + per-order packaging cost
 */
export async function getProfitAndLoss({ from, to, dateBasis = 'created', packagingCostPerOrder = 0 } = {}) {
  await ensureDefaultFinanceAccounts();
  const endDate = to ? new Date(to) : new Date();
  endDate.setHours(23, 59, 59, 999);
  const startDate = from
    ? new Date(from)
    : new Date(endDate.getFullYear(), endDate.getMonth(), 1);

  const orderDateMatch =
    dateBasis === 'delivered'
      ? {
          $or: [
            { deliveredAt: { $gte: startDate, $lte: endDate } },
            { deliveredAt: null, createdAt: { $gte: startDate, $lte: endDate } },
          ],
        }
      : { createdAt: { $gte: startDate, $lte: endDate } };

  const [orders, expenses, accounts, rmaRefunds, damageMovements, storeCfg] = await Promise.all([
    Order.find(orderDateMatch)
      .select('orderStatus paymentMethod paymentStatus subtotal discountAmount shippingFee packagingCost totalAmount items tracking deliveredAt returnedAt')
      .lean(),
    FinanceExpense.find({
      status: 'APPROVED',
      date: { $gte: startDate, $lte: endDate },
    }).lean(),
    FinanceAccount.find({ isActive: true }).sort({ isDefault: -1, createdAt: 1 }).lean(),
    RmaRequest.find({
      status: 'COMPLETED',
      resolution: 'REFUND',
      updatedAt: { $gte: startDate, $lte: endDate },
    })
      .select('refundAmount')
      .lean(),
    StockMovement.find({
      type: 'DAMAGE_WRITEOFF',
      createdAt: { $gte: startDate, $lte: endDate },
    })
      .select('quantityDelta unitCost')
      .lean(),
    StoreConfig.findOne({ key: 'default' }).select('financeSettings').lean(),
  ]);

  const productIds = [
    ...new Set(
      orders.flatMap((o) => (o.items || []).map((i) => String(i.product || '')).filter(Boolean))
    ),
  ];
  const products = productIds.length
    ? await Product.find({ _id: { $in: productIds } }).select('costPrice variants._id variants.costPrice').lean()
    : [];

  const productCostMap = new Map();
  const variantCostMap = new Map();
  for (const p of products) {
    productCostMap.set(String(p._id), Number(p.costPrice || 0));
    if (Array.isArray(p.variants)) {
      for (const v of p.variants) {
        if (v.costPrice > 0) variantCostMap.set(`${String(p._id)}::${String(v._id)}`, Number(v.costPrice));
      }
    }
  }

  const pkgCostSetting = Number(packagingCostPerOrder || storeCfg?.financeSettings?.packagingCostPerOrder || 0);
  const sslFeeRate = Number(storeCfg?.financeSettings?.sslFeeRate ?? 0.025);
  const bkashFeeRate = Number(storeCfg?.financeSettings?.bkashFeeRate ?? 0.015);

  let deliveredRevenue = 0;
  let activePipelineRevenue = 0;
  let deliveredOrdersCount = 0;
  let cancelledOrReturnedCount = 0;
  let cancelledOrReturnedValue = 0;
  let cogs = 0;
  let courierDeliveryFees = 0;
  let courierCodFees = 0;
  let courierReturnLoss = 0;
  let gatewayFees = 0;
  let packagingCostTotal = 0;
  let discountsGiven = 0;
  let shippingCollected = 0;
  let itemsWithCost = 0;
  let itemsMissingCost = 0;
  let itemsSnapshotted = 0;

  for (const o of orders) {
    if (['CANCELLED', 'RETURNED'].includes(o.orderStatus)) {
      cancelledOrReturnedCount += 1;
      cancelledOrReturnedValue += Number(o.totalAmount || 0);
      // Real Bangladesh eCommerce loss: courier still charges delivery fee if parcel was booked/dispatched
      if (o.tracking?.trackingNumber && Number(o.tracking?.deliveryCharge || 0) > 0) {
        courierReturnLoss += Number(o.tracking.deliveryCharge || 0);
      }
      continue;
    }

    activePipelineRevenue += Number(o.totalAmount || 0);

    if (o.orderStatus === 'DELIVERED') {
      deliveredOrdersCount += 1;
      deliveredRevenue += Number(o.totalAmount || 0);
      discountsGiven += Number(o.discountAmount || 0);
      shippingCollected += Number(o.shippingFee || 0);
      packagingCostTotal += Number(o.packagingCost || pkgCostSetting || 0);

      for (const item of o.items || []) {
        let unitCost = 0;
        if (item.unitCostSnapshot !== null && item.unitCostSnapshot !== undefined && item.unitCostSnapshot > 0) {
          unitCost = Number(item.unitCostSnapshot);
          itemsSnapshotted += 1;
        } else {
          const vk = item.variantId ? `${String(item.product || '')}::${String(item.variantId)}` : '';
          unitCost = (vk && variantCostMap.get(vk)) || productCostMap.get(String(item.product || '')) || 0;
        }
        if (unitCost > 0) itemsWithCost += 1;
        else itemsMissingCost += 1;
        cogs += unitCost * Number(item.quantity || 1);
      }

      courierDeliveryFees += Number(o.tracking?.deliveryCharge || 0);
      courierCodFees += Number(o.tracking?.codFee || 0);

      if (o.paymentStatus === 'PAID') {
        if (o.paymentMethod === 'SSLCOMMERZ') {
          gatewayFees += Math.round(Number(o.totalAmount || 0) * sslFeeRate);
        } else if (o.paymentMethod === 'BKASH' || o.paymentMethod === 'NAGAD') {
          gatewayFees += Math.round(Number(o.totalAmount || 0) * bkashFeeRate);
        }
      }
    }
  }

  const rmaRefundTotal = rmaRefunds.reduce((s, r) => s + Number(r.refundAmount || 0), 0);
  const damageWriteOffLoss = damageMovements.reduce(
    (s, m) => s + Math.abs(Number(m.quantityDelta || 0)) * Number(m.unitCost || 0),
    0
  );

  let otherIncome = 0;
  let operatingExpenses = 0;
  let excludedNonPnlExpense = 0;
  let excludedNonPnlIncome = 0;
  const expenseByCategory = {};
  const incomeByCategory = {};

  for (const exp of expenses) {
    const amt = Number(exp.amount || 0);
    const nature = inferAccountingNature(exp.entryType, exp.category, exp.accountingNature);

    if (NON_PNL_NATURES.has(nature)) {
      if (exp.entryType === 'INCOME') excludedNonPnlIncome += amt;
      else excludedNonPnlExpense += amt;
      continue;
    }

    if (exp.entryType === 'INCOME') {
      otherIncome += amt;
      incomeByCategory[exp.category] = (incomeByCategory[exp.category] || 0) + amt;
    } else {
      operatingExpenses += amt;
      expenseByCategory[exp.category] = (expenseByCategory[exp.category] || 0) + amt;
    }
  }

  const netRevenue = Math.max(0, deliveredRevenue - rmaRefundTotal);
  const totalOrderCharges =
    courierDeliveryFees + courierCodFees + courierReturnLoss + gatewayFees + packagingCostTotal;
  const grossProfit = netRevenue - cogs - damageWriteOffLoss;
  const netProfit = grossProfit + otherIncome - totalOrderCharges - operatingExpenses;
  const totalAccountBalance = accounts.reduce((s, a) => s + Number(a.currentBalance || 0), 0);

  return {
    period: {
      from: startDate.toISOString(),
      to: endDate.toISOString(),
      dateBasis,
    },
    revenue: {
      deliveredRevenue,
      rmaRefundTotal,
      netRevenue,
      activePipelineRevenue,
      deliveredOrdersCount,
      otherIncome,
      shippingCollected,
      discountsGiven,
      cancelledOrReturnedCount,
      cancelledOrReturnedValue,
    },
    costs: {
      cogs,
      damageWriteOffLoss: Number(damageWriteOffLoss.toFixed(2)),
      courierDeliveryFees,
      courierCodFees,
      courierReturnLoss,
      gatewayFees,
      packagingCostTotal,
      totalOrderCharges,
      operatingExpenses,
      excludedNonPnlExpense,
      excludedNonPnlIncome,
      itemsWithCost,
      itemsMissingCost,
      itemsSnapshotted,
    },
    profit: {
      grossProfit,
      netProfit,
      grossMarginPct: netRevenue > 0 ? Number(((grossProfit / netRevenue) * 100).toFixed(1)) : 0,
      netMarginPct: netRevenue + otherIncome > 0
        ? Number(((netProfit / (netRevenue + otherIncome)) * 100).toFixed(1))
        : 0,
    },
    expenseBreakdown: Object.entries(expenseByCategory)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount),
    incomeBreakdown: Object.entries(incomeByCategory)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount),
    accountsSummary: {
      totalBalance: totalAccountBalance,
      accounts,
    },
  };
}

/**
 * Live Business Financial Position (Mini Balance Sheet / Working Capital Snapshot).
 */
export async function getFinancialPosition() {
  await ensureDefaultFinanceAccounts();

  const [
    accounts,
    products,
    pendingCodAgg,
    suppliers,
    bills,
    openAdvances,
    unpaidPayroll,
    storeCreditAgg,
  ] = await Promise.all([
    FinanceAccount.find({ isActive: true }).sort({ isDefault: -1 }).lean(),
    Product.find({ isActive: true }).select('totalStock costPrice').lean(),
    Order.aggregate([
      {
        $match: {
          'tracking.settlementStatus': 'PENDING',
          orderStatus: { $nin: ['CANCELLED', 'RETURNED'] },
        },
      },
      {
        $group: {
          _id: null,
          totalPendingCod: { $sum: { $ifNull: ['$tracking.netPayable', 0] } },
          count: { $sum: 1 },
        },
      },
    ]),
    Supplier.find({}).select('currentDue').lean(),
    BillStatement.find({ status: { $in: ['UNPAID', 'PARTIAL', 'OVERDUE'] } })
      .select('totalAmount paidAmount partyType supplierId')
      .lean(),
    HrAdvance.find({ status: { $in: ['OPEN', 'PARTIAL'] } }).select('remainingAmount').lean(),
    HrPayroll.find({ status: { $in: ['DRAFT', 'APPROVED'] } }).select('netPayable').lean(),
    User.aggregate([
      { $match: { storeCredit: { $gt: 0 } } },
      { $group: { _id: null, total: { $sum: '$storeCredit' } } },
    ]),
  ]);

  const cashAndBank = accounts.reduce((s, a) => s + Number(a.currentBalance || 0), 0);
  const inventoryValue = products.reduce(
    (s, p) => s + Math.max(0, Number(p.totalStock || 0)) * Math.max(0, Number(p.costPrice || 0)),
    0
  );
  const courierReceivable = Number(pendingCodAgg[0]?.totalPendingCod || 0);
  const courierReceivableCount = Number(pendingCodAgg[0]?.count || 0);
  const staffAdvancesReceivable = openAdvances.reduce((s, a) => s + Number(a.remainingAmount || 0), 0);

  const supplierPayables = suppliers.reduce((s, x) => s + Math.max(0, Number(x.currentDue || 0)), 0);
  // Only add non-supplier bills to avoid double-counting against supplier.currentDue
  const otherBillsPayable = bills
    .filter((b) => !b.supplierId)
    .reduce((s, b) => s + Math.max(0, Number(b.totalAmount || 0) - Number(b.paidAmount || 0)), 0);
  const unpaidPayrollTotal = unpaidPayroll.reduce((s, p) => s + Math.max(0, Number(p.netPayable || 0)), 0);
  const customerStoreCredit = Number(storeCreditAgg[0]?.total || 0);

  const totalAssets = cashAndBank + inventoryValue + courierReceivable + staffAdvancesReceivable;
  const totalLiabilities = supplierPayables + otherBillsPayable + unpaidPayrollTotal + customerStoreCredit;
  const netWorkingCapital = totalAssets - totalLiabilities;

  return {
    assets: {
      cashAndBank: Number(cashAndBank.toFixed(2)),
      inventoryValue: Number(inventoryValue.toFixed(2)),
      courierReceivable: Number(courierReceivable.toFixed(2)),
      courierReceivableCount,
      staffAdvancesReceivable: Number(staffAdvancesReceivable.toFixed(2)),
      totalAssets: Number(totalAssets.toFixed(2)),
    },
    liabilities: {
      supplierPayables: Number(supplierPayables.toFixed(2)),
      otherBillsPayable: Number(otherBillsPayable.toFixed(2)),
      unpaidPayrollTotal: Number(unpaidPayrollTotal.toFixed(2)),
      customerStoreCredit: Number(customerStoreCredit.toFixed(2)),
      totalLiabilities: Number(totalLiabilities.toFixed(2)),
    },
    netWorkingCapital: Number(netWorkingCapital.toFixed(2)),
    accounts,
  };
}
