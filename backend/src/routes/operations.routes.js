import { Router } from 'express';
import { BillStatement, TeamTask } from '../models/operations.model.js';
import { User } from '../models/user.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import {
  protect,
  requireAnyPermission,
  requireStaff,
} from '../middlewares/auth.middleware.js';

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
  '/bills',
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

    const bills = await BillStatement.find(filter).sort({ createdAt: -1 }).lean();
    const totalBilled = bills.reduce((s, b) => s + Number(b.totalAmount || 0), 0);
    const totalPaid = bills.reduce((s, b) => s + Number(b.paidAmount || 0), 0);
    const totalDue = Math.max(0, totalBilled - totalPaid);
    const overdueCount = bills.filter((b) => b.status === 'OVERDUE').length;

    return res.status(200).json(
      new ApiResponse(
        200,
        { bills, summary: { totalBilled, totalPaid, totalDue, overdueCount } },
        'Bill statements loaded'
      )
    );
  })
);

router.post(
  '/bills',
  requireAnyPermission('finance.manage', 'finance.view', 'settings.manage'),
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    if (!body.partyName?.trim() || !body.title?.trim()) {
      throw new ApiError(400, 'Party name and bill title are required');
    }
    const totalAmount = Math.max(0, Number(body.totalAmount || 0));
    const paidAmount = Math.max(0, Math.min(totalAmount, Number(body.paidAmount || 0)));
    const billNumber =
      String(body.billNumber || '').trim() ||
      `BILL-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const dueDate = body.dueDate ? new Date(body.dueDate) : null;
    const status = computeBillStatus(totalAmount, paidAmount, dueDate);

    const payments =
      paidAmount > 0
        ? [{ amount: paidAmount, method: body.method || 'CASH', note: 'Initial payment', paidAt: new Date() }]
        : [];

    const bill = await BillStatement.create({
      billNumber,
      partyName: body.partyName.trim(),
      partyPhone: String(body.partyPhone || '').trim(),
      partyType: ['SUPPLIER', 'VENDOR', 'COURIER', 'UTILITY', 'OTHER'].includes(body.partyType)
        ? body.partyType
        : 'SUPPLIER',
      title: body.title.trim(),
      totalAmount,
      paidAmount,
      dueDate,
      status,
      notes: String(body.notes || '').trim(),
      payments,
    });
    return res.status(201).json(new ApiResponse(201, { bill }, 'Bill statement created'));
  })
);

router.post(
  '/bills/:id/pay',
  requireAnyPermission('finance.manage', 'finance.view', 'settings.manage'),
  asyncHandler(async (req, res) => {
    const bill = await BillStatement.findById(req.params.id);
    if (!bill) throw new ApiError(404, 'Bill statement not found');

    const amount = Number(req.body?.amount || 0);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new ApiError(400, 'Payment amount must be greater than zero');
    }

    bill.payments.push({
      amount,
      method: String(req.body?.method || 'CASH').trim(),
      reference: String(req.body?.reference || '').trim(),
      note: String(req.body?.note || '').trim(),
      paidAt: new Date(),
    });
    bill.paidAmount = Math.min(bill.totalAmount, Number(bill.paidAmount || 0) + amount);
    bill.status = computeBillStatus(bill.totalAmount, bill.paidAmount, bill.dueDate);
    await bill.save();

    return res.status(200).json(new ApiResponse(200, { bill }, 'Payment recorded'));
  })
);

router.delete(
  '/bills/:id',
  requireAnyPermission('finance.manage', 'settings.manage'),
  asyncHandler(async (req, res) => {
    const deleted = await BillStatement.findByIdAndDelete(req.params.id);
    if (!deleted) throw new ApiError(404, 'Bill statement not found');
    return res.status(200).json(new ApiResponse(200, { deleted: true }, 'Bill deleted'));
  })
);

// ─── Team Tasks ─────────────────────────────────────────────────────────────

router.get(
  '/tasks',
  asyncHandler(async (req, res) => {
    const { status = '', priority = '', assignedTo = '' } = req.query;
    const filter = {};
    if (status && ['TODO', 'IN_PROGRESS', 'DONE'].includes(status)) filter.status = status;
    if (priority && ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(priority)) filter.priority = priority;
    if (assignedTo && /^[0-9a-fA-F]{24}$/.test(assignedTo)) filter.assignedTo = assignedTo;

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
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    if (!body.title?.trim()) throw new ApiError(400, 'Task title is required');
    let assignedName = '';
    let assignedTo = null;
    if (body.assignedTo && /^[0-9a-fA-F]{24}$/.test(String(body.assignedTo))) {
      const u = await User.findById(body.assignedTo).select('name email').lean();
      if (u) {
        assignedTo = u._id;
        assignedName = u.name || u.email || '';
      }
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
  asyncHandler(async (req, res) => {
    const task = await TeamTask.findById(req.params.id);
    if (!task) throw new ApiError(404, 'Task not found');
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
    if (body.assignedTo !== undefined) {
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
  asyncHandler(async (req, res) => {
    const deleted = await TeamTask.findByIdAndDelete(req.params.id);
    if (!deleted) throw new ApiError(404, 'Task not found');
    return res.status(200).json(new ApiResponse(200, { deleted: true }, 'Task deleted'));
  })
);

export default router;
