import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Blocks,
  CheckCircle2,
  Cloud,
  Copy,
  KeyRound,
  Link2Off,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { moduleManagerApi } from '../../api/moduleManager.api';

const CATEGORIES = ['All', 'Growth', 'Operations', 'Communication', 'Finance'];

const MODULE_IMPACT_WARNINGS = {
  funnels: 'Disabling Landing Page Funnels will hide all active /lp/* landing pages from shoppers.',
  campaigns_coupons: 'Disabling Campaigns, BOGO & Loyalty will stop active promo campaigns, coupons, and gift cards.',
  upsells: 'Disabling Upsells & Order Bumps will hide post-purchase offers on the Thank You page.',
  meta_ads_tracking: 'Disabling Meta Ads & CAPI Tracking will stop server-side CAPI/GA4/TikTok event relays and ad feeds.',
  omnichannel_inbox: 'Disabling Unified Inbox will hide the live chat bubble on the storefront and pause Meta webhooks.',
  ai_support_bot: 'Disabling AI Support Agent will stop automated Himu AI replies inside live chat.',
  pbx_softphone: 'Disabling IP PBX Softphone will hide the call center dock from staff.',
  fraud_shield: 'Disabling Fraud Shield will stop automated order risk scoring and OTP checks at checkout.',
  rma_returns: 'Disabling Returns & Exchange will pause customer return submissions.',
  finance_pro: 'Disabling Finance 2.0 will lock accounting, cashbook, and bill statement screens.',
  warehouses_po: 'Disabling Multi-Warehouse & Restock will lock warehouse transfers and PO/GRN screens.',
};

export function AdminModulesPage() {
  const qc = useQueryClient();
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [hubUrl, setHubUrl] = useState('https://ecom.cloudetech.org');
  const [licenseKey, setLicenseKey] = useState('');
  const [showConnect, setShowConnect] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-modules-marketplace'],
    queryFn: moduleManagerApi.getMarketplace,
  });

  useEffect(() => {
    if (data?.connection?.hubUrl) {
      setHubUrl(data.connection.hubUrl);
    }
  }, [data?.connection?.hubUrl]);

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ['admin-modules-marketplace'] });
    qc.invalidateQueries({ queryKey: ['admin-modules-status'] });
  };

  const connectMut = useMutation({
    mutationFn: () => moduleManagerApi.connectHub({ hubUrl, licenseKey }),
    onSuccess: () => {
      toast.success('Connected to Cloud E Hub!');
      setShowConnect(false);
      setLicenseKey('');
      refreshAll();
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Could not connect license'),
  });

  const syncMut = useMutation({
    mutationFn: moduleManagerApi.syncHub,
    onSuccess: () => {
      toast.success('License & modules synced!');
      refreshAll();
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Sync failed'),
  });

  const disconnectMut = useMutation({
    mutationFn: moduleManagerApi.disconnectHub,
    onSuccess: () => {
      toast.success('Switched to standalone mode');
      refreshAll();
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Disconnect failed'),
  });

  const installMut = useMutation({
    mutationFn: (key) => moduleManagerApi.installModule(key),
    onSuccess: (res) => {
      toast.success(`Module "${res.moduleKey}" installed & activated!`);
      refreshAll();
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Install failed'),
  });

  const uninstallMut = useMutation({
    mutationFn: (key) => moduleManagerApi.uninstallModule(key),
    onSuccess: (res) => {
      toast.success(`Module "${res.moduleKey}" disabled`);
      refreshAll();
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Uninstall failed'),
  });

  const connection = data?.connection;
  const allModules = data?.modules || [];
  const filtered = allModules.filter((m) => {
    if (category !== 'All' && m.category !== category) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return `${m.name} ${m.description} ${m.key} ${m.category}`.toLowerCase().includes(q);
    }
    return true;
  });

  const activeCount = allModules.filter((m) => m.enabled).length;
  const daysToExpiry =
    connection?.connected && connection?.expiresAt
      ? Math.ceil((new Date(connection.expiresAt).getTime() - Date.now()) / 86_400_000)
      : null;
  const licenseInvalid =
    Boolean(connection?.connected) && (!connection.tokenValid || connection.status === 'SUSPENDED');

  const copyStoreIdentity = () => {
    const info = `Domain: ${window.location.host}\nSite ID: ${connection?.siteId || 'standalone'}`;
    navigator.clipboard?.writeText(info);
    toast.success('Copied Site ID & Domain for Hub support');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <Blocks className="h-6 w-6 text-indigo-600" />
            Modules Marketplace
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Install, activate, or disable Cloud E Store modules directly in one click — no manual file uploads required.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          {activeCount} / {allModules.length} Modules Active
        </div>
      </div>

      {/* License Lifecycle Warning Banners */}
      {licenseInvalid && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div>
              <p className="font-bold">
                {connection?.status === 'SUSPENDED'
                  ? 'Store License Suspended'
                  : 'License Expired or Invalid'}
              </p>
              <p className="mt-0.5">
                Licensed modules are locked until your plan is renewed or synced with Cloud E Hub.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => syncMut.mutate()}
            disabled={syncMut.isPending}
            className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
          >
            Retry Sync
          </button>
        </div>
      )}
      {!licenseInvalid && daysToExpiry !== null && daysToExpiry <= 7 && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            <strong>License Expiring Soon:</strong> Your Cloud E Store license expires in{' '}
            {Math.max(0, daysToExpiry)} day(s). Renew on Cloud E Hub to avoid interruption.
          </p>
        </div>
      )}

      {/* Cloud E Hub License Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3 sm:items-center">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${connection?.connected ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400' : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'}`}>
              <Cloud className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {connection?.connected ? 'Connected to Cloud E Hub' : 'Standalone Mode'}
                </h2>
                {connection?.connected ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold capitalize text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <ShieldCheck className="h-3 w-3" /> {connection.planSlug || 'Licensed'}
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    All Built-in Modules Unlocked
                  </span>
                )}
              </div>
              <p className="mt-0.5 break-all text-xs text-slate-500 dark:text-slate-400">
                {connection?.connected ? (
                  <>
                    <span className="break-all">{connection.hubUrl}</span> · Key <code className="break-all">{connection.licenseKeyMasked}</code>
                    {connection.lastSyncedAt ? ` · Synced ${new Date(connection.lastSyncedAt).toLocaleString()}` : ''}
                  </>
                ) : (
                  'Connect a Cloud E Hub license key (ecom.cloudetech.org) to sync central entitlements & plans.'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copyStoreIdentity}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Copy className="h-3.5 w-3.5" /> Copy Site ID
            </button>
            {connection?.connected && (
              <>
                <button
                  type="button"
                  onClick={() => syncMut.mutate()}
                  disabled={syncMut.isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncMut.isPending ? 'animate-spin' : ''}`} />
                  Sync License
                </button>
                {connection?.disconnectLocked ? (
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                    <Lock className="h-3.5 w-3.5" /> Managed License
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Disconnect Cloud E Hub license and switch to standalone mode?')) {
                        disconnectMut.mutate();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                  >
                    <Link2Off className="h-3.5 w-3.5" /> Disconnect
                  </button>
                )}
              </>
            )}
            {!connection?.disconnectLocked && (
              <button
                type="button"
                onClick={() => setShowConnect((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <KeyRound className="h-3.5 w-3.5" />
                {connection?.connected ? 'Change License' : 'Connect Hub License'}
              </button>
            )}
          </div>
        </div>

        {showConnect && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              connectMut.mutate();
            }}
            className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3 dark:border-slate-800"
          >
            <input
              required
              value={hubUrl}
              onChange={(e) => setHubUrl(e.target.value)}
              placeholder="https://ecom.cloudetech.org"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              required
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              placeholder="CES-XXXX-XXXX-XXXX-XXXX"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              disabled={connectMut.isPending}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-60 dark:bg-indigo-600"
            >
              {connectMut.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Verify &amp; Activate
            </button>
          </form>
        )}

        {data?.fallbackError && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
            {data.fallbackError}
          </p>
        )}
      </div>

      {/* Category & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar -mx-4 flex w-[calc(100%+2rem)] gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:w-auto sm:flex-wrap sm:px-0 sm:pb-0">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category === c
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search modules..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-400 dark:border-slate-700 dark:bg-slate-900">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading Cloud E Store modules...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error?.response?.data?.message || 'Failed to load modules marketplace'}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => {
            const busy =
              (installMut.isPending && installMut.variables === m.key) ||
              (uninstallMut.isPending && uninstallMut.variables === m.key);
            return (
              <div
                key={m.key}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-200 dark:border-slate-700 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{m.name}</h3>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {m.category} · v{m.version || '2.0.0'}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        m.tier === 'STARTER'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : m.tier === 'BUSINESS'
                            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                      }`}
                    >
                      {m.tier}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {m.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  {m.upgradeRequired ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                      <Lock className="h-3.5 w-3.5" /> Upgrade Plan on Hub
                    </span>
                  ) : m.enabled ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Active
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-slate-400">Not Installed</span>
                  )}

                  {m.upgradeRequired ? (
                    <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-400 dark:bg-slate-800">
                      Locked
                    </span>
                  ) : m.enabled ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        const impact = MODULE_IMPACT_WARNINGS[m.key];
                        const msg = impact ? `${impact}\n\nContinue disabling "${m.name}"?` : `Disable "${m.name}"?`;
                        if (window.confirm(msg)) uninstallMut.mutate(m.key);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                      Disable
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => installMut.mutate(m.key)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {busy && <Loader2 className="h-3 w-3 animate-spin" />}
                      Install
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
