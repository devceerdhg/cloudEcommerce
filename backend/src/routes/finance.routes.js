import { Router } from 'express';
import {
  createAccountHandler,
  createExpenseHandler,
  createTransferHandler,
  deleteExpenseHandler,
  getAccountsHandler,
  getExpensesHandler,
  getProfitAndLossHandler,
  getTransactionsHandler,
  updateAccountHandler,
  updateExpenseStatusHandler,
} from '../controllers/finance.controller.js';
import { protect, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

router.get('/accounts', requirePermission('finance.view'), getAccountsHandler);
router.post('/accounts', requirePermission('finance.manage'), createAccountHandler);
router.patch('/accounts/:id', requirePermission('finance.manage'), updateAccountHandler);

router.post('/transfers', requirePermission('finance.manage'), createTransferHandler);
router.get('/transactions', requirePermission('finance.view'), getTransactionsHandler);

router.get('/expenses', requirePermission('finance.view'), getExpensesHandler);
router.post('/expenses', requirePermission('finance.manage'), createExpenseHandler);
router.patch('/expenses/:id/status', requirePermission('finance.manage'), updateExpenseStatusHandler);
router.delete('/expenses/:id', requirePermission('finance.manage'), deleteExpenseHandler);

router.get('/pnl', requirePermission('finance.view'), getProfitAndLossHandler);

export default router;
