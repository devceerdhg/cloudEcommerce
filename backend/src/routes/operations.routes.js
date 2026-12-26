import { Router } from 'express';
import { BillStatement, TeamTask } from '../models/operations.model.js';
import { Supplier } from '../models/supplier.model.js';
import { PurchaseOrder } from '../models/purchaseOrder.model.js';
import { User } from '../models/user.model.js';
import { hasPermission } from '../config/permissions.js';
import { createExpense } from '../services/finance.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import {
  protect,
  requireAnyPermission,
  requireStaff,
} from '../middlewares/auth.middleware.js';
import { requireModule } from '../middlewares/moduleGate.middleware.js';

const router = Router();
router.use(protect, requireStaff);

function computeBillStatus(totalAmount, paidAmount, dueDate) {
  const total = Number(totalAmount || 0);
  const paid = Number(paidAmount || 0);
  if (paid >= total && total > 0) return 'PAID';
  if (dueDate && new Date(dueDate) < new Date() && paid < total) return 'OVERDUE';
  if (paid > 0) return 'PARTIAL';
  return 'UNPAID';
}

// ─── Bill Statements & Due Payments ─────────────────────────────────────────

router.get(
  '/suppliers',
  requireModule('finance_pro'),
  requireAnyPermission('finance.view', 'settings.manage', 'orders.view'),
  asyncHandler(async (_req, res) => {
    const suppliers = await Supplier.find({ isActive: { $ne: false } })
      .select('name companyName phone email totalPurchased totalPaid currentDue')
      .sort({ name: 1 })
      .lean();
    return res.status(200).json(new ApiResponse(200, { suppliers }, 'Suppliers loaded'));
  })
);

router.get(
  '/bills',
  requireModule('finance_pro'),
  requireAnyPermission('finance.view', 'settings.manage', 'orders.view'),
  asyncHandler(async (req, res) => {
    const { status = '', partyType = '', q = '' } = req.query;
    const filter = {};
    if (status && ['UNPAID', 'PARTIAL', 'PAID', 'OVERDUE'].includes(status)) {
      filter.status = status;
    }
    if (partyType) filter.partyType = partyType;
    if (q.trim()) {
      const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ partyName: rx }, { title: rx }, { billNumber: rx }];
    }

    const [bills, purchaseDues] = await Promise.all([
      BillStatement.find(filter)
        .populate('supplierId', 'name companyName phone currentDue')
        .sort({ createdAt: -1 })
        .lean(),
      PurchaseOrder.find({ dueAmount: { $gt: 0 } })
        .populate('supplierId', 'name companyName phone')
        .select('purchaseNumber supplierId totalAmount paidAmount dueAmount paymentStatus date')
        .sort({ date: -1 })
        .limit(50)
        .lean(),
    ]);

    const totalBilled = bills.reduce((s, b) => s + Number(b.totalAmount || 0), 0);
    const totalPaid = bills.reduce((s, b) => s + Number(b.paidAmount || 0), 0);
    const totalDue = Math.max(0, totalBilled - totalPaid);
    const poDueTotal = purchaseDues.reduce((s, p) => s + Number(p.dueAmount || 0), 0);
    const overdueCount = bills.filter((b) => b.status === 'OVERDUE').length;

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          bills,
          purchaseDues,
          summary: { totalBilled, totalPaid, totalDue, poDueTotal, overdueCount },
        },
        'Bill statements loaded'
      )
    );
  })
);

router.post(
  '/bills',
  requireModule('finance_pro'),
  requireAnyPermission('finance.manage', 'finance.view', 'settings.manage'),
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    let supplierDoc = null;
    let supplierId = null;

    if (body.supplierId && /^[0-9a-fA-F]{24}$/.test(String(body.supplierId))) {
      supplierDoc = await Supplier.findById(body.supplierId);
      if (supplierDoc) supplierId = supplierDoc._id;
    }

    const partyName = String(body.partyName || supplierDoc?.name || '').trim();
    const partyPhone = String(body.partyPhone || supplierDoc?.phone || '').trim();

    if (!partyName || !body.title?.trim()) {
      throw new ApiError(400, 'Party name and bill title are required');
    }
    const totalAmount = Math.max(0, Number(body.totalAmount || 0));
    const paidAmount = Math.max(0, Math.min(totalAmount, Number(body.paidAmount || 0)));
    const dueAmount = Math.max(0, totalAmount - paidAmount);
    const billNumber =
      String(body.billNumber || '').trim() ||
      `BILL-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const dueDate = body.dueDate ? new Date(body.dueDate) : null;
    const status = computeBillStatus(totalAmount, paidAmount, dueDate);
    const syncSupplierBalance = body.syncSupplierBalance !== false;

    const payments =
      paidAmount > 0
        ? [{ amount: paidAmount, method: body.method || 'CASH', note: 'Initial payment', paidAt: new Date() }]
        : [];

    const bill = await BillStatement.create({
      billNumber,
      supplierId,
      partyName,
      partyPhone,
      partyType: ['SUPPLIER', 'VENDOR', 'COURIER', 'UTILITY', 'OTHER'].includes(body.partyType)
        ? body.partyType
        : 'SUPPLIER',
      title: body.title.trim(),
      totalAmount,
      paidAmount,
      dueDate,
      status,
      notes: String(body.notes || '').trim(),
      syncSupplierBalance,
      payments,
    });

    // Sync totals with linked Supplier
    if (supplierDoc && syncSupplierBalance) {
      supplierDoc.totalPurchased = Number(supplierDoc.totalPurchased || 0) + totalAmount;
      supplierDoc.totalPaid = Number(supplierDoc.totalPaid || 0) + paidAmount;
      supplierDoc.currentDue = Math.max(0, Number(supplierDoc.currentDue || 0) + dueAmount);
      await supplierDoc.save();
    }

    // Optional Finance Cashbook entry for initial payment
    if (paidAmount > 0 && body.recordInFinance) {
      try {
        await createExpense(
          {
            entryType: 'EXPENSE',
            accountingNature: bill.partyType === 'SUPPLIER' ? 'PAYABLE_SETTLEMENT' : 'OPERATING_EXPENSE',
            sourceModule: 'BILL_STATEMENT',
            referenceId: String(bill._id),
            title: `Bill Payment: ${bill.title} (${bill.billNumber})`,
            category: bill.partyType === 'SUPPLIER' ? 'Supplier & Vendor Bills' : 'Utilities & Internet',
            amount: paidAmount,
            paymentMethod: ['CASH', 'BANK', 'MFS', 'OTHER'].includes(body.method) ? body.method : 'CASH',
            vendorOrParty: partyName,
            notes: `Initial payment for ${bill.billNumber}`,
            status: 'APPROVED',
          },
          req.user
        );
      } catch {
        // ignore if no finance account configured
      }
    }

    const populated = await BillStatement.findById(bill._id)
      .populate('supplierId', 'name companyName phone currentDue')
      .lean();
    return res.status(201).json(new ApiResponse(201, { bill: populated }, 'Bill statement created'));
  })
);

router.post(
  '/bills/:id/pay',
  requireModule('finance_pro'),
  requireAnyPermission('finance.manage', 'finance.view', 'settings.manage'),
  asyncHandler(async (req, res) => {
    const bill = await BillStatement.findById(req.params.id);
    if (!bill) throw new ApiError(404, 'Bill statement not found');

    const amount = Number(req.body?.amount || 0);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new ApiError(400, 'Payment amount must be greater than zero');
    }

    const maxPayable = Math.max(0, Number(bill.totalAmount || 0) - Number(bill.paidAmount || 0));
    const applied = Math.min(maxPayable > 0 ? maxPayable : amount, amount);
    const method = String(req.body?.method || 'CASH').trim();

    bill.payments.push({
      amount: applied,
      method,
      reference: String(req.body?.reference || '').trim(),
      note: String(req.body?.note || '').trim(),
      paidAt: new Date(),
    });
    bill.paidAmount = Math.min(bill.totalAmount, Number(bill.paidAmount || 0) + applied);
    bill.status = computeBillStatus(bill.totalAmount, bill.paidAmount, bill.dueDate);
    await bill.save();

    // Update linked Supplier balances automatically
    if (bill.supplierId && bill.syncSupplierBalance !== false) {
      const sup = await Supplier.findById(bill.supplierId);
      if (sup) {
        sup.totalPaid = Number(sup.totalPaid || 0) + applied;
        sup.currentDue = Math.max(0, Number(sup.currentDue || 0) - applied);
        await sup.save();
      }
    }

    // Optional Finance Cashbook entry
    if (req.body?.recordInFinance !== false && applied > 0) {
      try {
        await createExpense(
          {
            entryType: 'EXPENSE',
            accountingNature: bill.partyType === 'SUPPLIER' ? 'PAYABLE_SETTLEMENT' : 'OPERATING_EXPENSE',
            sourceModule: 'BILL_STATEMENT',
            referenceId: String(bill._id),
            title: `Bill Payment: ${bill.title} (${bill.billNumber})`,
            category: bill.partyType === 'SUPPLIER' ? 'Supplier & Vendor Bills' : 'Utilities & Internet',
            amount: applied,
            paymentMethod: ['CASH', 'BANK', 'MFS', 'OTHER'].includes(method) ? method : 'CASH',
            vendorOrParty: bill.partyName,
            notes: req.body?.reference ? `Ref: ${req.body.reference}` : req.body?.note || '',
            status: 'APPROVED',
          },
          req.user
        );
      } catch {
        // ignore if no finance account configured
      }
    }

    const populated = await BillStatement.findById(bill._id)
      .populate('supplierId', 'name companyName phone currentDue')
      .lean();
    return res.status(200).json(new ApiResponse(200, { bill: populated }, 'Payment recorded'));
  })
);

router.delete(
  '/bills/:id',
  requireModule('finance_pro'),
  requireAnyPermission('finance.manage', 'settings.manage'),
  asyncHandler(async (req, res) => {
    const deleted = await BillStatement.findByIdAndDelete(req.params.id);
    if (!deleted) throw new ApiError(404, 'Bill statement not found');
    return res.status(200).json(new ApiResponse(200, { deleted: true }, 'Bill deleted'));
  })
);

// ─── Team Tasks ─────────────────────────────────────────────────────────────

const canManageAllTasks = (user) =>
  user?.role === 'ADMIN' ||
  hasPermission(user, 'tasks.manage_all') ||
  hasPermission(user, 'users.manage');

router.get(
  '/tasks',
  requireAnyPermission('tasks.own', 'tasks.manage_all', 'users.manage'),
  asyncHandler(async (req, res) => {
    const { status = '', priority = '', assignedTo = '' } = req.query;
    const filter = {};
    if (status && ['TODO', 'IN_PROGRESS', 'DONE'].includes(status)) filter.status = status;
    if (priority && ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(priority)) filter.priority = priority;
    if (canManageAllTasks(req.user)) {
      if (assignedTo && /^[0-9a-fA-F]{24}$/.test(assignedTo)) filter.assignedTo = assignedTo;
    } else {
      filter.$or = [{ assignedTo: req.user._id }, { createdBy: req.user._id }];
    }

    const tasks = await TeamTask.find(filter).sort({ createdAt: -1 }).lean();
    const summary = {
      total: tasks.length,
      todo: tasks.filter((t) => t.status === 'TODO').length,
      inProgress: tasks.filter((t) => t.status === 'IN_PROGRESS').length,
      done: tasks.filter((t) => t.status === 'DONE').length,
      urgent: tasks.filter((t) => t.priority === 'URGENT' && t.status !== 'DONE').length,
    };
    return res.status(200).json(new ApiResponse(200, { tasks, summary }, 'Tasks loaded'));
  })
);

router.post(
  '/tasks',
  requireAnyPermission('tasks.own', 'tasks.manage_all', 'users.manage'),
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    if (!body.title?.trim()) throw new ApiError(400, 'Task title is required');
    let assignedName = '';
    let assignedTo = null;
    if (canManageAllTasks(req.user)) {
      if (body.assignedTo && /^[0-9a-fA-F]{24}$/.test(String(body.assignedTo))) {
        const u = await User.findById(body.assignedTo).select('name email').lean();
        if (u) {
          assignedTo = u._id;
          assignedName = u.name || u.email || '';
        }
      }
    } else {
      assignedTo = req.user._id;
      assignedName = req.user.name || req.user.email || '';
    }
    const task = await TeamTask.create({
      title: body.title.trim(),
      description: String(body.description || '').trim(),
      priority: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(body.priority) ? body.priority : 'MEDIUM',
      status: ['TODO', 'IN_PROGRESS', 'DONE'].includes(body.status) ? body.status : 'TODO',
      assignedTo,
      assignedName,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      createdBy: req.user?._id || null,
    });
    return res.status(201).json(new ApiResponse(201, { task }, 'Task created'));
  })
);

router.patch(
  '/tasks/:id',
  requireAnyPermission('tasks.own', 'tasks.manage_all', 'users.manage'),
  asyncHandler(async (req, res) => {
    const task = await TeamTask.findById(req.params.id);
    if (!task) throw new ApiError(404, 'Task not found');
    const isManager = canManageAllTasks(req.user);
    if (!isManager) {
      const uid = String(req.user._id);
      if (String(task.assignedTo || '') !== uid && String(task.createdBy || '') !== uid) {
        throw new ApiError(403, 'You can only update your own tasks');
      }
    }
    const body = req.body || {};
    if (body.title !== undefined) task.title = String(body.title).trim();
    if (body.description !== undefined) task.description = String(body.description).trim();
    if (body.priority && ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(body.priority)) {
      task.priority = body.priority;
    }
    if (body.status && ['TODO', 'IN_PROGRESS', 'DONE'].includes(body.status)) {
      task.status = body.status;
      task.completedAt = body.status === 'DONE' ? new Date() : null;
    }
    if (body.dueDate !== undefined) task.dueDate = body.dueDate ? new Date(body.dueDate) : null;
    if (body.assignedTo !== undefined && isManager) {
      if (body.assignedTo && /^[0-9a-fA-F]{24}$/.test(String(body.assignedTo))) {
        const u = await User.findById(body.assignedTo).select('name email').lean();
        task.assignedTo = u ? u._id : null;
        task.assignedName = u ? u.name || u.email || '' : '';
      } else {
        task.assignedTo = null;
        task.assignedName = '';
      }
    }
    await task.save();
    return res.status(200).json(new ApiResponse(200, { task }, 'Task updated'));
  })
);

router.delete(
  '/tasks/:id',
  requireAnyPermission('tasks.own', 'tasks.manage_all', 'users.manage'),
  asyncHandler(async (req, res) => {
    const task = await TeamTask.findById(req.params.id);
    if (!task) throw new ApiError(404, 'Task not found');
    if (!canManageAllTasks(req.user) && String(task.createdBy || '') !== String(req.user._id)) {
      throw new ApiError(403, 'You do not have permission to delete this task');
    }
    await task.deleteOne();
    return res.status(200).json(new ApiResponse(200, { deleted: true }, 'Task deleted'));
  })
);

export default router;
