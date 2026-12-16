import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, MessageCircle, MessageSquare, Save, Webhook, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';

function InboxSettingsForm({ initialConfig, onClose, onSaved }) {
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateInboxSettings(form);
      toast.success('Omnichannel Meta API settings saved');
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
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 text-xs sm:p-6">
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
                  onChange={(e) => setForm((p) => ({ ...p, webhookVerifyToken: e.target.value }))}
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
                onChange={(e) => setForm((p) => ({ ...p, whatsappEnabled: e.target.checked }))}
              />
              Enable Live Send
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-slate-600">Phone Number ID</label>
              <input
                value={form.whatsappPhoneNumberId}
                onChange={(e) => setForm((p) => ({ ...p, whatsappPhoneNumberId: e.target.value }))}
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
                onChange={(e) => setForm((p) => ({ ...p, whatsappDisplayPhone: e.target.value }))}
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
                onChange={(e) => setForm((p) => ({ ...p, whatsappAccessToken: e.target.value }))}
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
                onChange={(e) => setForm((p) => ({ ...p, messengerEnabled: e.target.checked }))}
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
                onChange={(e) => setForm((p) => ({ ...p, messengerPageName: e.target.value }))}
                placeholder="Maison Rose BD"
                className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-medium text-slate-600">Page Access Token</label>
              <input
                type="password"
                value={form.messengerAccessToken}
                onChange={(e) => setForm((p) => ({ ...p, messengerAccessToken: e.target.value }))}
                placeholder="EAA..."
                className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
              />
            </div>
          </div>
        </div>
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
          {saving ? 'Saving...' : 'Save Channels'}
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
        className="animate-modal-pop relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              WhatsApp &amp; Messenger Integration
            </h2>
            <p className="text-[11px] text-slate-500">
              Connect Meta Cloud API credentials or leave disabled to test in Simulator mode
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
