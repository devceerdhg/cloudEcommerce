import { Router } from 'express';
import {
  checkInHandler,
  checkOutHandler,
  createAdvanceHandler,
  createLeaveHandler,
  deleteAdvanceHandler,
  generatePayrollHandler,
  getMyTodayHandler,
  getStaffFullProfileHandler,
  listAdvancesHandler,
  listAttendanceHandler,
  listLeavesHandler,
  listPayrollsHandler,
  listSalaryProfilesHandler,
  markAttendanceHandler,
  payPayrollHandler,
  repayAdvanceHandler,
  reviewLeaveHandler,
  updatePayrollHandler,
  upsertSalaryProfileHandler,
} from '../controllers/hr.controller.js';
import { protect, requireAnyPermission, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

// Self-service & Attendance
router.get('/my-today', requireAnyPermission('hr.attendance_own', 'hr.attendance_manage'), getMyTodayHandler);
router.post('/attendance/check-in', requireAnyPermission('hr.attendance_own', 'hr.attendance_manage'), checkInHandler);
router.post('/attendance/check-out', requireAnyPermission('hr.attendance_own', 'hr.attendance_manage'), checkOutHandler);
router.get('/attendance', requireAnyPermission('hr.attendance_own', 'hr.attendance_manage'), listAttendanceHandler);
router.post('/attendance/mark', requirePermission('hr.attendance_manage'), markAttendanceHandler);

// Leaves
router.get('/leaves', requireAnyPermission('hr.attendance_own', 'hr.attendance_manage'), listLeavesHandler);
router.post('/leaves', requireAnyPermission('hr.attendance_own', 'hr.attendance_manage'), createLeaveHandler);
router.patch('/leaves/:id', requirePermission('hr.attendance_manage'), reviewLeaveHandler);

// Salary Profiles & Payroll
router.get('/salary-profiles', requirePermission('hr.payroll_manage'), listSalaryProfilesHandler);
router.put('/salary-profiles/:staffId', requirePermission('hr.payroll_manage'), upsertSalaryProfileHandler);
router.get('/payrolls', requireAnyPermission('hr.payroll_view_own', 'hr.payroll_manage'), listPayrollsHandler);
router.post('/payrolls/generate', requirePermission('hr.payroll_manage'), generatePayrollHandler);
router.patch('/payrolls/:id', requirePermission('hr.payroll_manage'), updatePayrollHandler);
router.post('/payrolls/:id/pay', requirePermission('hr.payroll_manage'), payPayrollHandler);

// Salary Advances & Loans
router.get('/advances', requirePermission('hr.payroll_manage'), listAdvancesHandler);
router.post('/advances', requirePermission('hr.payroll_manage'), createAdvanceHandler);
router.post('/advances/:id/repay', requirePermission('hr.payroll_manage'), repayAdvanceHandler);
router.delete('/advances/:id', requirePermission('hr.payroll_manage'), deleteAdvanceHandler);

// Complete 360° Staff Profile
router.get('/staff/:staffId/profile', requireAnyPermission('staff.view', 'hr.attendance_manage', 'hr.payroll_manage'), getStaffFullProfileHandler);

export default router;
