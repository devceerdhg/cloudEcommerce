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
import { protect, requireAnyPermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(protect, requireStaff);

router.get('/accounts', requireAnyPermission('finance.cashbook_view', 'finance.accounts_manage', 'finance.view'), getAccountsHandler);
router.post('/accounts', requireAnyPermission('finance.accounts_manage', 'finance.manage'), createAccountHandler);
router.patch('/accounts/:id', requireAnyPermission('finance.accounts_manage', 'finance.manage'), updateAccountHandler);

router.post('/transfers', requireAnyPermission('finance.accounts_manage', 'finance.manage'), createTransferHandler);
router.get('/transactions', requireAnyPermission('finance.cashbook_view', 'finance.pnl_view', 'finance.view'), getTransactionsHandler);

router.get('/expenses', requireAnyPermission('finance.cashbook_view', 'finance.expenses_create', 'finance.expenses_approve', 'finance.view'), getExpensesHandler);
router.post('/expenses', requireAnyPermission('finance.expenses_create', 'finance.expenses_approve', 'finance.manage'), createExpenseHandler);
router.patch('/expenses/:id/status', requireAnyPermission('finance.expenses_approve', 'finance.manage'), updateExpenseStatusHandler);
router.delete('/expenses/:id', requireAnyPermission('finance.expenses_approve', 'finance.manage'), deleteExpenseHandler);

router.get('/pnl', requireAnyPermission('finance.pnl_view', 'finance.view'), getProfitAndLossHandler);
router.get('/position', requireAnyPermission('finance.pnl_view', 'finance.cashbook_view', 'finance.view'), getFinancialPositionHandler);

export default router;
