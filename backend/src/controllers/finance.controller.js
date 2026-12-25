import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  createAccount,
  createExpense,
  deleteExpense,
  getFinancialPosition,
  getProfitAndLoss,
  listAccounts,
  listExpenses,
  listTransactions,
  transferBetweenAccounts,
  updateAccount,
  updateExpenseStatus,
} from '../services/finance.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAccountsHandler = asyncHandler(async (_req, res) => {
  const accounts = await listAccounts();
  return res.status(200).json(new ApiResponse(200, { accounts }, 'Finance accounts fetched'));
});

export const createAccountHandler = asyncHandler(async (req, res) => {
  const account = await createAccount(req.body, req.user);
  return res.status(201).json(new ApiResponse(201, { account }, 'Finance account created'));
});

export const updateAccountHandler = asyncHandler(async (req, res) => {
  const account = await updateAccount(req.params.id, req.body);
  return res.status(200).json(new ApiResponse(200, { account }, 'Finance account updated'));
});

export const createTransferHandler = asyncHandler(async (req, res) => {
  const result = await transferBetweenAccounts(req.body, req.user);
  return res.status(201).json(new ApiResponse(201, result, 'Funds transferred'));
});

export const getExpensesHandler = asyncHandler(async (req, res) => {
  const data = await listExpenses(req.query);
  return res.status(200).json(
    new ApiResponse(
      200,
      {
        ...data,
        expenseCategories: EXPENSE_CATEGORIES,
        incomeCategories: INCOME_CATEGORIES,
      },
      'Expenses fetched'
    )
  );
});

export const createExpenseHandler = asyncHandler(async (req, res) => {
  const expense = await createExpense(req.body, req.user);
  return res.status(201).json(new ApiResponse(201, { expense }, 'Finance entry recorded'));
});

export const updateExpenseStatusHandler = asyncHandler(async (req, res) => {
  const expense = await updateExpenseStatus(req.params.id, req.body?.status, req.user);
  return res.status(200).json(new ApiResponse(200, { expense }, 'Expense status updated'));
});

export const deleteExpenseHandler = asyncHandler(async (req, res) => {
  const result = await deleteExpense(req.params.id, req.user);
  return res.status(200).json(new ApiResponse(200, result, 'Expense entry deleted'));
});

export const getTransactionsHandler = asyncHandler(async (req, res) => {
  const transactions = await listTransactions(req.query);
  return res.status(200).json(new ApiResponse(200, { transactions }, 'Cashbook transactions fetched'));
});

export const getProfitAndLossHandler = asyncHandler(async (req, res) => {
  const pnl = await getProfitAndLoss(req.query);
  return res.status(200).json(new ApiResponse(200, { pnl }, 'Profit & Loss report generated'));
});

export const getFinancialPositionHandler = asyncHandler(async (_req, res) => {
  const position = await getFinancialPosition();
  return res.status(200).json(new ApiResponse(200, { position }, 'Financial position generated'));
});
