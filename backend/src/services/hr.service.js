import { HrAttendance } from '../models/hrAttendance.model.js';
import { HrAdvance } from '../models/hrAdvance.model.js';
import { HrLeave } from '../models/hrLeave.model.js';
import { HrPayroll } from '../models/hrPayroll.model.js';
import { HrSalaryProfile } from '../models/hrSalaryProfile.model.js';
import { Order } from '../models/order.model.js';
import { User } from '../models/user.model.js';
import { createExpense, recordCashbookMovement } from './finance.service.js';
import { getStaffAssignmentConfig } from './staffAssignment.service.js';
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
      .select('name email phone role isActive avatar createdAt')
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
      avatarUrl: u.avatar || '',
      nidFrontUrl: '',
      nidBackUrl: '',
      employeeCode: '',
      department: 'Operations',
      employmentType: 'FULL_TIME',
      joiningDate: '',
      probationEndDate: '',
      dateOfBirth: '',
      gender: '',
      bloodGroup: '',
      nidNumber: '',
      presentAddress: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      emergencyContactRelation: '',
      payFrequency: 'MONTHLY',
      baseSalary: 0,
      allowances: 0,
      houseRentAllowance: 0,
      medicalAllowance: 0,
      transportAllowance: 0,
      foodAllowance: 0,
      festivalBonusRate: 0,
      overtimeHourlyRate: 0,
      perOrderBonus: 0,
      autoPullOrderCommission: true,
      taxDeductionMonthly: 0,
      absentDeductionPerDay: 0,
      autoDeductAbsent: false,
      lateDaysPerDeduction: 3,
      autoDeductLate: false,
      casualLeaveQuota: 10,
      sickLeaveQuota: 14,
      annualLeaveQuota: 15,
      shiftStart: '10:00',
      shiftEnd: '18:00',
      shiftHours: 8,
      weeklyOffDay: 'Friday',
      preferredPaymentMethod: 'BANK',
      bankName: '',
      bankAccountNumber: '',
      mfsProvider: 'bKash',
      mfsNumber: '',
      payoutAccountInfo: '',
      hrNotes: '',
    },
  }));
}

export async function upsertSalaryProfile(staffId, payload = {}) {
  const staff = await User.findById(staffId).select('_id').lean();
  if (!staff) throw new ApiError(404, 'Staff member not found');

  const str = (v, fb = '') => String(v ?? fb).trim();
  const num = (v, min = 0) => Math.max(min, Number(v || 0) || 0);

  const profile = await HrSalaryProfile.findOneAndUpdate(
    { staffId },
    {
      $set: {
        designation: str(payload.designation, 'Staff'),
        avatarUrl: str(payload.avatarUrl),
        nidFrontUrl: str(payload.nidFrontUrl),
        nidBackUrl: str(payload.nidBackUrl),
        employeeCode: str(payload.employeeCode),
        department: str(payload.department, 'Operations'),
        employmentType: ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN', 'FREELANCE'].includes(
          payload.employmentType
        )
          ? payload.employmentType
          : 'FULL_TIME',
        joiningDate: str(payload.joiningDate),
        probationEndDate: str(payload.probationEndDate),
        dateOfBirth: str(payload.dateOfBirth),
        gender: str(payload.gender),
        bloodGroup: str(payload.bloodGroup),
        nidNumber: str(payload.nidNumber),
        presentAddress: str(payload.presentAddress),
        emergencyContactName: str(payload.emergencyContactName),
        emergencyContactPhone: str(payload.emergencyContactPhone),
        emergencyContactRelation: str(payload.emergencyContactRelation),
        payFrequency: ['MONTHLY', 'DAILY', 'HOURLY'].includes(payload.payFrequency)
          ? payload.payFrequency
          : 'MONTHLY',
        baseSalary: num(payload.baseSalary),
        allowances: num(payload.allowances),
        houseRentAllowance: num(payload.houseRentAllowance),
        medicalAllowance: num(payload.medicalAllowance),
        transportAllowance: num(payload.transportAllowance),
        foodAllowance: num(payload.foodAllowance),
        festivalBonusRate: num(payload.festivalBonusRate),
        overtimeHourlyRate: num(payload.overtimeHourlyRate),
        perOrderBonus: num(payload.perOrderBonus),
        autoPullOrderCommission:
          payload.autoPullOrderCommission !== undefined
            ? Boolean(payload.autoPullOrderCommission)
            : true,
        taxDeductionMonthly: num(payload.taxDeductionMonthly),
        absentDeductionPerDay: num(payload.absentDeductionPerDay),
        autoDeductAbsent: Boolean(payload.autoDeductAbsent),
        lateDaysPerDeduction: num(payload.lateDaysPerDeduction, 0),
        autoDeductLate: Boolean(payload.autoDeductLate),
        casualLeaveQuota: num(payload.casualLeaveQuota),
        sickLeaveQuota: num(payload.sickLeaveQuota),
        annualLeaveQuota: num(payload.annualLeaveQuota),
        shiftStart: str(payload.shiftStart, '10:00'),
        shiftEnd: str(payload.shiftEnd, '18:00'),
        shiftHours: Math.max(1, Math.min(24, Number(payload.shiftHours || 8) || 8)),
        weeklyOffDay: str(payload.weeklyOffDay, 'Friday'),
        preferredPaymentMethod: ['BANK', 'MFS', 'CASH', 'OTHER'].includes(
          payload.preferredPaymentMethod
        )
          ? payload.preferredPaymentMethod
          : 'BANK',
        bankName: str(payload.bankName),
        bankAccountNumber: str(payload.bankAccountNumber),
        mfsProvider: str(payload.mfsProvider, 'bKash'),
        mfsNumber: str(payload.mfsNumber),
        payoutAccountInfo: str(payload.payoutAccountInfo),
        hrNotes: str(payload.hrNotes),
      },
    },
    { upsert: true, returnDocument: 'after' }
  ).lean();

  // Sync avatar & phone back to User doc when provided
  const userPatch = {};
  if (payload.avatarUrl !== undefined && str(payload.avatarUrl)) {
    userPatch.avatar = str(payload.avatarUrl);
  }
  if (payload.phone !== undefined && str(payload.phone)) {
    userPatch.phone = str(payload.phone);
  }
  if (Object.keys(userPatch).length > 0) {
    await User.updateOne({ _id: staffId }, { $set: userPatch });
  }

  return profile;
}

export async function generateMonthlyPayroll({ monthKey, staffId }, actor = null) {
  const mKey = monthKey || getCurrentMonthKey();
  const [yy, mm] = mKey.split('-').map((n) => Number(n) || 0);
  const monthStart = new Date(Date.UTC(yy, (mm || 1) - 1, 1));
  const monthEnd = new Date(Date.UTC(yy, mm || 1, 1));

  const staffFilter = { role: { $in: ['ADMIN', 'STAFF'] }, isActive: true };
  if (staffId) staffFilter._id = staffId;

  const [staffList, profiles, attendanceRecords, monthOrders, assignCfg] = await Promise.all([
    User.find(staffFilter).select('_id name role').lean(),
    HrSalaryProfile.find().lean(),
    HrAttendance.find({ dateKey: { $regex: `^${mKey}` } }).lean(),
    Order.find({
      assignedTo: { $ne: null },
      createdAt: { $gte: monthStart, $lt: monthEnd },
    })
      .select('assignedTo orderStatus totalAmount')
      .lean(),
    getStaffAssignmentConfig().catch(() => ({
      commissionEnabled: false,
      commissionTriggerStatus: 'DELIVERED',
      commissionType: 'PERCENTAGE',
      defaultCommissionValue: 0,
      staffOverrides: {},
    })),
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
    const halfDays = myAtt.filter((a) => a.status === 'HALF_DAY').length;
    const leaveDays = myAtt.filter((a) => a.status === 'LEAVE').length;
    const absentDays = myAtt.filter((a) => a.status === 'ABSENT').length;
    const totalWorkedMins = myAtt.reduce((sum, a) => sum + Number(a.workedMinutes || 0), 0);
    const totalOtMins = myAtt.reduce((sum, a) => sum + Number(a.overtimeMinutes || 0), 0);
    const overtimeHours = Number((totalOtMins / 60).toFixed(1));
    const workedHours = Number((totalWorkedMins / 60).toFixed(1));
    const payableDays = presentDays + lateDays + leaveDays + halfDays * 0.5;

    const payFrequency = prof?.payFrequency || 'MONTHLY';
    const rawBase = Number(prof?.baseSalary || 0);
    let baseSalary = rawBase;
    if (payFrequency === 'DAILY') {
      baseSalary = Math.round(rawBase * payableDays);
    } else if (payFrequency === 'HOURLY') {
      baseSalary = Math.round(rawBase * workedHours);
    }

    const houseRentAllowance = Number(prof?.houseRentAllowance || 0);
    const medicalAllowance = Number(prof?.medicalAllowance || 0);
    const transportAllowance = Number(prof?.transportAllowance || 0);
    const foodAllowance = Number(prof?.foodAllowance || 0);
    const otherAllowance = Number(prof?.allowances || 0);
    const allowances =
      otherAllowance + houseRentAllowance + medicalAllowance + transportAllowance + foodAllowance;

    const overtimePay = Math.round(overtimeHours * Number(prof?.overtimeHourlyRate || 0));

    // Auto-calculate order commission bonus from Order table when enabled
    let autoCommission = 0;
    if (prof?.autoPullOrderCommission !== false && assignCfg?.commissionEnabled) {
      const myOrders = monthOrders.filter((o) => {
        if (String(o.assignedTo) !== String(s._id)) return false;
        return assignCfg.commissionTriggerStatus === 'CONFIRMED'
          ? ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(o.orderStatus)
          : o.orderStatus === 'DELIVERED';
      });
      if (myOrders.length > 0) {
        const ov = assignCfg.staffOverrides?.[String(s._id)];
        const cType = ov?.type || assignCfg.commissionType || 'PERCENTAGE';
        const cVal = Number(ov?.value ?? assignCfg.defaultCommissionValue ?? 0);
        const totalRev = myOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
        autoCommission =
          cType === 'FIXED_PER_ORDER'
            ? Math.round(myOrders.length * cVal)
            : Math.round((totalRev * cVal) / 100);
      }
      if (Number(prof?.perOrderBonus || 0) > 0 && myOrders.length > 0) {
        autoCommission += Math.round(myOrders.length * Number(prof.perOrderBonus));
      }
    }

    const commissionBonus = existing
      ? Number(existing.commissionBonus || 0) || autoCommission
      : autoCommission;

    // Auto-deductions (absent, late, tax)
    const dailyRate =
      Number(prof?.absentDeductionPerDay || 0) > 0
        ? Number(prof.absentDeductionPerDay)
        : payFrequency === 'MONTHLY'
        ? rawBase / 30
        : 0;
    const absentDeduction =
      prof?.autoDeductAbsent && absentDays > 0 ? Math.round(absentDays * dailyRate) : 0;

    const lateUnit = Number(prof?.lateDaysPerDeduction || 3);
    const latePenaltyDays =
      prof?.autoDeductLate && lateUnit > 0 ? Math.floor(lateDays / lateUnit) : 0;
    const lateDeduction = latePenaltyDays > 0 ? Math.round(latePenaltyDays * dailyRate) : 0;
    const taxDeduction = Number(prof?.taxDeductionMonthly || 0);

    const festivalBonus = existing ? Number(existing.festivalBonus || 0) : 0;
    const deductions = existing ? Number(existing.deductions || 0) : 0;
    const advanceAdjusted = existing ? Number(existing.advanceAdjusted || 0) : 0;

    const netPayable = Math.max(
      0,
      baseSalary +
        allowances +
        overtimePay +
        commissionBonus +
        festivalBonus -
        absentDeduction -
        lateDeduction -
        taxDeduction -
        deductions -
        advanceAdjusted
    );

    const doc = await HrPayroll.findOneAndUpdate(
      { staffId: s._id, monthKey: mKey },
      {
        $set: {
          designation: prof?.designation || (s.role === 'ADMIN' ? 'Manager / Admin' : 'Staff'),
          department: prof?.department || 'Operations',
          payFrequency,
          baseSalary,
          allowances,
          houseRentAllowance,
          medicalAllowance,
          transportAllowance,
          foodAllowance,
          festivalBonus,
          overtimePay,
          commissionBonus,
          absentDeduction,
          lateDeduction,
          taxDeduction,
          deductions,
          advanceAdjusted,
          netPayable,
          presentDays,
          halfDays,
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

  const numFields = [
    'baseSalary',
    'allowances',
    'houseRentAllowance',
    'medicalAllowance',
    'transportAllowance',
    'foodAllowance',
    'festivalBonus',
    'overtimePay',
    'commissionBonus',
    'absentDeduction',
    'lateDeduction',
    'taxDeduction',
    'deductions',
    'advanceAdjusted',
  ];
  numFields.forEach((f) => {
    if (patch[f] !== undefined) payroll[f] = Math.max(0, Number(patch[f] || 0));
  });
  if (patch.notes !== undefined) payroll.notes = String(patch.notes).trim();
  if (patch.status && ['DRAFT', 'APPROVED'].includes(patch.status)) payroll.status = patch.status;

  payroll.netPayable = Math.max(
    0,
    payroll.baseSalary +
      payroll.allowances +
      Number(payroll.festivalBonus || 0) +
      payroll.overtimePay +
      payroll.commissionBonus -
      Number(payroll.absentDeduction || 0) -
      Number(payroll.lateDeduction || 0) -
      Number(payroll.taxDeduction || 0) -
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


// ─── Salary Advances & Loans ────────────────────────────────────────────────

export async function listAdvances({ staffId, status } = {}) {
  const filter = {};
  if (staffId) filter.staffId = staffId;
  if (status && ['OPEN', 'PARTIAL', 'RECOVERED'].includes(status)) filter.status = status;

  const advances = await HrAdvance.find(filter)
    .populate('staffId', 'name email phone avatar role')
    .populate('accountId', 'name type')
    .sort({ givenAt: -1, createdAt: -1 })
    .lean();

  const summary = {
    totalGiven: advances.reduce((s, a) => s + Number(a.amount || 0), 0),
    totalRecovered: advances.reduce((s, a) => s + Number(a.recoveredAmount || 0), 0),
    totalRemaining: advances.reduce((s, a) => s + Number(a.remainingAmount || 0), 0),
    openCount: advances.filter((a) => a.status !== 'RECOVERED').length,
  };

  return { advances, summary };
}

export async function createAdvance(payload = {}, actor = null) {
  const { staffId, amount, monthlyInstallment = 0, autoDeduct = true, reason = 'Salary Advance', paymentMethod = 'CASH', accountId = null, recordInFinance = true, notes = '' } = payload;
  if (!staffId) throw new ApiError(400, 'Staff member is required');
  const numAmt = Number(amount || 0);
  if (!Number.isFinite(numAmt) || numAmt <= 0) {
    throw new ApiError(400, 'Advance amount must be greater than zero');
  }

  const staff = await User.findById(staffId).select('name email').lean();
  if (!staff) throw new ApiError(404, 'Staff member not found');

  let financeExpenseId = null;
  if (recordInFinance) {
    try {
      const expense = await createExpense(
        {
          entryType: 'EXPENSE',
          accountingNature: 'LOAN_OR_ADVANCE',
          sourceModule: 'HR_ADVANCE',
          title: `Salary Advance: ${staff.name}`,
          category: 'Staff Advance (Recoverable)',
          amount: numAmt,
          accountId: accountId || undefined,
          paymentMethod,
          vendorOrParty: staff.name,
          notes: notes || reason || 'Employee salary advance',
          status: 'APPROVED',
        },
        actor
      );
      financeExpenseId = expense?._id || null;
    } catch {
      // Allow advance creation even if no finance account is configured
    }
  }

  const adv = await HrAdvance.create({
    staffId,
    amount: numAmt,
    recoveredAmount: 0,
    remainingAmount: numAmt,
    monthlyInstallment: Math.max(0, Number(monthlyInstallment || 0)),
    autoDeduct: autoDeduct !== false,
    reason: String(reason || 'Salary Advance').trim(),
    status: 'OPEN',
    givenAt: payload.givenAt ? new Date(payload.givenAt) : new Date(),
    paymentMethod: ['CASH', 'BANK', 'MFS', 'OTHER'].includes(paymentMethod) ? paymentMethod : 'CASH',
    accountId: accountId || null,
    financeExpenseId,
    notes: String(notes || '').trim(),
    createdBy: { userId: actor?._id || null, name: actor?.name || 'Admin' },
  });

  return HrAdvance.findById(adv._id)
    .populate('staffId', 'name email phone avatar role')
    .lean();
}

export async function repayAdvance(id, { amount, method = 'CASH', accountId = null, note = '', recordInFinance = true } = {}, actor = null) {
  const adv = await HrAdvance.findById(id).populate('staffId', 'name');
  if (!adv) throw new ApiError(404, 'Advance record not found');
  if (adv.status === 'RECOVERED' || adv.remainingAmount <= 0) {
    throw new ApiError(400, 'This advance is already fully recovered');
  }

  const payAmt = Math.min(adv.remainingAmount, Number(amount || 0));
  if (!Number.isFinite(payAmt) || payAmt <= 0) {
    throw new ApiError(400, 'Repayment amount must be greater than zero');
  }

  adv.recoveries.push({
    amount: payAmt,
    method: String(method || 'CASH').trim(),
    note: String(note || '').trim(),
    recordedAt: new Date(),
  });
  adv.recoveredAmount = Number(adv.recoveredAmount || 0) + payAmt;
  adv.remainingAmount = Math.max(0, Number(adv.amount) - adv.recoveredAmount);
  adv.status = adv.remainingAmount <= 0 ? 'RECOVERED' : 'PARTIAL';
  await adv.save();

  if (recordInFinance && payAmt > 0) {
    try {
      await recordCashbookMovement({
        accountId: accountId || adv.accountId || undefined,
        direction: 'IN',
        amount: payAmt,
        category: 'Staff Advance Repayment',
        description: `Advance repaid by ${adv.staffId?.name || 'Staff'}${note ? ` — ${note}` : ''}`,
        referenceType: 'HR_ADVANCE_REPAY',
        referenceId: adv._id,
        user: actor,
      });
    } catch {
      // ignore if no finance account exists
    }
  }

  return HrAdvance.findById(id)
    .populate('staffId', 'name email phone avatar role')
    .lean();
}

export async function deleteAdvance(id) {
  const deleted = await HrAdvance.findByIdAndDelete(id);
  if (!deleted) throw new ApiError(404, 'Advance record not found');
  return { deleted: true, _id: id };
}

export async function getStaffFullProfile360(staffId) {
  const user = await User.findById(staffId)
    .select('name email phone role customRoleName avatar isActive createdAt lastLoginAt')
    .lean();
  if (!user) throw new ApiError(404, 'Staff member not found');

  const monthKey = getCurrentMonthKey();
  const [profile, monthAttendance, leaves, advances, payrolls] = await Promise.all([
    HrSalaryProfile.findOne({ staffId }).lean(),
    HrAttendance.find({ staffId, dateKey: { $regex: `^${monthKey}` } })
      .sort({ dateKey: -1 })
      .lean(),
    HrLeave.find({ staffId }).sort({ createdAt: -1 }).limit(15).lean(),
    HrAdvance.find({ staffId }).sort({ givenAt: -1 }).lean(),
    HrPayroll.find({ staffId }).sort({ monthKey: -1 }).limit(12).lean(),
  ]);

  const attendanceSummary = {
    monthKey,
    present: monthAttendance.filter((a) => a.status === 'PRESENT').length,
    late: monthAttendance.filter((a) => a.status === 'LATE').length,
    halfDay: monthAttendance.filter((a) => a.status === 'HALF_DAY').length,
    leave: monthAttendance.filter((a) => a.status === 'LEAVE').length,
    absent: monthAttendance.filter((a) => a.status === 'ABSENT').length,
    overtimeHours: Number(
      (monthAttendance.reduce((s, a) => s + Number(a.overtimeMinutes || 0), 0) / 60).toFixed(1)
    ),
  };

  const advanceSummary = {
    totalGiven: advances.reduce((s, a) => s + Number(a.amount || 0), 0),
    totalRemaining: advances.reduce((s, a) => s + Number(a.remainingAmount || 0), 0),
    openCount: advances.filter((a) => a.status !== 'RECOVERED').length,
  };

  return {
    user,
    profile: profile || {},
    attendanceSummary,
    leaves,
    advances,
    advanceSummary,
    payrolls,
  };
}
