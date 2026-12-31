import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Wallet, Plus, Trash2, X, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../../api/axios';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import { formatPrice } from '../../../utils/formatPrice';

export function HrAdvancesSection({ staffList = [] }) {
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const [issueOpen, setIssueOpen] = useState(false);
  const [issueForm, setIssueForm] = useState({
    staffId: '',
    amount: '',
    monthlyInstallment: '',
    reason: 'Salary Advance',
    paymentMethod: 'CASH',
    recordInFinance: true,
    notes: '',
  });

  const [repayTarget, setRepayTarget] = useState(null);
  const [repayForm, setRepayForm] = useState({ amount: '', method: 'CASH', note: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['hr', 'advances'],
    queryFn: async () => {
      const { data: res } = await apiClient.get('/hr/advances');
      return res.data;
    },
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['hr', 'advances'] });
    queryClient.invalidateQueries({ queryKey: ['hr', 'staff-profile-360'] });
  };

  const issueMutation = useMutation({
    mutationFn: async (payload) => apiClient.post('/hr/advances', payload),
    onSuccess: () => {
      toast.success('Salary advance issued!');
      setIssueOpen(false);
      setIssueForm({
        staffId: '',
        amount: '',
        monthlyInstallment: '',
        reason: 'Salary Advance',
        paymentMethod: 'CASH',
        recordInFinance: true,
        notes: '',
      });
      invalidate();
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to issue advance'),
  });

  const repayMutation = useMutation({
    mutationFn: async ({ id, payload }) => apiClient.post(`/hr/advances/${id}/repay`, payload),
    onSuccess: () => {
      toast.success('Advance repayment recorded!');
      setRepayTarget(null);
      setRepayForm({ amount: '', method: 'CASH', note: '' });
      invalidate();
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Repayment failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => apiClient.delete(`/hr/advances/${id}`),
    onSuccess: () => {
      toast.success('Advance record deleted');
      invalidate();
    },
  });

  const advances = data?.advances || [];
  const summary = data?.summary || { totalGiven: 0, totalRecovered: 0, totalRemaining: 0, openCount: 0 };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Wallet className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Salary Advances &amp; Loans
            </h3>
            <p className="text-[11px] text-slate-500">
              Outstanding: <strong className="text-rose-600">{formatPrice(summary.totalRemaining)}</strong> ·{' '}
              Recovered: <strong className="text-emerald-700">{formatPrice(summary.totalRecovered)}</strong> ·{' '}
              Active: <strong>{summary.openCount}</strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIssueOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
        >
          <Plus className="h-3.5 w-3.5" /> Give Advance Salary
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[660px] text-left text-xs">
          <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Staff</th>
              <th className="px-4 py-3">Reason / Date</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3 text-right">Recovered</th>
              <th className="px-4 py-3 text-right">Remaining</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr><td colSpan={7} className="py-8 text-center text-slate-400">Loading advances...</td></tr>
            ) : advances.length === 0 ? (
              <tr><td colSpan={7} className="py-8 text-center text-slate-400">No salary advances issued yet.</td></tr>
            ) : (
              advances.map((a) => (
                <tr key={a._id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-semibold text-slate-900">{a.staffId?.name || 'Staff'}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-700">{a.reason}</p>
                    <p className="text-[10px] text-slate-400">
                      {new Date(a.givenAt).toLocaleDateString()} · {a.paymentMethod}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums">{formatPrice(a.amount)}</td>
                  <td className="px-4 py-3 text-right text-emerald-700 tabular-nums">{formatPrice(a.recoveredAmount)}</td>
                  <td className="px-4 py-3 text-right font-bold text-rose-600 tabular-nums">{formatPrice(a.remainingAmount)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      a.status === 'RECOVERED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : a.status === 'PARTIAL'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}>
                      {a.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {a.remainingAmount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setRepayTarget(a);
                            setRepayForm({ amount: String(a.monthlyInstallment || a.remainingAmount), method: 'PAYROLL', note: '' });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                        >
                          <DollarSign className="h-3 w-3" /> Repay
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await confirm({
                            title: 'Delete Advance Record?',
                            message: `Delete advance of ${formatPrice(a.amount)} for ${a.staffId?.name}?`,
                            confirmText: 'Delete',
                            variant: 'danger',
                          });
                          if (ok) deleteMutation.mutate(a._id);
                        }}
                        className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Issue Advance Modal */}
      {issueOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" onClick={() => setIssueOpen(false)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              issueMutation.mutate({
                ...issueForm,
                amount: Number(issueForm.amount || 0),
                monthlyInstallment: Number(issueForm.monthlyInstallment || 0),
              });
            }}
            className="max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-3 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Give Advance Salary / Loan</h3>
              <button type="button" onClick={() => setIssueOpen(false)}><X className="h-4 w-4 text-slate-400" /></button>
            </div>
            <select required value={issueForm.staffId} onChange={(e) => setIssueForm((p) => ({ ...p, staffId: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <option value="">-- Select Staff Member --</option>
              {staffList.map((s) => (
                <option key={s._id} value={s._id}>{s.name} ({s.salaryProfile?.designation || s.role})</option>
              ))}
            </select>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">Advance Amount (৳) *</label>
                <input required type="number" min={1} placeholder="e.g. 5000" value={issueForm.amount} onChange={(e) => setIssueForm((p) => ({ ...p, amount: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">Monthly Installment (৳)</label>
                <input type="number" min={0} placeholder="e.g. 1000" value={issueForm.monthlyInstallment} onChange={(e) => setIssueForm((p) => ({ ...p, monthlyInstallment: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono" />
              </div>
            </div>
            <input placeholder="Reason" value={issueForm.reason} onChange={(e) => setIssueForm((p) => ({ ...p, reason: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <select value={issueForm.paymentMethod} onChange={(e) => setIssueForm((p) => ({ ...p, paymentMethod: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <option value="CASH">Cash</option>
              <option value="MFS">bKash / Nagad (MFS)</option>
              <option value="BANK">Bank Transfer</option>
            </select>
            <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
              <input type="checkbox" checked={issueForm.recordInFinance} onChange={(e) => setIssueForm((p) => ({ ...p, recordInFinance: e.target.checked }))} className="h-4 w-4 rounded border-slate-300 text-amber-600" />
              Also record in Finance Cashbook as expense
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setIssueOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-semibold">Cancel</button>
              <button type="submit" disabled={issueMutation.isPending} className="rounded-xl bg-amber-600 px-4 py-2 font-semibold text-white">
                {issueMutation.isPending ? 'Issuing...' : 'Issue Advance'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Repay Modal */}
      {repayTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" onClick={() => setRepayTarget(null)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              repayMutation.mutate({ id: repayTarget._id, payload: { ...repayForm, amount: Number(repayForm.amount || 0) } });
            }}
            className="max-h-[calc(100dvh-2rem)] w-full max-w-sm space-y-3 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl text-xs"
          >
            <h3 className="text-sm font-bold text-slate-900">Record Repayment — {repayTarget.staffId?.name}</h3>
            <p className="text-slate-500">Remaining: <strong className="text-rose-600">{formatPrice(repayTarget.remainingAmount)}</strong></p>
            <input required type="number" min={1} max={repayTarget.remainingAmount} value={repayForm.amount} onChange={(e) => setRepayForm((p) => ({ ...p, amount: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono" />
            <select value={repayForm.method} onChange={(e) => setRepayForm((p) => ({ ...p, method: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <option value="PAYROLL">Deducted from Salary</option>
              <option value="CASH">Cash Returned</option>
              <option value="MFS">bKash / Nagad</option>
              <option value="BANK">Bank Transfer</option>
            </select>
            <input placeholder="Note (optional)" value={repayForm.note} onChange={(e) => setRepayForm((p) => ({ ...p, note: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRepayTarget(null)} className="rounded-xl border border-slate-200 px-4 py-2 font-semibold">Cancel</button>
              <button type="submit" disabled={repayMutation.isPending} className="rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white">Save Repayment</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
