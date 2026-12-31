import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Download,
  Landmark,
  PackagePlus,
  Plus,
  Receipt,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { courierApi } from '../../api/courier.api';
import { CustomDatePicker, CustomSelect } from '../../components/common/FormControls';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useUrlTab } from '../../hooks/useUrlTab';
import { formatPrice } from '../../utils/formatPrice';
import { useAuthStore } from '../../store/authStore';
import { hasAnyPermission, hasPermission } from '../../utils/permissions';
import { SupplierPurchasePanel } from './components/SupplierPurchasePanel';

const TABS = [
  { id: 'pnl', label: 'Profit & Loss (P&L)', icon: TrendingUp },
  { id: 'position', label: 'Financial Position', icon: Landmark },
  { id: 'expenses', label: 'Expenses & Income', icon: Receipt },
  { id: 'accounts', label: 'Accounts & Transfers', icon: Wallet },
  { id: 'cashbook', label: 'Cashbook Ledger', icon: BookOpen },
  { id: 'suppliers', label: 'Suppliers & Purchases', icon: PackagePlus },
  { id: 'reconciliation', label: 'Courier & Gateway', icon: Landmark },
];

const ACCOUNT_TYPES = [
  { value: 'CASH', label: 'Cash / Petty Cash' },
  { value: 'BANK', label: 'Bank Account' },
  { value: 'MFS', label: 'MFS (bKash / Nagad / Rocket)' },
  { value: 'WALLET', label: 'Settlement Wallet' },
];

const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK', label: 'Bank Transfer' },
  { value: 'MFS', label: 'bKash / Nagad' },
  { value: 'CARD', label: 'Card' },
  { value: 'OTHER', label: 'Other' },
];

function getMonthRange() {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const to = now.toISOString().slice(0, 10);
  return { from, to };
}

const FINANCE_TAB_IDS = ['pnl', 'position', 'expenses', 'accounts', 'cashbook', 'suppliers', 'reconciliation'];

export function AdminFinancePage() {
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const currentUser = useAuthStore((s) => s.user);

  const canViewPnl = hasPermission(currentUser, 'finance.pnl_view');
  const canExportFinance = hasPermission(currentUser, 'finance.export');
  const canCreateExpense = hasPermission(currentUser, 'finance.expenses_create');
  const canApproveExpense = hasPermission(currentUser, 'finance.expenses_approve');
  const canManageAccounts = hasPermission(currentUser, 'finance.accounts_manage');
  const canViewCashbook = hasPermission(currentUser, 'finance.cashbook_view');
  const canViewSuppliers = hasAnyPermission(currentUser, ['suppliers.view', 'suppliers.manage']);
  const canViewSettlements = hasAnyPermission(currentUser, [
    'finance.settlements_view',
    'finance.settlements_reconcile',
  ]);
  const canReconcileSettlements = hasPermission(currentUser, 'finance.settlements_reconcile');
  const canViewExpensesTab =
    canCreateExpense || canApproveExpense || canViewCashbook || canViewPnl;
  const canViewAccountsTab = canManageAccounts || canViewCashbook;

  const visibleTabs = useMemo(
    () =>
      TABS.filter((t) => {
        if (t.id === 'pnl' || t.id === 'position') return canViewPnl;
        if (t.id === 'expenses') return canViewExpensesTab;
        if (t.id === 'accounts') return canViewAccountsTab;
        if (t.id === 'cashbook') return canViewCashbook;
        if (t.id === 'suppliers') return canViewSuppliers;
        if (t.id === 'reconciliation') return canViewSettlements;
        return false;
      }),
    [
      canViewPnl,
      canViewExpensesTab,
      canViewAccountsTab,
      canViewCashbook,
      canViewSuppliers,
      canViewSettlements,
    ]
  );

  const [urlTab, setActiveTab] = useUrlTab(FINANCE_TAB_IDS, visibleTabs[0]?.id || 'pnl');
  const activeTab = visibleTabs.some((t) => t.id === urlTab)
    ? urlTab
    : visibleTabs[0]?.id || '';

  // Date range & basis for P&L
  const defaultRange = useMemo(() => getMonthRange(), []);
  const [pnlFrom, setPnlFrom] = useState(defaultRange.from);
  const [pnlTo, setPnlTo] = useState(defaultRange.to);
  const [dateBasis, setDateBasis] = useState('delivered');

  // Filters for Expenses
  const [expType, setExpType] = useState('');
  const [expStatus, setExpStatus] = useState('');
  const [expSearch, setExpSearch] = useState('');
  const debouncedExpSearch = useDebouncedValue(expSearch, 250);

  // Filters for Cashbook
  const [txAccount, setTxAccount] = useState('');
  const [txType, setTxType] = useState('');

  // Modals
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [entryForm, setEntryForm] = useState(() => ({
    entryType: 'EXPENSE',
    title: '',
    category: 'Office Rent',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    accountId: '',
    paymentMethod: 'CASH',
    vendorOrParty: '',
    referenceNo: '',
    notes: '',
    status: 'APPROVED',
  }));
  const [savingEntry, setSavingEntry] = useState(false);

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountForm, setAccountForm] = useState({
    name: '',
    type: 'BANK',
    bankName: '',
    accountNumber: '',
    openingBalance: '0',
    notes: '',
  });
  const [savingAccount, setSavingAccount] = useState(false);

  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferForm, setTransferForm] = useState(() => ({
    fromAccountId: '',
    toAccountId: '',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    notes: '',
  }));
  const [savingTransfer, setSavingTransfer] = useState(false);

  // Queries
  const { data: accounts = [], isLoading: loadingAccounts } = useQuery({
    queryKey: ['finance', 'accounts'],
    queryFn: () => adminApi.getFinanceAccounts(),
    enabled:
      canManageAccounts ||
      canViewCashbook ||
      canCreateExpense ||
      canApproveExpense ||
      canViewSuppliers ||
      canViewPnl,
  });

  const { data: pnl, isLoading: loadingPnl } = useQuery({
    queryKey: ['finance', 'pnl', pnlFrom, pnlTo, dateBasis],
    queryFn: () => adminApi.getFinancePnl({ from: pnlFrom, to: pnlTo, dateBasis }),
    enabled: canViewPnl && activeTab === 'pnl',
  });

  const { data: position, isLoading: loadingPosition } = useQuery({
    queryKey: ['finance', 'position'],
    queryFn: () => adminApi.getFinancePosition(),
    enabled: canViewPnl && activeTab === 'position',
  });

  const { data: expData, isLoading: loadingExpenses } = useQuery({
    queryKey: ['finance', 'expenses', expType, expStatus, debouncedExpSearch],
    queryFn: () =>
      adminApi.getFinanceExpenses({
        entryType: expType,
        status: expStatus,
        q: debouncedExpSearch,
      }),
    enabled: canViewExpensesTab && activeTab === 'expenses',
  });

  const { data: transactions = [], isLoading: loadingTx } = useQuery({
    queryKey: ['finance', 'transactions', txAccount, txType],
    queryFn: () => adminApi.getFinanceTransactions({ accountId: txAccount, type: txType }),
    enabled: canViewCashbook && activeTab === 'cashbook',
  });

  const { data: ledger, isLoading: ledgerLoading } = useQuery({
    queryKey: ['admin', 'courier-ledger', 'finance-overview'],
    queryFn: () => courierApi.getLedger({ limit: 5 }),
    enabled: canViewSettlements && activeTab === 'reconciliation',
  });

  const { data: analytics } = useQuery({
    queryKey: ['admin', 'analytics', '365d'],
    queryFn: () => adminApi.getAnalytics('365d'),
    enabled: canViewSettlements && activeTab === 'reconciliation',
  });

  const expenses = expData?.expenses || [];
  const expSummary = expData?.summary || {
    approvedExpense: 0,
    approvedIncome: 0,
    pendingCount: 0,
    pendingAmount: 0,
  };
  const expenseCategories = expData?.expenseCategories || [
    'Office Rent',
    'Utilities & Internet',
    'Marketing & Ads',
    'Packaging & Supplies',
    'Staff Salary & Bonus',
    'Transport & Conveyance',
    'Software & Hosting',
    'Food & Refreshment',
    'Maintenance & Repairs',
    'Courier & Return Loss',
    'Other Expense',
  ];
  const incomeCategories = expData?.incomeCategories || [
    'Other Income',
    'Capital Injection',
    'Courier Settlement Deposit',
    'Refund Received',
    'Asset / Scrap Sale',
  ];

  const totalAccountBalance = accounts.reduce((s, a) => s + Number(a.currentBalance || 0), 0);

  const invalidateFinance = () => {
    queryClient.invalidateQueries({ queryKey: ['finance'] });
  };

  const openNewEntryModal = (type = 'EXPENSE') => {
    const defaultAcc = accounts.find((a) => a.isDefault) || accounts[0];
    setEntryForm({
      entryType: type,
      title: '',
      category: type === 'INCOME' ? incomeCategories[0] : expenseCategories[0],
      amount: '',
      date: new Date().toISOString().slice(0, 10),
      accountId: defaultAcc?._id || '',
      paymentMethod: defaultAcc?.type === 'BANK' ? 'BANK' : defaultAcc?.type === 'MFS' ? 'MFS' : 'CASH',
      vendorOrParty: '',
      referenceNo: '',
      notes: '',
      status: canApproveExpense ? 'APPROVED' : 'PENDING',
    });
    setEntryModalOpen(true);
  };

  const handleCreateEntry = async (e) => {
    e.preventDefault();
    if (!entryForm.title.trim() || !(Number(entryForm.amount) > 0)) {
      toast.error('Title and valid amount are required');
      return;
    }
    setSavingEntry(true);
    try {
      await adminApi.createFinanceExpense({
        ...entryForm,
        amount: Number(entryForm.amount),
      });
      toast.success(
        entryForm.entryType === 'INCOME' ? 'Income recorded' : 'Expense recorded'
      );
      setEntryModalOpen(false);
      invalidateFinance();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save entry');
    } finally {
      setSavingEntry(false);
    }
  };

  const handleApproveReject = async (id, status) => {
    try {
      await adminApi.updateFinanceExpenseStatus(id, status);
      toast.success(`Marked as ${status}`);
      invalidateFinance();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDeleteEntry = async (item) => {
    const ok = await confirm({
      title: 'Delete Finance Entry?',
      message: `Delete "${item.title}" (${formatPrice(item.amount)})? Account balance will be reversed if it was approved.`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await adminApi.deleteFinanceExpense(item._id);
      toast.success('Entry deleted and balance updated');
      invalidateFinance();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete entry');
    }
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    if (!accountForm.name.trim()) {
      toast.error('Account name is required');
      return;
    }
    setSavingAccount(true);
    try {
      await adminApi.createFinanceAccount({
        ...accountForm,
        openingBalance: Number(accountForm.openingBalance || 0),
      });
      toast.success('Account created');
      setAccountModalOpen(false);
      setAccountForm({ name: '', type: 'BANK', bankName: '', accountNumber: '', openingBalance: '0', notes: '' });
      invalidateFinance();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create account');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    if (!transferForm.fromAccountId || !transferForm.toAccountId || !(Number(transferForm.amount) > 0)) {
      toast.error('Select both accounts and enter a valid amount');
      return;
    }
    setSavingTransfer(true);
    try {
      await adminApi.transferFinanceFunds({
        ...transferForm,
        amount: Number(transferForm.amount),
      });
      toast.success('Funds transferred');
      setTransferModalOpen(false);
      invalidateFinance();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Transfer failed');
    } finally {
      setSavingTransfer(false);
    }
  };

  // Reconciliation derived data
  const courierSummary = ledger?.summary || {};
  const byCourier = ledger?.byCourier || [];
  const sslMix = (analytics?.paymentMix || []).find((m) => m.method === 'SSLCOMMERZ');
  const sslRevenue = sslMix?.revenue || 0;
  const sslFee = Math.round(sslRevenue * 0.025);
  const sslSettled = Math.max(0, sslRevenue - sslFee);

  const channels = [
    ...(sslRevenue > 0
      ? [
          {
            id: 'sslcommerz',
            channel: 'SSLCommerz (Cards & Mobile Wallets)',
            settled: sslSettled,
            pending: 0,
            fee: sslFee,
            meta: `${sslMix?.orders || 0} online orders`,
            link: '/admin/payments',
          },
        ]
      : []),
    ...byCourier.map((c) => ({
      id: `courier-${c.courierId}`,
      channel: `${c.courierName} (COD Courier)`,
      settled: c.settledAmount,
      pending: c.pendingPayout,
      fee: c.deliveryCharges + c.codFees,
      meta: `${c.parcels} parcels · ${c.delivered} delivered`,
      link: '/admin/couriers',
    })),
  ];

  const handleExportPnl = () => {
    if (!pnl) return;
    const rows = [
      ['Metric', 'Amount (BDT)'],
      ['Period From', pnlFrom],
      ['Period To', pnlTo],
      ['Delivered Order Revenue', pnl.revenue.deliveredRevenue],
      ['Cost of Goods Sold (COGS)', pnl.costs.cogs],
      ['Gross Profit', pnl.profit.grossProfit],
      ['Other Income', pnl.revenue.otherIncome],
      ['Courier & Gateway Fees', pnl.costs.totalOrderCharges],
      ['Operating Expenses', pnl.costs.operatingExpenses],
      ['Net Profit / Loss', pnl.profit.netProfit],
      [],
      ['Expense Category', 'Amount (BDT)'],
      ...(pnl.expenseBreakdown || []).map((b) => [`"${b.category}"`, b.amount]),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `profit-loss-${pnlFrom}-to-${pnlTo}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('P&L report exported');
  };

  return (
    <div className="min-w-0 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Office Finance, Expenses &amp; P&amp;L
          </h1>
          <p className="text-xs text-slate-500">
            Cash/Bank/MFS accounts, office expenses, other income, cashbook ledger &amp; Net Profit/Loss
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCreateExpense && (
            <>
              <button
                type="button"
                onClick={() => openNewEntryModal('EXPENSE')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <Plus className="h-3.5 w-3.5" /> Add Expense
              </button>
              <button
                type="button"
                onClick={() => openNewEntryModal('INCOME')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" /> Add Income
              </button>
            </>
          )}
          {canManageAccounts && (
            <button
              type="button"
              onClick={() => {
                setTransferForm({
                  fromAccountId: accounts[0]?._id || '',
                  toAccountId: accounts[1]?._id || '',
                  amount: '',
                  date: new Date().toISOString().slice(0, 10),
                  notes: '',
                });
                setTransferModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" /> Transfer
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto border-b border-slate-200 px-4 pb-2 sm:mx-0 sm:px-0">
        {visibleTabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PROFIT & LOSS */}
      {activeTab === 'pnl' && (
        <div className="space-y-6">
          {/* Date Controls */}
          <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex w-full flex-wrap items-end gap-3 sm:w-auto">
              <div className="w-full sm:w-44">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">From Date</label>
                <CustomDatePicker value={pnlFrom} onChange={setPnlFrom} />
              </div>
              <div className="w-full sm:w-44">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">To Date</label>
                <CustomDatePicker value={pnlTo} onChange={setPnlTo} />
              </div>
              <div className="w-full sm:w-44">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">Date Basis</label>
                <CustomSelect
                  value={dateBasis}
                  onChange={setDateBasis}
                  options={[
                    { value: 'delivered', label: 'Delivery Date (Accrual)' },
                    { value: 'created', label: 'Order Placed Date' },
                  ]}
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  {
                    label: 'This Month',
                    apply: () => {
                      const r = getMonthRange();
                      setPnlFrom(r.from);
                      setPnlTo(r.to);
                    },
                  },
                  {
                    label: 'Last 30d',
                    apply: () => {
                      const end = new Date();
                      const start = new Date(end.getTime() - 29 * 86400000);
                      setPnlFrom(start.toISOString().slice(0, 10));
                      setPnlTo(end.toISOString().slice(0, 10));
                    },
                  },
                  {
                    label: 'This Year',
                    apply: () => {
                      const now = new Date();
                      setPnlFrom(`${now.getFullYear()}-01-01`);
                      setPnlTo(now.toISOString().slice(0, 10));
                    },
                  },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={preset.apply}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {canExportFinance && (
              <button
                type="button"
                onClick={handleExportPnl}
                disabled={!pnl}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 sm:w-auto"
              >
                <Download className="h-3.5 w-3.5" /> Export P&amp;L CSV
              </button>
            )}
          </div>

          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Delivered Sales Revenue</p>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {loadingPnl ? '...' : formatPrice(pnl?.revenue?.deliveredRevenue || 0)}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                {pnl?.revenue?.deliveredOrdersCount || 0} delivered · Active pipeline:{' '}
                {formatPrice(pnl?.revenue?.activePipelineRevenue || 0)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Gross Profit (Sales − COGS)</p>
              <p className="mt-2 text-2xl font-bold text-indigo-700 tabular-nums">
                {loadingPnl ? '...' : formatPrice(pnl?.profit?.grossProfit || 0)}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                COGS: {formatPrice(pnl?.costs?.cogs || 0)} · Margin {pnl?.profit?.grossMarginPct || 0}%
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Operating + Order Expenses</p>
              <p className="mt-2 text-2xl font-bold text-rose-600 tabular-nums">
                {loadingPnl
                  ? '...'
                  : formatPrice(
                      (pnl?.costs?.operatingExpenses || 0) + (pnl?.costs?.totalOrderCharges || 0)
                    )}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Office: {formatPrice(pnl?.costs?.operatingExpenses || 0)} · Courier/Fee:{' '}
                {formatPrice(pnl?.costs?.totalOrderCharges || 0)}
              </p>
            </div>

            <div
              className={`rounded-2xl border p-5 ${
                (pnl?.profit?.netProfit || 0) >= 0
                  ? 'border-emerald-200 bg-emerald-50/50'
                  : 'border-rose-200 bg-rose-50/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-700">Net Profit / Loss</p>
                {(pnl?.profit?.netProfit || 0) >= 0 ? (
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-rose-600" />
                )}
              </div>
              <p
                className={`mt-2 text-2xl font-bold tabular-nums ${
                  (pnl?.profit?.netProfit || 0) >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {loadingPnl ? '...' : formatPrice(pnl?.profit?.netProfit || 0)}
              </p>
              <p className="mt-1 text-[11px] text-slate-600">
                Net Margin: {pnl?.profit?.netMarginPct || 0}% · Total Cash/Bank:{' '}
                {formatPrice(totalAccountBalance)}
              </p>
            </div>
          </div>

          {/* Detailed P&L + Category Breakdown */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
                <h2 className="text-sm font-bold text-slate-900">Income &amp; Expenditure Statement</h2>
              </div>
              <div className="divide-y divide-slate-100 px-4 text-xs sm:px-6">
                {[
                  { label: 'Delivered Order Sales', val: pnl?.revenue?.deliveredRevenue || 0, cls: 'font-semibold text-slate-900' },
                  ...(pnl?.revenue?.rmaRefundTotal > 0
                    ? [{ label: '(-) RMA Customer Refunds', val: -pnl.revenue.rmaRefundTotal, cls: 'text-rose-600' }]
                    : []),
                  { label: '(-) Cost of Goods Sold (COGS)', val: -(pnl?.costs?.cogs || 0), cls: 'text-rose-600' },
                  ...(pnl?.costs?.damageWriteOffLoss > 0
                    ? [{ label: '(-) Damaged Inventory Write-off', val: -pnl.costs.damageWriteOffLoss, cls: 'text-rose-600' }]
                    : []),
                  { label: '= Gross Profit', val: pnl?.profit?.grossProfit || 0, cls: 'font-bold text-indigo-700 bg-indigo-50/40 -mx-4 px-4 sm:-mx-6 sm:px-6' },
                  { label: '(+) Other Operating Income', val: pnl?.revenue?.otherIncome || 0, cls: 'text-emerald-700' },
                  { label: '(-) Courier Delivery & COD Fees', val: -((pnl?.costs?.courierDeliveryFees || 0) + (pnl?.costs?.courierCodFees || 0)), cls: 'text-rose-600' },
                  ...(pnl?.costs?.courierReturnLoss > 0
                    ? [{ label: '(-) Courier Return / RTO Loss', val: -pnl.costs.courierReturnLoss, cls: 'text-rose-600' }]
                    : []),
                  { label: '(-) Payment Gateway Fees', val: -(pnl?.costs?.gatewayFees || 0), cls: 'text-rose-600' },
                  ...(pnl?.costs?.packagingCostTotal > 0
                    ? [{ label: '(-) Order Packaging Costs', val: -pnl.costs.packagingCostTotal, cls: 'text-rose-600' }]
                    : []),
                  { label: '(-) Office & Operating Expenses', val: -(pnl?.costs?.operatingExpenses || 0), cls: 'text-rose-600' },
                  {
                    label: '= Net Profit / (Loss)',
                    val: pnl?.profit?.netProfit || 0,
                    cls: `font-bold text-sm -mx-4 px-4 sm:-mx-6 sm:px-6 ${
                      (pnl?.profit?.netProfit || 0) >= 0
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    }`,
                  },
                ].map((row) => (
                  <div key={row.label} className={`flex items-center justify-between gap-3 py-3 ${row.cls}`}>
                    <span>{row.label}</span>
                    <span className="shrink-0 whitespace-nowrap tabular-nums">{formatPrice(row.val)}</span>
                  </div>
                ))}
              </div>
              {((pnl?.costs?.excludedNonPnlExpense || 0) > 0 || (pnl?.costs?.excludedNonPnlIncome || 0) > 0) && (
                <div className="border-t border-sky-100 bg-sky-50/70 px-4 py-2.5 text-[11px] text-sky-900 sm:px-6">
                  <strong>Double-Count Guard Active:</strong> Excluded Non-P&amp;L cashflows — Purchases/Payables/Advances:{' '}
                  <strong>{formatPrice(pnl?.costs?.excludedNonPnlExpense || 0)}</strong> · Capital/Settlement Deposits:{' '}
                  <strong>{formatPrice(pnl?.costs?.excludedNonPnlIncome || 0)}</strong>.
                </div>
              )}
              {pnl?.costs?.itemsMissingCost > 0 && (
                <div className="border-t border-amber-100 bg-amber-50/70 px-4 py-2.5 text-[11px] text-amber-800 sm:px-6">
                  Note: {pnl.costs.itemsMissingCost} sold item(s) had no Cost Price (<code>costPrice</code>) set, so their COGS counted as ৳0.
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-6 py-4">
                <h2 className="text-sm font-bold text-slate-900">Operating Expenses by Category</h2>
              </div>
              <div className="p-6">
                {!pnl?.expenseBreakdown?.length ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    No approved expenses recorded in this period.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {pnl.expenseBreakdown.map((item) => {
                      const pct =
                        pnl.costs.operatingExpenses > 0
                          ? Math.round((item.amount / pnl.costs.operatingExpenses) * 100)
                          : 0;
                      return (
                        <div key={item.category} className="space-y-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-800">{item.category}</span>
                            <span className="font-bold text-slate-900 tabular-nums">
                              {formatPrice(item.amount)} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-rose-500"
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: FINANCIAL POSITION (MINI BALANCE SHEET) */}
      {activeTab === 'position' && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5">
              <p className="text-xs font-semibold text-emerald-800">Total Liquid &amp; Working Assets</p>
              <p className="mt-2 text-2xl font-bold text-emerald-900 tabular-nums">
                {loadingPosition ? '...' : formatPrice(position?.assets?.totalAssets || 0)}
              </p>
              <p className="mt-1 text-[11px] text-emerald-700">Cash + Stock (WAC) + Receivables</p>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-5">
              <p className="text-xs font-semibold text-rose-800">Total Liabilities &amp; Payables</p>
              <p className="mt-2 text-2xl font-bold text-rose-900 tabular-nums">
                {loadingPosition ? '...' : formatPrice(position?.liabilities?.totalLiabilities || 0)}
              </p>
              <p className="mt-1 text-[11px] text-rose-700">Suppliers + Bills + Payroll + Store Credit</p>
            </div>
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5">
              <p className="text-xs font-semibold text-indigo-800">Net Working Capital</p>
              <p className="mt-2 text-2xl font-bold text-indigo-900 tabular-nums">
                {loadingPosition ? '...' : formatPrice(position?.netWorkingCapital || 0)}
              </p>
              <p className="mt-1 text-[11px] text-indigo-700">Assets minus Liabilities</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
                <h2 className="text-sm font-bold text-slate-900">Assets &amp; Receivables</h2>
              </div>
              <div className="divide-y divide-slate-100 px-4 text-xs sm:px-6">
                {[
                  { label: 'Cash, Bank & MFS Balances', val: position?.assets?.cashAndBank || 0 },
                  { label: 'Inventory Asset Value (at WAC Cost)', val: position?.assets?.inventoryValue || 0 },
                  {
                    label: `Pending Courier COD (${position?.assets?.courierReceivableCount || 0} parcels)`,
                    val: position?.assets?.courierReceivable || 0,
                  },
                  { label: 'Recoverable Staff Salary Advances', val: position?.assets?.staffAdvancesReceivable || 0 },
                  { label: '= Total Assets', val: position?.assets?.totalAssets || 0, bold: true },
                ].map((r) => (
                  <div
                    key={r.label}
                    className={`flex items-center justify-between gap-3 py-3 ${r.bold ? 'bg-emerald-50/50 -mx-4 px-4 font-bold text-emerald-800 sm:-mx-6 sm:px-6' : 'text-slate-700'}`}
                  >
                    <span>{r.label}</span>
                    <span className="shrink-0 whitespace-nowrap tabular-nums">{formatPrice(r.val)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
                <h2 className="text-sm font-bold text-slate-900">Liabilities &amp; Payables</h2>
              </div>
              <div className="divide-y divide-slate-100 px-4 text-xs sm:px-6">
                {[
                  { label: 'Supplier PO Payables (Current Due)', val: position?.liabilities?.supplierPayables || 0 },
                  { label: 'Other Unpaid Bills (Utility / Vendor)', val: position?.liabilities?.otherBillsPayable || 0 },
                  { label: 'Unpaid Staff Payroll (Draft / Approved)', val: position?.liabilities?.unpaidPayrollTotal || 0 },
                  { label: 'Customer Store Credit Liability', val: position?.liabilities?.customerStoreCredit || 0 },
                  { label: '= Total Liabilities', val: position?.liabilities?.totalLiabilities || 0, bold: true },
                ].map((r) => (
                  <div
                    key={r.label}
                    className={`flex items-center justify-between gap-3 py-3 ${r.bold ? 'bg-rose-50/50 -mx-4 px-4 font-bold text-rose-800 sm:-mx-6 sm:px-6' : 'text-slate-700'}`}
                  >
                    <span>{r.label}</span>
                    <span className="shrink-0 whitespace-nowrap tabular-nums">{formatPrice(r.val)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: EXPENSES & INCOME */}
      {activeTab === 'expenses' && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Approved Expenses (Filtered)</p>
              <p className="mt-1.5 text-xl font-bold text-rose-600 tabular-nums">
                {formatPrice(expSummary.approvedExpense)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Approved Other Income</p>
              <p className="mt-1.5 text-xl font-bold text-emerald-700 tabular-nums">
                {formatPrice(expSummary.approvedIncome)}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
              <p className="text-xs font-medium text-amber-800">Pending Approval</p>
              <p className="mt-1.5 text-xl font-bold text-amber-700 tabular-nums">
                {expSummary.pendingCount} ({formatPrice(expSummary.pendingAmount)})
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
            <div className="relative col-span-2 sm:min-w-[200px] sm:flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={expSearch}
                onChange={(e) => setExpSearch(e.target.value)}
                placeholder="Search title, vendor, ref..."
                className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-9 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
            <div className="w-full sm:w-40">
              <CustomSelect
                value={expType}
                onChange={setExpType}
                options={[
                  { value: '', label: 'All Types' },
                  { value: 'EXPENSE', label: 'Expenses Only' },
                  { value: 'INCOME', label: 'Income Only' },
                ]}
              />
            </div>
            <div className="w-full sm:w-40">
              <CustomSelect
                value={expStatus}
                onChange={setExpStatus}
                options={[
                  { value: '', label: 'All Status' },
                  { value: 'APPROVED', label: 'Approved' },
                  { value: 'PENDING', label: 'Pending' },
                  { value: 'REJECTED', label: 'Rejected' },
                ]}
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {/* Mobile card view */}
            <div className="divide-y divide-slate-100 md:hidden">
              {loadingExpenses ? (
                <div className="px-4 py-8 text-center text-xs text-slate-400">Loading entries...</div>
              ) : expenses.length === 0 ? (
                <div className="px-4 py-10 text-center text-xs text-slate-400">
                  No expenses or income entries recorded yet.
                </div>
              ) : (
                expenses.map((item) => (
                  <div key={item._id} className="space-y-2 p-4 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900">{item.title}</p>
                        {(item.vendorOrParty || item.referenceNo) && (
                          <p className="truncate text-[10px] text-slate-400">
                            {item.vendorOrParty} {item.referenceNo ? `· #${item.referenceNo}` : ''}
                          </p>
                        )}
                      </div>
                      <p
                        className={`shrink-0 font-bold tabular-nums ${
                          item.entryType === 'INCOME' ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {item.entryType === 'INCOME' ? '+' : '-'}
                        {formatPrice(item.amount)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="tabular-nums">{new Date(item.date).toLocaleDateString()}</span>
                        <span>· {item.category}</span>
                        <span>· {item.accountId?.name || '—'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            item.status === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : item.status === 'PENDING'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {item.status}
                        </span>
                        {canApproveExpense && item.status === 'PENDING' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleApproveReject(item._id, 'APPROVED')}
                              title="Approve"
                              className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApproveReject(item._id, 'REJECTED')}
                              title="Reject"
                              className="rounded-lg bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                        {canApproveExpense && (
                          <button
                            type="button"
                            onClick={() => handleDeleteEntry(item)}
                            title="Delete"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Title &amp; Party</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3">Account</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingExpenses ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                        Loading entries...
                      </td>
                    </tr>
                  ) : expenses.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                        No expenses or income entries recorded yet.
                      </td>
                    </tr>
                  ) : (
                    expenses.map((item) => (
                      <tr key={item._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 text-slate-500 tabular-nums">
                          {new Date(item.date).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-900">{item.title}</p>
                          {(item.vendorOrParty || item.referenceNo) && (
                            <p className="text-[10px] text-slate-400">
                              {item.vendorOrParty} {item.referenceNo ? `· #${item.referenceNo}` : ''}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-3 text-slate-600">{item.category}</td>
                        <td className="px-5 py-3 text-slate-600">
                          {item.accountId?.name || '—'}
                        </td>
                        <td
                          className={`px-5 py-3 font-bold tabular-nums ${
                            item.entryType === 'INCOME' ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {item.entryType === 'INCOME' ? '+' : '-'}
                          {formatPrice(item.amount)}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              item.status === 'APPROVED'
                                ? 'bg-emerald-50 text-emerald-700'
                                : item.status === 'PENDING'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {canApproveExpense && item.status === 'PENDING' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleApproveReject(item._id, 'APPROVED')}
                                  title="Approve"
                                  className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleApproveReject(item._id, 'REJECTED')}
                                  title="Reject"
                                  className="rounded-lg bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                            {canApproveExpense && (
                              <button
                                type="button"
                                onClick={() => handleDeleteEntry(item)}
                                title="Delete"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ACCOUNTS & TRANSFERS */}
      {activeTab === 'accounts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 px-5 py-3">
              <span className="text-xs font-medium text-indigo-800">Total Liquid Balance: </span>
              <span className="text-lg font-bold text-indigo-950 tabular-nums">
                {formatPrice(totalAccountBalance)}
              </span>
            </div>
            {canManageAccounts && (
              <button
                type="button"
                onClick={() => setAccountModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
              >
                <Plus className="h-3.5 w-3.5" /> Add Cash / Bank / MFS Account
              </button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {loadingAccounts ? (
              <p className="col-span-full py-8 text-center text-xs text-slate-400">Loading accounts...</p>
            ) : (
              accounts.map((acc) => (
                <div
                  key={acc._id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                        {acc.type}
                      </span>
                      {acc.isDefault && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          Default
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 text-sm font-bold text-slate-900">{acc.name}</h3>
                    {(acc.bankName || acc.accountNumber) && (
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                        {acc.bankName} {acc.accountNumber ? `· ${acc.accountNumber}` : ''}
                      </p>
                    )}
                    {acc.notes && <p className="mt-1 text-[11px] text-slate-400">{acc.notes}</p>}
                  </div>
                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Current Balance
                    </p>
                    <p
                      className={`mt-0.5 text-xl font-bold tabular-nums ${
                        acc.currentBalance >= 0 ? 'text-slate-900' : 'text-rose-600'
                      }`}
                    >
                      {formatPrice(acc.currentBalance)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 4: CASHBOOK LEDGER */}
      {activeTab === 'cashbook' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
            <div className="w-full sm:w-56">
              <CustomSelect
                value={txAccount}
                onChange={setTxAccount}
                options={[
                  { value: '', label: 'All Accounts' },
                  ...accounts.map((a) => ({ value: a._id, label: `${a.name} (${a.type})` })),
                ]}
              />
            </div>
            <div className="w-full sm:w-44">
              <CustomSelect
                value={txType}
                onChange={setTxType}
                options={[
                  { value: '', label: 'All Transactions' },
                  { value: 'INCOME', label: 'Income' },
                  { value: 'EXPENSE', label: 'Expense' },
                  { value: 'TRANSFER_IN', label: 'Transfer In' },
                  { value: 'TRANSFER_OUT', label: 'Transfer Out' },
                  { value: 'OPENING', label: 'Opening Balance' },
                  { value: 'ADJUSTMENT', label: 'Adjustment' },
                ]}
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {/* Mobile card view */}
            <div className="divide-y divide-slate-100 md:hidden">
              {loadingTx ? (
                <div className="px-4 py-8 text-center text-xs text-slate-400">Loading cashbook...</div>
              ) : transactions.length === 0 ? (
                <div className="px-4 py-10 text-center text-xs text-slate-400">
                  No transactions recorded yet.
                </div>
              ) : (
                transactions.map((tx) => {
                  const isCredit = ['INCOME', 'TRANSFER_IN', 'OPENING'].includes(tx.type);
                  return (
                    <div key={tx._id} className="space-y-2 p-4 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                isCredit ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {tx.type}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-700">
                              {tx.accountId?.name || '—'}
                            </span>
                          </div>
                          <p className="mt-1 font-medium text-slate-800">{tx.description}</p>
                        </div>
                        <p
                          className={`shrink-0 font-bold tabular-nums ${
                            isCredit ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {isCredit ? '+' : '-'}
                          {formatPrice(tx.amount)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span>
                          {new Date(tx.date).toLocaleDateString()}
                          {tx.category ? ` · ${tx.category}` : ''}
                        </span>
                        <span>
                          Bal: <strong className="tabular-nums text-slate-800">{formatPrice(tx.balanceAfter)}</strong>
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Account</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Description</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3 text-right">Balance After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingTx ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                        Loading cashbook...
                      </td>
                    </tr>
                  ) : transactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                        No transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    transactions.map((tx) => {
                      const isCredit = ['INCOME', 'TRANSFER_IN', 'OPENING'].includes(tx.type);
                      return (
                        <tr key={tx._id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3 text-slate-500 tabular-nums">
                            {new Date(tx.date).toLocaleDateString()}
                          </td>
                          <td className="px-5 py-3 font-semibold text-slate-900">
                            {tx.accountId?.name || '—'}
                          </td>
                          <td className="px-5 py-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                isCredit
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {tx.type}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-slate-700">
                            <p className="font-medium">{tx.description}</p>
                            {tx.category && <p className="text-[10px] text-slate-400">{tx.category}</p>}
                          </td>
                          <td
                            className={`px-5 py-3 font-bold tabular-nums ${
                              isCredit ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {isCredit ? '+' : '-'}
                            {formatPrice(tx.amount)}
                          </td>
                          <td className="px-5 py-3 text-right font-semibold text-slate-900 tabular-nums">
                            {formatPrice(tx.balanceAfter)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SUPPLIERS & PURCHASES */}
      {activeTab === 'suppliers' && <SupplierPurchasePanel accounts={accounts} />}

      {/* TAB 6: COURIER & GATEWAY RECONCILIATION */}
      {activeTab === 'reconciliation' && (
        <div className="space-y-6">
          {canReconcileSettlements && (
            <div className="flex justify-end">
              <Link
                to="/admin/couriers"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
              >
                Manage Courier Settlements <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-4 sm:px-6">
              <Landmark className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">Channel Reconciliation</h2>
            </div>

            {/* Mobile card view */}
            <div className="divide-y divide-slate-100 md:hidden">
              {ledgerLoading ? (
                <div className="px-4 py-8 text-center text-xs text-slate-400">
                  Loading reconciliation data...
                </div>
              ) : channels.length === 0 ? (
                <div className="px-4 py-10 text-center text-xs text-slate-400">
                  No courier or online payment settlements recorded yet.
                </div>
              ) : (
                channels.map((row) => (
                  <div key={row.id} className="space-y-2 p-4 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <Link to={row.link} className="font-semibold text-slate-900 hover:text-indigo-600 hover:underline">
                        {row.channel}
                      </Link>
                      <span className="text-[11px] text-slate-500">{row.meta}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-[11px]">
                      <div>
                        <p className="text-slate-400">Settled</p>
                        <p className="font-semibold tabular-nums text-emerald-700">{formatPrice(row.settled)}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Pending</p>
                        <p className="font-semibold tabular-nums text-amber-600">{formatPrice(row.pending)}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Fees</p>
                        <p className="tabular-nums text-slate-600">{formatPrice(row.fee)}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Channel</th>
                    <th className="px-6 py-3">Settled</th>
                    <th className="px-6 py-3">Pending Payout</th>
                    <th className="px-6 py-3">Fees &amp; Charges</th>
                    <th className="px-6 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ledgerLoading ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                        Loading reconciliation data...
                      </td>
                    </tr>
                  ) : channels.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-slate-400">
                        No courier or online payment settlements recorded yet.
                      </td>
                    </tr>
                  ) : (
                    channels.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3.5 font-semibold text-slate-900">
                          <Link to={row.link} className="hover:text-indigo-600 hover:underline">
                            {row.channel}
                          </Link>
                        </td>
                        <td className="px-6 py-3.5 font-semibold text-emerald-700 tabular-nums">
                          {formatPrice(row.settled)}
                        </td>
                        <td className="px-6 py-3.5 font-semibold text-amber-600 tabular-nums">
                          {formatPrice(row.pending)}
                        </td>
                        <td className="px-6 py-3.5 text-slate-500 tabular-nums">
                          {formatPrice(row.fee)}
                        </td>
                        <td className="px-6 py-3.5 text-right text-slate-600">{row.meta}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
          {courierSummary.totalPending > 0 && (
            <p className="text-xs text-slate-500">
              Pending courier COD payouts: {formatPrice(courierSummary.totalPending)}
            </p>
          )}
        </div>
      )}

      {/* MODAL: ADD EXPENSE / INCOME */}
      {entryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div
            className="animate-backdrop-in fixed inset-0 bg-slate-900/50"
            onClick={() => setEntryModalOpen(false)}
          />
          <form
            onSubmit={handleCreateEntry}
            className="animate-modal-pop relative max-h-[calc(100dvh-1.5rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {entryForm.entryType === 'INCOME' ? 'Record Other Income' : 'Record Office Expense'}
              </h3>
              <button
                type="button"
                onClick={() => setEntryModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3 text-xs sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold text-slate-700">Title / Description *</label>
                <input
                  required
                  value={entryForm.title}
                  onChange={(e) => setEntryForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. Dhaka Office Rent - December"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Category *</label>
                <CustomSelect
                  value={entryForm.category}
                  onChange={(val) => setEntryForm((p) => ({ ...p, category: val }))}
                  options={(entryForm.entryType === 'INCOME' ? incomeCategories : expenseCategories).map(
                    (c) => ({ value: c, label: c })
                  )}
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Amount (BDT) *</label>
                <input
                  required
                  type="number"
                  min="1"
                  step="any"
                  value={entryForm.amount}
                  onChange={(e) => setEntryForm((p) => ({ ...p, amount: e.target.value }))}
                  placeholder="0"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Account *</label>
                <CustomSelect
                  value={entryForm.accountId}
                  onChange={(val) => setEntryForm((p) => ({ ...p, accountId: val }))}
                  options={accounts.map((a) => ({
                    value: a._id,
                    label: `${a.name} (${formatPrice(a.currentBalance)})`,
                  }))}
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Date</label>
                <CustomDatePicker
                  value={entryForm.date}
                  onChange={(val) => setEntryForm((p) => ({ ...p, date: val }))}
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Payment Method</label>
                <CustomSelect
                  value={entryForm.paymentMethod}
                  onChange={(val) => setEntryForm((p) => ({ ...p, paymentMethod: val }))}
                  options={PAYMENT_METHODS}
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Approval Status</label>
                <CustomSelect
                  value={canApproveExpense ? entryForm.status : 'PENDING'}
                  onChange={(val) => setEntryForm((p) => ({ ...p, status: val }))}
                  options={
                    canApproveExpense
                      ? [
                          { value: 'APPROVED', label: 'Approved (Post Now)' },
                          { value: 'PENDING', label: 'Pending Review' },
                        ]
                      : [{ value: 'PENDING', label: 'Pending Review' }]
                  }
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Vendor / Party</label>
                <input
                  value={entryForm.vendorOrParty}
                  onChange={(e) => setEntryForm((p) => ({ ...p, vendorOrParty: e.target.value }))}
                  placeholder="Optional"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Voucher / Ref #</label>
                <input
                  value={entryForm.referenceNo}
                  onChange={(e) => setEntryForm((p) => ({ ...p, referenceNo: e.target.value }))}
                  placeholder="Optional"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold text-slate-700">Notes</label>
                <textarea
                  rows={2}
                  value={entryForm.notes}
                  onChange={(e) => setEntryForm((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEntryModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEntry}
                className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
              >
                {savingEntry ? 'Saving...' : 'Save Entry'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ADD ACCOUNT */}
      {accountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div
            className="animate-backdrop-in fixed inset-0 bg-slate-900/50"
            onClick={() => setAccountModalOpen(false)}
          />
          <form
            onSubmit={handleCreateAccount}
            className="animate-modal-pop relative max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">New Cash / Bank / MFS Account</h3>
              <button
                type="button"
                onClick={() => setAccountModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Account Name *</label>
                <input
                  required
                  value={accountForm.name}
                  onChange={(e) => setAccountForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Dutch-Bangla Bank"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Type</label>
                  <CustomSelect
                    value={accountForm.type}
                    onChange={(val) => setAccountForm((p) => ({ ...p, type: val }))}
                    options={ACCOUNT_TYPES}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Opening Balance</label>
                  <input
                    type="number"
                    value={accountForm.openingBalance}
                    onChange={(e) => setAccountForm((p) => ({ ...p, openingBalance: e.target.value }))}
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Bank / Provider</label>
                  <input
                    value={accountForm.bankName}
                    onChange={(e) => setAccountForm((p) => ({ ...p, bankName: e.target.value }))}
                    placeholder="Optional"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Account / Phone #</label>
                  <input
                    value={accountForm.accountNumber}
                    onChange={(e) => setAccountForm((p) => ({ ...p, accountNumber: e.target.value }))}
                    placeholder="Optional"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAccountModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingAccount}
                className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
              >
                {savingAccount ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: TRANSFER FUNDS */}
      {transferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div
            className="animate-backdrop-in fixed inset-0 bg-slate-900/50"
            onClick={() => setTransferModalOpen(false)}
          />
          <form
            onSubmit={handleTransfer}
            className="animate-modal-pop relative max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Transfer Between Accounts</h3>
              <button
                type="button"
                onClick={() => setTransferModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">From Account</label>
                <CustomSelect
                  value={transferForm.fromAccountId}
                  onChange={(val) => setTransferForm((p) => ({ ...p, fromAccountId: val }))}
                  options={accounts.map((a) => ({
                    value: a._id,
                    label: `${a.name} (${formatPrice(a.currentBalance)})`,
                  }))}
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">To Account</label>
                <CustomSelect
                  value={transferForm.toAccountId}
                  onChange={(val) => setTransferForm((p) => ({ ...p, toAccountId: val }))}
                  options={accounts.map((a) => ({
                    value: a._id,
                    label: `${a.name} (${formatPrice(a.currentBalance)})`,
                  }))}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Amount (BDT)</label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="any"
                    value={transferForm.amount}
                    onChange={(e) => setTransferForm((p) => ({ ...p, amount: e.target.value }))}
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Date</label>
                  <CustomDatePicker
                    value={transferForm.date}
                    onChange={(val) => setTransferForm((p) => ({ ...p, date: val }))}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Notes</label>
                <input
                  value={transferForm.notes}
                  onChange={(e) => setTransferForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="e.g. Cash withdrawal for office petty cash"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTransferModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingTransfer}
                className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
              >
                {savingTransfer ? 'Transferring...' : 'Transfer Funds'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
