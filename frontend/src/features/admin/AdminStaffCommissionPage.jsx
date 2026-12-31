import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  Shuffle,
  Award,
  Save,
  CheckCircle2,
  SlidersHorizontal,
  DollarSign,
  UserCheck,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axios';
import { formatPrice } from '../../utils/formatPrice';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';

const RANGE_OPTIONS = [
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: '90d', label: '90 Days' },
  { id: '365d', label: '1 Year' },
];

export function AdminStaffCommissionPage() {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const canViewOwn = hasPermission(currentUser, 'commissions.view_own');
  const canViewAll = hasPermission(currentUser, 'commissions.view_all');
  const canViewReport = canViewOwn || canViewAll;
  const canManageRules = hasPermission(currentUser, 'commissions.rules_manage');

  const [selectedTab, setActiveTab] = useState(canViewReport ? 'report' : 'settings'); // 'report' | 'settings'
  const activeTab =
    selectedTab === 'settings' && !canManageRules
      ? 'report'
      : selectedTab === 'report' && !canViewReport
        ? 'settings'
        : selectedTab;
  const [range, setRange] = useState('30d');
  const [draft, setDraft] = useState(null);

  const { data: staffData = [] } = useQuery({
    queryKey: ['admin', 'staff-assignment-eligible'],
    queryFn: async () => {
      const { data } = await apiClient.get('/admin/staff-assignment/eligible-staff');
      return data.data.staff || [];
    },
    enabled: canManageRules,
  });

  const { data: serverConfig } = useQuery({
    queryKey: ['admin', 'staff-assignment-config'],
    queryFn: async () => {
      const { data } = await apiClient.get('/admin/staff-assignment/config');
      return data.data.config;
    },
    enabled: canManageRules,
  });

  const { data: report, isLoading: loadingReport } = useQuery({
    queryKey: ['admin', 'staff-commission-report', range],
    queryFn: async () => {
      const { data } = await apiClient.get(`/admin/staff-assignment/report?range=${range}`);
      return data.data;
    },
    enabled: canViewReport,
  });

  const cfg = draft || serverConfig;

  const updateDraft = (updater) => {
    setDraft((prev) => {
      const base = prev || serverConfig || {};
      return typeof updater === 'function' ? updater(base) : { ...base, ...updater };
    });
  };

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'staff-assignment-config'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'staff-commission-report'] });
  };

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      const { data } = await apiClient.patch('/admin/staff-assignment/config', payload);
      return data.data.config;
    },
    onSuccess: (updated) => {
      setDraft(updated);
      toast.success('Auto-assign & commission settings saved!');
      invalidateAll();
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to save settings'),
  });

  const distributeMutation = useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post('/admin/staff-assignment/auto-distribute');
      return data;
    },
    onSuccess: (res) => {
      toast.success(res?.message || 'Unassigned orders distributed!');
      invalidateAll();
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Distribution failed'),
  });

  const toggleStaffInPool = (staffId) => {
    updateDraft((prev) => {
      const ids = Array.isArray(prev.eligibleStaffIds) ? prev.eligibleStaffIds : [];
      const exists = ids.includes(staffId);
      return {
        ...prev,
        eligibleStaffIds: exists ? ids.filter((id) => id !== staffId) : [...ids, staffId],
      };
    });
  };

  const setStaffOverride = (staffId, field, value) => {
    updateDraft((prev) => {
      const current = prev.staffOverrides?.[staffId] || {
        type: prev.commissionType || 'PERCENTAGE',
        value: prev.defaultCommissionValue ?? 2,
      };
      return {
        ...prev,
        staffOverrides: {
          ...(prev.staffOverrides || {}),
          [staffId]: {
            ...current,
            [field]: field === 'value' ? (value === '' ? '' : Number(value)) : value,
          },
        },
      };
    });
  };

  const clearStaffOverride = (staffId) => {
    updateDraft((prev) => {
      const next = { ...(prev.staffOverrides || {}) };
      delete next[staffId];
      return { ...prev, staffOverrides: next };
    });
  };

  const handleSave = () => {
    if (!cfg) return;
    saveMutation.mutate(cfg);
  };

  const summary = report?.summary || {
    totalAssignedOrders: 0,
    totalEligibleOrders: 0,
    totalCommissionPayable: 0,
    eligiblePoolCount: 0,
  };
  const rawRows = report?.rows || [];
  const myStaffId = String(currentUser?.id || currentUser?._id || '');
  const rows =
    canViewAll || !myStaffId
      ? rawRows
      : rawRows.filter((r) => String(r.staffId) === myStaffId);

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              Auto Order Assign &amp; Staff Commission
            </h1>
            <p className="text-xs text-slate-500">
              Automatically distribute new orders to your team (Round-Robin / Least Active) and track earned commissions.
            </p>
          </div>
        </div>
        {canManageRules && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={distributeMutation.isPending}
              onClick={() => distributeMutation.mutate()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
            >
              <Shuffle className="h-3.5 w-3.5" />
              {distributeMutation.isPending ? 'Distributing...' : 'Distribute Unassigned'}
            </button>
            <button
              type="button"
              onClick={() =>
                saveMutation.mutate({
                  ...(cfg || {}),
                  autoAssignEnabled: !cfg?.autoAssignEnabled,
                })
              }
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                cfg?.autoAssignEnabled
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              {cfg?.autoAssignEnabled ? (
                <>
                  <ToggleRight className="h-4 w-4 text-emerald-600" /> Auto-Assign ON
                </>
              ) : (
                <>
                  <ToggleLeft className="h-4 w-4 text-slate-400" /> Auto-Assign OFF
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Assigned Orders</span>
            <UserCheck className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{summary.totalAssignedOrders}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Eligible for Commission</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{summary.totalEligibleOrders}</p>
        </div>
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between gap-1 text-xs font-medium text-slate-500">
            <span className="truncate">Total Commission</span>
            <DollarSign className="h-4 w-4 shrink-0 text-rose-500" />
          </div>
          <p className="mt-2 truncate text-xl font-bold text-slate-900 sm:text-2xl">
            {formatPrice(summary.totalCommissionPayable)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Auto-Assign Pool</span>
            <Users className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{summary.eligiblePoolCount}</p>
        </div>
      </div>

      {/* Tabs + Range */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="no-scrollbar flex max-w-full gap-2 overflow-x-auto pb-0.5">
          {canViewReport && (
            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'report'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Award className="h-3.5 w-3.5" /> Commission Report
            </button>
          )}
          {canManageRules && (
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'settings'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Rules &amp; Staff Pool
            </button>
          )}
        </div>

        {activeTab === 'report' && (
          <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto pb-0.5">
            {RANGE_OPTIONS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRange(r.id)}
                className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
                  range === r.id
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Tab 1: Commission Report */}
      {activeTab === 'report' && canViewReport && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {/* Mobile card view */}
          <div className="divide-y divide-slate-100 md:hidden">
            {loadingReport ? (
              <div className="py-10 text-center text-xs text-slate-400">Loading commission report...</div>
            ) : rows.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">No staff members found.</div>
            ) : (
              rows.map((r) => (
                <div key={r.staffId} className="space-y-3 p-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900">{r.name}</p>
                      <p className="text-[11px] text-slate-500">{r.role}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[10px] uppercase tracking-wider text-slate-400">Commission</p>
                      <p className="font-bold tabular-nums text-emerald-700">
                        {formatPrice(r.earnedCommission)}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-[11px]">
                    <span>Assigned: <strong className="tabular-nums">{r.assignedOrders}</strong></span>
                    <span>Confirmed: <strong className="tabular-nums text-indigo-700">{r.confirmed}</strong></span>
                    <span>Delivered: <strong className="tabular-nums text-emerald-700">{r.delivered}</strong></span>
                    <span>Cancelled: <strong className="tabular-nums text-rose-600">{r.cancelled}</strong></span>
                    <span>Revenue: <strong className="tabular-nums">{formatPrice(r.totalRevenue)}</strong></span>
                    <span>
                      Rate:{' '}
                      <strong className="tabular-nums text-slate-700">
                        {r.commissionType === 'FIXED_PER_ORDER'
                          ? `${formatPrice(r.commissionValue)}/order`
                          : `${r.commissionValue}%`}
                      </strong>
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Staff Member</th>
                  <th className="px-3 py-3 text-right">Assigned</th>
                  <th className="px-3 py-3 text-right">Confirmed</th>
                  <th className="px-3 py-3 text-right">Delivered</th>
                  <th className="px-3 py-3 text-right">Cancelled</th>
                  <th className="px-3 py-3 text-right">Revenue</th>
                  <th className="px-3 py-3 text-right">Rate</th>
                  <th className="px-4 py-3 text-right">Commission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingReport ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400">
                      Loading commission report...
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400">
                      No staff members found.
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr key={r.staffId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{r.name}</p>
                        <p className="text-[10px] text-slate-500">{r.role}</p>
                      </td>
                      <td className="px-3 py-3 text-right font-semibold tabular-nums">
                        {r.assignedOrders}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-indigo-700">
                        {r.confirmed}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums font-semibold text-emerald-700">
                        {r.delivered}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-rose-600">
                        {r.cancelled}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold tabular-nums">
                        {formatPrice(r.totalRevenue)}
                      </td>
                      <td className="px-3 py-3 text-right text-slate-500 tabular-nums">
                        {r.commissionType === 'FIXED_PER_ORDER'
                          ? `${formatPrice(r.commissionValue)}/order`
                          : `${r.commissionValue}%`}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-700 tabular-nums">
                        {formatPrice(r.earnedCommission)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Settings & Staff Pool */}
      {activeTab === 'settings' && canManageRules && cfg && (
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Auto-Assign Settings */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-900">Auto-Assignment Rules</h2>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(cfg.autoAssignEnabled)}
                  onChange={(e) => updateDraft({ autoAssignEnabled: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Automatically assign new incoming orders
              </label>

              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-700">Assignment Strategy</span>
                <select
                  value={cfg.strategy || 'ROUND_ROBIN'}
                  onChange={(e) => updateDraft({ strategy: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                >
                  <option value="ROUND_ROBIN">Round-Robin (Equal Rotation)</option>
                  <option value="LEAST_ACTIVE">Least Active Orders (Load Balanced)</option>
                </select>
              </label>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  Eligible Staff Pool ({(cfg.eligibleStaffIds || []).length} selected)
                </p>
                <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                  {staffData.map((s) => {
                    const checked = (cfg.eligibleStaffIds || []).includes(String(s._id));
                    return (
                      <label
                        key={s._id}
                        className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs hover:bg-indigo-50/40"
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStaffInPool(String(s._id))}
                            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                          />
                          <div>
                            <p className="font-semibold text-slate-800">{s.name || s.email}</p>
                            <p className="text-[10px] text-slate-400">
                              {s.customRoleName || s.role}
                            </p>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Commission Rules */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-900">Commission Calculation Rules</h2>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={cfg.commissionEnabled !== false}
                  onChange={(e) => updateDraft({ commissionEnabled: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Enable staff commission tracking
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">Count Commission On</span>
                  <select
                    value={cfg.commissionTriggerStatus || 'DELIVERED'}
                    onChange={(e) => updateDraft({ commissionTriggerStatus: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  >
                    <option value="DELIVERED">Delivered Orders Only</option>
                    <option value="CONFIRMED">Confirmed &amp; Above</option>
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">Default Commission Type</span>
                  <select
                    value={cfg.commissionType || 'PERCENTAGE'}
                    onChange={(e) => updateDraft({ commissionType: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  >
                    <option value="PERCENTAGE">Percentage (%) of Order</option>
                    <option value="FIXED_PER_ORDER">Fixed Amount (৳) per Order</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-700">
                  Default Rate ({cfg.commissionType === 'FIXED_PER_ORDER' ? '৳ / order' : '%'})
                </span>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={cfg.defaultCommissionValue ?? 2}
                  onChange={(e) =>
                    updateDraft({ defaultCommissionValue: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white"
                />
              </label>

              <div className="space-y-2 pt-2">
                <p className="text-xs font-semibold text-slate-700">
                  Per-Staff Custom Override (Optional)
                </p>
                <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                  {staffData.map((s) => {
                    const sid = String(s._id);
                    const ov = cfg.staffOverrides?.[sid];
                    return (
                      <div
                        key={sid}
                        className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                      >
                        <span className="min-w-[85px] flex-1 truncate font-semibold text-slate-700">
                          {s.name || s.email}
                        </span>
                        <select
                          value={ov?.type || cfg.commissionType || 'PERCENTAGE'}
                          onChange={(e) => setStaffOverride(sid, 'type', e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px]"
                        >
                          <option value="PERCENTAGE">%</option>
                          <option value="FIXED_PER_ORDER">৳</option>
                        </select>
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          placeholder="default"
                          value={ov?.value ?? ''}
                          onChange={(e) => setStaffOverride(sid, 'value', e.target.value)}
                          className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] sm:w-20"
                        />
                        {ov && (
                          <button
                            type="button"
                            onClick={() => clearStaffOverride(sid)}
                            className="text-[10px] font-semibold text-rose-600 hover:underline"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={handleSave}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saveMutation.isPending ? 'Saving...' : 'Save Assignment & Commission Rules'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
