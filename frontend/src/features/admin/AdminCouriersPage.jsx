import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  ExternalLink,
  Landmark,
  PackageCheck,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Settings,
  Trash2,
  Truck,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { courierApi } from '../../api/courier.api';
import { StatusBadge, OrderStatusBadge } from '../../components/admin/StatusBadge';
import { CustomDatePicker, CustomSelect } from '../../components/common/FormControls';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useUrlTab } from '../../hooks/useUrlTab';
import { formatPrice } from '../../utils/formatPrice';
import { printCourierPackingSlips } from '../../utils/invoicePrinter';
import { useAuthStore } from '../../store/authStore';
import { hasAnyPermission, hasPermission } from '../../utils/permissions';

const TABS = [
  { id: 'shipments', label: 'Shipments & Reconciliation', icon: Truck },
  { id: 'accounts', label: 'Courier Accounts & Balances', icon: Wallet },
  { id: 'providers', label: 'Providers & API Setup', icon: Settings },
];

const SETTLEMENT_OPTIONS = [
  { value: '', label: 'All Settlement Status' },
  { value: 'PENDING', label: 'Pending Payout' },
  { value: 'SETTLED', label: 'Settled / Paid' },
  { value: 'NA', label: 'Prepaid (No COD)' },
];

function ProviderConfigCard({ provider, onSaved, onDeleted, onBalanceChecked }) {
  const { confirm } = useConfirm();
  const [form, setForm] = useState({
    name: provider.name || '',
    enabled: provider.enabled !== false,
    isDefault: Boolean(provider.isDefault),
    sandbox: Boolean(provider.sandbox),
    trackingUrlTemplate: provider.trackingUrlTemplate || '',
    baseChargeDhaka: provider.baseChargeDhaka ?? 70,
    baseChargeOutside: provider.baseChargeOutside ?? 120,
    codFeePercent: provider.codFeePercent ?? 0,
    credentials: { ...(provider.credentials || {}) },
  });
  const [showSecrets, setShowSecrets] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checkingBal, setCheckingBal] = useState(false);
  const [testingConn, setTestingConn] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const handleSave = async () => {
    setSaving(true);
    try {
      await courierApi.updateCourier(provider.providerId, {
        ...form,
        baseChargeDhaka: Number(form.baseChargeDhaka) || 0,
        baseChargeOutside: Number(form.baseChargeOutside) || 0,
        codFeePercent: Number(form.codFeePercent) || 0,
      });
      toast.success(`${form.name} settings saved`);
      onSaved?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save provider');
    } finally {
      setSaving(false);
    }
  };

  const handleCheckBalance = async () => {
    setCheckingBal(true);
    try {
      const res = await courierApi.checkBalance(provider.providerId);
      if (res.balanceResult?.supported) {
        toast.success(`${provider.name} Balance: ${formatPrice(res.balanceResult.balance)}`);
        onBalanceChecked?.();
      } else {
        toast(res.balanceResult?.message || 'Balance API unavailable', { duration: 4000 });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Balance check failed');
    } finally {
      setCheckingBal(false);
    }
  };

  const handleTestConnection = async () => {
    setTestingConn(true);
    setTestResult(null);
    try {
      const res = await courierApi.testConnection(provider.providerId);
      setTestResult(res);
      toast.success(res.message || `${provider.name} connected!`);
      onBalanceChecked?.();
    } catch (err) {
      const msg = err.response?.data?.message || 'Connection test failed';
      setTestResult({ ok: false, message: msg, stores: [] });
      toast.error(msg);
    } finally {
      setTestingConn(false);
    }
  };

  const handlePickStoreId = (storeId) => {
    const val = String(storeId ?? '');
    const key =
      'storeId' in (form.credentials || {})
        ? 'storeId'
        : 'pickupStoreId' in (form.credentials || {})
          ? 'pickupStoreId'
          : 'storeId';
    setForm((p) => ({
      ...p,
      credentials: { ...p.credentials, [key]: val },
    }));
    toast.success(`Selected Store ID: ${val} (click Save Settings)`);
  };

  const handleDelete = async () => {
    const ok = await confirm({
      title: `Remove ${provider.name}?`,
      message: 'Existing order history is preserved, only this provider configuration is removed.',
      confirmText: 'Remove',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await courierApi.deleteCourier(provider.providerId);
      toast.success('Courier removed');
      onDeleted?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot remove provider');
    }
  };

  const credKeys = Object.keys(form.credentials || {});

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900">{provider.name}</h3>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                provider.supportsApi
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {provider.supportsApi ? `${provider.type} API` : 'Manual'}
            </span>
            {provider.isDefault && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                Default
              </span>
            )}
          </div>
          {provider.lastBalance !== null && provider.lastBalance !== undefined && (
            <p className="mt-1 text-[11px] font-semibold text-emerald-700">
              Last API Balance: {formatPrice(provider.lastBalance)}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1.5 font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
            />
            Enabled
          </label>
          <label className="flex items-center gap-1.5 font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm((p) => ({ ...p, isDefault: e.target.checked }))}
            />
            Default
          </label>
          {provider.supportsApi && (
            <label className="flex items-center gap-1.5 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.sandbox}
                onChange={(e) => setForm((p) => ({ ...p, sandbox: e.target.checked }))}
              />
              Sandbox
            </label>
          )}
        </div>
      </div>

      <div className="grid gap-3 text-xs sm:grid-cols-3">
        <div>
          <label className="mb-1 block font-semibold text-slate-600">Inside Dhaka Fee (৳)</label>
          <input
            type="number"
            min="0"
            value={form.baseChargeDhaka}
            onChange={(e) => setForm((p) => ({ ...p, baseChargeDhaka: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold text-slate-600">Outside Dhaka Fee (৳)</label>
          <input
            type="number"
            min="0"
            value={form.baseChargeOutside}
            onChange={(e) => setForm((p) => ({ ...p, baseChargeOutside: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold text-slate-600">COD Fee (%)</label>
          <input
            type="number"
            step="0.1"
            min="0"
            value={form.codFeePercent}
            onChange={(e) => setForm((p) => ({ ...p, codFeePercent: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      <div className="text-xs">
        <label className="mb-1 block font-semibold text-slate-600">
          Tracking URL Template (use {'{tracking}'})
        </label>
        <input
          type="text"
          value={form.trackingUrlTemplate}
          onChange={(e) => setForm((p) => ({ ...p, trackingUrlTemplate: e.target.value }))}
          placeholder="https://steadfast.com.bd/t/{tracking}"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[11px] outline-none focus:border-indigo-500"
        />
      </div>

      {credKeys.length > 0 && (
        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-800">API Credentials</span>
            <button
              type="button"
              onClick={() => setShowSecrets((s) => !s)}
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
            >
              {showSecrets ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showSecrets ? 'Hide' : 'Show'}
            </button>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {credKeys.map((key) => (
              <div key={key}>
                <label className="mb-1 block text-[11px] font-semibold capitalize text-slate-600">
                  {key.replace(/([A-Z])/g, ' $1')}
                </label>
                <input
                  type={showSecrets ? 'text' : 'password'}
                  value={form.credentials[key] || ''}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      credentials: { ...p.credentials, [key]: e.target.value },
                    }))
                  }
                  placeholder={`Enter ${key}`}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px] outline-none focus:border-indigo-500"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {testResult && (
        <div
          className={`space-y-2 rounded-xl border p-3 text-xs ${
            testResult.ok
              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
              : 'border-rose-200 bg-rose-50/70 text-rose-900'
          }`}
        >
          <p className="font-semibold">
            {testResult.message}
            {testResult.tokenStatus ? (
              <span className="ml-2 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                Token: {testResult.tokenStatus}
              </span>
            ) : null}
          </p>
          {Array.isArray(testResult.stores) && testResult.stores.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-emerald-800">
                Click a store to auto-fill Store ID:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {testResult.stores.map((s) => (
                  <button
                    key={s.storeId}
                    type="button"
                    onClick={() => handlePickStoreId(s.storeId)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 transition hover:border-emerald-500 hover:bg-emerald-600 hover:text-white"
                  >
                    <span>{s.name}</span>
                    <span className="font-mono text-[10px] opacity-75">#{s.storeId}</span>
                    {s.isDefault && (
                      <span className="rounded bg-emerald-100 px-1 py-0.5 text-[9px] text-emerald-700">
                        Default
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {provider.supportsApi && (
            <button
              type="button"
              disabled={testingConn}
              onClick={handleTestConnection}
              title="Test saved API credentials & fetch Store IDs"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${testingConn ? 'animate-spin' : ''}`} />
              {testingConn ? 'Testing...' : 'Test & Fetch Stores'}
            </button>
          )}
          {provider.supportsBalance && (
            <button
              type="button"
              disabled={checkingBal}
              onClick={handleCheckBalance}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checkingBal ? 'animate-spin' : ''}`} />
              Check Balance
            </button>
          )}
          {provider.type === 'MANUAL' &&
            !['steadfast', 'pathao', 'redx', 'carrybee'].includes(provider.providerId) && (
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 font-semibold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </button>
            )}
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-1.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </div>
  );
}

const COURIER_TAB_IDS = ['shipments', 'accounts', 'providers'];

export function AdminCouriersPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canViewShipments = hasAnyPermission(currentUser, [
    'couriers.view',
    'couriers.book',
    'couriers.bulk_book',
    'couriers.cod_overview',
  ]);
  const canBookCourier = hasAnyPermission(currentUser, ['couriers.book', 'couriers.bulk_book']);
  const canExportLedger = hasAnyPermission(currentUser, ['orders.export', 'finance.export']);
  const canPrintSlips = hasPermission(currentUser, 'print.invoices_labels');
  const canSettle = hasPermission(currentUser, 'finance.settlements_reconcile');
  const canViewAccounts = hasAnyPermission(currentUser, [
    'couriers.cod_overview',
    'couriers.accounts_manage',
  ]);
  const canManageAccounts = hasPermission(currentUser, 'couriers.accounts_manage');
  const canConfigApi = hasPermission(currentUser, 'couriers.api_config');

  const visibleTabs = TABS.filter((t) => {
    if (t.id === 'shipments') return canViewShipments;
    if (t.id === 'accounts') return canViewAccounts;
    if (t.id === 'providers') return canConfigApi;
    return false;
  });

  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useUrlTab(COURIER_TAB_IDS, visibleTabs[0]?.id || 'shipments');
  const effectiveTab = visibleTabs.some((t) => t.id === activeTab)
    ? activeTab
    : visibleTabs[0]?.id || 'shipments';

  // Filters for Shipments & Reconciliation
  const [providerFilter, setProviderFilter] = useState('');
  const [settlementFilter, setSettlementFilter] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState([]);
  const [settlementRef, setSettlementRef] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  // Add custom courier form state
  const [newName, setNewName] = useState('');
  const [newDhakaFee, setNewDhakaFee] = useState('70');
  const [newOutsideFee, setNewOutsideFee] = useState('120');
  const [newCodPct, setNewCodPct] = useState('0');
  const [addingCustom, setAddingCustom] = useState(false);

  const { data: couriers = [] } = useQuery({
    queryKey: ['admin', 'couriers'],
    queryFn: courierApi.getCouriers,
  });

  const {
    data: ledger,
    isLoading: ledgerLoading,
    isFetching: ledgerFetching,
  } = useQuery({
    queryKey: [
      'admin',
      'courier-ledger',
      providerFilter,
      settlementFilter,
      debouncedSearch,
      fromDate,
      toDate,
      page,
    ],
    queryFn: () =>
      courierApi.getLedger({
        providerId: providerFilter,
        settlementStatus: settlementFilter,
        q: debouncedSearch,
        from: fromDate,
        to: toDate,
        page,
        limit: 20,
      }),
  });

  const summary = ledger?.summary || {};
  const byCourier = ledger?.byCourier || [];
  const shipments = ledger?.shipments || [];
  const pagination = ledger?.pagination || { page: 1, totalPages: 1, total: 0 };

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'couriers'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'courier-ledger'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === shipments.length) setSelectedIds([]);
    else setSelectedIds(shipments.map((s) => s._id));
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkSync = async (ids = selectedIds) => {
    if (!ids.length) return;
    setBulkBusy(true);
    try {
      const res = await courierApi.syncStatus(ids);
      toast.success(`Synced ${res.updated} shipment(s) (${res.skipped} manual/skipped)`);
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status sync failed');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleMarkSettled = async (ids = selectedIds) => {
    if (!ids.length) return;
    setBulkBusy(true);
    try {
      await courierApi.markSettlements({
        orderIds: ids,
        settlementStatus: 'SETTLED',
        settlementRef,
      });
      toast.success(`Marked ${ids.length} shipment(s) as settled`);
      setSelectedIds([]);
      setSettlementRef('');
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to mark settled');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkSlips = () => {
    const selectedOrders = shipments.filter((s) => selectedIds.includes(s._id));
    const ok = printCourierPackingSlips(selectedOrders);
    if (!ok) toast.error('Please allow pop-ups to print packing slips');
  };

  const handleExportLedgerCsv = () => {
    if (shipments.length === 0) return;
    const headers = [
      'OrderNumber',
      'Courier',
      'TrackingNumber',
      'Customer',
      'Phone',
      'City',
      'CODAmount',
      'DeliveryCharge',
      'CODFee',
      'NetPayable',
      'OrderStatus',
      'CourierStatus',
      'SettlementStatus',
      'SettlementRef',
      'BookedAt',
    ];
    const rows = shipments.map((o) => [
      o.orderNumber,
      `"${o.tracking?.courierName || ''}"`,
      `"${o.tracking?.trackingNumber || ''}"`,
      `"${String(o.shippingAddress?.fullName || '').replace(/"/g, '""')}"`,
      `"${o.shippingAddress?.phone || ''}"`,
      `"${o.shippingAddress?.city || ''}"`,
      o.tracking?.codAmount || 0,
      o.tracking?.deliveryCharge || 0,
      o.tracking?.codFee || 0,
      o.tracking?.netPayable || 0,
      o.orderStatus,
      `"${o.tracking?.courierStatus || ''}"`,
      o.tracking?.settlementStatus || 'NA',
      `"${o.tracking?.settlementRef || ''}"`,
      o.tracking?.bookedAt ? new Date(o.tracking.bookedAt).toISOString() : '',
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `courier-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Courier ledger exported');
  };

  const handleAddCustomCourier = async (e) => {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error('Enter courier name');
      return;
    }
    setAddingCustom(true);
    try {
      await courierApi.createCourier({
        name: newName.trim(),
        baseChargeDhaka: Number(newDhakaFee) || 70,
        baseChargeOutside: Number(newOutsideFee) || 120,
        codFeePercent: Number(newCodPct) || 0,
      });
      toast.success('Custom courier added');
      setNewName('');
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to add courier');
    } finally {
      setAddingCustom(false);
    }
  };

  return (
    <div className="min-w-0 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Courier Management &amp; Accounts
          </h1>
          <p className="text-xs text-slate-500">
            Parcel dispatch, live Steadfast/Pathao/RedX tracking, COD fee ledger, and payout reconciliation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canBookCourier && (
            <Link
              to="/admin/orders"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
            >
              <PackageCheck className="h-3.5 w-3.5" /> Dispatch from Orders
            </Link>
          )}
          {canExportLedger && (
            <button
              type="button"
              onClick={handleExportLedgerCsv}
              disabled={shipments.length === 0}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" /> Export Ledger
            </button>
          )}
          <button
            type="button"
            onClick={refreshAll}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-indigo-600"
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${ledgerFetching ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Dispatched Parcels', value: summary.totalParcels || 0, tone: 'text-slate-900' },
          { label: 'Delivered', value: summary.delivered || 0, tone: 'text-emerald-700' },
          { label: 'Gross COD', value: formatPrice(summary.grossCod || 0), tone: 'text-slate-900' },
          {
            label: 'Delivery + COD Fees',
            value: formatPrice((summary.totalDeliveryCharges || 0) + (summary.totalCodFees || 0)),
            tone: 'text-rose-600',
          },
          { label: 'Pending Payout', value: formatPrice(summary.pendingPayout || 0), tone: 'text-amber-600' },
          { label: 'Total Settled', value: formatPrice(summary.totalSettled || 0), tone: 'text-emerald-700' },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-slate-200 bg-white p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {kpi.label}
            </p>
            <p className={`mt-1 text-lg font-bold tabular-nums ${kpi.tone}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="no-scrollbar inline-flex w-full max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 sm:w-auto">
        {visibleTabs.map((t) => {
          const Icon = t.icon;
          const active = effectiveTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap transition ${
                active
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SHIPMENTS & RECONCILIATION */}
      {effectiveTab === 'shipments' && canViewShipments && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="grid gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-12">
            <div className="relative sm:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Order #, tracking code, customer, phone..."
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <CustomSelect
                value={providerFilter}
                onChange={(val) => {
                  setProviderFilter(val);
                  setPage(1);
                }}
                options={[
                  { value: '', label: 'All Couriers' },
                  ...couriers.map((c) => ({ value: c.providerId, label: c.name })),
                ]}
              />
            </div>

            <div className="sm:col-span-2">
              <CustomSelect
                value={settlementFilter}
                onChange={(val) => {
                  setSettlementFilter(val);
                  setPage(1);
                }}
                options={SETTLEMENT_OPTIONS}
              />
            </div>

            <div className="sm:col-span-2">
              <CustomDatePicker
                value={fromDate}
                onChange={(val) => {
                  setFromDate(val);
                  setPage(1);
                }}
                placeholder="From date"
              />
            </div>

            <div className="sm:col-span-2">
              <CustomDatePicker
                value={toDate}
                onChange={(val) => {
                  setToDate(val);
                  setPage(1);
                }}
                placeholder="To date"
                align="right"
              />
            </div>
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/80 px-4 py-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-indigo-900">
                  {selectedIds.length} shipment(s) selected
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="font-semibold text-indigo-600 underline"
                >
                  Clear
                </button>
              </div>
              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                {canSettle && (
                  <>
                    <input
                      type="text"
                      value={settlementRef}
                      onChange={(e) => setSettlementRef(e.target.value)}
                      placeholder="Payout Ref / Bank Tx ID (optional)"
                      className="min-h-[38px] w-full rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs outline-none sm:w-48"
                    />
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => handleMarkSettled(selectedIds)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Settled
                    </button>
                  </>
                )}
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkSync(selectedIds)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Sync Live Status
                </button>
                {canPrintSlips && (
                  <button
                    type="button"
                    onClick={handleBulkSlips}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Printer className="h-3.5 w-3.5" /> Courier Slips ({selectedIds.length})
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Shipments List (Mobile Cards + Desktop Table) */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {/* Mobile Cards (md:hidden) */}
            <div className="divide-y divide-slate-100 md:hidden">
              {ledgerLoading ? (
                <div className="px-5 py-10 text-center text-xs text-slate-400">
                  Loading shipments...
                </div>
              ) : shipments.length === 0 ? (
                <div className="px-5 py-10 text-center text-xs text-slate-400">
                  No courier shipments yet. Select orders in the Orders page and tap{' '}
                  <strong className="text-slate-700">Book Courier</strong>.
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between bg-slate-50 px-4 py-2.5 text-xs">
                    <label className="flex items-center gap-2 font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={shipments.length > 0 && selectedIds.length === shipments.length}
                        onChange={toggleSelectAll}
                      />
                      Select All ({shipments.length})
                    </label>
                  </div>
                  {shipments.map((order) => {
                    const t = order.tracking || {};
                    const totalFee = Number(t.deliveryCharge || 0) + Number(t.codFee || 0);
                    return (
                      <div key={order._id} className="space-y-2.5 p-4 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <label className="flex items-start gap-2.5">
                            <span className="-m-1.5 flex h-8 w-8 shrink-0 items-center justify-center p-1.5">
                              <input
                                type="checkbox"
                                checked={selectedIds.includes(order._id)}
                                onChange={() => toggleSelect(order._id)}
                              />
                            </span>
                            <div>
                              <p className="font-mono text-xs font-bold text-slate-900">
                                {order.orderNumber}
                              </p>
                              <p className="font-medium text-slate-700">
                                {order.shippingAddress?.fullName} · {order.shippingAddress?.city}
                              </p>
                            </div>
                          </label>
                          <OrderStatusBadge status={order.orderStatus} />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                          <div>
                            <p className="font-semibold text-slate-900">
                              {t.courierName || 'Courier'}
                            </p>
                            <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500">
                              <span>{t.trackingNumber || '-'}</span>
                              {t.trackingUrl && (
                                <a
                                  href={t.trackingUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-indigo-600"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-slate-900 tabular-nums">
                              Net {formatPrice(t.netPayable || 0)}
                            </p>
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              COD {formatPrice(t.codAmount || 0)} · Fee -{formatPrice(totalFee)}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              t.settlementStatus === 'SETTLED'
                                ? 'bg-emerald-50 text-emerald-700'
                                : t.settlementStatus === 'PENDING'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {t.settlementStatus || 'NA'}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {canPrintSlips && (
                              <button
                                type="button"
                                onClick={() => printCourierPackingSlips([order])}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-200 px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                <Printer className="h-3.5 w-3.5" /> Slip
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleBulkSync([order._id])}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 text-[11px] font-semibold text-indigo-700"
                            >
                              <RefreshCw className="h-3.5 w-3.5" /> Sync
                            </button>
                            {canSettle && t.settlementStatus === 'PENDING' && (
                              <button
                                type="button"
                                onClick={() => handleMarkSettled([order._id])}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-700"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Settle
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        checked={shipments.length > 0 && selectedIds.length === shipments.length}
                        onChange={toggleSelectAll}
                      />
                    </th>
                    <th className="px-4 py-3">Order &amp; Customer</th>
                    <th className="px-4 py-3">Courier &amp; Tracking</th>
                    <th className="px-4 py-3">Order Status</th>
                    <th className="px-4 py-3 text-right">COD</th>
                    <th className="px-4 py-3 text-right">Fees</th>
                    <th className="px-4 py-3 text-right">Net Payable</th>
                    <th className="px-4 py-3">Settlement</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ledgerLoading ? (
                    <tr>
                      <td colSpan={9} className="px-5 py-10 text-center text-slate-400">
                        Loading shipments...
                      </td>
                    </tr>
                  ) : shipments.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-5 py-12 text-center text-slate-400">
                        No courier shipments yet. Select orders in the Orders page and click{' '}
                        <strong className="text-slate-700">Book Courier</strong> to dispatch.
                      </td>
                    </tr>
                  ) : (
                    shipments.map((order) => {
                      const t = order.tracking || {};
                      const totalFee = Number(t.deliveryCharge || 0) + Number(t.codFee || 0);
                      return (
                        <tr key={order._id} className="hover:bg-slate-50/80">
                          <td className="px-4 py-3.5">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(order._id)}
                              onChange={() => toggleSelect(order._id)}
                            />
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-mono font-bold text-slate-900">{order.orderNumber}</p>
                            <p className="font-medium text-slate-700">
                              {order.shippingAddress?.fullName} · {order.shippingAddress?.city}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-900">{t.courierName}</span>
                              {t.bookingMode && (
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-500">
                                  {t.bookingMode}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500">
                              <span>{t.trackingNumber || '-'}</span>
                              {t.trackingUrl && (
                                <a
                                  href={t.trackingUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-indigo-600 hover:text-indigo-800"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <OrderStatusBadge status={order.orderStatus} />
                            {t.courierStatus && (
                              <p className="mt-1 max-w-[180px] break-words text-[10px] font-semibold leading-snug text-slate-500">
                                {String(t.courierStatus)
                                  .replace(/_/g, ' ')
                                  .toLowerCase()
                                  .replace(/\b\w/g, (c) => c.toUpperCase())}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                            {formatPrice(t.codAmount || 0)}
                          </td>
                          <td className="px-4 py-3.5 text-right text-rose-600 tabular-nums">
                            -{formatPrice(totalFee)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-bold text-slate-900 tabular-nums">
                            {formatPrice(t.netPayable || 0)}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                t.settlementStatus === 'SETTLED'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : t.settlementStatus === 'PENDING'
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {t.settlementStatus || 'NA'}
                            </span>
                            {t.settlementRef && (
                              <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                                {t.settlementRef}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              {canPrintSlips && (
                                <button
                                  type="button"
                                  onClick={() => printCourierPackingSlips([order])}
                                  title="Print Courier Slip"
                                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                                >
                                  <Printer className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleBulkSync([order._id])}
                                title="Sync Live Status"
                                className="rounded-lg border border-slate-200 p-1.5 text-indigo-600 hover:bg-indigo-50"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </button>
                              {canSettle && t.settlementStatus === 'PENDING' && (
                                <button
                                  type="button"
                                  onClick={() => handleMarkSettled([order._id])}
                                  title="Mark Settled"
                                  className="rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-xs">
                <span className="text-slate-500">
                  Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> (
                  {pagination.total} shipments)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: COURIER ACCOUNTS & BALANCES */}
      {effectiveTab === 'accounts' && canViewAccounts && (
        <div className="space-y-4">
          {byCourier.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-400">
              No courier account activity recorded yet.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {byCourier.map((acct) => (
                <div
                  key={acct.courierId}
                  className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Landmark className="h-4 w-4 text-indigo-600" />
                        <h3 className="text-sm font-bold text-slate-900">{acct.courierName}</h3>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {acct.parcels} Parcels · {acct.delivered} Delivered · {acct.returned} Returned
                      </p>
                    </div>
                    {acct.supportsBalance && (canManageAccounts || canConfigApi) && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const res = await courierApi.checkBalance(acct.courierId);
                            if (res.balanceResult?.supported) {
                              toast.success(
                                `${acct.courierName} Balance: ${formatPrice(res.balanceResult.balance)}`
                              );
                              refreshAll();
                            } else {
                              toast(res.balanceResult?.message || 'Add API keys first');
                            }
                          } catch (err) {
                            toast.error(err.response?.data?.message || 'Balance check failed');
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <RefreshCw className="h-3 w-3" /> Live Balance
                      </button>
                    )}
                  </div>

                  {acct.lastBalance !== null && (
                    <div className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800">
                      Portal Wallet Balance: <strong>{formatPrice(acct.lastBalance)}</strong>
                    </div>
                  )}

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Gross COD Collected</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatPrice(acct.grossCod)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Delivery Charges</span>
                      <span className="text-rose-600 tabular-nums">
                        -{formatPrice(acct.deliveryCharges)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">COD Commission Fees</span>
                      <span className="text-rose-600 tabular-nums">
                        -{formatPrice(acct.codFees)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-slate-100 pt-2 font-bold">
                      <span className="text-slate-800">Net Payable</span>
                      <span className="text-slate-900 tabular-nums">
                        {formatPrice(acct.netPayable)}
                      </span>
                    </div>
                    <div className="flex justify-between text-emerald-700">
                      <span>Settled</span>
                      <span className="font-semibold tabular-nums">
                        {formatPrice(acct.settledAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between text-amber-600">
                      <span>Pending Payout</span>
                      <span className="font-bold tabular-nums">
                        {formatPrice(acct.pendingPayout)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PROVIDERS & API SETUP */}
      {effectiveTab === 'providers' && canConfigApi && (
        <div className="space-y-5">
          {/* Add Custom Courier */}
          <form
            onSubmit={handleAddCustomCourier}
            className="grid items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs sm:grid-cols-12"
          >
            <div className="sm:col-span-4">
              <label className="mb-1 block font-semibold text-slate-700">
                Add Custom Courier Partner
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Paperfly or Local Rider"
                className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5 outline-none focus:border-indigo-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold text-slate-700">Dhaka Fee (৳)</label>
              <input
                type="number"
                value={newDhakaFee}
                onChange={(e) => setNewDhakaFee(e.target.value)}
                className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold text-slate-700">Outside Fee (৳)</label>
              <input
                type="number"
                value={newOutsideFee}
                onChange={(e) => setNewOutsideFee(e.target.value)}
                className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold text-slate-700">COD %</label>
              <input
                type="number"
                step="0.1"
                value={newCodPct}
                onChange={(e) => setNewCodPct(e.target.value)}
                className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 py-1.5"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={addingCustom}
                className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" /> Add Courier
              </button>
            </div>
          </form>

          {/* Provider Cards */}
          <div className="grid gap-4 lg:grid-cols-2">
            {couriers.map((provider) => (
              <ProviderConfigCard
                key={provider._id || provider.providerId}
                provider={provider}
                onSaved={refreshAll}
                onDeleted={refreshAll}
                onBalanceChecked={refreshAll}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
