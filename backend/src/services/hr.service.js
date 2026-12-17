import { HrAttendance } from '../models/hrAttendance.model.js';
import { HrLeave } from '../models/hrLeave.model.js';
import { HrPayroll } from '../models/hrPayroll.model.js';
import { HrSalaryProfile } from '../models/hrSalaryProfile.model.js';
import { User } from '../models/user.model.js';
import { createExpense } from './finance.service.js';
import { ApiError } from '../utils/ApiError.js';

function getTodayDateKey() {
  return new Date().toISOString().slice(0, 10);
}

function getCurrentMonthKey() {
  return new Date().toISOString().slice(0, 7);
}

function computeIsLate(nowDate, shiftStart = '10:00') {
  const [hh, mm] = String(shiftStart || '10:00')
    .split(':')
    .map((n) => Number(n) || 0);
  const threshold = new Date(nowDate);
  threshold.setHours(hh, mm + 15, 0, 0);
  return nowDate > threshold;
}

export async function getMyTodayAttendance(staffId) {
  const dateKey = getTodayDateKey();
  const [record, profile] = await Promise.all([
    HrAttendance.findOne({ staffId, dateKey }).lean(),
    HrSalaryProfile.findOne({ staffId }).lean(),
  ]);
  return { dateKey, record, profile };
}

export async function checkInStaff({ staffId, dateKey, notes = '' }, actor = null) {
  const key = dateKey || getTodayDateKey();
  const existing = await HrAttendance.findOne({ staffId, dateKey: key });
  if (existing && existing.checkInAt) {
    throw new ApiError(400, 'Already checked in for this date');
  }

  const profile = await HrSalaryProfile.findOne({ staffId }).lean();
  const now = new Date();
  const isLate = computeIsLate(now, profile?.shiftStart || '10:00');
  const status = isLate ? 'LATE' : 'PRESENT';

  if (existing) {
    existing.checkInAt = now;
    existing.status = status;
    if (notes) existing.notes = String(notes).trim();
    existing.markedBy = { userId: actor?._id || staffId, name: actor?.name || 'Self' };
    await existing.save();
    return existing.toObject();
  }

  const created = await HrAttendance.create({
    staffId,
    dateKey: key,
    status,
    shiftName: `Regular (${profile?.shiftStart || '10:00'})`,
    checkInAt: now,
    notes: String(notes || '').trim(),
    markedBy: { userId: actor?._id || staffId, name: actor?.name || 'Self' },
  });
  return created.toObject();
}

export async function checkOutStaff({ staffId, dateKey, notes = '' }) {
  const key = dateKey || getTodayDateKey();
  const record = await HrAttendance.findOne({ staffId, dateKey: key });
  if (!record || !record.checkInAt) {
    throw new ApiError(400, 'Check-in record not found for today');
  }
  if (record.checkOutAt) {
    throw new ApiError(400, 'Already checked out for this date');
  }

  const profile = await HrSalaryProfile.findOne({ staffId }).lean();
  const shiftMinutes = Number(profile?.shiftHours || 8) * 60;
  const now = new Date();
  const worked = Math.max(0, Math.round((now - new Date(record.checkInAt)) / 60000));
  const overtime = Math.max(0, worked - shiftMinutes);

  record.checkOutAt = now;
  record.workedMinutes = worked;
  record.overtimeMinutes = overtime;
  if (notes) record.notes = `${record.notes ? `${record.notes} | ` : ''}${String(notes).trim()}`;
  await record.save();

  return record.toObject();
}

export async function markAttendance({ staffId, dateKey, status, checkInAt, checkOutAt, notes = '' }, actor = null) {
  if (!staffId || !dateKey) throw new ApiError(400, 'Staff and date are required');
  const validStatuses = ['PRESENT', 'LATE', 'HALF_DAY', 'ABSENT', 'LEAVE'];
  if (!validStatuses.includes(status)) throw new ApiError(400, 'Invalid attendance status');

  const profile = await HrSalaryProfile.findOne({ staffId }).lean();
  const shiftMinutes = Number(profile?.shiftHours || 8) * 60;

  let workedMinutes = 0;
  let overtimeMinutes = 0;
  if (checkInAt && checkOutAt) {
    workedMinutes = Math.max(0, Math.round((new Date(checkOutAt) - new Date(checkInAt)) / 60000));
    overtimeMinutes = Math.max(0, workedMinutes - shiftMinutes);
  }

  const doc = await HrAttendance.findOneAndUpdate(
    { staffId, dateKey },
    {
      $set: {
        status,
        checkInAt: checkInAt ? new Date(checkInAt) : null,
        checkOutAt: checkOutAt ? new Date(checkOutAt) : null,
        workedMinutes,
        overtimeMinutes,
        notes: String(notes || '').trim(),
        markedBy: { userId: actor?._id || null, name: actor?.name || 'Admin' },
      },
    },
    { upsert: true, returnDocument: 'after' }
  ).populate('staffId', 'name email role');

  return doc.toObject();
}

export async function listAttendance({ monthKey, dateKey, staffId } = {}) {
  const filter = {};
  if (staffId) filter.staffId = staffId;
  if (dateKey) {
    filter.dateKey = dateKey;
  } else if (monthKey) {
    filter.dateKey = { $regex: `^${monthKey}` };
  } else {
    filter.dateKey = { $regex: `^${getCurrentMonthKey()}` };
  }

  const records = await HrAttendance.find(filter)
    .populate('staffId', 'name email role')
    .sort({ dateKey: -1, createdAt: -1 })
    .limit(400)
    .lean();

  const summary = records.reduce(
    (acc, r) => {
      acc.total += 1;
      if (r.status === 'PRESENT') acc.present += 1;
      else if (r.status === 'LATE') acc.late += 1;
      else if (r.status === 'HALF_DAY') acc.halfDay += 1;
      else if (r.status === 'ABSENT') acc.absent += 1;
      else if (r.status === 'LEAVE') acc.leave += 1;
      acc.overtimeMinutes += Number(r.overtimeMinutes || 0);
      return acc;
    },
    { total: 0, present: 0, late: 0, halfDay: 0, absent: 0, leave: 0, overtimeMinutes: 0 }
  );

  return { records, summary };
}

export async function listLeaves({ status, staffId } = {}) {
  const filter = {};
  if (status && ['PENDING', 'APPROVED', 'REJECTED'].includes(status)) filter.status = status;
  if (staffId) filter.staffId = staffId;

  return HrLeave.find(filter)
    .populate('staffId', 'name email role')
    .sort({ createdAt: -1 })
    .limit(150)
    .lean();
}

export async function createLeave(payload = {}, actor = null) {
  const staffId = payload.staffId || actor?._id;
  if (!staffId) throw new ApiError(400, 'Staff ID is required');
  if (!payload.fromDate || !payload.toDate) throw new ApiError(400, 'Leave dates are required');

  const d1 = new Date(payload.fromDate);
  const d2 = new Date(payload.toDate);
  const calcDays = Math.max(1, Math.round((d2 - d1) / 86400000) + 1);

  const leave = await HrLeave.create({
    staffId,
    leaveType: payload.leaveType || 'CASUAL',
    fromDate: payload.fromDate,
    toDate: payload.toDate,
    days: Number(payload.days || calcDays),
    reason: String(payload.reason || '').trim(),
    status: 'PENDING',
  });

  return HrLeave.findById(leave._id).populate('staffId', 'name email role').lean();
}

export async function reviewLeave(id, { status, reviewNote = '' }, actor = null) {
  if (!['APPROVED', 'REJECTED'].includes(status)) {
    throw new ApiError(400, 'Invalid leave status');
  }
  const leave = await HrLeave.findById(id);
  if (!leave) throw new ApiError(404, 'Leave request not found');

  leave.status = status;
  leave.reviewNote = String(reviewNote || '').trim();
  leave.reviewedBy = { userId: actor?._id || null, name: actor?.name || 'Admin' };
  leave.reviewedAt = new Date();
  await leave.save();

  if (status === 'APPROVED') {
    const start = new Date(leave.fromDate);
    const end = new Date(leave.toDate);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateKey = d.toISOString().slice(0, 10);
      await HrAttendance.findOneAndUpdate(
        { staffId: leave.staffId, dateKey },
        {
          $setOnInsert: {
            staffId: leave.staffId,
            dateKey,
            status: 'LEAVE',
            notes: `${leave.leaveType} Leave: ${leave.reason}`,
            markedBy: { userId: actor?._id || null, name: actor?.name || 'Admin' },
          },
        },
        { upsert: true }
      );
    }
  }

  return HrLeave.findById(id).populate('staffId', 'name email role').lean();
}

export async function listStaffWithSalaryProfiles() {
  const [staffList, profiles] = await Promise.all([
    User.find({ role: { $in: ['ADMIN', 'STAFF'] } })
      .select('name email phone role isActive')
      .sort({ createdAt: 1 })
      .lean(),
    HrSalaryProfile.find().lean(),
  ]);

  const profMap = new Map(profiles.map((p) => [String(p.staffId), p]));
  return staffList.map((u) => ({
    ...u,
    salaryProfile: profMap.get(String(u._id)) || {
      staffId: u._id,
      designation: u.role === 'ADMIN' ? 'Manager / Admin' : 'Staff',
      baseSalary: 0,
      allowances: 0,
      overtimeHourlyRate: 0,
      perOrderBonus: 0,
      shiftStart: '10:00',
      shiftHours: 8,
      payoutAccountInfo: '',
    },
  }));
}

export async function upsertSalaryProfile(staffId, payload = {}) {
  const staff = await User.findById(staffId).select('_id').lean();
  if (!staff) throw new ApiError(404, 'Staff member not found');

  const profile = await HrSalaryProfile.findOneAndUpdate(
    { staffId },
    {
      $set: {
        designation: String(payload.designation || 'Staff').trim(),
        baseSalary: Math.max(0, Number(payload.baseSalary || 0)),
        allowances: Math.max(0, Number(payload.allowances || 0)),
        overtimeHourlyRate: Math.max(0, Number(payload.overtimeHourlyRate || 0)),
        perOrderBonus: Math.max(0, Number(payload.perOrderBonus || 0)),
        shiftStart: String(payload.shiftStart || '10:00').trim(),
        shiftHours: Math.max(1, Number(payload.shiftHours || 8)),
        payoutAccountInfo: String(payload.payoutAccountInfo || '').trim(),
      },
    },
    { upsert: true, returnDocument: 'after' }
  ).lean();

  return profile;
}

export async function generateMonthlyPayroll({ monthKey, staffId }, actor = null) {
  const mKey = monthKey || getCurrentMonthKey();
  const staffFilter = { role: { $in: ['ADMIN', 'STAFF'] }, isActive: true };
  if (staffId) staffFilter._id = staffId;

  const [staffList, profiles, attendanceRecords] = await Promise.all([
    User.find(staffFilter).select('_id name role').lean(),
    HrSalaryProfile.find().lean(),
    HrAttendance.find({ dateKey: { $regex: `^${mKey}` } }).lean(),
  ]);

  const profMap = new Map(profiles.map((p) => [String(p.staffId), p]));
  const results = [];

  for (const s of staffList) {
    const existing = await HrPayroll.findOne({ staffId: s._id, monthKey: mKey });
    if (existing && existing.status === 'PAID') {
      results.push(existing.toObject());
      continue;
    }

    const prof = profMap.get(String(s._id));
    const myAtt = attendanceRecords.filter((a) => String(a.staffId) === String(s._id));
    const presentDays = myAtt.filter((a) => a.status === 'PRESENT').length;
    const lateDays = myAtt.filter((a) => a.status === 'LATE').length;
    const leaveDays = myAtt.filter((a) => a.status === 'LEAVE').length;
    const absentDays = myAtt.filter((a) => a.status === 'ABSENT').length;
    const totalOtMins = myAtt.reduce((sum, a) => sum + Number(a.overtimeMinutes || 0), 0);
    const overtimeHours = Number((totalOtMins / 60).toFixed(1));

    const baseSalary = Number(prof?.baseSalary || 0);
    const allowances = Number(prof?.allowances || 0);
    const overtimePay = Math.round(overtimeHours * Number(prof?.overtimeHourlyRate || 0));
    const commissionBonus = existing ? Number(existing.commissionBonus || 0) : 0;
    const deductions = existing ? Number(existing.deductions || 0) : 0;
    const advanceAdjusted = existing ? Number(existing.advanceAdjusted || 0) : 0;
    const netPayable = Math.max(
      0,
      baseSalary + allowances + overtimePay + commissionBonus - deductions - advanceAdjusted
    );

    const doc = await HrPayroll.findOneAndUpdate(
      { staffId: s._id, monthKey: mKey },
      {
        $set: {
          designation: prof?.designation || (s.role === 'ADMIN' ? 'Manager / Admin' : 'Staff'),
          baseSalary,
          allowances,
          overtimePay,
          commissionBonus,
          deductions,
          advanceAdjusted,
          netPayable,
          presentDays,
          lateDays,
          leaveDays,
          absentDays,
          overtimeHours,
          status: existing?.status || 'DRAFT',
          createdBy: { userId: actor?._id || null, name: actor?.name || 'Admin' },
        },
      },
      { upsert: true, returnDocument: 'after' }
    ).populate('staffId', 'name email role');

    results.push(doc.toObject());
  }

  return { monthKey: mKey, payrolls: results };
}

export async function listPayrolls({ monthKey, staffId, status } = {}) {
  const filter = {};
  if (monthKey) filter.monthKey = monthKey;
  if (staffId) filter.staffId = staffId;
  if (status && ['DRAFT', 'APPROVED', 'PAID'].includes(status)) filter.status = status;

  return HrPayroll.find(filter)
    .populate('staffId', 'name email role')
    .populate('accountId', 'name type')
    .sort({ monthKey: -1, createdAt: -1 })
    .limit(200)
    .lean();
}

export async function updatePayroll(id, patch = {}) {
  const payroll = await HrPayroll.findById(id);
  if (!payroll) throw new ApiError(404, 'Payroll record not found');
  if (payroll.status === 'PAID') {
    throw new ApiError(400, 'Paid payroll cannot be edited');
  }

  const numFields = ['baseSalary', 'allowances', 'overtimePay', 'commissionBonus', 'deductions', 'advanceAdjusted'];
  numFields.forEach((f) => {
    if (patch[f] !== undefined) payroll[f] = Math.max(0, Number(patch[f] || 0));
  });
  if (patch.notes !== undefined) payroll.notes = String(patch.notes).trim();
  if (patch.status && ['DRAFT', 'APPROVED'].includes(patch.status)) payroll.status = patch.status;

  payroll.netPayable = Math.max(
    0,
    payroll.baseSalary +
      payroll.allowances +
      payroll.overtimePay +
      payroll.commissionBonus -
      payroll.deductions -
      payroll.advanceAdjusted
  );

  await payroll.save();
  return HrPayroll.findById(id).populate('staffId', 'name email role').lean();
}

export async function payPayroll(id, { accountId, paymentMethod = 'BANK', notes = '' } = {}, actor = null) {
  const payroll = await HrPayroll.findById(id).populate('staffId', 'name email');
  if (!payroll) throw new ApiError(404, 'Payroll record not found');
  if (payroll.status === 'PAID') {
    throw new ApiError(400, 'Payroll is already marked as PAID');
  }

  let expenseId = null;
  if (payroll.netPayable > 0) {
    const expense = await createExpense(
      {
        entryType: 'EXPENSE',
        title: `Salary: ${payroll.staffId?.name || 'Staff'} (${payroll.monthKey})`,
        category: 'Staff Salary & Bonus',
        amount: payroll.netPayable,
        accountId: accountId || undefined,
        paymentMethod,
        vendorOrParty: payroll.staffId?.name || '',
        notes: notes || payroll.notes || `Monthly payroll for ${payroll.monthKey}`,
        status: 'APPROVED',
      },
      actor
    );
    expenseId = expense?._id || null;
  }

  payroll.status = 'PAID';
  payroll.paidAt = new Date();
  payroll.accountId = accountId || null;
  payroll.paymentMethod = paymentMethod;
  payroll.financeExpenseId = expenseId;
  if (notes) payroll.notes = String(notes).trim();
  await payroll.save();

  return HrPayroll.findById(id)
    .populate('staffId', 'name email role')
    .populate('accountId', 'name type')
    .lean();
}
