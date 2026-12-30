import { Router } from 'express';
import {
  createAccountHandler,
  createExpenseHandler,
  createTransferHandler,
  deleteExpenseHandler,
  getAccountsHandler,
  getExpensesHandler,
  getFinancialPositionHandler,
  getProfitAndLossHandler,
  getTransactionsHandler,
  updateAccountHandler,
  updateExpenseStatusHandler,
} from '../controllers/finance.controller.js';
import { protect, requireAnyPermission, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

router.get('/accounts', requireAnyPermission('finance.cashbook_view', 'finance.accounts_manage'), getAccountsHandler);
router.post('/accounts', requirePermission('finance.accounts_manage'), createAccountHandler);
router.patch('/accounts/:id', requirePermission('finance.accounts_manage'), updateAccountHandler);

router.post('/transfers', requirePermission('finance.accounts_manage'), createTransferHandler);
router.get('/transactions', requireAnyPermission('finance.cashbook_view', 'finance.pnl_view'), getTransactionsHandler);

router.get('/expenses', requireAnyPermission('finance.cashbook_view', 'finance.expenses_create', 'finance.expenses_approve'), getExpensesHandler);
router.post('/expenses', requireAnyPermission('finance.expenses_create', 'finance.expenses_approve'), createExpenseHandler);
router.patch('/expenses/:id/status', requirePermission('finance.expenses_approve'), updateExpenseStatusHandler);
router.delete('/expenses/:id', requirePermission('finance.expenses_approve'), deleteExpenseHandler);

router.get('/pnl', requirePermission('finance.pnl_view'), getProfitAndLossHandler);
router.get('/position', requireAnyPermission('finance.pnl_view', 'finance.cashbook_view'), getFinancialPositionHandler);

export default router;
