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
import { protect, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

// Self-service & Attendance
router.get('/my-today', getMyTodayHandler);
router.post('/attendance/check-in', checkInHandler);
router.post('/attendance/check-out', checkOutHandler);
router.get('/attendance', requirePermission('users.manage'), listAttendanceHandler);
router.post('/attendance/mark', requirePermission('users.manage'), markAttendanceHandler);

// Leaves
router.get('/leaves', listLeavesHandler);
router.post('/leaves', createLeaveHandler);
router.patch('/leaves/:id', requirePermission('users.manage'), reviewLeaveHandler);

// Salary Profiles & Payroll
router.get('/salary-profiles', requirePermission('users.manage'), listSalaryProfilesHandler);
router.put('/salary-profiles/:staffId', requirePermission('users.manage'), upsertSalaryProfileHandler);
router.get('/payrolls', requirePermission('users.manage'), listPayrollsHandler);
router.post('/payrolls/generate', requirePermission('users.manage'), generatePayrollHandler);
router.patch('/payrolls/:id', requirePermission('users.manage'), updatePayrollHandler);
router.post('/payrolls/:id/pay', requirePermission('users.manage'), payPayrollHandler);

// Salary Advances & Loans
router.get('/advances', requirePermission('users.manage'), listAdvancesHandler);
router.post('/advances', requirePermission('users.manage'), createAdvanceHandler);
router.post('/advances/:id/repay', requirePermission('users.manage'), repayAdvanceHandler);
router.delete('/advances/:id', requirePermission('users.manage'), deleteAdvanceHandler);

// Complete 360° Staff Profile
router.get('/staff/:staffId/profile', requirePermission('users.manage'), getStaffFullProfileHandler);

export default router;
