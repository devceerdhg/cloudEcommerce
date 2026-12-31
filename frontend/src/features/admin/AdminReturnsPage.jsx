import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
  Plus,
  Search,
  ClipboardCheck,
  PackageCheck,
  Settings2,
  AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { formatPrice } from '../../utils/formatPrice';
import { adminApi } from '../../api/admin.api';
import { useAuthStore } from '../../store/authStore';
import { hasAnyPermission, hasPermission } from '../../utils/permissions';

const RMA_STATUS_TABS = [
  'ALL',
  'PENDING',
  'APPROVED',
  'PICKUP_SCHEDULED',
  'RECEIVED',
  'QC_PASSED',
  'COMPLETED',
  'REJECTED',
];

const RMA_WORKFLOW_STATUSES = [
  'PENDING',
  'APPROVED',
  'PICKUP_SCHEDULED',
  'RECEIVED',
  'QC_PASSED',
  'COMPLETED',
  'REJECTED',
];

const QC_STATUSES = ['PENDING', 'PASSED', 'FAILED', 'DAMAGED'];
const RESOLUTIONS = ['REFUND', 'EXCHANGE', 'STORE_CREDIT', 'REPAIR'];
const REFUND_METHODS = ['BKASH', 'NAGAD', 'BANK', 'STORE_CREDIT', 'ORIGINAL'];

function mapRmaBadgeStatus(status) {
  if (status === 'COMPLETED' || status === 'QC_PASSED' || status === 'APPROVED') return 'ACTIVE';
  if (status === 'REJECTED') return 'CANCELLED';
  return 'PENDING';
}

export function AdminReturnsPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canViewFraud = hasAnyPermission(currentUser, [
    'fraud.check_score',
    'fraud.blocklist_manage',
    'fraud.rules_config',
  ]);
  const canManageBlocklist = hasPermission(currentUser, 'fraud.blocklist_manage');
  const canConfigFraudRules = hasPermission(currentUser, 'fraud.rules_config');
  const canViewRma = hasAnyPermission(currentUser, [
    'returns.view',
    'returns.process',
    'returns.refund_approve',
  ]);
  const canProcessRma = hasPermission(currentUser, 'returns.process');
  const canApproveRefund = hasPermission(currentUser, 'returns.refund_approve');
  const queryClient = useQueryClient();

  // Fraud state
  const [fraudFilter, setFraudFilter] = useState('ALL');
  const [showFraudRules, setShowFraudRules] = useState(false);

  // RMA state
  const [rmaStatusFilter, setRmaStatusFilter] = useState('ALL');
  const [rmaTypeFilter, setRmaTypeFilter] = useState('ALL');
  const [rmaSearch, setRmaSearch] = useState('');
  const [showRmaSettings, setShowRmaSettings] = useState(false);
  const [showCreateRma, setShowCreateRma] = useState(false);
  const [activeRma, setActiveRma] = useState(null);

  // Queries
  const { data: fraudData, isLoading: loadingFraud } = useQuery({
    queryKey: ['admin', 'fraud', 'alerts', fraudFilter],
    queryFn: () => adminApi.getFraudAlerts({ status: fraudFilter }),
    enabled: canViewFraud,
  });

  const { data: rmaData, isLoading: loadingRma } = useQuery({
    queryKey: ['admin', 'rma', rmaStatusFilter, rmaTypeFilter, rmaSearch],
    queryFn: () =>
      adminApi.getRmaRequests({
        status: rmaStatusFilter,
        type: rmaTypeFilter,
        q: rmaSearch.trim() || undefined,
      }),
    enabled: canViewRma,
  });

  const alerts = fraudData?.alerts || [];
  const fraudStats = fraudData?.stats || { flaggedCount: 0, blockedCount: 0, unverifiedOtpCount: 0 };
  const serverFraudConfig = fraudData?.config;
  const smsStatus = fraudData?.smsStatus;
  const isSmsGatewayActive = Boolean(smsStatus?.smsEnabled && smsStatus?.smsHasApiKey);

  const rmaRequests = rmaData?.requests || [];
  const rmaStats = rmaData?.stats || {
    pendingCount: 0,
    inProgressCount: 0,
    completedCount: 0,
    totalRefunded: 0,
  };
  const serverRmaConfig = rmaData?.config;

  // Fraud Rules Form
  const [fraudRulesForm, setFraudRulesForm] = useState({
    enabled: true,
    otpEnabled: false,
    otpThreshold: 70,
    highValueCodLimit: 10000,
    velocityWindowMinutes: 60,
    velocityMaxOrders: 2,
    phoneMaxOrders: 0,
    ipMaxOrders: 0,
    deviceMaxOrders: 0,
    cookieMaxOrders: 0,
    otpExpiryMinutes: 10,
    strictBdPhoneValidation: false,
    hardBlockBlocklisted: true,
    blockVpn: false,
    blockIncognito: false,
    blockedPhoneMessage: '',
    blockedIpMessage: '',
    blockedDeviceMessage: '',
    vpnBlockMessage: '',
    incognitoBlockMessage: '',
    invalidPhoneMessage: '',
    limitExceededMessage: '',
    blocklistedPhonesText: '',
    blocklistedIpsText: '',
    blocklistedDevicesText: '',
  });

  useEffect(() => {
    if (!serverFraudConfig) return;
    setFraudRulesForm({
      enabled: serverFraudConfig.enabled !== false,
      otpEnabled: Boolean(serverFraudConfig.otpEnabled),
      otpThreshold: serverFraudConfig.otpThreshold ?? 70,
      highValueCodLimit: serverFraudConfig.highValueCodLimit ?? 10000,
      velocityWindowMinutes: serverFraudConfig.velocityWindowMinutes ?? 60,
      velocityMaxOrders: serverFraudConfig.velocityMaxOrders ?? 2,
      phoneMaxOrders: serverFraudConfig.phoneMaxOrders ?? 0,
      ipMaxOrders: serverFraudConfig.ipMaxOrders ?? 0,
      deviceMaxOrders: serverFraudConfig.deviceMaxOrders ?? 0,
      cookieMaxOrders: serverFraudConfig.cookieMaxOrders ?? 0,
      otpExpiryMinutes: serverFraudConfig.otpExpiryMinutes ?? 10,
      strictBdPhoneValidation: Boolean(serverFraudConfig.strictBdPhoneValidation),
      hardBlockBlocklisted: serverFraudConfig.hardBlockBlocklisted !== false,
      blockVpn: Boolean(serverFraudConfig.blockVpn),
      blockIncognito: Boolean(serverFraudConfig.blockIncognito),
      blockedPhoneMessage: serverFraudConfig.blockedPhoneMessage || '',
      blockedIpMessage: serverFraudConfig.blockedIpMessage || '',
      blockedDeviceMessage: serverFraudConfig.blockedDeviceMessage || '',
      vpnBlockMessage: serverFraudConfig.vpnBlockMessage || '',
      incognitoBlockMessage: serverFraudConfig.incognitoBlockMessage || '',
      invalidPhoneMessage: serverFraudConfig.invalidPhoneMessage || '',
      limitExceededMessage: serverFraudConfig.limitExceededMessage || '',
      blocklistedPhonesText: (serverFraudConfig.blocklistedPhones || []).join(', '),
      blocklistedIpsText: (serverFraudConfig.blocklistedIps || []).join(', '),
      blocklistedDevicesText: (serverFraudConfig.blocklistedDevices || []).join(', '),
    });
  }, [serverFraudConfig]);

  // RMA Policy & Reasons Form
  const [rmaPolicyForm, setRmaPolicyForm] = useState({
    enabled: true,
    returnWindowDays: 7,
    allowExchange: true,
    allowRefund: true,
    requireQcBeforeRefund: true,
    autoRestockOnQcPass: true,
    reasonsText: '',
    refundMethods: ['BKASH', 'NAGAD', 'BANK', 'STORE_CREDIT', 'ORIGINAL'],
  });

  useEffect(() => {
    if (!serverRmaConfig) return;
    setRmaPolicyForm({
      enabled: serverRmaConfig.enabled !== false,
      returnWindowDays: serverRmaConfig.returnWindowDays ?? 7,
      allowExchange: serverRmaConfig.allowExchange !== false,
      allowRefund: serverRmaConfig.allowRefund !== false,
      requireQcBeforeRefund: serverRmaConfig.requireQcBeforeRefund !== false,
      autoRestockOnQcPass: serverRmaConfig.autoRestockOnQcPass !== false,
      reasonsText: (serverRmaConfig.reasons || []).join('\n'),
      refundMethods: serverRmaConfig.refundMethods || REFUND_METHODS,
    });
  }, [serverRmaConfig]);

  // New RMA Modal Form
  const [newRmaForm, setNewRmaForm] = useState({
    orderNumber: '',
    type: 'RETURN',
    customerName: '',
    customerPhone: '',
    itemTitle: '',
    reason: 'Size / Fit Issue',
    resolution: 'REFUND',
    refundAmount: '',
    refundMethod: 'BKASH',
    exchangeVariant: '',
    adminNotes: '',
  });

  // Active RMA Manage/QC Form
  const [manageRmaForm, setManageRmaForm] = useState({
    status: 'PENDING',
    qcStatus: 'PENDING',
    resolution: 'REFUND',
    refundAmount: 0,
    refundMethod: 'BKASH',
    newVariantLabel: '',
    courierTracking: '',
    adminNotes: '',
    restockItems: false,
    timelineNote: '',
  });

  useEffect(() => {
    if (!activeRma) return;
    setManageRmaForm({
      status: activeRma.status || 'PENDING',
      qcStatus: activeRma.qcStatus || 'PENDING',
      resolution: activeRma.resolution || 'REFUND',
      refundAmount: activeRma.refundAmount ?? 0,
      refundMethod: activeRma.refundMethod || 'BKASH',
      newVariantLabel: activeRma.exchangeDetails?.newVariantLabel || '',
      courierTracking: activeRma.exchangeDetails?.courierTracking || '',
      adminNotes: activeRma.adminNotes || '',
      restockItems: Boolean(activeRma.restocked),
      timelineNote: '',
    });
  }, [activeRma]);

  // Mutations
  const resolveFraudMutation = useMutation({
    mutationFn: ({ orderId, action, addToBlacklist }) =>
      adminApi.resolveFraudAlert(orderId, { action, addToBlacklist }),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'fraud'] });
      toast.success(
        vars.action === 'CLEARED'
          ? 'Order verified and cleared'
          : vars.addToBlacklist
            ? 'Order blocked & added to blocklist'
            : 'Order blocked'
      );
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to update fraud alert'),
  });

  const saveFraudConfigMutation = useMutation({
    mutationFn: (payload) => adminApi.updateFraudConfig(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'fraud'] });
      toast.success('Fraud Shield rules & blocklist saved');
      setShowFraudRules(false);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to save fraud rules'),
  });

  const saveRmaConfigMutation = useMutation({
    mutationFn: (payload) => adminApi.updateRmaConfig(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'rma'] });
      toast.success('RMA policy & custom reasons saved');
      setShowRmaSettings(false);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to save RMA settings'),
  });

  const createRmaMutation = useMutation({
    mutationFn: (payload) => adminApi.createRmaRequest(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'rma'] });
      toast.success('RMA request created');
      setShowCreateRma(false);
      setNewRmaForm({
        orderNumber: '',
        type: 'RETURN',
        customerName: '',
        customerPhone: '',
        itemTitle: '',
        reason: serverRmaConfig?.reasons?.[0] || 'Size / Fit Issue',
        resolution: 'REFUND',
        refundAmount: '',
        refundMethod: 'BKASH',
        exchangeVariant: '',
        adminNotes: '',
      });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to create RMA'),
  });

  const updateRmaMutation = useMutation({
    mutationFn: ({ id, payload }) => adminApi.updateRmaRequest(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'rma'] });
      toast.success('RMA request updated');
      setActiveRma(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to update RMA'),
  });

  const parseList = (txt) =>
    String(txt || '')
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Returns (RMA) &amp; Fraud Shield
          </h1>
          <p className="text-xs text-slate-500">
            Manage return/exchange workflows, QC verification, customizable RMA policies, and real-time fraud scoring
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canProcessRma && (
            <button
              type="button"
              onClick={() => setShowRmaSettings((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Settings2 className="h-3.5 w-3.5" />
              {showRmaSettings ? 'Hide RMA Policy' : 'RMA Policy & Reasons'}
            </button>
          )}
          {canConfigFraudRules && (
            <button
              type="button"
              onClick={() => setShowFraudRules((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {showFraudRules ? 'Hide Fraud Rules' : 'Fraud Rules & Blocklist'}
            </button>
          )}
        </div>
      </div>

      {/* Customizable RMA Policy & Reasons */}
      {canProcessRma && showRmaSettings && (
        <div className="rounded-2xl border border-indigo-200 bg-white p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Return &amp; Exchange (RMA) Policy &amp; Customization</h2>
              <p className="text-xs text-slate-500">
                Customize return window, QC rules, auto-restock behavior, allowed reasons, and refund methods
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={rmaPolicyForm.enabled}
                onChange={(e) => setRmaPolicyForm((f) => ({ ...f, enabled: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300"
              />
              Enable RMA Requests
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Return Window (Days)
              </label>
              <input
                type="number"
                min={1}
                max={90}
                value={rmaPolicyForm.returnWindowDays}
                onChange={(e) => setRmaPolicyForm((f) => ({ ...f, returnWindowDays: Number(e.target.value) }))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={rmaPolicyForm.allowExchange}
                onChange={(e) => setRmaPolicyForm((f) => ({ ...f, allowExchange: e.target.checked }))}
                className="h-4 w-4 rounded"
              />
              Allow Exchange
            </label>

            <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={rmaPolicyForm.allowRefund}
                onChange={(e) => setRmaPolicyForm((f) => ({ ...f, allowRefund: e.target.checked }))}
                className="h-4 w-4 rounded"
              />
              Allow Refund
            </label>

            <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={rmaPolicyForm.requireQcBeforeRefund}
                onChange={(e) => setRmaPolicyForm((f) => ({ ...f, requireQcBeforeRefund: e.target.checked }))}
                className="h-4 w-4 rounded"
              />
              Require QC Before Refund
            </label>

            <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={rmaPolicyForm.autoRestockOnQcPass}
                onChange={(e) => setRmaPolicyForm((f) => ({ ...f, autoRestockOnQcPass: e.target.checked }))}
                className="h-4 w-4 rounded"
              />
              Auto-Restock on QC Pass
            </label>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Customizable Return/Exchange Reasons (one per line)
              </label>
              <textarea
                rows={4}
                value={rmaPolicyForm.reasonsText}
                onChange={(e) => setRmaPolicyForm((f) => ({ ...f, reasonsText: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-2 block text-[11px] font-semibold text-slate-600">
                Enabled Refund Methods
              </label>
              <div className="flex flex-wrap gap-2">
                {REFUND_METHODS.map((method) => {
                  const active = rmaPolicyForm.refundMethods.includes(method);
                  return (
                    <button
                      key={method}
                      type="button"
                      onClick={() =>
                        setRmaPolicyForm((f) => ({
                          ...f,
                          refundMethods: active
                            ? f.refundMethods.filter((m) => m !== method)
                            : [...f.refundMethods, method],
                        }))
                      }
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-500'
                      }`}
                    >
                      {method}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={saveRmaConfigMutation.isPending}
              onClick={() =>
                saveRmaConfigMutation.mutate({
                  enabled: rmaPolicyForm.enabled,
                  returnWindowDays: rmaPolicyForm.returnWindowDays,
                  allowExchange: rmaPolicyForm.allowExchange,
                  allowRefund: rmaPolicyForm.allowRefund,
                  requireQcBeforeRefund: rmaPolicyForm.requireQcBeforeRefund,
                  autoRestockOnQcPass: rmaPolicyForm.autoRestockOnQcPass,
                  reasons: parseList(rmaPolicyForm.reasonsText),
                  refundMethods: rmaPolicyForm.refundMethods,
                })
              }
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saveRmaConfigMutation.isPending ? 'Saving...' : 'Save RMA Policy'}
            </button>
          </div>
        </div>
      )}

      {/* Fraud Rules & Blocklist Configuration */}
      {showFraudRules && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Fraud Scoring Rules &amp; Blocklist</h2>
              <p className="text-xs text-slate-500">
                Orders scoring at or above the OTP threshold require mobile OTP verification before confirmation or ad
                tracking.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={fraudRulesForm.enabled}
                  onChange={(e) => setFraudRulesForm((f) => ({ ...f, enabled: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Fraud Shield Enabled
              </label>

              <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={fraudRulesForm.otpEnabled}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setFraudRulesForm((f) => ({ ...f, otpEnabled: checked }));
                    if (checked && smsStatus && !isSmsGatewayActive) {
                      toast.error('Warning: SMS Gateway is not active! High-risk OTP SMS will not be delivered.');
                    }
                  }}
                  className="h-4 w-4 rounded border-slate-300"
                />
                SMS OTP Verification (Hold Ad Tracking)
              </label>
            </div>
          </div>

          {fraudRulesForm.otpEnabled && smsStatus && !isSmsGatewayActive && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="font-bold">SMS Gateway is not active!</p>
                  <p className="text-[11px] text-amber-800">
                    {!smsStatus.smsEnabled
                      ? 'SMS Gateway is currently disabled. Customers flagged for OTP verification will not receive SMS codes.'
                      : 'SMS API Key / Token is missing. Please configure your SMS Gateway credentials.'}
                  </p>
                </div>
              </div>
              <Link
                to="/admin/inbox/settings"
                className="rounded-lg bg-amber-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-amber-800"
              >
                Configure SMS Gateway
              </Link>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                OTP Trigger Score (10–100)
              </label>
              <input
                type="number"
                min={10}
                max={100}
                value={fraudRulesForm.otpThreshold}
                onChange={(e) => setFraudRulesForm((f) => ({ ...f, otpThreshold: Number(e.target.value) }))}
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
                value={fraudRulesForm.highValueCodLimit}
                onChange={(e) => setFraudRulesForm((f) => ({ ...f, highValueCodLimit: Number(e.target.value) }))}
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
                value={fraudRulesForm.velocityWindowMinutes}
                onChange={(e) => setFraudRulesForm((f) => ({ ...f, velocityWindowMinutes: Number(e.target.value) }))}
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
                value={fraudRulesForm.velocityMaxOrders}
                onChange={(e) => setFraudRulesForm((f) => ({ ...f, velocityMaxOrders: Number(e.target.value) }))}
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
                value={fraudRulesForm.otpExpiryMinutes}
                onChange={(e) => setFraudRulesForm((f) => ({ ...f, otpExpiryMinutes: Number(e.target.value) }))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Upgraded Hard-Block & Signal Controls */}
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { key: 'strictBdPhoneValidation', label: 'Strict 11-Digit BD Phone Check' },
              { key: 'hardBlockBlocklisted', label: 'Hard-Block Blacklisted Users' },
              { key: 'blockVpn', label: 'Block VPN / Foreign Timezone' },
              { key: 'blockIncognito', label: 'Block Incognito / Private Mode' },
            ].map((opt) => (
              <label
                key={opt.key}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-700"
              >
                <input
                  type="checkbox"
                  checked={Boolean(fraudRulesForm[opt.key])}
                  onChange={(e) =>
                    setFraudRulesForm((f) => ({ ...f, [opt.key]: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>

          {/* Per-Signal Order Limits */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { key: 'phoneMaxOrders', label: 'Phone Order Limit (0 = off)' },
              { key: 'ipMaxOrders', label: 'IP Order Limit (0 = off)' },
              { key: 'deviceMaxOrders', label: 'Fingerprint Limit (0 = off)' },
              { key: 'cookieMaxOrders', label: 'Cookie Order Limit (0 = off)' },
            ].map((fld) => (
              <div key={fld.key}>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  {fld.label}
                </label>
                <input
                  type="number"
                  min={0}
                  value={fraudRulesForm[fld.key]}
                  onChange={(e) =>
                    setFraudRulesForm((f) => ({ ...f, [fld.key]: Number(e.target.value) || 0 }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            ))}
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Blocklisted Phones (comma separated)
              </label>
              <textarea
                rows={2}
                value={fraudRulesForm.blocklistedPhonesText}
                onChange={(e) => setFraudRulesForm((f) => ({ ...f, blocklistedPhonesText: e.target.value }))}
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
                value={fraudRulesForm.blocklistedIpsText}
                onChange={(e) => setFraudRulesForm((f) => ({ ...f, blocklistedIpsText: e.target.value }))}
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
                value={fraudRulesForm.blocklistedDevicesText}
                onChange={(e) => setFraudRulesForm((f) => ({ ...f, blocklistedDevicesText: e.target.value }))}
                placeholder="fp_a1b2c3d4_..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
              />
            </div>
          </div>

          {/* Custom Block Messages */}
          <details className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <summary className="cursor-pointer text-xs font-semibold text-slate-700">
              Custom Block &amp; Warning Messages (Phone, IP, Device, VPN, Incognito, Order Limit)
            </summary>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {[
                { key: 'blockedPhoneMessage', label: 'Blocked Phone Message' },
                { key: 'blockedIpMessage', label: 'Blocked IP Message' },
                { key: 'blockedDeviceMessage', label: 'Blocked Device Message' },
                { key: 'vpnBlockMessage', label: 'VPN / Proxy Block Message' },
                { key: 'incognitoBlockMessage', label: 'Incognito Mode Block Message' },
                { key: 'invalidPhoneMessage', label: 'Invalid 11-Digit Phone Message' },
                { key: 'limitExceededMessage', label: 'Order Limit Exceeded Message' },
              ].map((m) => (
                <div key={m.key}>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    {m.label}
                  </label>
                  <input
                    type="text"
                    value={fraudRulesForm[m.key] || ''}
                    onChange={(e) =>
                      setFraudRulesForm((f) => ({ ...f, [m.key]: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
              ))}
            </div>
          </details>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={saveFraudConfigMutation.isPending}
              onClick={() =>
                saveFraudConfigMutation.mutate({
                  enabled: fraudRulesForm.enabled,
                  otpEnabled: fraudRulesForm.otpEnabled,
                  otpThreshold: fraudRulesForm.otpThreshold,
                  highValueCodLimit: fraudRulesForm.highValueCodLimit,
                  velocityWindowMinutes: fraudRulesForm.velocityWindowMinutes,
                  velocityMaxOrders: fraudRulesForm.velocityMaxOrders,
                  phoneMaxOrders: fraudRulesForm.phoneMaxOrders,
                  ipMaxOrders: fraudRulesForm.ipMaxOrders,
                  deviceMaxOrders: fraudRulesForm.deviceMaxOrders,
                  cookieMaxOrders: fraudRulesForm.cookieMaxOrders,
                  otpExpiryMinutes: fraudRulesForm.otpExpiryMinutes,
                  strictBdPhoneValidation: fraudRulesForm.strictBdPhoneValidation,
                  hardBlockBlocklisted: fraudRulesForm.hardBlockBlocklisted,
                  blockVpn: fraudRulesForm.blockVpn,
                  blockIncognito: fraudRulesForm.blockIncognito,
                  blockedPhoneMessage: fraudRulesForm.blockedPhoneMessage,
                  blockedIpMessage: fraudRulesForm.blockedIpMessage,
                  blockedDeviceMessage: fraudRulesForm.blockedDeviceMessage,
                  vpnBlockMessage: fraudRulesForm.vpnBlockMessage,
                  incognitoBlockMessage: fraudRulesForm.incognitoBlockMessage,
                  invalidPhoneMessage: fraudRulesForm.invalidPhoneMessage,
                  limitExceededMessage: fraudRulesForm.limitExceededMessage,
                  blocklistedPhones: parseList(fraudRulesForm.blocklistedPhonesText),
                  blocklistedIps: parseList(fraudRulesForm.blocklistedIpsText),
                  blocklistedDevices: parseList(fraudRulesForm.blocklistedDevicesText),
                })
              }
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saveFraudConfigMutation.isPending ? 'Saving...' : 'Save Fraud Rules'}
            </button>
          </div>
        </div>
      )}

      {/* RMA Workflow Section */}
      {canViewRma && (
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <RotateCcw className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">Return &amp; Exchange Requests (RMA)</h2>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
              {rmaStats.pendingCount} Pending
            </span>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
              {rmaStats.inProgressCount} In Progress
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
              {rmaStats.completedCount} Completed
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
              Refunded: {formatPrice(rmaStats.totalRefunded)}
            </span>
          </div>

          {canProcessRma && (
            <button
              type="button"
              onClick={() => setShowCreateRma(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" /> New RMA Request
            </button>
          )}
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-4 py-3 sm:px-6">
          <div className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto pb-0.5 text-[11px]">
            {RMA_STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRmaStatusFilter(tab)}
                className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 font-semibold transition sm:min-h-0 ${
                  rmaStatusFilter === tab
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {tab.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <select
              value={rmaTypeFilter}
              onChange={(e) => setRmaTypeFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="ALL">All Types</option>
              <option value="RETURN">Return</option>
              <option value="EXCHANGE">Exchange</option>
              <option value="REFUND_ONLY">Refund Only</option>
            </select>

            <div className="relative min-w-[160px] flex-1 sm:w-48 sm:flex-none">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={rmaSearch}
                onChange={(e) => setRmaSearch(e.target.value)}
                placeholder="Search RMA#, Order#, Phone..."
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {loadingRma ? (
            <div className="p-6 text-xs text-slate-500">Loading RMA requests...</div>
          ) : rmaRequests.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No return or exchange requests found. Click <strong>New RMA Request</strong> to create one.
            </div>
          ) : (
            rmaRequests.map((rma) => (
              <div key={rma._id} className="flex flex-wrap items-center justify-between gap-4 p-5 text-xs">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-slate-900">{rma.rmaNumber}</span>
                    <span className="text-slate-400">Order {rma.orderNumber}</span>
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                      {rma.type}
                    </span>
                    <StatusBadge status={mapRmaBadgeStatus(rma.status)} />
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        rma.qcStatus === 'PASSED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : rma.qcStatus === 'FAILED' || rma.qcStatus === 'DAMAGED'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      QC: {rma.qcStatus}
                    </span>
                    {rma.restocked && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        <PackageCheck className="h-3 w-3" /> Restocked
                      </span>
                    )}
                  </div>

                  <p className="font-semibold text-slate-800">
                    {(rma.items || []).map((i) => `${i.titleSnapshot} (x${i.quantity})`).join(', ') || 'Order Items'}
                  </p>
                  <p className="text-slate-500">
                    {rma.customerName} ({rma.customerPhone || 'N/A'}) · Reason: <strong>{rma.reason}</strong> ·
                    Resolution: {rma.resolution} ({rma.refundMethod}) · Refund: {formatPrice(rma.refundAmount)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {canProcessRma && rma.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        disabled={updateRmaMutation.isPending}
                        onClick={() =>
                          updateRmaMutation.mutate({
                            id: rma._id,
                            payload: { status: 'APPROVED', timelineNote: 'Quick-approved by admin' },
                          })
                        }
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-emerald-600"
                      >
                        <Check className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        disabled={updateRmaMutation.isPending}
                        onClick={() =>
                          updateRmaMutation.mutate({
                            id: rma._id,
                            payload: { status: 'REJECTED', timelineNote: 'Rejected by admin' },
                          })
                        }
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </button>
                    </>
                  )}
                  {(canProcessRma || canApproveRefund) && (
                    <button
                      type="button"
                      onClick={() => setActiveRma(rma)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/60 px-3 py-1.5 font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" /> Manage / QC
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      )}

      {/* Real-time Fraud & Risk Scoring Alerts */}
      {canViewFraud && (
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
            <h2 className="text-sm font-bold text-slate-900">Fraud &amp; Risk Scoring Alerts</h2>
            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700">
              {fraudStats.flaggedCount} Flagged
            </span>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
              {fraudStats.unverifiedOtpCount} OTP Pending
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
              {fraudStats.blockedCount} Blocked
            </span>
          </div>

          <div className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto pb-0.5 text-xs">
            {['ALL', 'FLAGGED', 'BLOCKED', 'CLEARED'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFraudFilter(tab)}
                className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 font-semibold transition sm:min-h-0 ${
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

        {serverFraudConfig?.enabled && serverFraudConfig?.otpEnabled && smsStatus && !isSmsGatewayActive && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-6 py-3 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>Warning:</strong> Fraud Shield is enabled, but <strong>SMS Gateway is not active</strong> —
                OTP verification SMS will not be sent until enabled.
              </span>
            </div>
            <Link
              to="/admin/inbox/settings"
              className="rounded-lg bg-amber-700 px-3 py-1 text-[11px] font-semibold text-white hover:bg-amber-800"
            >
              Enable SMS Gateway
            </Link>
          </div>
        )}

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
                      <span className="inline-flex min-w-0 items-center gap-1 break-all font-mono">
                        <Globe className="h-3 w-3 shrink-0" /> IP: {alert.clientIp}
                      </span>
                    )}
                    {alert.signals?.deviceFingerprint && (
                      <span className="inline-flex min-w-0 items-center gap-1 break-all font-mono">
                        <Cpu className="h-3 w-3 shrink-0" /> Device: {alert.signals.deviceFingerprint}
                      </span>
                    )}
                    {alert.signals?.timezone && <span>TZ: {alert.signals.timezone}</span>}
                    {alert.signals?.checkoutDurationSec !== null &&
                      alert.signals?.checkoutDurationSec !== undefined && (
                        <span>Checkout: {alert.signals.checkoutDurationSec}s</span>
                      )}
                    {alert.signals?.webdriver && (
                      <span className="font-bold text-rose-600">MessageSquare/WebDriver</span>
                    )}
                  </div>
                </div>

                {canManageBlocklist && (
                  <div className="flex flex-wrap items-center gap-2">
                    {alert.status !== 'CLEARED' && (
                      <button
                        type="button"
                        disabled={resolveFraudMutation.isPending}
                        onClick={() => resolveFraudMutation.mutate({ orderId: alert.id, action: 'CLEARED' })}
                        className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Mark Safe
                      </button>
                    )}
                    {alert.status !== 'BLOCKED' && (
                      <button
                        type="button"
                        disabled={resolveFraudMutation.isPending}
                        onClick={() =>
                          resolveFraudMutation.mutate({
                            orderId: alert.id,
                            action: 'BLOCKED',
                            addToBlacklist: true,
                          })
                        }
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700"
                      >
                        <ShieldBan className="h-3.5 w-3.5" /> Block &amp; Blacklist
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
      )}

      {/* Create RMA Modal */}
      {canProcessRma && showCreateRma && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4">
          <div className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-6">
              <h3 className="text-sm font-bold text-slate-900">Create Return / Exchange Request (RMA)</h3>
              <button
                type="button"
                onClick={() => setShowCreateRma(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="grid gap-3 text-xs sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Order Number *</label>
                <input
                  type="text"
                  value={newRmaForm.orderNumber}
                  onChange={(e) => setNewRmaForm((f) => ({ ...f, orderNumber: e.target.value }))}
                  placeholder="MR-2026-10019"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Request Type</label>
                <select
                  value={newRmaForm.type}
                  onChange={(e) => setNewRmaForm((f) => ({ ...f, type: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  <option value="RETURN">Return</option>
                  <option value="EXCHANGE">Exchange</option>
                  <option value="REFUND_ONLY">Refund Only</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Reason</label>
                <select
                  value={newRmaForm.reason}
                  onChange={(e) => setNewRmaForm((f) => ({ ...f, reason: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  {(serverRmaConfig?.reasons || ['Size / Fit Issue', 'Damaged / Defective']).map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Resolution</label>
                <select
                  value={newRmaForm.resolution}
                  onChange={(e) => setNewRmaForm((f) => ({ ...f, resolution: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  {RESOLUTIONS.map((res) => (
                    <option key={res} value={res}>
                      {res}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Refund Amount (auto if blank)</label>
                <input
                  type="number"
                  value={newRmaForm.refundAmount}
                  onChange={(e) => setNewRmaForm((f) => ({ ...f, refundAmount: e.target.value }))}
                  placeholder="Auto from order"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Refund Method</label>
                <select
                  value={newRmaForm.refundMethod}
                  onChange={(e) => setNewRmaForm((f) => ({ ...f, refundMethod: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  {(serverRmaConfig?.refundMethods || REFUND_METHODS).map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              {newRmaForm.type === 'EXCHANGE' && (
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-700">Exchange Variant / Size</label>
                  <input
                    type="text"
                    value={newRmaForm.exchangeVariant}
                    onChange={(e) => setNewRmaForm((f) => ({ ...f, exchangeVariant: e.target.value }))}
                    placeholder="e.g. Size L - Dusty Rose"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold text-slate-700">Admin Notes</label>
                <textarea
                  rows={2}
                  value={newRmaForm.adminNotes}
                  onChange={(e) => setNewRmaForm((f) => ({ ...f, adminNotes: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
            </div>

            <div className="flex shrink-0 justify-end gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
              <button
                type="button"
                onClick={() => setShowCreateRma(false)}
                className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={createRmaMutation.isPending || !newRmaForm.orderNumber.trim()}
                onClick={() => createRmaMutation.mutate(newRmaForm)}
                className="min-h-[38px] rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {createRmaMutation.isPending ? 'Creating...' : 'Create RMA'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage / QC RMA Modal */}
      {activeRma && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4">
          <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5 sm:px-6">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold text-slate-900">
                  Manage RMA {activeRma.rmaNumber} · Order {activeRma.orderNumber}
                </h3>
                <p className="truncate text-[11px] text-slate-500">
                  {activeRma.customerName} ({activeRma.customerPhone}) · {activeRma.reason}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveRma(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="grid gap-3 text-xs sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Workflow Status</label>
                <select
                  disabled={!canProcessRma}
                  value={manageRmaForm.status}
                  onChange={(e) => setManageRmaForm((f) => ({ ...f, status: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 disabled:bg-slate-50 disabled:text-slate-500"
                >
                  {RMA_WORKFLOW_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">QC Inspection</label>
                <select
                  disabled={!canProcessRma}
                  value={manageRmaForm.qcStatus}
                  onChange={(e) => setManageRmaForm((f) => ({ ...f, qcStatus: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 disabled:bg-slate-50 disabled:text-slate-500"
                >
                  {QC_STATUSES.map((q) => (
                    <option key={q} value={q}>
                      {q}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Resolution</label>
                <select
                  disabled={!canProcessRma}
                  value={manageRmaForm.resolution}
                  onChange={(e) => setManageRmaForm((f) => ({ ...f, resolution: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 disabled:bg-slate-50 disabled:text-slate-500"
                >
                  {RESOLUTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Refund Amount (৳)</label>
                <input
                  type="number"
                  disabled={!canApproveRefund}
                  value={manageRmaForm.refundAmount}
                  onChange={(e) => setManageRmaForm((f) => ({ ...f, refundAmount: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 disabled:bg-slate-50 disabled:text-slate-500"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Refund Method</label>
                <select
                  disabled={!canApproveRefund}
                  value={manageRmaForm.refundMethod}
                  onChange={(e) => setManageRmaForm((f) => ({ ...f, refundMethod: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 disabled:bg-slate-50 disabled:text-slate-500"
                >
                  {REFUND_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Exchange Variant / Tracking</label>
                <input
                  type="text"
                  disabled={!canProcessRma}
                  value={manageRmaForm.newVariantLabel}
                  onChange={(e) => setManageRmaForm((f) => ({ ...f, newVariantLabel: e.target.value }))}
                  placeholder="Variant or Tracking #"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 disabled:bg-slate-50 disabled:text-slate-500"
                />
              </div>
            </div>

            <div className="mt-3 space-y-3 text-xs">
              <label className="inline-flex items-center gap-2 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  disabled={!canProcessRma || activeRma.restocked}
                  checked={manageRmaForm.restockItems}
                  onChange={(e) => setManageRmaForm((f) => ({ ...f, restockItems: e.target.checked }))}
                  className="h-4 w-4 rounded"
                />
                {activeRma.restocked
                  ? 'Items already restocked to inventory'
                  : 'Restock returned items back to inventory'}
              </label>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Admin Notes</label>
                <textarea
                  rows={2}
                  value={manageRmaForm.adminNotes}
                  onChange={(e) => setManageRmaForm((f) => ({ ...f, adminNotes: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Timeline Update Note (optional)</label>
                <input
                  type="text"
                  value={manageRmaForm.timelineNote}
                  onChange={(e) => setManageRmaForm((f) => ({ ...f, timelineNote: e.target.value }))}
                  placeholder="e.g. Courier pickup scheduled for tomorrow"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              {activeRma.timeline?.length > 0 && (
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    RMA Timeline
                  </p>
                  <div className="space-y-1.5">
                    {activeRma.timeline.map((t, idx) => (
                      <div key={idx} className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                        <span>
                          <strong className="text-slate-800">{t.status}</strong> — {t.note} ({t.by})
                        </span>
                        <span className="shrink-0 text-slate-400">
                          {t.at ? new Date(t.at).toLocaleDateString() : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            </div>

            <div className="flex shrink-0 justify-end gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
              <button
                type="button"
                onClick={() => setActiveRma(null)}
                className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Close
              </button>
              <button
                type="button"
                disabled={updateRmaMutation.isPending}
                onClick={() =>
                  updateRmaMutation.mutate({
                    id: activeRma._id,
                    payload: {
                      status: manageRmaForm.status,
                      qcStatus: manageRmaForm.qcStatus,
                      resolution: manageRmaForm.resolution,
                      refundAmount: manageRmaForm.refundAmount,
                      refundMethod: manageRmaForm.refundMethod,
                      exchangeDetails: {
                        newVariantLabel: manageRmaForm.newVariantLabel,
                        courierTracking: manageRmaForm.courierTracking,
                      },
                      adminNotes: manageRmaForm.adminNotes,
                      restockItems: manageRmaForm.restockItems,
                      timelineNote: manageRmaForm.timelineNote,
                    },
                  })
                }
                className="min-h-[38px] rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {updateRmaMutation.isPending ? 'Saving...' : 'Save RMA Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
