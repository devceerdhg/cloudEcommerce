import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bot,
  Copy,
  MessageCircle,
  MessageSquare,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Webhook,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';

const TEMPLATE_VARIABLES = [
  '{{customerName}}',
  '{{orderNumber}}',
  '{{totalAmount}}',
  '{{itemsSummary}}',
  '{{paymentMethod}}',
  '{{city}}',
  '{{courierName}}',
  '{{trackingNumber}}',
  '{{trackingUrl}}',
  '{{storeName}}',
];

const TEMPLATE_KEYS = [
  {
    key: 'ORDER_PLACED',
    label: 'New Order Confirmation Request',
    hint: 'Sent automatically right when a customer places an order.',
  },
  {
    key: 'ORDER_CONFIRMED',
    label: 'Order Confirmed Notification',
    hint: 'Sent when admin marks order status as CONFIRMED.',
  },
  {
    key: 'ORDER_SHIPPED',
    label: 'Order Shipped & Tracking',
    hint: 'Sent when order status changes to SHIPPED.',
  },
  {
    key: 'ORDER_DELIVERED',
    label: 'Order Delivered Thank-You',
    hint: 'Sent when order status changes to DELIVERED.',
  },
];

const SAMPLE_PREVIEW_VARS = {
  customerName: 'Nadia Rahman',
  orderNumber: 'MR-2026-48291',
  totalAmount: '1570',
  subtotal: '1500',
  shippingFee: '70',
  itemsSummary: 'Rose Glow Serum x1, Lip Tint x1',
  paymentMethod: 'COD',
  city: 'Dhaka',
  courierName: 'Steadfast',
  trackingNumber: 'SF-9082114',
  trackingUrl: 'https://steadfast.com.bd/t/SF-9082114',
  storeName: 'Maison Rose',
};

function renderPreview(body = '') {
  return String(body || '').replace(/\{\{(\w+)\}\}/g, (_m, k) =>
    SAMPLE_PREVIEW_VARS[k] !== undefined ? SAMPLE_PREVIEW_VARS[k] : ''
  );
}

function InboxSettingsForm({ initialConfig, onClose, onSaved }) {
  const [tab, setTab] = useState('channels');
  const [selectedTplKey, setSelectedTplKey] = useState('ORDER_PLACED');
  const [form, setForm] = useState(() => ({
    webhookVerifyToken: initialConfig?.webhookVerifyToken || '',
    whatsappEnabled: Boolean(initialConfig?.whatsappEnabled),
    whatsappPhoneNumberId: initialConfig?.whatsappPhoneNumberId || '',
    whatsappWabaId: initialConfig?.whatsappWabaId || '',
    whatsappDisplayPhone: initialConfig?.whatsappDisplayPhone || '',
    whatsappAccessToken: initialConfig?.whatsappAccessToken || '',
    messengerEnabled: Boolean(initialConfig?.messengerEnabled),
    messengerPageId: initialConfig?.messengerPageId || '',
    messengerPageName: initialConfig?.messengerPageName || '',
    messengerAccessToken: initialConfig?.messengerAccessToken || '',
    autoOrderConfirmation: initialConfig?.autoOrderConfirmation !== false,
    autoStatusUpdates: Boolean(initialConfig?.autoStatusUpdates),
    automatedTemplates: initialConfig?.automatedTemplates || {},
    quickReplies: Array.isArray(initialConfig?.quickReplies) ? initialConfig.quickReplies : [],
  }));
  const [saving, setSaving] = useState(false);

  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/v1/inbox/webhooks/meta`
      : '/api/v1/inbox/webhooks/meta';

  const copyText = (val, label) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    toast.success(`${label} copied`);
  };

  const activeTemplate = form.automatedTemplates?.[selectedTplKey] || {
    enabled: true,
    title: '',
    metaTemplateName: '',
    metaLanguage: 'en',
    body: '',
  };

  const updateTemplateField = (key, field, value) => {
    setForm((prev) => ({
      ...prev,
      automatedTemplates: {
        ...prev.automatedTemplates,
        [key]: {
          ...prev.automatedTemplates?.[key],
          [field]: value,
        },
      },
    }));
  };

  const insertVariable = (variable) => {
    updateTemplateField(
      selectedTplKey,
      'body',
      `${activeTemplate.body || ''}${activeTemplate.body ? ' ' : ''}${variable}`
    );
  };

  const addQuickReply = () => {
    setForm((prev) => ({
      ...prev,
      quickReplies: [
        ...prev.quickReplies,
        { id: `qr-${Date.now()}`, title: 'New Snippet', text: '' },
      ],
    }));
  };

  const updateQuickReply = (idx, field, val) => {
    setForm((prev) => ({
      ...prev,
      quickReplies: prev.quickReplies.map((qr, i) =>
        i === idx ? { ...qr, [field]: val } : qr
      ),
    }));
  };

  const removeQuickReply = (idx) => {
    setForm((prev) => ({
      ...prev,
      quickReplies: prev.quickReplies.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateInboxSettings(form);
      toast.success('Inbox & automation settings saved');
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      {/* Tabs */}
      <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto border-b border-slate-200 bg-slate-50 px-4 py-2.5 sm:px-6">
        {[
          { id: 'channels', label: 'Channels & Webhook', icon: Webhook },
          { id: 'templates', label: 'Auto WhatsApp Templates', icon: Bot },
          { id: 'quick', label: `Quick Replies (${form.quickReplies.length})`, icon: Sparkles },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                active ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 text-xs sm:p-6">
        {tab === 'channels' && (
          <>
            {/* Webhook Info */}
            <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4">
              <div className="flex items-center gap-2 font-bold text-indigo-950">
                <Webhook className="h-4 w-4 text-indigo-600" />
                Meta Webhook Configuration (For Both WhatsApp &amp; Messenger)
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Callback URL</label>
                  <div className="flex gap-1.5">
                    <input
                      readOnly
                      value={webhookUrl}
                      className="min-h-[36px] flex-1 rounded-xl border border-indigo-200 bg-white px-3 font-mono text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => copyText(webhookUrl, 'Webhook URL')}
                      className="rounded-xl border border-indigo-200 bg-white px-2.5 text-indigo-700 hover:bg-indigo-100"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Verify Token</label>
                  <div className="flex gap-1.5">
                    <input
                      value={form.webhookVerifyToken}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, webhookVerifyToken: e.target.value }))
                      }
                      className="min-h-[36px] flex-1 rounded-xl border border-indigo-200 bg-white px-3 font-mono text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => copyText(form.webhookVerifyToken, 'Verify Token')}
                      className="rounded-xl border border-indigo-200 bg-white px-2.5 text-indigo-700 hover:bg-indigo-100"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* WhatsApp Cloud API */}
            <div className="space-y-3 rounded-2xl border border-emerald-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-bold text-slate-900">
                  <MessageCircle className="h-4 w-4 text-emerald-600" />
                  WhatsApp Business Cloud API
                </span>
                <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.whatsappEnabled}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, whatsappEnabled: e.target.checked }))
                    }
                  />
                  Enable Live Send
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Phone Number ID</label>
                  <input
                    value={form.whatsappPhoneNumberId}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, whatsappPhoneNumberId: e.target.value }))
                    }
                    placeholder="e.g. 102938475610293"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">WABA ID</label>
                  <input
                    value={form.whatsappWabaId}
                    onChange={(e) => setForm((p) => ({ ...p, whatsappWabaId: e.target.value }))}
                    placeholder="WhatsApp Business Account ID"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Display Phone</label>
                  <input
                    value={form.whatsappDisplayPhone}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, whatsappDisplayPhone: e.target.value }))
                    }
                    placeholder="+8801..."
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">
                    Permanent Access Token
                  </label>
                  <input
                    type="password"
                    value={form.whatsappAccessToken}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, whatsappAccessToken: e.target.value }))
                    }
                    placeholder="EAA..."
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Facebook Messenger API */}
            <div className="space-y-3 rounded-2xl border border-blue-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-bold text-slate-900">
                  <MessageSquare className="h-4 w-4 text-blue-600" />
                  Facebook Messenger Platform API
                </span>
                <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.messengerEnabled}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, messengerEnabled: e.target.checked }))
                    }
                  />
                  Enable Live Send
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Facebook Page ID</label>
                  <input
                    value={form.messengerPageId}
                    onChange={(e) => setForm((p) => ({ ...p, messengerPageId: e.target.value }))}
                    placeholder="e.g. 109283746510"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Page Name</label>
                  <input
                    value={form.messengerPageName}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, messengerPageName: e.target.value }))
                    }
                    placeholder="Maison Rose BD"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-medium text-slate-600">Page Access Token</label>
                  <input
                    type="password"
                    value={form.messengerAccessToken}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, messengerAccessToken: e.target.value }))
                    }
                    placeholder="EAA..."
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
              </div>
            </div>
          </>
        )}

        {tab === 'templates' && (
          <div className="space-y-4">
            {/* Master Automation Switches */}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                <input
                  type="checkbox"
                  checked={form.autoOrderConfirmation}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, autoOrderConfirmation: e.target.checked }))
                  }
                />
                <span>
                  <span className="block font-bold text-slate-900">
                    Auto Confirm New Orders on WhatsApp
                  </span>
                  <span className="text-[10px] text-slate-600">
                    Sends confirmation request automatically when an order is placed
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <input
                  type="checkbox"
                  checked={form.autoStatusUpdates}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, autoStatusUpdates: e.target.checked }))
                  }
                />
                <span>
                  <span className="block font-bold text-slate-900">
                    Auto Status Updates (Confirmed / Shipped / Delivered)
                  </span>
                  <span className="text-[10px] text-slate-600">
                    Sends WhatsApp update whenever order status changes
                  </span>
                </span>
              </label>
            </div>

            {/* Event Selector */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TEMPLATE_KEYS.map((tk) => {
                const tpl = form.automatedTemplates?.[tk.key];
                const active = selectedTplKey === tk.key;
                return (
                  <button
                    key={tk.key}
                    type="button"
                    onClick={() => setSelectedTplKey(tk.key)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      active
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-500'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <p className="truncate text-[11px] font-bold">{tk.key.replace('ORDER_', '')}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      {tpl?.enabled !== false ? 'Enabled' : 'Paused'}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active Template Editor */}
            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-slate-900">
                    {TEMPLATE_KEYS.find((t) => t.key === selectedTplKey)?.label}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {TEMPLATE_KEYS.find((t) => t.key === selectedTplKey)?.hint}
                  </p>
                </div>
                <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={activeTemplate.enabled !== false}
                    onChange={(e) =>
                      updateTemplateField(selectedTplKey, 'enabled', e.target.checked)
                    }
                  />
                  Enabled
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-slate-600">
                    Meta Approved Template Name (Optional for Live API)
                  </label>
                  <input
                    value={activeTemplate.metaTemplateName || ''}
                    onChange={(e) =>
                      updateTemplateField(selectedTplKey, 'metaTemplateName', e.target.value)
                    }
                    placeholder="e.g. order_confirmation_bn"
                    className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">
                    Meta Template Language
                  </label>
                  <input
                    value={activeTemplate.metaLanguage || 'en'}
                    onChange={(e) =>
                      updateTemplateField(selectedTplKey, 'metaLanguage', e.target.value)
                    }
                    placeholder="en / en_US / bn"
                    className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="font-semibold text-slate-700">
                    Message Body (Variables supported)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      updateTemplateField(
                        selectedTplKey,
                        'body',
                        initialConfig?.automatedTemplates?.[selectedTplKey]?.body || ''
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600"
                  >
                    <RotateCcw className="h-3 w-3" /> Revert
                  </button>
                </div>
                <textarea
                  rows={5}
                  value={activeTemplate.body || ''}
                  onChange={(e) => updateTemplateField(selectedTplKey, 'body', e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-3 font-sans outline-none focus:border-indigo-500"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {TEMPLATE_VARIABLES.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => insertVariable(v)}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      + {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Live WhatsApp Preview
                </p>
                <p className="whitespace-pre-wrap text-[11px] text-slate-800">
                  {renderPreview(activeTemplate.body)}
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === 'quick' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] text-slate-500">
                1-click reply snippets shown above the chat composer in Unified Inbox.
              </p>
              <button
                type="button"
                onClick={addQuickReply}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-indigo-600"
              >
                <Plus className="h-3.5 w-3.5" /> Add Quick Reply
              </button>
            </div>
            {form.quickReplies.map((qr, idx) => (
              <div key={qr.id || idx} className="space-y-2 rounded-2xl border border-slate-200 p-3.5">
                <div className="flex items-center gap-2">
                  <input
                    value={qr.title}
                    onChange={(e) => updateQuickReply(idx, 'title', e.target.value)}
                    placeholder="Button Title"
                    className="min-h-[34px] flex-1 rounded-xl border border-slate-200 px-3 font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() => removeQuickReply(idx)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={qr.text}
                  onChange={(e) => updateQuickReply(idx, 'text', e.target.value)}
                  placeholder="Quick reply text..."
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-900 px-5 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </form>
  );
}

export function InboxSettingsModal({ open, onClose }) {
  const queryClient = useQueryClient();
  const { data: config, isLoading } = useQuery({
    queryKey: ['inbox', 'settings'],
    queryFn: () => adminApi.getInboxSettings(),
    enabled: open,
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6">
      <div
        className="animate-backdrop-in fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-pop relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              WhatsApp &amp; Messenger Settings &amp; Auto Templates
            </h2>
            <p className="text-[11px] text-slate-500">
              Manage Meta credentials, automated order confirmation templates, and quick replies
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isLoading || !config ? (
          <div className="p-10 text-center text-xs text-slate-400">Loading settings...</div>
        ) : (
          <InboxSettingsForm
            key={config.webhookVerifyToken || 'cfg'}
            initialConfig={config}
            onClose={onClose}
            onSaved={() => queryClient.invalidateQueries({ queryKey: ['inbox', 'settings'] })}
          />
        )}
      </div>
    </div>
  );
}
