import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  MessageCircle,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  Settings2,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { CustomSelect } from '../../components/common/FormControls';
import { CallActionButton } from './components/CallActionButton';
import { CreateAdminOrderModal } from './components/CreateAdminOrderModal';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { formatPrice } from '../../utils/formatPrice';
import { useAuthStore } from '../../store/authStore';
import { hasAnyPermission, hasPermission } from '../../utils/permissions';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'ABANDONED', label: 'Abandoned' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'RECOVERED', label: 'Recovered' },
  { value: 'DISMISSED', label: 'Dismissed' },
];

const SOURCE_OPTIONS = [
  { value: '', label: 'All Sources' },
  { value: 'CHECKOUT', label: 'Checkout' },
  { value: 'FUNNEL', label: 'Funnel' },
];

const TEMPLATE_VARS = [
  '{{customerName}}',
  '{{itemsSummary}}',
  '{{totalAmount}}',
  '{{recoveryUrl}}',
  '{{couponCode}}',
  '{{storeName}}',
];

function getStatusBadgeClass(status) {
  if (status === 'RECOVERED') return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  if (status === 'CONTACTED') return 'border-indigo-200 bg-indigo-50 text-indigo-700';
  if (status === 'DISMISSED') return 'border-slate-200 bg-slate-100 text-slate-600';
  return 'border-amber-200 bg-amber-50 text-amber-700';
}

function formatIdleTime(dateStr) {
  if (!dateStr) return '—';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ${mins % 60}m ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function buildFrontendRecoveryUrl(item) {
  if (typeof window === 'undefined' || !item?.recoveryToken) return '';
  const origin = window.location.origin;
  if (item.source === 'FUNNEL' && item.funnelSlug) {
    return `${origin}/lp/${encodeURIComponent(item.funnelSlug)}?recover=${encodeURIComponent(
      item.recoveryToken
    )}`;
  }
  return `${origin}/checkout?recover=${encodeURIComponent(item.recoveryToken)}`;
}

function buildWaDeepLink(item, couponCode = '') {
  const digits = String(item?.customer?.phone || '').replace(/\D/g, '');
  if (!digits) return '';
  const waPhone = digits.startsWith('88') ? digits : digits.startsWith('01') ? `88${digits}` : digits;
  const url = buildFrontendRecoveryUrl(item);
  const firstItem = item.items?.[0]?.title || item.funnelTitle || 'your selected item';
  const couponLine = couponCode ? ` Use coupon ${couponCode} for a special discount!` : '';
  const text = `Assalamu Alaikum ${
    item.customer?.fullName || ''
  }, your order for ${firstItem} (${formatPrice(item.totalAmount || item.subtotal || 0)}) is still waiting.${couponLine} Complete your order here: ${url}`;
  return `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`;
}

function RecoverySettingsForm({ initialConfig, onSaved, canSaveConfig, canRunSweep }) {
  const [form, setForm] = useState({
    enabled: initialConfig?.enabled !== false,
    autoSmsEnabled: Boolean(initialConfig?.autoSmsEnabled),
    autoEmailEnabled: Boolean(initialConfig?.autoEmailEnabled),
    autoWhatsappEnabled: Boolean(initialConfig?.autoWhatsappEnabled),
    step1DelayMinutes: Number(initialConfig?.step1DelayMinutes || 30),
    step1Template: initialConfig?.step1Template || '',
    step2Enabled: Boolean(initialConfig?.step2Enabled),
    step2DelayMinutes: Number(initialConfig?.step2DelayMinutes || 360),
    step2CouponCode: initialConfig?.step2CouponCode || '',
    step2Template: initialConfig?.step2Template || '',
    emailSubject: initialConfig?.emailSubject || 'Complete your order at {{storeName}}',
  });
  const [saving, setSaving] = useState(false);
  const [sweeping, setSweeping] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateAbandonedCartConfig(form);
      toast.success('Auto-recovery settings saved');
      onSaved?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleRunSweep = async () => {
    setSweeping(true);
    try {
      const res = await adminApi.runAbandonedCartSweep();
      if (res?.skipped) {
        toast(`Sweep skipped: ${res.reason}`);
      } else {
        toast.success(`Sweep completed — ${res.processed} checked, ${res.sent} sent`);
      }
      onSaved?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to run sweep');
    } finally {
      setSweeping(false);
    }
  };

  const insertVar = (field, token) => {
    setForm((prev) => ({
      ...prev,
      [field]: `${prev[field] || ''} ${token}`.trim(),
    }));
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Automated Recovery Scheduler</h3>
          <p className="mt-0.5 text-xs text-slate-600">
            Checks every 2 minutes for abandoned checkouts and dispatches reminders via your configured SMS Gateway, WhatsApp Cloud API, or SMTP Email.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {canRunSweep && (
            <button
              type="button"
              disabled={sweeping}
              onClick={handleRunSweep}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {sweeping ? 'Running...' : 'Run Sweep Now'}
            </button>
          )}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-indigo-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800">
            <input
              type="checkbox"
              disabled={!canSaveConfig}
              checked={form.enabled}
              onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
            />
            {form.enabled ? 'Scheduler Active' : 'Paused'}
          </label>
        </div>
      </div>

      {/* Auto Channels */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Auto-Send Channels
            </h4>
            <p className="text-[11px] text-slate-500">
              Configure SMS, WhatsApp &amp; SMTP credentials in{' '}
              <Link to="/admin/inbox/settings" className="font-semibold text-indigo-600 underline">
                Inbox Settings
              </Link>
              .
            </p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              key: 'autoSmsEnabled',
              label: 'Auto SMS',
              desc: 'Uses SMS Gateway',
              icon: Smartphone,
              tone: 'text-sky-600 bg-sky-50 border-sky-200',
            },
            {
              key: 'autoWhatsappEnabled',
              label: 'Auto WhatsApp',
              desc: 'Uses Meta Cloud API',
              icon: MessageCircle,
              tone: 'text-emerald-600 bg-emerald-50 border-emerald-200',
            },
            {
              key: 'autoEmailEnabled',
              label: 'Auto Email',
              desc: 'Uses SMTP Mail Server',
              icon: Mail,
              tone: 'text-rose-600 bg-rose-50 border-rose-200',
            },
          ].map((ch) => {
            const Icon = ch.icon;
            return (
              <label
                key={ch.key}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                  form[ch.key] ? ch.tone : 'border-slate-200 bg-slate-50/60 text-slate-600'
                }`}
              >
                <input
                  type="checkbox"
                  checked={form[ch.key]}
                  onChange={(e) => setForm((p) => ({ ...p, [ch.key]: e.target.checked }))}
                  className="mt-1"
                />
                <div className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Icon className="h-3.5 w-3.5" /> {ch.label}
                  </span>
                  <span className="block text-[11px] text-slate-500">{ch.desc}</span>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      {/* Step 1 Template */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-slate-900">Step 1 — Friendly Reminder</h4>
            <p className="text-[11px] text-slate-500">
              First follow-up sent automatically after the checkout stays idle.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-slate-600">Send after</span>
            <input
              type="number"
              min={5}
              max={10080}
              value={form.step1DelayMinutes}
              onChange={(e) =>
                setForm((p) => ({ ...p, step1DelayMinutes: Number(e.target.value) || 30 }))
              }
              className="h-8 w-20 rounded-lg border border-slate-200 px-2 text-center font-semibold"
            />
            <span className="text-slate-500">minutes</span>
          </div>
        </div>
        <textarea
          rows={3}
          value={form.step1Template}
          onChange={(e) => setForm((p) => ({ ...p, step1Template: e.target.value }))}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
        />
        <div className="flex flex-wrap gap-1.5">
          {TEMPLATE_VARS.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => insertVar('step1Template', v)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              +{v}
            </button>
          ))}
        </div>
      </div>

      {/* Step 2 Template */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <input
              type="checkbox"
              checked={form.step2Enabled}
              onChange={(e) => setForm((p) => ({ ...p, step2Enabled: e.target.checked }))}
            />
            <div>
              <h4 className="text-sm font-bold text-slate-900">Step 2 — Discount Incentive Follow-Up</h4>
              <p className="text-[11px] text-slate-500">
                Optional second reminder with a coupon code if they still haven&apos;t ordered.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="font-medium text-slate-600">Delay</span>
              <input
                type="number"
                min={15}
                max={20160}
                value={form.step2DelayMinutes}
                onChange={(e) =>
                  setForm((p) => ({ ...p, step2DelayMinutes: Number(e.target.value) || 360 }))
                }
                className="h-8 w-20 rounded-lg border border-slate-200 px-2 text-center font-semibold"
              />
              <span className="text-slate-500">min</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-medium text-slate-600">Coupon</span>
              <input
                value={form.step2CouponCode}
                onChange={(e) =>
                  setForm((p) => ({ ...p, step2CouponCode: e.target.value.toUpperCase() }))
                }
                placeholder="SAVE5"
                className="h-8 w-28 rounded-lg border border-slate-200 px-2.5 font-mono font-semibold uppercase"
              />
            </div>
          </div>
        </div>
        <textarea
          rows={3}
          disabled={!form.step2Enabled}
          value={form.step2Template}
          onChange={(e) => setForm((p) => ({ ...p, step2Template: e.target.value }))}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs outline-none focus:border-indigo-500 focus:bg-white disabled:opacity-50"
        />
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-600">
            Email Subject Line
          </label>
          <input
            value={form.emailSubject}
            onChange={(e) => setForm((p) => ({ ...p, emailSubject: e.target.value }))}
            className="h-9 w-full max-w-md rounded-xl border border-slate-200 px-3 text-xs"
          />
        </div>
      </div>

      {canSaveConfig && (
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Recovery Settings'}
          </button>
        </div>
      )}
    </form>
  );
}

export function AdminAbandonedCartsPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canContact = hasPermission(currentUser, 'abandoned_carts.contact');
  const canConvert = hasPermission(currentUser, 'abandoned_carts.convert');
  const canRecoverOrder = canConvert || hasPermission(currentUser, 'orders.create_manual');
  const rawOrderStatuses = useAdminMockStore((s) => s.orderStatuses);
  const canClaimAssign = hasPermission(currentUser, 'abandoned_carts.claim_assign');
  const canDelete = hasPermission(currentUser, 'abandoned_carts.export_delete');
  const canSaveRecoveryConfig = hasPermission(currentUser, 'settings.checkout');
  const canRunSweep = hasAnyPermission(currentUser, ['abandoned_carts.contact', 'settings.checkout']);
  const canOpenSettingsTab = canSaveRecoveryConfig || canRunSweep;
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('list');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);

  const [sendModal, setSendModal] = useState(null);
  const [sendChannel, setSendChannel] = useState('SMS');
  const [sendCoupon, setSendCoupon] = useState('');
  const [sendCustomMsg, setSendCustomMsg] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [recoverItem, setRecoverItem] = useState(null);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin', 'abandoned-carts', statusFilter, sourceFilter, debouncedSearch, page],
    queryFn: () =>
      adminApi.getAbandonedCarts({
        status: statusFilter,
        source: sourceFilter,
        q: debouncedSearch,
        page,
        limit: 20,
      }),
    placeholderData: keepPreviousData,
  });

  const { data: configData } = useQuery({
    queryKey: ['admin', 'abandoned-carts', 'config'],
    queryFn: adminApi.getAbandonedCartConfig,
    enabled: canOpenSettingsTab,
  });

  const items = data?.items || [];
  const channels = data?.channels || {
    whatsappEnabled: false,
    smsEnabled: false,
    emailEnabled: false,
  };
  const stats = data?.stats || {
    activeCount: 0,
    abandonedCount: 0,
    contactedCount: 0,
    potentialRevenue: 0,
    recoveredCount: 0,
    recoveredRevenue: 0,
    recoveryRate: 0,
  };
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'abandoned-carts'] });
  };

  const openSendModal = (item, defaultChannel = 'SMS') => {
    setSendModal(item);
    setSendChannel(defaultChannel);
    setSendCoupon(configData?.step2CouponCode || item.couponCode || '');
    setSendCustomMsg('');
  };

  const handleSendManual = async (e) => {
    e.preventDefault();
    if (!sendModal) return;
    setSendingMsg(true);
    try {
      const res = await adminApi.sendAbandonedCartRecovery(sendModal._id, {
        channel: sendChannel,
        step: sendCoupon ? 2 : 1,
        couponCode: sendCoupon.trim().toUpperCase(),
        customMessage: sendCustomMsg.trim(),
      });
      if (res.status === 'SENT') {
        toast.success(`Recovery ${sendChannel} sent!`);
      } else if (res.status === 'SIMULATED') {
        toast(res.errorMessage || 'Logged (gateway not enabled)', { icon: 'ℹ️' });
      } else {
        toast.error(res.errorMessage || 'Delivery failed');
      }
      setSendModal(null);
      refreshAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send reminder');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleStatusChange = async (item, nextStatus) => {
    try {
      await adminApi.updateAbandonedCart(item._id, { status: nextStatus });
      toast.success(`Marked as ${nextStatus}`);
      refreshAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete abandoned checkout for ${item.customer?.fullName || item.customer?.phone || 'visitor'}?`)) {
      return;
    }
    try {
      await adminApi.deleteAbandonedCart(item._id);
      toast.success('Deleted');
      refreshAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Delete failed');
    }
  };

  const copyRecoveryLink = (item) => {
    const url = buildFrontendRecoveryUrl(item);
    navigator.clipboard?.writeText(url).catch(() => {});
    toast.success('Recovery link copied!');
  };

  return (
    <div className="min-w-0 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            <RotateCcw className="h-5 w-5 text-indigo-600" />
            Abandoned Carts &amp; Recovery
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Capture checkout &amp; funnel drop-offs live, call customers directly, and automate SMS, WhatsApp &amp; Email follow-ups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <ShoppingCart className="h-3.5 w-3.5" /> Abandoned List
            </button>
            {canOpenSettingsTab && (
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === 'settings'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Settings2 className="h-3.5 w-3.5" /> Auto-Recovery
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={refreshAll}
            disabled={isFetching}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Active Abandoned</span>
            <ShoppingCart className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.activeCount}
          </p>
          <p className="mt-1 text-[11px] text-amber-700">
            Potential: {formatPrice(stats.potentialRevenue)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Recovered Orders</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.recoveredCount}
          </p>
          <p className="mt-1 text-[11px] font-medium text-emerald-700">
            Revenue: {formatPrice(stats.recoveredRevenue)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Recovery Rate</span>
            <TrendingUp className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.recoveryRate}%
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            From tracked abandoned checkouts
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Follow-Ups Sent</span>
            <Send className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.contactedCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {stats.abandonedCount} awaiting first contact
          </p>
        </div>
      </div>

      {activeTab === 'settings' && canOpenSettingsTab ? (
        <RecoverySettingsForm
          key={configData ? 'loaded' : 'loading'}
          initialConfig={configData}
          canSaveConfig={canSaveRecoveryConfig}
          canRunSweep={canRunSweep}
          onSaved={refreshAll}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
            <div className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto pb-0.5">
              {STATUS_TABS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(t.value);
                    setPage(1);
                  }}
                  className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition sm:min-h-0 ${
                    statusFilter === t.value
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <div className="relative min-w-0 flex-1 sm:w-52 sm:flex-none">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search name, phone, item..."
                  className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-8 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <CustomSelect
                value={sourceFilter}
                onChange={(v) => {
                  setSourceFilter(v);
                  setPage(1);
                }}
                options={SOURCE_OPTIONS}
                className="w-full min-[420px]:w-36"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3, 4].map((k) => (
                <div key={k} className="h-14 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <ShoppingCart className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-800">
                No abandoned checkouts captured yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Whenever a customer enters their phone or email on Checkout or any Funnel page without ordering, they&apos;ll appear here live.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Cards (md:hidden) — 1-tap Call, WhatsApp & Remind */}
              <div className="divide-y divide-slate-100 md:hidden">
                {items.map((item) => {
                  const waUrl = buildWaDeepLink(item, configData?.step2CouponCode || '');
                  const firstItem = item.items?.[0];
                  return (
                    <div key={item._id} className="space-y-3 p-4 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-bold text-slate-900">
                              {item.customer?.fullName || 'Guest Visitor'}
                            </p>
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${getStatusBadgeClass(
                                item.status
                              )}`}
                            >
                              {item.status}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            {item.customer?.phone && (
                              <CallActionButton
                                phone={item.customer.phone}
                                variant="inline"
                                showDirectSoftphone
                              />
                            )}
                            {item.customer?.city && (
                              <span className="text-[11px] text-slate-400">
                                {item.customer.city}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-bold text-slate-900 tabular-nums">
                            {formatPrice(item.totalAmount || item.subtotal || 0)}
                          </p>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-slate-400">
                            <Clock className="h-2.5 w-2.5" /> {formatIdleTime(item.lastActivityAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-2.5">
                        {firstItem?.image && (
                          <img
                            src={firstItem.image}
                            alt={firstItem.title}
                            className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-slate-800">
                            {firstItem?.title || item.funnelTitle || 'Checkout Items'}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {item.items?.length || 0} item(s) · {item.source}
                            {item.reminderCount > 0 ? ` · ${item.reminderCount} reminder(s)` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {canContact && channels.whatsappEnabled && waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700"
                            >
                              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                            </a>
                          )}
                          {canRecoverOrder && item.status !== 'RECOVERED' && (
                            <button
                              type="button"
                              onClick={() => setRecoverItem(item)}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white transition hover:bg-emerald-700"
                            >
                              <ShoppingBag className="h-3.5 w-3.5" /> Recover
                            </button>
                          )}
                          {canContact && item.status !== 'RECOVERED' && (
                            <button
                              type="button"
                              onClick={() =>
                                openSendModal(item, item.customer?.phone ? 'SMS' : 'EMAIL')
                              }
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700"
                            >
                              <Send className="h-3.5 w-3.5" /> Remind
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => copyRecoveryLink(item)}
                            title="Copy recovery link"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          {(canConvert || canClaimAssign) && item.status !== 'DISMISSED' && item.status !== 'RECOVERED' && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(item, 'DISMISSED')}
                              className="inline-flex min-h-[36px] items-center rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-500"
                            >
                              Dismiss
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(item)}
                              aria-label="Delete"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[920px] text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3 text-right">Value</th>
                    <th className="px-4 py-3">Status &amp; Idle</th>
                    <th className="px-4 py-3">Follow-Ups</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const waUrl = buildWaDeepLink(item, configData?.step2CouponCode || '');
                    const firstItem = item.items?.[0];
                    return (
                      <tr key={item._id} className="transition hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-slate-900">
                            {item.customer?.fullName || 'Guest Visitor'}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2">
                            {item.customer?.phone && (
                              <CallActionButton
                                phone={item.customer.phone}
                                variant="inline"
                                showDirectSoftphone
                              />
                            )}
                            {item.customer?.email && (
                              <span className="text-[11px] text-slate-500">{item.customer.email}</span>
                            )}
                          </div>
                          {item.customer?.city && (
                            <p className="mt-0.5 text-[10px] text-slate-400">
                              {item.customer.street ? `${item.customer.street}, ` : ''}
                              {item.customer.city}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              item.source === 'FUNNEL'
                                ? 'border-violet-200 bg-violet-50 text-violet-700'
                                : 'border-slate-200 bg-slate-100 text-slate-700'
                            }`}
                          >
                            {item.source}
                          </span>
                          {item.funnelTitle && (
                            <p className="mt-1 max-w-[140px] truncate text-[11px] text-slate-500">
                              {item.funnelTitle}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            {firstItem?.image && (
                              <img
                                src={firstItem.image}
                                alt={firstItem.title}
                                className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="max-w-[190px] truncate font-medium text-slate-800">
                                {firstItem?.title || item.funnelTitle || 'Checkout Items'}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {item.items?.length || 0} item(s)
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                          {formatPrice(item.totalAmount || item.subtotal || 0)}
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${getStatusBadgeClass(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>
                          {item.recoveredOrderNumber ? (
                            <Link
                              to={`/admin/orders?inspect=${encodeURIComponent(
                                item.recoveredOrderNumber
                              )}`}
                              className="mt-1 flex items-center gap-1 font-mono text-[10px] font-semibold text-emerald-700 hover:underline"
                            >
                              {item.recoveredOrderNumber} <ExternalLink className="h-2.5 w-2.5" />
                            </Link>
                          ) : (
                            <p className="mt-1 inline-flex items-center gap-1 text-[10px] text-slate-400">
                              <Clock className="h-2.5 w-2.5" /> {formatIdleTime(item.lastActivityAt)}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          {item.reminderCount > 0 ? (
                            <div className="space-y-0.5">
                              <p className="font-semibold text-slate-700">
                                {item.reminderCount} sent
                              </p>
                              <div className="flex flex-wrap gap-1">
                                {(item.remindersSent || []).slice(-2).map((r, i) => (
                                  <span
                                    key={i}
                                    title={r.errorMessage || r.messagePreview}
                                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                                      r.status === 'SENT'
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : r.status === 'SIMULATED'
                                          ? 'bg-amber-50 text-amber-700'
                                          : 'bg-rose-50 text-rose-700'
                                    }`}
                                  >
                                    {r.channel}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">None yet</span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {canContact && channels.whatsappEnabled && waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noreferrer"
                                title="Open pre-filled WhatsApp chat"
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                              >
                                <MessageCircle className="h-3 w-3" /> WA
                              </a>
                            )}
                            {canRecoverOrder && item.status !== 'RECOVERED' && (
                              <button
                                type="button"
                                onClick={() => setRecoverItem(item)}
                                title="Create order & mark recovered"
                                className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
                              >
                                <ShoppingBag className="h-3 w-3" /> Recover
                              </button>
                            )}
                            {canContact && item.status !== 'RECOVERED' && (
                              <button
                                type="button"
                                onClick={() =>
                                  openSendModal(item, item.customer?.phone ? 'SMS' : 'EMAIL')
                                }
                                title="Send SMS / WhatsApp / Email reminder"
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                              >
                                <Send className="h-3 w-3" /> Remind
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => copyRecoveryLink(item)}
                              title="Copy recovery link"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            {(canConvert || canClaimAssign) && item.status !== 'DISMISSED' && item.status !== 'RECOVERED' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(item, 'DISMISSED')}
                                title="Dismiss"
                                className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-2 text-[10px] font-semibold text-slate-500 hover:bg-slate-50"
                              >
                                Dismiss
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => handleDelete(item)}
                                title="Delete"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 disabled:opacity-40"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Manual Recovery Modal */}
      {canContact && sendModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setSendModal(null)}
          />
          <form
            onSubmit={handleSendManual}
            className="relative max-h-[92dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-5"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Send Recovery Reminder</h3>
                <p className="text-xs text-slate-500">
                  To: {sendModal.customer?.fullName || 'Guest'} ·{' '}
                  {sendModal.customer?.phone || sendModal.customer?.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSendModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {['SMS', ...(channels.whatsappEnabled ? ['WHATSAPP'] : []), 'EMAIL'].map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setSendChannel(ch)}
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    sendChannel === ch
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Optional Incentive Coupon Code
              </label>
              <input
                value={sendCoupon}
                onChange={(e) => setSendCoupon(e.target.value.toUpperCase())}
                placeholder="e.g. SAVE5"
                className="h-9 w-full rounded-xl border border-slate-200 px-3 font-mono text-xs uppercase"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Custom Message (leave empty to use saved template)
              </label>
              <textarea
                rows={3}
                value={sendCustomMsg}
                onChange={(e) => setSendCustomMsg(e.target.value)}
                placeholder="Supports {{customerName}}, {{itemsSummary}}, {{totalAmount}}, {{couponCode}}, {{recoveryUrl}}"
                className="w-full rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSendModal(null)}
                className="h-9 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sendingMsg}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {sendingMsg ? 'Sending...' : `Send ${sendChannel}`}
              </button>
            </div>
          </form>
        </div>
      )}

      <CreateAdminOrderModal
        open={Boolean(recoverItem)}
        onClose={() => setRecoverItem(null)}
        statusOptions={rawOrderStatuses}
        initialDraft={
          recoverItem
            ? {
                abandonedCheckoutId: recoverItem._id,
                customer: recoverItem.customer || {},
                items: recoverItem.items || [],
                discountAmount: recoverItem.discountAmount || 0,
                notes: recoverItem.notes || '',
                adminNotes: `Recovered from abandoned checkout (${recoverItem.source || 'CHECKOUT'})`,
              }
            : null
        }
        onCreated={() => {
          queryClient.invalidateQueries({ queryKey: ['admin', 'abandoned-carts'] });
          queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
          queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });
          setRecoverItem(null);
        }}
      />
    </div>
  );
}
