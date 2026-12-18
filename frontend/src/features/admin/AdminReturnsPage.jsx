import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  RotateCcw,
  ShieldAlert,
  Check,
  X,
  SlidersHorizontal,
  ShieldBan,
  Smartphone,
  Globe,
  Cpu,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { formatPrice } from '../../utils/formatPrice';
import { adminApi } from '../../api/admin.api';

export function AdminReturnsPage() {
  const queryClient = useQueryClient();
  const { rmaRequests, updateRmaStatus } = useAdminMockStore();
  const [fraudFilter, setFraudFilter] = useState('ALL');
  const [showRules, setShowRules] = useState(false);

  const { data: fraudData, isLoading: loadingFraud } = useQuery({
    queryKey: ['admin', 'fraud', 'alerts', fraudFilter],
    queryFn: () => adminApi.getFraudAlerts({ status: fraudFilter }),
  });

  const alerts = fraudData?.alerts || [];
  const stats = fraudData?.stats || { flaggedCount: 0, blockedCount: 0, unverifiedOtpCount: 0 };
  const serverConfig = fraudData?.config;

  const [rulesForm, setRulesForm] = useState({
    enabled: true,
    otpThreshold: 70,
    highValueCodLimit: 10000,
    velocityWindowMinutes: 60,
    velocityMaxOrders: 2,
    otpExpiryMinutes: 10,
    blocklistedPhonesText: '',
    blocklistedIpsText: '',
    blocklistedDevicesText: '',
  });

  useEffect(() => {
    if (!serverConfig) return;
    setRulesForm({
      enabled: serverConfig.enabled !== false,
      otpThreshold: serverConfig.otpThreshold ?? 70,
      highValueCodLimit: serverConfig.highValueCodLimit ?? 10000,
      velocityWindowMinutes: serverConfig.velocityWindowMinutes ?? 60,
      velocityMaxOrders: serverConfig.velocityMaxOrders ?? 2,
      otpExpiryMinutes: serverConfig.otpExpiryMinutes ?? 10,
      blocklistedPhonesText: (serverConfig.blocklistedPhones || []).join(', '),
      blocklistedIpsText: (serverConfig.blocklistedIps || []).join(', '),
      blocklistedDevicesText: (serverConfig.blocklistedDevices || []).join(', '),
    });
  }, [serverConfig]);

  const resolveMutation = useMutation({
    mutationFn: ({ orderId, action, addToBlacklist }) =>
      adminApi.resolveFraudAlert(orderId, { action, addToBlacklist }),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'fraud'] });
      toast.success(
        vars.action === 'CLEARED'
          ? 'Order verified and cleared'
          : vars.addToBlacklist
            ? 'Order blocked & customer added to blocklist'
            : 'Order blocked'
      );
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to update fraud alert');
    },
  });

  const saveConfigMutation = useMutation({
    mutationFn: (payload) => adminApi.updateFraudConfig(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'fraud'] });
      toast.success('Fraud Shield rules & blocklist saved');
      setShowRules(false);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to save fraud rules');
    },
  });

  const parseList = (txt) =>
    String(txt || '')
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Returns (RMA) &amp; Fraud Shield
          </h1>
          <p className="text-xs text-slate-500">
            Manage customer return/exchange requests, real-time fraud scoring, OTP holds, and blocklists
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowRules((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          {showRules ? 'Hide Fraud Rules' : 'Fraud Rules & Blocklist'}
        </button>
      </div>

      {/* Fraud Rules & Blocklist Configuration */}
      {showRules && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Fraud Scoring Rules &amp; Blocklist</h2>
              <p className="text-xs text-slate-500">
                Orders scoring at or above the OTP threshold require mobile OTP verification before confirmation or ad
                tracking.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={rulesForm.enabled}
                onChange={(e) => setRulesForm((f) => ({ ...f, enabled: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300"
              />
              Fraud Shield Enabled
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                OTP Trigger Score (10–100)
              </label>
              <input
                type="number"
                min={10}
                max={100}
                value={rulesForm.otpThreshold}
                onChange={(e) => setRulesForm((f) => ({ ...f, otpThreshold: Number(e.target.value) }))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                High-Value COD Limit (৳)
              </label>
              <input
                type="number"
                min={500}
                value={rulesForm.highValueCodLimit}
                onChange={(e) => setRulesForm((f) => ({ ...f, highValueCodLimit: Number(e.target.value) }))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Velocity Window (mins)
              </label>
              <input
                type="number"
                min={5}
                value={rulesForm.velocityWindowMinutes}
                onChange={(e) => setRulesForm((f) => ({ ...f, velocityWindowMinutes: Number(e.target.value) }))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Velocity Max Orders
              </label>
              <input
                type="number"
                min={1}
                value={rulesForm.velocityMaxOrders}
                onChange={(e) => setRulesForm((f) => ({ ...f, velocityMaxOrders: Number(e.target.value) }))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                OTP Expiry (mins)
              </label>
              <input
                type="number"
                min={2}
                max={60}
                value={rulesForm.otpExpiryMinutes}
                onChange={(e) => setRulesForm((f) => ({ ...f, otpExpiryMinutes: Number(e.target.value) }))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Blocklisted Phones (comma separated)
              </label>
              <textarea
                rows={2}
                value={rulesForm.blocklistedPhonesText}
                onChange={(e) => setRulesForm((f) => ({ ...f, blocklistedPhonesText: e.target.value }))}
                placeholder="01700000000, 01811223344"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Blocklisted IPs (comma separated)
              </label>
              <textarea
                rows={2}
                value={rulesForm.blocklistedIpsText}
                onChange={(e) => setRulesForm((f) => ({ ...f, blocklistedIpsText: e.target.value }))}
                placeholder="103.10.20.30"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Blocklisted Device IDs (comma separated)
              </label>
              <textarea
                rows={2}
                value={rulesForm.blocklistedDevicesText}
                onChange={(e) => setRulesForm((f) => ({ ...f, blocklistedDevicesText: e.target.value }))}
                placeholder="fp_a1b2c3d4_..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={saveConfigMutation.isPending}
              onClick={() =>
                saveConfigMutation.mutate({
                  enabled: rulesForm.enabled,
                  otpThreshold: rulesForm.otpThreshold,
                  highValueCodLimit: rulesForm.highValueCodLimit,
                  velocityWindowMinutes: rulesForm.velocityWindowMinutes,
                  velocityMaxOrders: rulesForm.velocityMaxOrders,
                  otpExpiryMinutes: rulesForm.otpExpiryMinutes,
                  blocklistedPhones: parseList(rulesForm.blocklistedPhonesText),
                  blocklistedIps: parseList(rulesForm.blocklistedIpsText),
                  blocklistedDevices: parseList(rulesForm.blocklistedDevicesText),
                })
              }
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saveConfigMutation.isPending ? 'Saving...' : 'Save Fraud Rules'}
            </button>
          </div>
        </div>
      )}

      {/* Real-time Fraud & Risk Scoring Alerts */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
            <h2 className="text-sm font-bold text-slate-900">Fraud &amp; Risk Scoring Alerts</h2>
            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700">
              {stats.flaggedCount} Flagged
            </span>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
              {stats.unverifiedOtpCount} OTP Pending
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
              {stats.blockedCount} Blocked
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            {['ALL', 'FLAGGED', 'BLOCKED', 'CLEARED'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFraudFilter(tab)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  fraudFilter === tab
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {loadingFraud ? (
            <div className="p-6 text-xs text-slate-500">Loading fraud alerts...</div>
          ) : alerts.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No fraud-flagged orders found for this filter.
            </div>
          ) : (
            alerts.map((alert) => (
              <div key={alert.id} className="flex flex-wrap items-start justify-between gap-4 p-5 text-xs">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-slate-900">{alert.orderNumber}</span>
                    <span
                      className={`rounded-md px-2 py-0.5 font-bold tabular-nums ${
                        alert.score >= 70
                          ? 'bg-rose-50 text-rose-700'
                          : alert.score >= 40
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Risk Score: {alert.score}/100
                    </span>
                    <StatusBadge
                      status={
                        alert.status === 'CLEARED'
                          ? 'ACTIVE'
                          : alert.status === 'BLOCKED'
                            ? 'CANCELLED'
                            : 'PENDING'
                      }
                    />
                    {alert.otpRequired && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                          alert.otpVerified
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        <Smartphone className="h-3 w-3" />
                        {alert.otpVerified
                          ? 'OTP Verified (Ad Tracked)'
                          : 'OTP Pending (Ad Tracking Held)'}
                      </span>
                    )}
                  </div>

                  <p className="font-semibold text-slate-800">
                    {alert.customer} ({alert.phone}) · {alert.city || 'N/A'} · {formatPrice(alert.amount)} (
                    {alert.paymentMethod})
                  </p>

                  {alert.reasons?.length > 0 && (
                    <p className="text-rose-600">{alert.reasons.join(' · ')}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] text-slate-500">
                    {alert.clientIp && (
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Globe className="h-3 w-3" /> IP: {alert.clientIp}
                      </span>
                    )}
                    {alert.signals?.deviceFingerprint && (
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Cpu className="h-3 w-3" /> Device: {alert.signals.deviceFingerprint}
                      </span>
                    )}
                    {alert.signals?.timezone && <span>TZ: {alert.signals.timezone}</span>}
                    {alert.signals?.checkoutDurationSec !== null &&
                      alert.signals?.checkoutDurationSec !== undefined && (
                        <span>Checkout: {alert.signals.checkoutDurationSec}s</span>
                      )}
                    {alert.signals?.webdriver && (
                      <span className="font-bold text-rose-600">Bot/WebDriver</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {alert.status !== 'CLEARED' && (
                    <button
                      type="button"
                      disabled={resolveMutation.isPending}
                      onClick={() => resolveMutation.mutate({ orderId: alert.id, action: 'CLEARED' })}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Mark Safe
                    </button>
                  )}
                  {alert.status !== 'BLOCKED' && (
                    <button
                      type="button"
                      disabled={resolveMutation.isPending}
                      onClick={() =>
                        resolveMutation.mutate({
                          orderId: alert.id,
                          action: 'BLOCKED',
                          addToBlacklist: true,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700"
                    >
                      <ShieldBan className="h-3.5 w-3.5" /> Block &amp; Blacklist
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* RMA Workflow */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
          <RotateCcw className="h-4 w-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900">Return &amp; Exchange Requests (RMA)</h2>
        </div>

        <div className="divide-y divide-slate-100">
          {rmaRequests.map((rma) => (
            <div key={rma.id} className="flex flex-wrap items-center justify-between gap-4 p-5 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono font-bold text-slate-900">{rma.id}</span>
                  <span className="text-slate-400">Order {rma.orderNumber}</span>
                  <StatusBadge
                    status={
                      rma.status === 'APPROVED'
                        ? 'ACTIVE'
                        : rma.status === 'REJECTED'
                          ? 'CANCELLED'
                          : 'PENDING'
                    }
                  />
                </div>
                <p className="font-semibold text-slate-800">{rma.item}</p>
                <p className="text-slate-500">
                  {rma.customer} · Reason: {rma.reason} · Value: {formatPrice(rma.amount)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    updateRmaStatus(rma.id, 'APPROVED');
                    toast.success(`${rma.id} approved for refund/exchange`);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-emerald-600"
                >
                  <Check className="h-3.5 w-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateRmaStatus(rma.id, 'REJECTED');
                    toast.success(`${rma.id} rejected`);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                >
                  <X className="h-3.5 w-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
