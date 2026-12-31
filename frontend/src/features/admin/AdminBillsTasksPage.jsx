import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Receipt,
  CheckSquare,
  Plus,
  Trash2,
  X,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Calendar,
  ExternalLink,
  Link2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axios';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { useUrlTab } from '../../hooks/useUrlTab';
import { formatPrice } from '../../utils/formatPrice';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';

const BILL_STATUS_CLS = {
  PAID: 'bg-emerald-50 text-emerald-700',
  PARTIAL: 'bg-amber-50 text-amber-700',
  UNPAID: 'bg-slate-100 text-slate-700',
  OVERDUE: 'bg-rose-50 text-rose-700',
};

const PRIORITY_CLS = {
  URGENT: 'bg-rose-50 text-rose-700',
  HIGH: 'bg-amber-50 text-amber-700',
  MEDIUM: 'bg-sky-50 text-sky-700',
  LOW: 'bg-slate-100 text-slate-600',
};

const BILLS_TAB_IDS = ['bills', 'tasks'];

export function AdminBillsTasksPage() {
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const currentUser = useAuthStore((s) => s.user);
  const canManageBills = hasPermission(currentUser, 'finance.due_bills_manage');
  const canTasksOwn = hasPermission(currentUser, 'tasks.own');
  const canTasksManageAll = hasPermission(currentUser, 'tasks.manage_all');
  const canViewTasks = canTasksOwn || canTasksManageAll;

  const [urlTab, setActiveTab] = useUrlTab(BILLS_TAB_IDS, canManageBills ? 'bills' : 'tasks');
  const activeTab =
    urlTab === 'bills' && !canManageBills
      ? canViewTasks
        ? 'tasks'
        : ''
      : urlTab === 'tasks' && !canViewTasks
        ? canManageBills
          ? 'bills'
          : ''
        : urlTab;

  // Bills state
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [billForm, setBillForm] = useState({
    supplierId: '',
    partyName: '',
    partyPhone: '',
    partyType: 'SUPPLIER',
    title: '',
    totalAmount: '',
    paidAmount: '0',
    dueDate: '',
    notes: '',
    syncSupplierBalance: true,
    recordInFinance: true,
  });
  const [payModalBill, setPayModalBill] = useState(null);
  const [payForm, setPayForm] = useState({
    amount: '',
    method: 'BKASH',
    reference: '',
    note: '',
    recordInFinance: true,
  });

  // Tasks state
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskStatusFilter, setTaskStatusFilter] = useState('');
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM',
    assignedTo: '',
    dueDate: '',
  });

  const { data: billsData, isLoading: loadingBills } = useQuery({
    queryKey: ['admin', 'ops-bills'],
    queryFn: async () => {
      const { data } = await apiClient.get('/admin/operations/bills');
      return data.data;
    },
    enabled: canManageBills,
  });

  const { data: tasksData, isLoading: loadingTasks } = useQuery({
    queryKey: ['admin', 'ops-tasks', taskStatusFilter],
    queryFn: async () => {
      const qs = taskStatusFilter ? `?status=${taskStatusFilter}` : '';
      const { data } = await apiClient.get(`/admin/operations/tasks${qs}`);
      return data.data;
    },
    enabled: canViewTasks,
  });

  const { data: staffList = [] } = useQuery({
    queryKey: ['admin', 'staff-assignment-eligible'],
    queryFn: async () => {
      const { data } = await apiClient.get('/admin/staff-assignment/eligible-staff');
      return data.data?.staff || [];
    },
    enabled: canTasksManageAll,
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ['admin', 'ops-suppliers'],
    queryFn: async () => {
      const { data } = await apiClient.get('/admin/operations/suppliers');
      return data.data?.suppliers || [];
    },
    enabled: canManageBills,
  });

  const createBillMutation = useMutation({
    mutationFn: async (payload) => apiClient.post('/admin/operations/bills', payload),
    onSuccess: () => {
      toast.success('Bill statement created!');
      setBillModalOpen(false);
      setBillForm({
        supplierId: '',
        partyName: '',
        partyPhone: '',
        partyType: 'SUPPLIER',
        title: '',
        totalAmount: '',
        paidAmount: '0',
        dueDate: '',
        notes: '',
        syncSupplierBalance: true,
        recordInFinance: true,
      });
      queryClient.invalidateQueries({ queryKey: ['admin', 'ops-bills'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'ops-suppliers'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to create bill'),
  });

  const recordPaymentMutation = useMutation({
    mutationFn: async ({ id, payload }) => apiClient.post(`/admin/operations/bills/${id}/pay`, payload),
    onSuccess: () => {
      toast.success('Payment recorded!');
      setPayModalBill(null);
      setPayForm({ amount: '', method: 'BKASH', reference: '', note: '', recordInFinance: true });
      queryClient.invalidateQueries({ queryKey: ['admin', 'ops-bills'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'ops-suppliers'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Payment failed'),
  });

  const deleteBillMutation = useMutation({
    mutationFn: async (id) => apiClient.delete(`/admin/operations/bills/${id}`),
    onSuccess: () => {
      toast.success('Bill deleted');
      queryClient.invalidateQueries({ queryKey: ['admin', 'ops-bills'] });
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: async (payload) => apiClient.post('/admin/operations/tasks', payload),
    onSuccess: () => {
      toast.success('Task created!');
      setTaskModalOpen(false);
      setTaskForm({ title: '', description: '', priority: 'MEDIUM', assignedTo: '', dueDate: '' });
      queryClient.invalidateQueries({ queryKey: ['admin', 'ops-tasks'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to create task'),
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ id, payload }) => apiClient.patch(`/admin/operations/tasks/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'ops-tasks'] });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (id) => apiClient.delete(`/admin/operations/tasks/${id}`),
    onSuccess: () => {
      toast.success('Task deleted');
      queryClient.invalidateQueries({ queryKey: ['admin', 'ops-tasks'] });
    },
  });

  const bills = billsData?.bills || [];
  const purchaseDues = billsData?.purchaseDues || [];
  const billSummary = billsData?.summary || { totalBilled: 0, totalPaid: 0, totalDue: 0, poDueTotal: 0, overdueCount: 0 };
  const tasks = tasksData?.tasks || [];
  const taskSummary = tasksData?.summary || { total: 0, todo: 0, inProgress: 0, done: 0, urgent: 0 };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            {activeTab === 'bills' ? <Receipt className="h-5 w-5" /> : <CheckSquare className="h-5 w-5" />}
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              Due Payments, Bill Statements &amp; Tasks
            </h1>
            <p className="text-xs text-slate-500">
              Track supplier/vendor dues, record partial payments, and manage daily team tasks.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {activeTab === 'bills' && canManageBills ? (
            <button
              type="button"
              onClick={() => setBillModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> New Bill Statement
            </button>
          ) : activeTab === 'tasks' && canTasksManageAll ? (
            <button
              type="button"
              onClick={() => setTaskModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> New Task
            </button>
          ) : null}
        </div>
      </div>

      {/* Tabs */}
      <div className="no-scrollbar flex max-w-full gap-2 overflow-x-auto border-b border-slate-200 pb-3">
        {canManageBills && (
          <button
            type="button"
            onClick={() => setActiveTab('bills')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'bills'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Receipt className="h-3.5 w-3.5" /> Due Payments &amp; Bills ({bills.length})
          </button>
        )}
        {canViewTasks && (
          <button
            type="button"
            onClick={() => setActiveTab('tasks')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'tasks'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <CheckSquare className="h-3.5 w-3.5" /> Team Tasks ({taskSummary.todo + taskSummary.inProgress} open)
          </button>
        )}
      </div>

      {/* Tab 1: Bills */}
      {activeTab === 'bills' && canManageBills && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Total Billed</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{formatPrice(billSummary.totalBilled)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Total Paid</p>
              <p className="mt-1 text-xl font-bold text-emerald-700">{formatPrice(billSummary.totalPaid)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Total Due</p>
              <p className="mt-1 text-xl font-bold text-rose-600">{formatPrice(billSummary.totalDue)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Overdue Bills</p>
              <p className="mt-1 text-xl font-bold text-amber-600">{billSummary.overdueCount}</p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {/* Mobile card view */}
            <div className="divide-y divide-slate-100 md:hidden">
              {loadingBills ? (
                <div className="py-10 text-center text-xs text-slate-400">Loading bills...</div>
              ) : bills.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">No bill statements yet.</div>
              ) : (
                bills.map((b) => {
                  const due = Math.max(0, Number(b.totalAmount || 0) - Number(b.paidAmount || 0));
                  return (
                    <div key={b._id} className="space-y-2.5 p-4 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[11px] font-bold text-slate-600">{b.billNumber}</span>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${BILL_STATUS_CLS[b.status] || 'bg-slate-100'}`}>
                              {b.status}
                            </span>
                          </div>
                          <p className="mt-1 font-bold text-slate-900">{b.partyName}</p>
                          <p className="text-[11px] text-slate-500">{b.title} · {b.partyType}</p>
                          {b.dueDate && (
                            <p className="text-[10px] text-slate-400">
                              Due: {new Date(b.dueDate).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {due > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayModalBill(b);
                                setPayForm({
                                  amount: String(due),
                                  method: 'BKASH',
                                  reference: '',
                                  note: '',
                                  recordInFinance: true,
                                });
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                            >
                              <DollarSign className="h-3 w-3" /> Pay
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await confirm({
                                title: 'Delete Bill Statement?',
                                message: `Delete ${b.billNumber} (${b.partyName})?`,
                                confirmText: 'Delete',
                                variant: 'danger',
                              });
                              if (ok) deleteBillMutation.mutate(b._id);
                            }}
                            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-200 p-2 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-[11px]">
                        <div>
                          <p className="text-slate-400">Total</p>
                          <p className="font-semibold tabular-nums">{formatPrice(b.totalAmount)}</p>
                        </div>
                        <div>
                          <p className="text-slate-400">Paid</p>
                          <p className="font-semibold tabular-nums text-emerald-700">{formatPrice(b.paidAmount)}</p>
                        </div>
                        <div>
                          <p className="text-slate-400">Due</p>
                          <p className="font-bold tabular-nums text-rose-600">{formatPrice(due)}</p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Bill #</th>
                    <th className="px-3 py-3">Party / Title</th>
                    <th className="px-3 py-3 text-right">Total</th>
                    <th className="px-3 py-3 text-right">Paid</th>
                    <th className="px-3 py-3 text-right">Due</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingBills ? (
                    <tr><td colSpan={7} className="py-10 text-center text-slate-400">Loading bills...</td></tr>
                  ) : bills.length === 0 ? (
                    <tr><td colSpan={7} className="py-10 text-center text-slate-400">No bill statements yet.</td></tr>
                  ) : (
                    bills.map((b) => {
                      const due = Math.max(0, Number(b.totalAmount || 0) - Number(b.paidAmount || 0));
                      return (
                        <tr key={b._id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-mono text-[11px] font-bold text-slate-700">{b.billNumber}</td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-bold text-slate-900">{b.partyName}</p>
                              {b.supplierId && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold text-indigo-700">
                                  <Link2 className="h-2.5 w-2.5" /> Supplier
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500">{b.title} · {b.partyType}</p>
                            {b.dueDate && (
                              <p className="text-[10px] text-slate-400">
                                Due: {new Date(b.dueDate).toLocaleDateString()}
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right font-semibold tabular-nums">{formatPrice(b.totalAmount)}</td>
                          <td className="px-3 py-3 text-right text-emerald-700 tabular-nums">{formatPrice(b.paidAmount)}</td>
                          <td className="px-3 py-3 text-right font-bold text-rose-600 tabular-nums">{formatPrice(due)}</td>
                          <td className="px-3 py-3">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${BILL_STATUS_CLS[b.status] || 'bg-slate-100'}`}>
                              {b.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {due > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPayModalBill(b);
                                    setPayForm({
                                      amount: String(due),
                                      method: 'BKASH',
                                      reference: '',
                                      note: '',
                                      recordInFinance: true,
                                    });
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                                >
                                  <DollarSign className="h-3 w-3" /> Pay
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={async () => {
                                  const ok = await confirm({
                                    title: 'Delete Bill Statement?',
                                    message: `Delete ${b.billNumber} (${b.partyName})?`,
                                    confirmText: 'Delete',
                                    variant: 'danger',
                                  });
                                  if (ok) deleteBillMutation.mutate(b._id);
                                }}
                                className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Linked Supplier Purchase Order Dues */}
          {purchaseDues.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-indigo-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 bg-indigo-50/60 px-4 py-3">
                <div>
                  <h3 className="text-xs font-bold text-indigo-900">
                    Open Supplier Purchase Order Dues (from Finance)
                  </h3>
                  <p className="text-[11px] text-indigo-700">
                    Total PO Due: <strong>{formatPrice(billSummary.poDueTotal || 0)}</strong> across {purchaseDues.length} purchase order(s)
                  </p>
                </div>
                <Link
                  to="/admin/finance"
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700"
                >
                  Manage in Finance <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
              {/* Mobile card view */}
              <div className="divide-y divide-slate-100 md:hidden">
                {purchaseDues.map((po) => (
                  <div key={po._id} className="space-y-2 p-4 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-bold text-slate-700">{po.poNumber}</p>
                        <p className="font-semibold text-slate-900">{po.supplierId?.name || 'Supplier'}</p>
                        {po.supplierId?.phone && (
                          <p className="text-[10px] text-slate-400">{po.supplierId.phone}</p>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[10px] text-slate-400">Due</p>
                        <p className="font-bold tabular-nums text-rose-600">{formatPrice(po.dueAmount)}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-4 text-[11px] text-slate-500">
                      <span>Total: <strong className="tabular-nums text-slate-800">{formatPrice(po.totalAmount)}</strong></span>
                      <span>Paid: <strong className="tabular-nums text-emerald-700">{formatPrice(po.paidAmount)}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-100 bg-slate-50 text-[10px] font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">PO #</th>
                      <th className="px-3 py-2.5">Supplier</th>
                      <th className="px-3 py-2.5 text-right">Total</th>
                      <th className="px-3 py-2.5 text-right">Paid</th>
                      <th className="px-4 py-2.5 text-right">Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {purchaseDues.map((po) => (
                      <tr key={po._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-mono text-[11px] font-bold text-slate-700">
                          {po.poNumber}
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold text-slate-900">
                            {po.supplierId?.name || 'Supplier'}
                          </p>
                          {po.supplierId?.phone && (
                            <p className="text-[10px] text-slate-400">{po.supplierId.phone}</p>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">
                          {formatPrice(po.totalAmount)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-emerald-700 tabular-nums">
                          {formatPrice(po.paidAmount)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-rose-600 tabular-nums">
                          {formatPrice(po.dueAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Team Tasks */}
      {activeTab === 'tasks' && canViewTasks && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: '', label: `All (${taskSummary.total})` },
                { id: 'TODO', label: `To Do (${taskSummary.todo})` },
                { id: 'IN_PROGRESS', label: `In Progress (${taskSummary.inProgress})` },
                { id: 'DONE', label: `Done (${taskSummary.done})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTaskStatusFilter(f.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    taskStatusFilter === f.id
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            {taskSummary.urgent > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-700">
                <AlertCircle className="h-3.5 w-3.5" /> {taskSummary.urgent} Urgent open
              </span>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {loadingTasks ? (
              <div className="h-32 animate-pulse rounded-2xl bg-slate-100" />
            ) : tasks.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
                No tasks found. Click &ldquo;New Task&rdquo; to assign work to your team.
              </div>
            ) : (
              tasks.map((t) => (
                <div key={t._id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className={`text-sm font-bold ${t.status === 'DONE' ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                        {t.title}
                      </h3>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${PRIORITY_CLS[t.priority]}`}>
                        {t.priority}
                      </span>
                    </div>
                    {t.description && <p className="mt-1 text-xs text-slate-500">{t.description}</p>}
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-500">
                      {t.assignedName && (
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                          {t.assignedName}
                        </span>
                      )}
                      {t.dueDate && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" /> {new Date(t.dueDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                    <select
                      value={t.status}
                      onChange={(e) =>
                        updateTaskMutation.mutate({ id: t._id, payload: { status: e.target.value } })
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold"
                    >
                      <option value="TODO">To Do</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="DONE">Done</option>
                    </select>
                    <div className="flex items-center gap-1">
                      {t.status !== 'DONE' && (
                        <button
                          type="button"
                          onClick={() => updateTaskMutation.mutate({ id: t._id, payload: { status: 'DONE' } })}
                          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg bg-emerald-50 p-2 text-emerald-700 hover:bg-emerald-100"
                          title="Mark Done"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {canTasksManageAll && (
                        <button
                          type="button"
                          onClick={() => deleteTaskMutation.mutate(t._id)}
                          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg p-2 text-rose-500 hover:bg-rose-50"
                          title="Delete Task"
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
        </div>
      )}

      {/* New Bill Modal */}
      {billModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" onClick={() => setBillModalOpen(false)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              createBillMutation.mutate({
                ...billForm,
                totalAmount: Number(billForm.totalAmount || 0),
                paidAmount: Number(billForm.paidAmount || 0),
              });
            }}
            className="max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-3 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">New Bill Statement</h2>
              <button type="button" onClick={() => setBillModalOpen(false)}><X className="h-4 w-4 text-slate-500" /></button>
            </div>
            {billForm.partyType === 'SUPPLIER' && suppliers.length > 0 && (
              <select
                value={billForm.supplierId}
                onChange={(e) => {
                  const sid = e.target.value;
                  const sup = suppliers.find((s) => String(s._id) === sid);
                  setBillForm((p) => ({
                    ...p,
                    supplierId: sid,
                    partyName: sup ? sup.name : p.partyName,
                    partyPhone: sup ? sup.phone || '' : p.partyPhone,
                  }));
                }}
                className="w-full rounded-xl border border-indigo-200 bg-indigo-50/50 px-3 py-2 font-medium text-indigo-900"
              >
                <option value="">-- Link Existing Supplier (optional) --</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}{s.companyName ? ` (${s.companyName})` : ''} · Due: {formatPrice(s.currentDue || 0)}
                  </option>
                ))}
              </select>
            )}
            <input required placeholder="Supplier / Vendor Name *" value={billForm.partyName} onChange={(e) => setBillForm((p) => ({ ...p, partyName: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <input required placeholder="Bill Title (e.g. Packaging Boxes Batch #4) *" value={billForm.title} onChange={(e) => setBillForm((p) => ({ ...p, title: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select value={billForm.partyType} onChange={(e) => setBillForm((p) => ({ ...p, partyType: e.target.value }))} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <option value="SUPPLIER">Supplier</option>
                <option value="VENDOR">Vendor</option>
                <option value="COURIER">Courier</option>
                <option value="UTILITY">Utility</option>
                <option value="OTHER">Other</option>
              </select>
              <input placeholder="Phone (optional)" value={billForm.partyPhone} onChange={(e) => setBillForm((p) => ({ ...p, partyPhone: e.target.value }))} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input required type="number" min={0} placeholder="Total Amount (৳) *" value={billForm.totalAmount} onChange={(e) => setBillForm((p) => ({ ...p, totalAmount: e.target.value }))} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              <input type="number" min={0} placeholder="Initial Paid (৳)" value={billForm.paidAmount} onChange={(e) => setBillForm((p) => ({ ...p, paidAmount: e.target.value }))} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            </div>
            <input type="date" value={billForm.dueDate} onChange={(e) => setBillForm((p) => ({ ...p, dueDate: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <textarea rows={2} placeholder="Notes" value={billForm.notes} onChange={(e) => setBillForm((p) => ({ ...p, notes: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            {billForm.supplierId && (
              <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-indigo-700">
                <input
                  type="checkbox"
                  checked={Boolean(billForm.syncSupplierBalance)}
                  onChange={(e) => setBillForm((p) => ({ ...p, syncSupplierBalance: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Sync total &amp; due with linked Supplier balance
              </label>
            )}
            <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(billForm.recordInFinance)}
                onChange={(e) => setBillForm((p) => ({ ...p, recordInFinance: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Record initial payment in Finance Cashbook
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setBillModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-semibold">Cancel</button>
              <button type="submit" disabled={createBillMutation.isPending} className="rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white">Save Bill</button>
            </div>
          </form>
        </div>
      )}

      {/* Record Payment Modal */}
      {payModalBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" onClick={() => setPayModalBill(null)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              recordPaymentMutation.mutate({ id: payModalBill._id, payload: { ...payForm, amount: Number(payForm.amount || 0) } });
            }}
            className="max-h-[calc(100dvh-2rem)] w-full max-w-sm space-y-3 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-2xl"
          >
            <h2 className="text-sm font-bold text-slate-900">Record Payment — {payModalBill.billNumber}</h2>
            <p className="text-slate-500">Party: <strong>{payModalBill.partyName}</strong></p>
            <input required type="number" min={1} value={payForm.amount} onChange={(e) => setPayForm((p) => ({ ...p, amount: e.target.value }))} placeholder="Amount (৳)" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <select value={payForm.method} onChange={(e) => setPayForm((p) => ({ ...p, method: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <option value="BKASH">bKash</option>
              <option value="NAGAD">Nagad</option>
              <option value="BANK">Bank Transfer</option>
              <option value="CASH">Cash</option>
            </select>
            <input placeholder="Reference / TrxID" value={payForm.reference} onChange={(e) => setPayForm((p) => ({ ...p, reference: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-slate-700">
              <input
                type="checkbox"
                checked={payForm.recordInFinance !== false}
                onChange={(e) => setPayForm((p) => ({ ...p, recordInFinance: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
              Also post expense to Finance Cashbook
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayModalBill(null)} className="rounded-xl border border-slate-200 px-4 py-2 font-semibold">Cancel</button>
              <button type="submit" disabled={recordPaymentMutation.isPending} className="rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white">Record Paid</button>
            </div>
          </form>
        </div>
      )}

      {/* New Task Modal */}
      {taskModalOpen && canTasksManageAll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" onClick={() => setTaskModalOpen(false)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              createTaskMutation.mutate(taskForm);
            }}
            className="max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-3 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Create Team Task</h2>
              <button type="button" onClick={() => setTaskModalOpen(false)}><X className="h-4 w-4 text-slate-500" /></button>
            </div>
            <input required placeholder="Task Title *" value={taskForm.title} onChange={(e) => setTaskForm((p) => ({ ...p, title: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <textarea rows={2} placeholder="Description" value={taskForm.description} onChange={(e) => setTaskForm((p) => ({ ...p, description: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select value={taskForm.priority} onChange={(e) => setTaskForm((p) => ({ ...p, priority: e.target.value }))} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
              <input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm((p) => ({ ...p, dueDate: e.target.value }))} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            </div>
            <select value={taskForm.assignedTo} onChange={(e) => setTaskForm((p) => ({ ...p, assignedTo: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <option value="">-- Unassigned --</option>
              {staffList.map((s) => (
                <option key={s._id} value={s._id}>{s.name || s.email}</option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setTaskModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-semibold">Cancel</button>
              <button type="submit" disabled={createTaskMutation.isPending} className="rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white">Create Task</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
