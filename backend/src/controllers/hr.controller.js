import {
  checkInStaff,
  checkOutStaff,
  createAdvance,
  createLeave,
  deleteAdvance,
  generateMonthlyPayroll,
  getMyTodayAttendance,
  getStaffFullProfile360,
  listAdvances,
  listAttendance,
  listLeaves,
  listPayrolls,
  listStaffWithSalaryProfiles,
  markAttendance,
  payPayroll,
  repayAdvance,
  reviewLeave,
  updatePayroll,
  upsertSalaryProfile,
} from '../services/hr.service.js';
import { hasPermission } from '../config/permissions.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const canManageAttendance = (user) =>
  user?.role === 'ADMIN' ||
  hasPermission(user, 'hr.attendance_manage');

const canManagePayroll = (user) =>
  user?.role === 'ADMIN' ||
  hasPermission(user, 'hr.payroll_manage');

export const getMyTodayHandler = asyncHandler(async (req, res) => {
  const data = await getMyTodayAttendance(req.user._id);
  return res.status(200).json(new ApiResponse(200, data, 'Today attendance fetched'));
});

export const checkInHandler = asyncHandler(async (req, res) => {
  const targetStaffId =
    canManageAttendance(req.user) && req.body?.staffId ? req.body.staffId : req.user._id;
  const record = await checkInStaff(
    { staffId: targetStaffId, dateKey: req.body?.dateKey, notes: req.body?.notes },
    req.user
  );
  return res.status(201).json(new ApiResponse(201, { record }, 'Checked in successfully'));
});

export const checkOutHandler = asyncHandler(async (req, res) => {
  const targetStaffId =
    canManageAttendance(req.user) && req.body?.staffId ? req.body.staffId : req.user._id;
  const record = await checkOutStaff({
    staffId: targetStaffId,
    dateKey: req.body?.dateKey,
    notes: req.body?.notes,
  });
  return res.status(200).json(new ApiResponse(200, { record }, 'Checked out successfully'));
});

export const markAttendanceHandler = asyncHandler(async (req, res) => {
  const record = await markAttendance(req.body, req.user);
  return res.status(200).json(new ApiResponse(200, { record }, 'Attendance updated'));
});

export const listAttendanceHandler = asyncHandler(async (req, res) => {
  const query = canManageAttendance(req.user)
    ? req.query
    : { ...req.query, staffId: req.user._id };
  const data = await listAttendance(query);
  return res.status(200).json(new ApiResponse(200, data, 'Attendance records fetched'));
});

export const listLeavesHandler = asyncHandler(async (req, res) => {
  const query = canManageAttendance(req.user)
    ? req.query
    : { ...req.query, staffId: req.user._id };
  const leaves = await listLeaves(query);
  return res.status(200).json(new ApiResponse(200, { leaves }, 'Leave requests fetched'));
});

export const createLeaveHandler = asyncHandler(async (req, res) => {
  const targetStaffId =
    canManageAttendance(req.user) && req.body?.staffId ? req.body.staffId : req.user._id;
  const leave = await createLeave({ ...req.body, staffId: targetStaffId }, req.user);
  return res.status(201).json(new ApiResponse(201, { leave }, 'Leave request submitted'));
});

export const reviewLeaveHandler = asyncHandler(async (req, res) => {
  const leave = await reviewLeave(req.params.id, req.body, req.user);
  return res.status(200).json(new ApiResponse(200, { leave }, 'Leave request reviewed'));
});

export const listSalaryProfilesHandler = asyncHandler(async (_req, res) => {
  const staff = await listStaffWithSalaryProfiles();
  return res.status(200).json(new ApiResponse(200, { staff }, 'Salary profiles fetched'));
});

export const upsertSalaryProfileHandler = asyncHandler(async (req, res) => {
  const profile = await upsertSalaryProfile(req.params.staffId, req.body);
  return res.status(200).json(new ApiResponse(200, { profile }, 'Salary profile saved'));
});

export const generatePayrollHandler = asyncHandler(async (req, res) => {
  const data = await generateMonthlyPayroll(req.body, req.user);
  return res.status(201).json(new ApiResponse(201, data, 'Monthly payroll generated'));
});

export const listPayrollsHandler = asyncHandler(async (req, res) => {
  const query = canManagePayroll(req.user)
    ? req.query
    : { ...req.query, staffId: req.user._id };
  const payrolls = await listPayrolls(query);
  return res.status(200).json(new ApiResponse(200, { payrolls }, 'Payrolls fetched'));
});

export const updatePayrollHandler = asyncHandler(async (req, res) => {
  const payroll = await updatePayroll(req.params.id, req.body);
  return res.status(200).json(new ApiResponse(200, { payroll }, 'Payroll updated'));
});

export const payPayrollHandler = asyncHandler(async (req, res) => {
  const payroll = await payPayroll(req.params.id, req.body, req.user);
  return res.status(200).json(new ApiResponse(200, { payroll }, 'Salary paid & posted to Finance'));
});

export const listAdvancesHandler = asyncHandler(async (req, res) => {
  const data = await listAdvances(req.query);
  return res.status(200).json(new ApiResponse(200, data, 'Salary advances fetched'));
});

export const createAdvanceHandler = asyncHandler(async (req, res) => {
  const advance = await createAdvance(req.body, req.user);
  return res.status(201).json(new ApiResponse(201, { advance }, 'Salary advance issued'));
});

export const repayAdvanceHandler = asyncHandler(async (req, res) => {
  const advance = await repayAdvance(req.params.id, req.body);
  return res.status(200).json(new ApiResponse(200, { advance }, 'Advance repayment recorded'));
});

export const deleteAdvanceHandler = asyncHandler(async (req, res) => {
  const result = await deleteAdvance(req.params.id);
  return res.status(200).json(new ApiResponse(200, result, 'Advance deleted'));
});

export const getStaffFullProfileHandler = asyncHandler(async (req, res) => {
  const data = await getStaffFullProfile360(req.params.staffId);
  return res.status(200).json(new ApiResponse(200, data, 'Staff full profile loaded'));
});
