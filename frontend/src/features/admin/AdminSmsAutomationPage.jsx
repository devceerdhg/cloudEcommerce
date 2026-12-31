import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  MessageSquareText,
  BellRing,
  Send,
  RotateCcw,
  CheckCircle2,
  Settings,
  ToggleLeft,
  ToggleRight,
  Info,
  Save,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';

const TEMPLATE_VARIABLES = [
  '{{orderNumber}}',
  '{{customerName}}',
  '{{customerPhone}}',
  '{{totalAmount}}',
  '{{paymentMethod}}',
  '{{city}}',
  '{{itemsSummary}}',
  '{{courierName}}',
  '{{trackingNumber}}',
  '{{trackingUrl}}',
  '{{storeName}}',
];

const SAMPLE_VARS = {
  orderNumber: 'ORD-2026-1042',
  customerName: 'Nusrat Jahan',
  customerPhone: '01712345678',
  totalAmount: '1450',
  paymentMethod: 'COD',
  city: 'Dhaka',
  itemsSummary: 'Royal Nosepin x1, Gift Box x1',
  courierName: 'Steadfast',
  trackingNumber: 'SF-982341',
  trackingUrl: 'https://steadfast.com.bd/t/SF-982341',
  storeName: 'Your Store',
};

const DEFAULT_ADMIN_TEMPLATE =
  '{{storeName}} NEW ORDER {{orderNumber}}! {{customerName}} ({{customerPhone}}), Tk {{totalAmount}} ({{paymentMethod}}), {{city}}.';

const STATUS_EVENTS = [
  {
    key: 'ORDER_PLACED',
    label: 'New Order Received',
    badge: 'Placed',
    badgeCls: 'bg-sky-50 text-sky-700',
    desc: 'Sent automatically to the customer right after placing an order.',
    defaultSms:
      '{{storeName}}: Order {{orderNumber}} received! Total Tk {{totalAmount}} ({{paymentMethod}}). We will confirm shortly.',
  },
  {
    key: 'ORDER_CONFIRMED',
    label: 'Order Confirmed',
    badge: 'Confirmed',
    badgeCls: 'bg-indigo-50 text-indigo-700',
    desc: 'Sent when staff confirms the order.',
    defaultSms:
      '{{storeName}}: Your order {{orderNumber}} (Tk {{totalAmount}}) is CONFIRMED and being packed.',
  },
  {
    key: 'ORDER_PROCESSING',
    label: 'Order Processing / Packing',
    badge: 'Processing',
    badgeCls: 'bg-amber-50 text-amber-700',
    desc: 'Sent when order status changes to PROCESSING.',
    defaultSms:
      '{{storeName}}: Your order {{orderNumber}} is now PROCESSING and will be dispatched soon.',
  },
  {
    key: 'ORDER_SHIPPED',
    label: 'Order Shipped / Handed to Courier',
    badge: 'Shipped',
    badgeCls: 'bg-purple-50 text-purple-700',
    desc: 'Sent when order is shipped with courier & tracking details.',
    defaultSms:
      '{{storeName}}: Order {{orderNumber}} shipped via {{courierName}}. Tracking: {{trackingNumber}} {{trackingUrl}}',
  },
  {
    key: 'ORDER_DELIVERED',
    label: 'Order Delivered',
    badge: 'Delivered',
    badgeCls: 'bg-emerald-50 text-emerald-700',
    desc: 'Sent when order is marked as DELIVERED.',
    defaultSms:
      '{{storeName}}: Order {{orderNumber}} delivered! Thank you for shopping with us.',
  },
  {
    key: 'ORDER_CANCELLED',
    label: 'Order Cancelled',
    badge: 'Cancelled',
    badgeCls: 'bg-rose-50 text-rose-700',
    desc: 'Sent when an order is cancelled by admin or customer.',
    defaultSms:
      '{{storeName}}: Your order {{orderNumber}} has been cancelled. Contact us if you have any questions.',
  },
];

function renderPreview(text = '') {
  return String(text || '').replace(/\{\{(\w+)\}\}/g, (_m, k) =>
    SAMPLE_VARS[k] !== undefined ? SAMPLE_VARS[k] : `{{${k}}}`
  );
}

function getSmsSegmentInfo(text = '') {
  const len = String(text || '').length;
  const isUnicode = /[^\u0000-\u007F]/.test(String(text || ''));
  const perSeg = isUnicode ? 70 : 160;
  const segments = len === 0 ? 0 : Math.ceil(len / perSeg);
  return { len, isUnicode, segments, perSeg };
}

export function AdminSmsAutomationPage() {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(null);
  const [testPhone, setTestPhone] = useState('');
  const [testEventKey, setTestEventKey] = useState('ORDER_PLACED');
  const [customTestMsg, setCustomTestMsg] = useState('');

  const { data: serverConfig, isLoading } = useQuery({
    queryKey: ['admin', 'inbox-settings'],
    queryFn: adminApi.getInboxSettings,
  });

  const cfg = draft || serverConfig;

  const updateDraft = (updater) => {
    setDraft((prev) => {
      const base = prev || serverConfig || {};
      return typeof updater === 'function' ? updater(base) : { ...base, ...updater };
    });
  };

  const saveMutation = useMutation({
    mutationFn: (payload) => adminApi.updateInboxSettings(payload),
    onSuccess: (updated) => {
      setDraft(updated);
      queryClient.setQueryData(['admin', 'inbox-settings'], updated);
      toast.success('SMS automation settings saved!');
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to save settings'),
  });

  const testSmsMutation = useMutation({
    mutationFn: (payload) => adminApi.testInboxSms(payload),
    onSuccess: () => toast.success('Test SMS sent successfully!'),
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to send test SMS'),
  });

  const handleSave = () => {
    if (!cfg) return;
    saveMutation.mutate({
      smsEnabled: Boolean(cfg.smsEnabled),
      smsAutoOrderConfirmation: Boolean(cfg.smsStatusToggles?.ORDER_PLACED ?? true),
      smsAutoStatusUpdates: Boolean(
        cfg.smsStatusToggles?.ORDER_CONFIRMED ||
          cfg.smsStatusToggles?.ORDER_PROCESSING ||
          cfg.smsStatusToggles?.ORDER_SHIPPED ||
          cfg.smsStatusToggles?.ORDER_DELIVERED ||
          cfg.smsStatusToggles?.ORDER_CANCELLED
      ),
      smsAdminAlertEnabled: Boolean(cfg.smsAdminAlertEnabled),
      smsAdminAlertPhones: String(cfg.smsAdminAlertPhones || '').trim(),
      smsAdminAlertTemplate: String(cfg.smsAdminAlertTemplate || DEFAULT_ADMIN_TEMPLATE),
      smsStatusToggles: {
        ORDER_PLACED: Boolean(cfg.smsStatusToggles?.ORDER_PLACED ?? true),
        ORDER_CONFIRMED: Boolean(cfg.smsStatusToggles?.ORDER_CONFIRMED ?? true),
        ORDER_PROCESSING: Boolean(cfg.smsStatusToggles?.ORDER_PROCESSING ?? false),
        ORDER_SHIPPED: Boolean(cfg.smsStatusToggles?.ORDER_SHIPPED ?? true),
        ORDER_DELIVERED: Boolean(cfg.smsStatusToggles?.ORDER_DELIVERED ?? true),
        ORDER_CANCELLED: Boolean(cfg.smsStatusToggles?.ORDER_CANCELLED ?? false),
      },
      automatedTemplates: cfg.automatedTemplates || {},
    });
  };

  const handleTemplateChange = (eventKey, value) => {
    updateDraft((prev) => ({
      ...prev,
      automatedTemplates: {
        ...(prev.automatedTemplates || {}),
        [eventKey]: {
          enabled: true,
          ...(prev.automatedTemplates?.[eventKey] || {}),
          smsBody: value,
        },
      },
    }));
  };

  const handleToggleEvent = (eventKey) => {
    updateDraft((prev) => {
      const current = Boolean(prev.smsStatusToggles?.[eventKey]);
      return {
        ...prev,
        smsStatusToggles: {
          ...(prev.smsStatusToggles || {}),
          [eventKey]: !current,
        },
      };
    });
  };

  const appendVariableToEvent = (eventKey, variable) => {
    const current = cfg?.automatedTemplates?.[eventKey]?.smsBody || '';
    handleTemplateChange(eventKey, current ? `${current} ${variable}` : variable);
  };

  const handleSendTest = () => {
    if (!testPhone.trim()) return toast.error('Please enter a phone number');
    let msg = customTestMsg.trim();
    if (!msg) {
      if (testEventKey === 'ADMIN_NEW_ORDER') {
        msg = renderPreview(cfg?.smsAdminAlertTemplate || DEFAULT_ADMIN_TEMPLATE);
      } else {
        const meta = STATUS_EVENTS.find((e) => e.key === testEventKey);
        const body = cfg?.automatedTemplates?.[testEventKey]?.smsBody || meta?.defaultSms || '';
        msg = renderPreview(body);
      }
    }
    testSmsMutation.mutate({ to: testPhone.trim(), message: msg });
  };

  if (isLoading && !cfg) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-32 animate-pulse rounded-2xl bg-slate-100" />
        ))}
      </div>
    );
  }

  const adminTpl = cfg?.smsAdminAlertTemplate ?? DEFAULT_ADMIN_TEMPLATE;
  const adminSeg = getSmsSegmentInfo(adminTpl);
  const enabledCount = STATUS_EVENTS.filter((e) =>
    Boolean(cfg?.smsStatusToggles?.[e.key])
  ).length;

  return (
    <div className="min-w-0 space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <MessageSquareText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">SMS Order Automation &amp; Templates</h1>
            <p className="text-xs text-slate-500">
              Configure automatic Admin new-order alerts and per-status customer SMS templates.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => updateDraft({ smsEnabled: !cfg?.smsEnabled })}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              cfg?.smsEnabled
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            {cfg?.smsEnabled ? (
              <>
                <ToggleRight className="h-4 w-4 text-emerald-600" /> SMS Gateway ON
              </>
            ) : (
              <>
                <ToggleLeft className="h-4 w-4 text-slate-400" /> SMS Gateway OFF
              </>
            )}
          </button>
          <Link
            to="/admin/inbox/settings"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Settings className="h-3.5 w-3.5" /> API Key Setup
          </Link>
          <button
            type="button"
            disabled={saveMutation.isPending}
            onClick={handleSave}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saveMutation.isPending ? 'Saving...' : 'Save All Changes'}
          </button>
        </div>
      </div>

      {/* Gateway Summary Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
            <Info className="h-4 w-4 text-indigo-500" />
            Provider: <span className="uppercase">{cfg?.smsProvider || 'bulksmsbd'}</span>
          </span>
          <span>
            API Key:{' '}
            <strong className={cfg?.smsHasApiKey ? 'text-emerald-700' : 'text-rose-600'}>
              {cfg?.smsHasApiKey ? 'Configured' : 'Missing'}
            </strong>
          </span>
          {cfg?.smsSenderId && (
            <span>
              Sender ID: <strong>{cfg.smsSenderId}</strong>
            </span>
          )}
          <span>
            Active Customer Triggers: <strong>{enabledCount} / {STATUS_EVENTS.length}</strong>
          </span>
        </div>
        {!cfg?.smsHasApiKey && (
          <Link to="/admin/inbox/settings" className="font-semibold text-indigo-600 hover:underline">
            Configure SMS API Key →
          </Link>
        )}
      </div>

      {/* Admin New Order SMS Alert */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <BellRing className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Admin New-Order SMS Alert</h2>
              <p className="text-[11px] text-slate-500">
                Notify yourself or your order team immediately whenever a new order is placed.
              </p>
            </div>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={Boolean(cfg?.smsAdminAlertEnabled)}
              onChange={(e) => updateDraft({ smsAdminAlertEnabled: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            {cfg?.smsAdminAlertEnabled ? 'Enabled' : 'Disabled'}
          </label>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-slate-700">
                Admin Phone Number(s) (comma-separated for multiple)
              </span>
              <input
                type="text"
                value={cfg?.smsAdminAlertPhones || ''}
                onChange={(e) => updateDraft({ smsAdminAlertPhones: e.target.value })}
                placeholder="01711xxxxxx, 01811xxxxxx"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700">Admin SMS Template</span>
                <span className="text-[10px] text-slate-400">
                  {adminSeg.len} chars · {adminSeg.segments} SMS {adminSeg.isUnicode ? '(Unicode)' : '(GSM)'}
                </span>
              </div>
              <textarea
                rows={3}
                value={adminTpl}
                onChange={(e) => updateDraft({ smsAdminAlertTemplate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
            </label>

            <div className="flex flex-wrap gap-1.5">
              {TEMPLATE_VARIABLES.slice(0, 7).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() =>
                    updateDraft({
                      smsAdminAlertTemplate: adminTpl ? `${adminTpl} ${v}` : v,
                    })
                  }
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Live SMS Preview
              </p>
              <p className="mt-2 break-words rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-800 shadow-sm">
                {renderPreview(adminTpl)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => updateDraft({ smsAdminAlertTemplate: DEFAULT_ADMIN_TEMPLATE })}
              className="mt-3 inline-flex w-fit items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600"
            >
              <RotateCcw className="h-3 w-3" /> Reset to default template
            </button>
          </div>
        </div>
      </div>

      {/* Customer Status-Wise SMS Templates */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="text-sm font-bold text-slate-900">
            Customer Order Status SMS Automation
          </h2>
          <span className="text-[11px] text-slate-500">
            Click any variable chip inside a card to insert it into the message.
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {STATUS_EVENTS.map((ev) => {
            const isEnabled = Boolean(cfg?.smsStatusToggles?.[ev.key]);
            const body =
              cfg?.automatedTemplates?.[ev.key]?.smsBody ?? ev.defaultSms;
            const seg = getSmsSegmentInfo(body);

            return (
              <div
                key={ev.key}
                className={`flex flex-col rounded-2xl border bg-white p-4 transition ${
                  isEnabled ? 'border-slate-200 shadow-sm' : 'border-slate-200 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-bold text-slate-900">{ev.label}</h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${ev.badgeCls}`}
                      >
                        {ev.badge}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">{ev.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleEvent(ev.key)}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase transition ${
                      isEnabled
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {isEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="mt-3 space-y-2">
                  <textarea
                    rows={3}
                    value={body}
                    onChange={(e) => handleTemplateChange(ev.key, e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                    <span>
                      {seg.len} chars · {seg.segments} SMS {seg.isUnicode ? '(Unicode)' : '(GSM)'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleTemplateChange(ev.key, ev.defaultSms)}
                      className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-indigo-600"
                    >
                      <RotateCcw className="h-3 w-3" /> Reset
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {TEMPLATE_VARIABLES.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => appendVariableToEvent(ev.key, v)}
                        className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                  <div className="break-words rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                    <span className="font-semibold text-slate-400">Preview: </span>
                    {renderPreview(body)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Send Test SMS */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Send className="h-4 w-4 text-indigo-600" />
          Send Test SMS
        </div>
        <div className="grid gap-3 sm:grid-cols-12">
          <input
            type="text"
            value={testPhone}
            onChange={(e) => setTestPhone(e.target.value)}
            placeholder="Recipient phone (e.g. 017xxxxxxxx)"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white sm:col-span-3"
          />
          <select
            value={testEventKey}
            onChange={(e) => setTestEventKey(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white sm:col-span-3"
          >
            <option value="ADMIN_NEW_ORDER">Admin New Order Alert</option>
            {STATUS_EVENTS.map((ev) => (
              <option key={ev.key} value={ev.key}>
                {ev.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={customTestMsg}
            onChange={(e) => setCustomTestMsg(e.target.value)}
            placeholder="Optional custom message (blank = selected template)"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:bg-white sm:col-span-4"
          />
          <button
            type="button"
            disabled={testSmsMutation.isPending}
            onClick={handleSendTest}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 sm:col-span-2"
          >
            <Send className="h-3.5 w-3.5" />
            {testSmsMutation.isPending ? 'Sending...' : 'Send Test'}
          </button>
        </div>
      </div>

      {/* Floating Save Bar when modified */}
      {draft && (
        <div className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-indigo-200 bg-white px-4 py-2.5 shadow-xl sm:inset-x-auto sm:left-1/2 sm:max-w-[calc(100vw-1.5rem)] sm:-translate-x-1/2 sm:gap-3 sm:px-5 sm:py-3 lg:bottom-4">
          <CheckCircle2 className="h-4 w-4 text-indigo-600" />
          <span className="text-xs font-semibold text-slate-800">Unsaved SMS changes</span>
          <button
            type="button"
            onClick={() => setDraft(null)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Discard
          </button>
          <button
            type="button"
            disabled={saveMutation.isPending}
            onClick={handleSave}
            className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saveMutation.isPending ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      )}
    </div>
  );
}
