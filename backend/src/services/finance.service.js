import { FinanceAccount } from '../models/financeAccount.model.js';
import { FinanceExpense } from '../models/financeExpense.model.js';
import { FinanceTransaction } from '../models/financeTransaction.model.js';
import { Order } from '../models/order.model.js';
import { Product } from '../models/product.model.js';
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
  'Other Expense',
];

export const INCOME_CATEGORIES = [
  'Other Income',
  'Capital Injection',
  'Courier Settlement Deposit',
  'Refund Received',
  'Asset / Scrap Sale',
];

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
  ]);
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
    referenceType: 'EXPENSE_ENTRY',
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
  const { entryType, category, status, accountId, from, to, q, limit = 100 } = query;
  const filter = {};
  if (entryType && ['EXPENSE', 'INCOME'].includes(entryType)) filter.entryType = entryType;
  if (category) filter.category = category;
  if (status && ['PENDING', 'APPROVED', 'REJECTED'].includes(status)) filter.status = status;
  if (accountId) filter.accountId = accountId;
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

  const expenses = await FinanceExpense.find(filter)
    .populate('accountId', 'name type')
    .sort({ date: -1, createdAt: -1 })
    .limit(Math.min(Number(limit) || 100, 300))
    .lean();

  const summary = expenses.reduce(
    (acc, item) => {
      if (item.status === 'APPROVED') {
        if (item.entryType === 'INCOME') acc.approvedIncome += item.amount;
        else acc.approvedExpense += item.amount;
      } else if (item.status === 'PENDING') {
        acc.pendingCount += 1;
        acc.pendingAmount += item.amount;
      }
      return acc;
    },
    { approvedExpense: 0, approvedIncome: 0, pendingCount: 0, pendingAmount: 0 }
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

  const status = payload.status === 'PENDING' ? 'PENDING' : 'APPROVED';
  const expense = await FinanceExpense.create({
    entryType: payload.entryType === 'INCOME' ? 'INCOME' : 'EXPENSE',
    title: String(payload.title || '').trim(),
    category: String(payload.category || 'Other Expense').trim(),
    amount: Number(payload.amount),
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

export async function getProfitAndLoss({ from, to } = {}) {
  await ensureDefaultFinanceAccounts();
  const endDate = to ? new Date(to) : new Date();
  endDate.setHours(23, 59, 59, 999);
  const startDate = from
    ? new Date(from)
    : new Date(endDate.getFullYear(), endDate.getMonth(), 1);

  const [orders, expenses, accounts] = await Promise.all([
    Order.find({
      createdAt: { $gte: startDate, $lte: endDate },
    })
      .select('orderStatus paymentMethod paymentStatus subtotal discountAmount shippingFee totalAmount items tracking')
      .lean(),
    FinanceExpense.find({
      status: 'APPROVED',
      date: { $gte: startDate, $lte: endDate },
    }).lean(),
    FinanceAccount.find({ isActive: true }).sort({ isDefault: -1, createdAt: 1 }).lean(),
  ]);

  const productIds = [
    ...new Set(
      orders.flatMap((o) => (o.items || []).map((i) => String(i.product || '')).filter(Boolean))
    ),
  ];
  const products = productIds.length
    ? await Product.find({ _id: { $in: productIds } }).select('costPrice').lean()
    : [];
  const costMap = new Map(products.map((p) => [String(p._id), Number(p.costPrice || 0)]));

  let deliveredRevenue = 0;
  let activePipelineRevenue = 0;
  let deliveredOrdersCount = 0;
  let cancelledOrReturnedCount = 0;
  let cancelledOrReturnedValue = 0;
  let cogs = 0;
  let courierDeliveryFees = 0;
  let courierCodFees = 0;
  let gatewayFees = 0;
  let discountsGiven = 0;
  let shippingCollected = 0;
  let itemsWithCost = 0;
  let itemsMissingCost = 0;

  for (const o of orders) {
    if (['CANCELLED', 'RETURNED'].includes(o.orderStatus)) {
      cancelledOrReturnedCount += 1;
      cancelledOrReturnedValue += Number(o.totalAmount || 0);
      continue;
    }

    activePipelineRevenue += Number(o.totalAmount || 0);

    if (o.orderStatus === 'DELIVERED') {
      deliveredOrdersCount += 1;
      deliveredRevenue += Number(o.totalAmount || 0);
      discountsGiven += Number(o.discountAmount || 0);
      shippingCollected += Number(o.shippingFee || 0);

      for (const item of o.items || []) {
        const unitCost = costMap.get(String(item.product || '')) || 0;
        if (unitCost > 0) itemsWithCost += 1;
        else itemsMissingCost += 1;
        cogs += unitCost * Number(item.quantity || 1);
      }

      courierDeliveryFees += Number(o.tracking?.deliveryCharge || 0);
      courierCodFees += Number(o.tracking?.codFee || 0);
      if (o.paymentMethod === 'SSLCOMMERZ' && o.paymentStatus === 'PAID') {
        gatewayFees += Math.round(Number(o.totalAmount || 0) * 0.025);
      }
    }
  }

  let otherIncome = 0;
  let operatingExpenses = 0;
  const expenseByCategory = {};
  const incomeByCategory = {};

  for (const exp of expenses) {
    const amt = Number(exp.amount || 0);
    if (exp.entryType === 'INCOME') {
      otherIncome += amt;
      incomeByCategory[exp.category] = (incomeByCategory[exp.category] || 0) + amt;
    } else {
      operatingExpenses += amt;
      expenseByCategory[exp.category] = (expenseByCategory[exp.category] || 0) + amt;
    }
  }

  const totalOrderCharges = courierDeliveryFees + courierCodFees + gatewayFees;
  const grossProfit = deliveredRevenue - cogs;
  const netProfit = grossProfit + otherIncome - totalOrderCharges - operatingExpenses;
  const totalAccountBalance = accounts.reduce((s, a) => s + Number(a.currentBalance || 0), 0);

  return {
    period: {
      from: startDate.toISOString(),
      to: endDate.toISOString(),
    },
    revenue: {
      deliveredRevenue,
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
      courierDeliveryFees,
      courierCodFees,
      gatewayFees,
      totalOrderCharges,
      operatingExpenses,
      itemsWithCost,
      itemsMissingCost,
    },
    profit: {
      grossProfit,
      netProfit,
      grossMarginPct: deliveredRevenue > 0 ? Number(((grossProfit / deliveredRevenue) * 100).toFixed(1)) : 0,
      netMarginPct: deliveredRevenue + otherIncome > 0
        ? Number(((netProfit / (deliveredRevenue + otherIncome)) * 100).toFixed(1))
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
