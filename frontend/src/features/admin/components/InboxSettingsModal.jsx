import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bot,
  Check,
  Copy,
  Lock,
  Mail,
  MessageCircle,
  MessageSquare,
  PhoneCall,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  Server,
  Smartphone,
  Award,
  Trash2,
  Webhook,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { CustomSelect } from '../../../components/common/FormControls';
import { useSoftphoneStore } from '../../../store/softphoneStore';
import { HIMU_AVATARS, HIMU_NAME } from '../../../utils/himuAvatars';
import { AiTrainingStudio } from './AiTrainingStudio';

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
  '{{otpCode}}',
  '{{expiryMinutes}}',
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
  {
    key: 'FRAUD_OTP',
    label: 'Fraud Shield OTP Verification',
    hint: 'Sent via SMS when a high-risk order requires OTP verification.',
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
  otpCode: '482910',
  expiryMinutes: '10',
};

function renderPreview(body = '') {
  return String(body || '').replace(/\{\{(\w+)\}\}/g, (_m, k) =>
    SAMPLE_PREVIEW_VARS[k] !== undefined ? SAMPLE_PREVIEW_VARS[k] : ''
  );
}

export function InboxSettingsForm({
  initialConfig,
  onClose,
  onSaved,
  initialTab = 'channels',
  onTabChange,
  cancelLabel = 'Cancel',
}) {
  const [tab, setTab] = useState(initialTab);
  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const [selectedTplKey, setSelectedTplKey] = useState('ORDER_PLACED');
  const [tplChannel, setTplChannel] = useState('whatsapp');
  const [testSmsPhone, setTestSmsPhone] = useState('');
  const [testingSms, setTestingSms] = useState(false);
  const [testEmailAddr, setTestEmailAddr] = useState('');
  const [testingEmail, setTestingEmail] = useState(false);
  const [form, setForm] = useState(() => ({
    webhookVerifyToken: initialConfig?.webhookVerifyToken || '',
    metaAppSecret: initialConfig?.metaAppSecret || '',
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
    smsEnabled: Boolean(initialConfig?.smsEnabled),
    smsProvider: initialConfig?.smsProvider || 'bulksmsbd',
    smsApiKey: initialConfig?.smsApiKey || '',
    smsApiSecret: initialConfig?.smsApiSecret || '',
    smsSenderId: initialConfig?.smsSenderId || '',
    smsCustomUrl: initialConfig?.smsCustomUrl || '',
    smsCustomMethod: initialConfig?.smsCustomMethod || 'POST',
    smsAutoOrderConfirmation: initialConfig?.smsAutoOrderConfirmation !== false,
    smsAutoStatusUpdates: Boolean(initialConfig?.smsAutoStatusUpdates),
    emailEnabled: Boolean(initialConfig?.emailEnabled),
    smtpHost: initialConfig?.smtpHost || '',
    smtpPort: initialConfig?.smtpPort ?? 587,
    smtpSecure: Boolean(initialConfig?.smtpSecure),
    smtpUser: initialConfig?.smtpUser || '',
    smtpPass: initialConfig?.smtpPass || '',
    smtpFromName: initialConfig?.smtpFromName || '',
    smtpFromEmail: initialConfig?.smtpFromEmail || '',
    smtpReplyTo: initialConfig?.smtpReplyTo || '',
    emailAutoOrderConfirmation: initialConfig?.emailAutoOrderConfirmation !== false,
    emailAutoStatusUpdates: Boolean(initialConfig?.emailAutoStatusUpdates),
    pbxEnabled: Boolean(initialConfig?.pbxEnabled),
    pbxProvider: initialConfig?.pbxProvider || 'freepbx',
    pbxWssUrl: initialConfig?.pbxWssUrl || '',
    pbxSipDomain: initialConfig?.pbxSipDomain || '',
    pbxExtension: initialConfig?.pbxExtension || '',
    pbxAuthUser: initialConfig?.pbxAuthUser || '',
    pbxPassword: initialConfig?.pbxPassword || '',
    pbxDisplayName: initialConfig?.pbxDisplayName || '',
    pbxStunServer: initialConfig?.pbxStunServer || 'stun:stun.l.google.com:19302',
    pbxTurnServer: initialConfig?.pbxTurnServer || '',
    pbxTurnUsername: initialConfig?.pbxTurnUsername || '',
    pbxTurnPassword: initialConfig?.pbxTurnPassword || '',
    aiChatEnabled: Boolean(initialConfig?.aiChatEnabled),
    himuAvatarId: initialConfig?.himuAvatarId || 'himu-1',
    aiStrictBoundaryMode: Boolean(initialConfig?.aiStrictBoundaryMode),
    aiPrimaryProvider: initialConfig?.aiPrimaryProvider || 'gemini',
    aiGeminiModel:
      initialConfig?.aiGeminiModel && !/^gemini-2\.5/i.test(initialConfig.aiGeminiModel)
        ? initialConfig.aiGeminiModel
        : 'gemini-3.5-flash-lite',
    aiFunnelGeminiModel:
      initialConfig?.aiFunnelGeminiModel &&
      !/^gemini-2\.5/i.test(initialConfig.aiFunnelGeminiModel)
        ? initialConfig.aiFunnelGeminiModel
        : 'gemini-3.5-flash-lite',
    aiFunnelFallbackModels:
      Array.isArray(initialConfig?.aiFunnelFallbackModels) &&
      initialConfig.aiFunnelFallbackModels.filter((m) => !/^gemini-2\.5/i.test(m)).length > 0
        ? initialConfig.aiFunnelFallbackModels.map((m) =>
            /^gemini-2\.5/i.test(m) ? 'gemini-flash-lite-latest' : m
          )
        : ['gemini-flash-lite-latest', 'gemini-3.1-flash-lite'],
    aiGroqModel:
      initialConfig?.aiGroqModel &&
      !/^llama-3\.3-70b-versatile$/i.test(initialConfig.aiGroqModel)
        ? initialConfig.aiGroqModel
        : 'qwen/qwen3.8-27b',
    aiGeminiKeys: Array.isArray(initialConfig?.aiGeminiKeys) ? initialConfig.aiGeminiKeys : [],
    aiGroqKeys: Array.isArray(initialConfig?.aiGroqKeys) ? initialConfig.aiGroqKeys : [],
    aiSystemPrompt: initialConfig?.aiSystemPrompt || '',
    aiTrainingEntries: Array.isArray(initialConfig?.aiTrainingEntries)
      ? initialConfig.aiTrainingEntries
      : [],
    automatedTemplates: initialConfig?.automatedTemplates || {},
    quickReplies: Array.isArray(initialConfig?.quickReplies) ? initialConfig.quickReplies : [],
  }));
  const [saving, setSaving] = useState(false);
  const [testingAi, setTestingAi] = useState('');
  const [aiUsage, setAiUsage] = useState(null);
  const [loadingUsage, setLoadingUsage] = useState(false);

  const fetchAiUsage = async () => {
    setLoadingUsage(true);
    try {
      const usage = await adminApi.getAiUsage();
      setAiUsage(usage);
    } catch {
      // non-fatal
    } finally {
      setLoadingUsage(false);
    }
  };

  useEffect(() => {
    if (tab === 'ai') {
      fetchAiUsage();
    }
  }, [tab]);

  const handleResetAiUsage = async (provider) => {
    try {
      const res = await adminApi.resetAiUsage(provider);
      setAiUsage(res.usage);
      toast.success(`Reset today's ${provider === 'all' ? 'AI' : provider.toUpperCase()} usage counters`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset usage');
    }
  };

  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/v1/inbox/webhooks/meta`
      : '/api/v1/inbox/webhooks/meta';

  const copyText = (val, label) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    toast.success(`${label} copied`);
  };

  const addAiKey = (field, prefix) => {
    setForm((p) => {
      const list = Array.isArray(p[field]) ? p[field] : [];
      return {
        ...p,
        [field]: [
          ...list,
          {
            id: `${prefix}_${Date.now()}_${list.length}`,
            label: `${prefix === 'gem' ? 'Gemini' : 'Groq'} Key ${list.length + 1}`,
            key: '',
            enabled: true,
          },
        ],
      };
    });
  };

  const updateAiKey = (field, idx, keyName, val) => {
    setForm((p) => {
      const next = [...(p[field] || [])];
      next[idx] = { ...next[idx], [keyName]: val };
      return { ...p, [field]: next };
    });
  };

  const removeAiKey = (field, idx) => {
    setForm((p) => ({
      ...p,
      [field]: (p[field] || []).filter((_, i) => i !== idx),
    }));
  };

  const handleTestAi = async (provider) => {
    setTestingAi(provider);
    try {
      await adminApi.updateInboxSettings(form);
      const res = await adminApi.testInboxAi({ provider });
      toast.success(`OK (${res.provider?.toUpperCase()} · ${res.model}): ${res.reply}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'AI connection test failed');
    } finally {
      setTestingAi('');
    }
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
    const field =
      tplChannel === 'sms' ? 'smsBody' : tplChannel === 'email' ? 'emailBody' : 'body';
    const current = activeTemplate[field] || '';
    updateTemplateField(selectedTplKey, field, `${current}${current ? ' ' : ''}${variable}`);
  };

  const handleTestSms = async () => {
    if (!testSmsPhone.trim()) {
      toast.error('Enter a phone number to send test SMS');
      return;
    }
    setTestingSms(true);
    try {
      await adminApi.updateInboxSettings(form);
      await adminApi.testInboxSms({ to: testSmsPhone.trim() });
      toast.success('Test SMS sent successfully!');
      onSaved?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send test SMS');
    } finally {
      setTestingSms(false);
    }
  };

  const handleTestEmail = async () => {
    if (!testEmailAddr.trim()) {
      toast.error('Enter an email address to send test email');
      return;
    }
    setTestingEmail(true);
    try {
      await adminApi.updateInboxSettings(form);
      await adminApi.testInboxEmail({ to: testEmailAddr.trim() });
      toast.success('Test email sent successfully!');
      onSaved?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send test email');
    } finally {
      setTestingEmail(false);
    }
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
      useSoftphoneStore.getState().initSoftphone();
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
          { id: 'ai', label: 'AI Live Chat', icon: Award },
          {
            id: 'ai-training',
            label: `AI Training Studio (${form.aiTrainingEntries.length})`,
            icon: Bot,
          },
          { id: 'sms', label: 'SMS Gateway', icon: Smartphone },
          { id: 'email', label: 'Mail Server (SMTP)', icon: Mail },
          { id: 'pbx', label: 'IP PBX / Softphone', icon: PhoneCall },
          { id: 'templates', label: 'Auto Templates', icon: Bot },
          { id: 'quick', label: `Quick Replies (${form.quickReplies.length})`, icon: Award },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                onTabChange?.(item.id);
              }}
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
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-700">
                    Meta App Secret (HMAC-SHA256 Webhook Verification)
                  </label>
                  <input
                    type="password"
                    value={form.metaAppSecret}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, metaAppSecret: e.target.value }))
                    }
                    placeholder="Enter Meta App Secret to verify X-Hub-Signature-256"
                    className="min-h-[36px] w-full rounded-xl border border-indigo-200 bg-white px-3 font-mono text-[11px]"
                  />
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

        {tab === 'sms' && (
          <div className="space-y-4">
            <div className="space-y-4 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <Smartphone className="h-4 w-4 text-sky-600" />
                  SMS Gateway Configuration
                </div>
                <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.smsEnabled}
                    onChange={(e) => setForm((p) => ({ ...p, smsEnabled: e.target.checked }))}
                  />
                  Enable SMS
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-slate-600">SMS Provider</label>
                  <CustomSelect
                    value={form.smsProvider}
                    onChange={(val) => setForm((p) => ({ ...p, smsProvider: val }))}
                    options={[
                      { value: 'bulksmsbd', label: 'BulkSMSBD (Bangladesh)' },
                      { value: 'sslwireless', label: 'SSL Wireless (Bangladesh)' },
                      { value: 'greenweb', label: 'GreenWeb / BDBulkSMS' },
                      { value: 'twilio', label: 'Twilio (International)' },
                      { value: 'custom', label: 'Custom HTTP / JSON API' },
                    ]}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">
                    Sender ID / Masking Name
                  </label>
                  <input
                    value={form.smsSenderId}
                    onChange={(e) => setForm((p) => ({ ...p, smsSenderId: e.target.value }))}
                    placeholder="e.g. 8809617612345 or MAISONROSE"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">
                    {form.smsProvider === 'twilio' ? 'Account SID' : 'API Key / Token'}
                  </label>
                  <input
                    type="password"
                    value={form.smsApiKey}
                    onChange={(e) => setForm((p) => ({ ...p, smsApiKey: e.target.value }))}
                    placeholder="Enter API Key or Token"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">
                    {form.smsProvider === 'twilio' ? 'Auth Token' : 'API Secret (Optional)'}
                  </label>
                  <input
                    type="password"
                    value={form.smsApiSecret}
                    onChange={(e) => setForm((p) => ({ ...p, smsApiSecret: e.target.value }))}
                    placeholder="Optional for BD providers"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
              </div>

              {form.smsProvider === 'custom' && (
                <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-medium text-slate-600">
                      Custom Endpoint URL
                    </label>
                    <input
                      value={form.smsCustomUrl}
                      onChange={(e) => setForm((p) => ({ ...p, smsCustomUrl: e.target.value }))}
                      placeholder="https://sms.example.com/api?to={{to}}&message={{message}}"
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-slate-600">HTTP Method</label>
                    <CustomSelect
                      value={form.smsCustomMethod}
                      onChange={(val) => setForm((p) => ({ ...p, smsCustomMethod: val }))}
                      options={[
                        { value: 'POST', label: 'POST (JSON)' },
                        { value: 'GET', label: 'GET (Query)' },
                      ]}
                    />
                  </div>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-sky-200 bg-sky-50/50 p-3">
                  <input
                    type="checkbox"
                    checked={form.smsAutoOrderConfirmation}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, smsAutoOrderConfirmation: e.target.checked }))
                    }
                  />
                  <span>
                    <span className="block font-bold text-slate-900">Auto SMS on New Order</span>
                    <span className="text-[10px] text-slate-600">
                      Sends SMS confirmation when a customer places an order
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <input
                    type="checkbox"
                    checked={form.smsAutoStatusUpdates}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, smsAutoStatusUpdates: e.target.checked }))
                    }
                  />
                  <span>
                    <span className="block font-bold text-slate-900">Auto SMS Status Updates</span>
                    <span className="text-[10px] text-slate-600">
                      Confirmed, Shipped &amp; Delivered updates via SMS
                    </span>
                  </span>
                </label>
              </div>
            </div>

            {/* Test SMS */}
            <div className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4">
              <p className="mb-2 font-bold text-slate-900">Test SMS Gateway</p>
              <div className="flex flex-wrap gap-2">
                <input
                  value={testSmsPhone}
                  onChange={(e) => setTestSmsPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono sm:w-auto sm:flex-1"
                />
                <button
                  type="button"
                  onClick={handleTestSms}
                  disabled={testingSms}
                  className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-4 font-semibold text-white hover:bg-sky-700 disabled:opacity-50 sm:w-auto"
                >
                  <Send className="h-3.5 w-3.5" />
                  {testingSms ? 'Sending...' : 'Save & Send Test SMS'}
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'email' && (
          <div className="space-y-4">
            <div className="space-y-4 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <Server className="h-4 w-4 text-rose-600" />
                  Mail Server (SMTP) Configuration
                </div>
                <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.emailEnabled}
                    onChange={(e) => setForm((p) => ({ ...p, emailEnabled: e.target.checked }))}
                  />
                  Enable Email
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-medium text-slate-600">SMTP Host</label>
                  <input
                    value={form.smtpHost}
                    onChange={(e) => setForm((p) => ({ ...p, smtpHost: e.target.value }))}
                    placeholder="smtp.gmail.com / mail.yourdomain.com"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">SMTP Port</label>
                  <input
                    type="number"
                    value={form.smtpPort}
                    onChange={(e) => setForm((p) => ({ ...p, smtpPort: Number(e.target.value || 587) }))}
                    placeholder="587"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Encryption</label>
                  <CustomSelect
                    value={form.smtpSecure ? 'ssl' : 'starttls'}
                    onChange={(val) =>
                      setForm((p) => ({
                        ...p,
                        smtpSecure: val === 'ssl',
                        smtpPort: val === 'ssl' && p.smtpPort === 587 ? 465 : val === 'starttls' && p.smtpPort === 465 ? 587 : p.smtpPort,
                      }))
                    }
                    options={[
                      { value: 'starttls', label: 'STARTTLS (Port 587)' },
                      { value: 'ssl', label: 'SSL / TLS (Port 465)' },
                    ]}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">SMTP Username</label>
                  <input
                    value={form.smtpUser}
                    onChange={(e) => setForm((p) => ({ ...p, smtpUser: e.target.value }))}
                    placeholder="orders@yourdomain.com"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">SMTP Password / App Pass</label>
                  <input
                    type="password"
                    value={form.smtpPass}
                    onChange={(e) => setForm((p) => ({ ...p, smtpPass: e.target.value }))}
                    placeholder="••••••••••••"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">From Name</label>
                  <input
                    value={form.smtpFromName}
                    onChange={(e) => setForm((p) => ({ ...p, smtpFromName: e.target.value }))}
                    placeholder="Maison Rose"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">From Email</label>
                  <input
                    type="email"
                    value={form.smtpFromEmail}
                    onChange={(e) => setForm((p) => ({ ...p, smtpFromEmail: e.target.value }))}
                    placeholder="no-reply@yourdomain.com"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Reply-To (Optional)</label>
                  <input
                    type="email"
                    value={form.smtpReplyTo}
                    onChange={(e) => setForm((p) => ({ ...p, smtpReplyTo: e.target.value }))}
                    placeholder="support@yourdomain.com"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50/50 p-3">
                  <input
                    type="checkbox"
                    checked={form.emailAutoOrderConfirmation}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, emailAutoOrderConfirmation: e.target.checked }))
                    }
                  />
                  <span>
                    <span className="block font-bold text-slate-900">Auto Email on New Order</span>
                    <span className="text-[10px] text-slate-600">
                      Sends order summary email when customer provides an email
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <input
                    type="checkbox"
                    checked={form.emailAutoStatusUpdates}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, emailAutoStatusUpdates: e.target.checked }))
                    }
                  />
                  <span>
                    <span className="block font-bold text-slate-900">Auto Email Status Updates</span>
                    <span className="text-[10px] text-slate-600">
                      Confirmed, Shipped &amp; Delivered updates via Email
                    </span>
                  </span>
                </label>
              </div>
            </div>

            {/* Test Email */}
            <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4">
              <p className="mb-2 font-bold text-slate-900">Test Mail Server (SMTP)</p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="email"
                  value={testEmailAddr}
                  onChange={(e) => setTestEmailAddr(e.target.value)}
                  placeholder="your-email@example.com"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 font-mono sm:w-auto sm:flex-1"
                />
                <button
                  type="button"
                  onClick={handleTestEmail}
                  disabled={testingEmail}
                  className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 font-semibold text-white hover:bg-rose-700 disabled:opacity-50 sm:w-auto"
                >
                  <Send className="h-3.5 w-3.5" />
                  {testingEmail ? 'Sending...' : 'Save & Send Test Email'}
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'pbx' && (
          <div className="space-y-4">
            <div className="space-y-4 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <PhoneCall className="h-4 w-4 text-emerald-600" />
                  IP PBX &amp; WebRTC Softphone Configuration
                </div>
                <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.pbxEnabled}
                    onChange={(e) => setForm((p) => ({ ...p, pbxEnabled: e.target.checked }))}
                  />
                  Enable Live SIP
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-slate-600">IP PBX Provider</label>
                  <CustomSelect
                    value={form.pbxProvider}
                    onChange={(val) => setForm((p) => ({ ...p, pbxProvider: val }))}
                    options={[
                      { value: 'freepbx', label: 'FreePBX / Asterisk (PJSIP WSS)' },
                      { value: 'issabel', label: 'Issabel PBX' },
                      { value: '3cx', label: '3CX Phone System' },
                      { value: 'yeastar', label: 'Yeastar P-Series / Cloud PBX' },
                      { value: 'grandstream', label: 'Grandstream UCM' },
                      { value: 'fusionpbx', label: 'FusionPBX / FreeSWITCH' },
                      { value: 'custom', label: 'Custom SIP over WebSocket (WSS)' },
                    ]}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">
                    WebSocket Server (WSS URL)
                  </label>
                  <input
                    value={form.pbxWssUrl}
                    onChange={(e) => setForm((p) => ({ ...p, pbxWssUrl: e.target.value }))}
                    placeholder="wss://pbx.yourdomain.com:8089/ws"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">SIP Domain / Realm</label>
                  <input
                    value={form.pbxSipDomain}
                    onChange={(e) => setForm((p) => ({ ...p, pbxSipDomain: e.target.value }))}
                    placeholder="pbx.yourdomain.com"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">SIP Extension</label>
                  <input
                    value={form.pbxExtension}
                    onChange={(e) => setForm((p) => ({ ...p, pbxExtension: e.target.value }))}
                    placeholder="1001"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">
                    Auth Username (Optional)
                  </label>
                  <input
                    value={form.pbxAuthUser}
                    onChange={(e) => setForm((p) => ({ ...p, pbxAuthUser: e.target.value }))}
                    placeholder="Defaults to extension"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">SIP Secret / Password</label>
                  <input
                    type="password"
                    value={form.pbxPassword}
                    onChange={(e) => setForm((p) => ({ ...p, pbxPassword: e.target.value }))}
                    placeholder="••••••••••••"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">Agent Display Name</label>
                  <input
                    value={form.pbxDisplayName}
                    onChange={(e) => setForm((p) => ({ ...p, pbxDisplayName: e.target.value }))}
                    placeholder="Support Desk"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">STUN Server</label>
                  <input
                    value={form.pbxStunServer}
                    onChange={(e) => setForm((p) => ({ ...p, pbxStunServer: e.target.value }))}
                    placeholder="stun:stun.l.google.com:19302"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-600">
                    TURN Server (Optional)
                  </label>
                  <input
                    value={form.pbxTurnServer}
                    onChange={(e) => setForm((p) => ({ ...p, pbxTurnServer: e.target.value }))}
                    placeholder="turn:turn.yourdomain.com:3478"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-medium text-slate-600">TURN User</label>
                    <input
                      value={form.pbxTurnUsername}
                      onChange={(e) => setForm((p) => ({ ...p, pbxTurnUsername: e.target.value }))}
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-slate-600">TURN Pass</label>
                    <input
                      type="password"
                      value={form.pbxTurnPassword}
                      onChange={(e) => setForm((p) => ({ ...p, pbxTurnPassword: e.target.value }))}
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-[11px] text-emerald-900">
                <p className="font-bold">How IP PBX WebRTC Softphone works:</p>
                <p className="mt-0.5 text-emerald-800">
                  Enable WebRTC / SIP over WSS on your IP PBX (e.g. Asterisk port 8089 `/ws`,
                  FusionPBX port 7443, Yeastar/Grandstream WSS). Once saved, the floating Softphone
                  at the bottom-right registers automatically across all admin pages. Without live
                  SIP, it runs in Simulator Mode for testing call logs &amp; dispositions.
                </p>
              </div>
            </div>
          </div>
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
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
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
                    <p className="truncate text-[11px] font-bold">
                      {tk.key.replace('ORDER_', '').replace('FRAUD_', 'FRAUD ')}
                    </p>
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

              {/* Channel Sub-Tabs for Active Event */}
              <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-3">
                {[
                  { id: 'whatsapp', label: 'WhatsApp' },
                  { id: 'sms', label: 'SMS' },
                  { id: 'email', label: 'Email' },
                ].map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setTplChannel(ch.id)}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                      tplChannel === ch.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>

              {tplChannel === 'whatsapp' && (
                <>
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
                        WhatsApp Message Body (Variables supported)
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
                  </div>
                </>
              )}

              {tplChannel === 'sms' && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="font-semibold text-slate-700">
                      SMS Message Body ({(activeTemplate.smsBody || '').length} chars)
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        updateTemplateField(
                          selectedTplKey,
                          'smsBody',
                          initialConfig?.automatedTemplates?.[selectedTplKey]?.smsBody || ''
                        )
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600"
                    >
                      <RotateCcw className="h-3 w-3" /> Revert
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={activeTemplate.smsBody || ''}
                    onChange={(e) => updateTemplateField(selectedTplKey, 'smsBody', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-3 font-sans outline-none focus:border-sky-500"
                  />
                </div>
              )}

              {tplChannel === 'email' && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Email Subject</label>
                    <input
                      value={activeTemplate.emailSubject || ''}
                      onChange={(e) =>
                        updateTemplateField(selectedTplKey, 'emailSubject', e.target.value)
                      }
                      placeholder="Order Received: {{orderNumber}} - {{storeName}}"
                      className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                    />
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="font-semibold text-slate-700">Email Body</label>
                      <button
                        type="button"
                        onClick={() =>
                          updateTemplateField(
                            selectedTplKey,
                            'emailBody',
                            initialConfig?.automatedTemplates?.[selectedTplKey]?.emailBody || ''
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600"
                      >
                        <RotateCcw className="h-3 w-3" /> Revert
                      </button>
                    </div>
                    <textarea
                      rows={5}
                      value={activeTemplate.emailBody || ''}
                      onChange={(e) =>
                        updateTemplateField(selectedTplKey, 'emailBody', e.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 p-3 font-sans outline-none focus:border-rose-500"
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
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

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Live {tplChannel === 'sms' ? 'SMS' : tplChannel === 'email' ? 'Email' : 'WhatsApp'} Preview
                </p>
                {tplChannel === 'email' && activeTemplate.emailSubject && (
                  <p className="mb-1 text-[11px] font-bold text-slate-900">
                    Subject: {renderPreview(activeTemplate.emailSubject)}
                  </p>
                )}
                <p className="whitespace-pre-wrap text-[11px] text-slate-800">
                  {renderPreview(
                    tplChannel === 'sms'
                      ? activeTemplate.smsBody
                      : tplChannel === 'email'
                        ? activeTemplate.emailBody
                        : activeTemplate.body
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === 'quick' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-500">
                1-click reply snippets shown above the chat composer in Unified Inbox.
              </p>
              <button
                type="button"
                onClick={addQuickReply}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-indigo-600"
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

        {tab === 'ai-training' && (
          <AiTrainingStudio
            entries={form.aiTrainingEntries}
            onChangeEntries={(nextEntries) =>
              setForm((p) => ({ ...p, aiTrainingEntries: nextEntries }))
            }
            strictBoundary={form.aiStrictBoundaryMode}
            systemPrompt={form.aiSystemPrompt}
            onPersistNow={async (nextEntries) => {
              try {
                await adminApi.updateInboxSettings({ ...form, aiTrainingEntries: nextEntries });
                onSaved?.();
              } catch {
                // Saved locally in form; user can click Save Settings
              }
            }}
          />
        )}

        {tab === 'ai' && (
          <div className="space-y-5">
            {/* Himu Persona & Avatar Picker */}
            <div className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <span>{HIMU_NAME} — লাইভ চ্যাট প্রতিনিধি</span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                      <Lock className="h-2.5 w-2.5" /> নাম ফিক্সড
                    </span>
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    কাস্টমারদের সাথে সিস্টেম প্রতিনিধি <strong>{HIMU_NAME}</strong> হিসেবে কথা বলবে এবং কোনোভাবেই AI পরিচয় প্রকাশ করবে না। হিউম্যান সাপোর্ট এজেন্ট রিপ্লাই দিলে সেই এজেন্টের নিজের নাম ও ছবি দেখাবে।
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {HIMU_AVATARS.map((avatar) => {
                  const selected = (form.himuAvatarId || 'himu-1') === avatar.id;
                  return (
                    <button
                      key={avatar.id}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, himuAvatarId: avatar.id }))}
                      className={`group relative flex flex-col items-center gap-2 rounded-2xl border bg-white p-3 text-center transition ${
                        selected
                          ? 'border-indigo-600 ring-2 ring-indigo-500/20 shadow-sm'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {selected && (
                        <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                      <img
                        src={avatar.url}
                        alt={avatar.label}
                        className="h-16 w-16 rounded-full border border-slate-200 object-cover"
                      />
                      <span className="text-[11px] font-semibold text-slate-700">
                        {avatar.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Enable & Routing Card */}
            <div className="space-y-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Bot className="h-4 w-4 text-indigo-600" />
                    AI Live Support Chat (Gemini + Groq Multi-Key)
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Automatically rotates across multiple enabled API keys and falls back to the secondary AI provider if a quota limit is reached.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-indigo-200 bg-white px-3 py-1.5 font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={form.aiChatEnabled}
                    onChange={(e) => setForm((p) => ({ ...p, aiChatEnabled: e.target.checked }))}
                  />
                  Enable AI Live Chat
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Primary AI Provider (Auto Fallback Enabled)
                  </label>
                  <CustomSelect
                    value={form.aiPrimaryProvider}
                    onChange={(val) => setForm((p) => ({ ...p, aiPrimaryProvider: val }))}
                    options={[
                      { value: 'gemini', label: 'Google Gemini Primary → Groq Fallback' },
                      { value: 'groq', label: 'GroqCloud Primary → Gemini Fallback' },
                    ]}
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    disabled={Boolean(testingAi)}
                    onClick={() => handleTestAi('auto')}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {testingAi === 'auto' ? 'Testing Auto Routing...' : 'Save & Test AI Routing'}
                  </button>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-indigo-200 bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block font-semibold text-slate-800">
                      Strict Boundary Mode (Only Answer From Instructions Below)
                    </label>
                    <p className="text-[11px] text-slate-500">
                      {form.aiStrictBoundaryMode
                        ? 'ON: AI will ONLY share what you write below and hand off everything else to Live Support.'
                        : 'OFF (Regular): AI uses live store products, delivery fees, order lookup + your instructions.'}
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-800">
                    <input
                      type="checkbox"
                      checked={form.aiStrictBoundaryMode}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, aiStrictBoundaryMode: e.target.checked }))
                      }
                    />
                    {form.aiStrictBoundaryMode ? 'Strict Mode ON' : 'Regular Mode'}
                  </label>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    {form.aiStrictBoundaryMode
                      ? 'Approved Store Instructions & Allowed Data (Strict Boundary)'
                      : 'Custom Store Instructions (Optional)'}
                  </label>
                  <textarea
                    rows={form.aiStrictBoundaryMode ? 4 : 2}
                    value={form.aiSystemPrompt}
                    onChange={(e) => setForm((p) => ({ ...p, aiSystemPrompt: e.target.value }))}
                    placeholder={
                      form.aiStrictBoundaryMode
                        ? 'Write exact allowed info & rules here. Example: We sell organic honey (500g = 650 BDT). Inside Dhaka delivery 60 BDT, outside 120 BDT. Do not share phone numbers. Never discuss other topics.'
                        : 'e.g. Mention 7-day easy return, Dhaka same-day express delivery, and always greet politely in Bangla.'
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Multi-Key Sections for Gemini & Groq */}
            {[
              {
                provider: 'gemini',
                title: 'Google Gemini API Keys',
                hint: 'Get free keys from aistudio.google.com',
                keysField: 'aiGeminiKeys',
                modelField: 'aiGeminiModel',
                modelPlaceholder: 'gemini-3.5-flash-lite',
                keyPlaceholder: 'AIzaSy...',
                prefix: 'gem',
                accent: 'border-sky-200 bg-white',
                defaultLimit: 250,
              },
              {
                provider: 'groq',
                title: 'GroqCloud API Keys',
                hint: 'Get free keys from console.groq.com',
                keysField: 'aiGroqKeys',
                modelField: 'aiGroqModel',
                modelPlaceholder: 'qwen/qwen3.8-27b',
                keyPlaceholder: 'gsk_...',
                prefix: 'groq',
                accent: 'border-emerald-200 bg-white',
                defaultLimit: 14400,
              },
            ].map((section) => {
              const keyList = Array.isArray(form[section.keysField]) ? form[section.keysField] : [];
              const provUsage = aiUsage?.[section.provider] || null;
              const totalUsed = Number(provUsage?.totalUsed || 0);
              const totalLimit =
                Number(provUsage?.totalLimit) ||
                Math.max(1, keyList.filter((k) => k.enabled !== false).length || 1) *
                  section.defaultLimit;
              const totalPct = Math.min(100, Math.round((totalUsed / Math.max(1, totalLimit)) * 100));
              const totalBarColor =
                totalPct >= 90
                  ? 'bg-rose-500'
                  : totalPct >= 70
                  ? 'bg-amber-500'
                  : 'bg-emerald-500';
              return (
                <div
                  key={section.provider}
                  className={`space-y-3 rounded-2xl border p-4 ${section.accent}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-slate-900">
                        {section.title} ({keyList.length})
                      </h4>
                      <p className="text-[11px] text-slate-500">{section.hint}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={loadingUsage}
                        onClick={fetchAiUsage}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                        title="Refresh usage counters"
                      >
                        <RefreshCw className={`h-3 w-3 ${loadingUsage ? 'animate-spin' : ''}`} />
                        Refresh
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResetAiUsage(section.provider)}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                        title="Reset today's usage counter"
                      >
                        Reset Today
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(testingAi)}
                        onClick={() => handleTestAi(section.provider)}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      >
                        <Send className="h-3 w-3" />
                        {testingAi === section.provider ? 'Testing...' : `Test ${section.provider}`}
                      </button>
                      <button
                        type="button"
                        onClick={() => addAiKey(section.keysField, section.prefix)}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-xl bg-slate-900 px-3 text-[11px] font-semibold text-white hover:bg-indigo-600"
                      >
                        <Plus className="h-3 w-3" /> Add API Key
                      </button>
                    </div>
                  </div>

                  {/* Provider Total Daily Quota Progress Bar */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-700">
                        Daily Requests Usage ({aiUsage?.dateKey || 'Today UTC'})
                      </span>
                      <span className="font-mono font-bold text-slate-900">
                        {totalUsed.toLocaleString()} / {totalLimit.toLocaleString()} req ({totalPct}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${totalBarColor}`}
                        style={{ width: `${Math.max(totalUsed > 0 ? 2 : 0, totalPct)}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[10px] text-slate-500">
                      Estimated against free-tier daily limits (Google/Groq do not expose live remaining quota via API keys; editable per key below).
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        {section.provider === 'gemini'
                          ? 'Support Chat Model'
                          : 'Model Name'}
                      </label>
                      {section.provider === 'gemini' ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <CustomSelect
                            value={form.aiGeminiModel || 'gemini-3.5-flash-lite'}
                            onChange={(v) => setForm((p) => ({ ...p, aiGeminiModel: v }))}
                            options={[
                              { value: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Recommended · Fast)' },
                              { value: 'gemini-flash-lite-latest', label: 'Gemini Flash-Lite Latest' },
                              { value: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite' },
                              { value: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Paid/Low Load)' },
                              { value: 'gemini-3.7-flash', label: 'Gemini 3.7 Flash (Paid/Low Load)' },
                              { value: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash (Paid/Low Load)' },
                            ]}
                            className="w-full sm:w-auto sm:min-w-[260px]"
                          />
                          <input
                            value={form.aiGeminiModel}
                            onChange={(e) =>
                              setForm((p) => ({ ...p, aiGeminiModel: e.target.value }))
                            }
                            placeholder="Custom model ID..."
                            className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono text-[11px] sm:w-48"
                          />
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <CustomSelect
                            value={form.aiGroqModel || 'qwen/qwen3.8-27b'}
                            onChange={(v) => setForm((p) => ({ ...p, aiGroqModel: v }))}
                            options={[
                              { value: 'qwen/qwen3.8-27b', label: 'Qwen 3.8 27B (Recommended · Fast & JSON)' },
                              { value: 'openai/gpt-oss-120b', label: 'OpenAI GPT-OSS 120B' },
                              { value: 'openai/gpt-oss-20b', label: 'OpenAI GPT-OSS 20B (Fast)' },
                              { value: 'allam-2-7b', label: 'ALLaM 2 7B' },
                            ]}
                            className="w-full sm:w-auto sm:min-w-[260px]"
                          />
                          <input
                            value={form[section.modelField]}
                            onChange={(e) =>
                              setForm((p) => ({ ...p, [section.modelField]: e.target.value }))
                            }
                            placeholder={section.modelPlaceholder}
                            className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono text-[11px] sm:w-48"
                          />
                        </div>
                      )}
                    </div>

                    {section.provider === 'gemini' && (
                      <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3">
                        <p className="mb-2 text-[11px] font-bold text-slate-800">
                          AI Funnel Cloner Model &amp; Auto-Fallback Chain
                        </p>
                        <p className="mb-2.5 text-[10px] text-slate-500">
                          If the primary model experiences high demand (503) or rate limit (429), the cloner automatically switches to Fallback 1, then Fallback 2.
                        </p>
                        <div className="grid gap-2.5 sm:grid-cols-3">
                          <div>
                            <label className="mb-1 block text-[10px] font-semibold text-slate-600">
                              Primary Model
                            </label>
                            <CustomSelect
                              value={form.aiFunnelGeminiModel || 'gemini-3.5-flash-lite'}
                              onChange={(v) =>
                                setForm((p) => ({ ...p, aiFunnelGeminiModel: v }))
                              }
                              options={[
                                { value: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Fastest 200 OK)' },
                                { value: 'gemini-flash-lite-latest', label: 'Gemini Flash-Lite Latest' },
                                { value: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite' },
                                { value: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
                                { value: 'gemini-3.7-flash', label: 'Gemini 3.7 Flash' },
                                { value: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash' },
                              ]}
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[10px] font-semibold text-slate-600">
                              Fallback 1
                            </label>
                            <CustomSelect
                              value={form.aiFunnelFallbackModels?.[0] || 'gemini-flash-lite-latest'}
                              onChange={(v) =>
                                setForm((p) => {
                                  const next = [
                                    ...(p.aiFunnelFallbackModels || [
                                      'gemini-flash-lite-latest',
                                      'gemini-3.1-flash-lite',
                                    ]),
                                  ];
                                  next[0] = v;
                                  return { ...p, aiFunnelFallbackModels: next };
                                })
                              }
                              options={[
                                { value: 'gemini-flash-lite-latest', label: 'Gemini Flash-Lite Latest' },
                                { value: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite' },
                                { value: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite' },
                                { value: 'gemini-3.7-flash', label: 'Gemini 3.7 Flash' },
                              ]}
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[10px] font-semibold text-slate-600">
                              Fallback 2
                            </label>
                            <CustomSelect
                              value={form.aiFunnelFallbackModels?.[1] || 'gemini-3.1-flash-lite'}
                              onChange={(v) =>
                                setForm((p) => {
                                  const next = [
                                    ...(p.aiFunnelFallbackModels || [
                                      'gemini-flash-lite-latest',
                                      'gemini-3.1-flash-lite',
                                    ]),
                                  ];
                                  next[1] = v;
                                  return { ...p, aiFunnelFallbackModels: next };
                                })
                              }
                              options={[
                                { value: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite' },
                                { value: 'gemini-flash-lite-latest', label: 'Gemini Flash-Lite Latest' },
                                { value: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite' },
                              ]}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {keyList.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-center text-[11px] text-slate-500">
                      No API keys added yet. Click &ldquo;Add API Key&rdquo; to add one or multiple keys for rotation.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {keyList.map((kItem, idx) => {
                        const keyId = String(kItem.id || kItem.label || `${section.provider}-default`);
                        const kStat = provUsage?.keys?.find((x) => x.keyId === keyId) || null;
                        const kUsed = Number(kStat?.used || 0);
                        const kLimit =
                          Number(kItem.dailyLimit) > 0
                            ? Number(kItem.dailyLimit)
                            : Number(kStat?.dailyLimit || section.defaultLimit);
                        const kPct = Math.min(100, Math.round((kUsed / Math.max(1, kLimit)) * 100));
                        const kBarCls =
                          kPct >= 90
                            ? 'bg-rose-500'
                            : kPct >= 70
                            ? 'bg-amber-500'
                            : 'bg-emerald-500';
                        const statusBadge =
                          kStat?.lastStatus === 'RATE_LIMITED'
                            ? { label: '429 Rate Limit', cls: 'bg-rose-100 text-rose-700' }
                            : kStat?.lastStatus === 'HIGH_DEMAND'
                            ? { label: '503 High Demand', cls: 'bg-amber-100 text-amber-800' }
                            : kStat?.lastStatus === 'ERROR'
                            ? { label: 'Error', cls: 'bg-rose-100 text-rose-700' }
                            : kStat?.lastStatus === 'OK'
                            ? { label: 'Healthy', cls: 'bg-emerald-100 text-emerald-700' }
                            : { label: 'Idle', cls: 'bg-slate-200/80 text-slate-600' };

                        return (
                          <div
                            key={kItem.id || idx}
                            className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                value={kItem.label || ''}
                                onChange={(e) =>
                                  updateAiKey(section.keysField, idx, 'label', e.target.value)
                                }
                                placeholder={`Key ${idx + 1}`}
                                className="min-h-[34px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold sm:w-32"
                              />
                              <input
                                type="text"
                                value={kItem.key || ''}
                                onChange={(e) =>
                                  updateAiKey(section.keysField, idx, 'key', e.target.value)
                                }
                                placeholder={section.keyPlaceholder}
                                className="min-h-[34px] w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-[11px] sm:min-w-[180px] sm:flex-1"
                              />
                              <input
                                type="number"
                                min="1"
                                value={kItem.dailyLimit ?? section.defaultLimit}
                                onChange={(e) =>
                                  updateAiKey(
                                    section.keysField,
                                    idx,
                                    'dailyLimit',
                                    Math.max(1, Number(e.target.value) || section.defaultLimit)
                                  )
                                }
                                title="Daily request limit (used for progress bar)"
                                className="min-h-[34px] w-24 rounded-lg border border-slate-200 bg-white px-2 text-center font-mono text-[11px]"
                              />
                              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700">
                                <input
                                  type="checkbox"
                                  checked={kItem.enabled !== false}
                                  onChange={(e) =>
                                    updateAiKey(section.keysField, idx, 'enabled', e.target.checked)
                                  }
                                />
                                Active
                              </label>
                              <button
                                type="button"
                                onClick={() => removeAiKey(section.keysField, idx)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                title="Remove key"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {/* Per-Key Usage Progress Bar */}
                            <div className="space-y-1 px-0.5">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`rounded-full px-2 py-0.5 font-bold ${statusBadge.cls}`}
                                  >
                                    {statusBadge.label}
                                  </span>
                                  {kStat?.lastModel && (
                                    <span className="font-mono text-slate-500">
                                      {kStat.lastModel}
                                    </span>
                                  )}
                                  {kStat?.rateLimited > 0 && (
                                    <span className="text-rose-600">
                                      · 429×{kStat.rateLimited}
                                    </span>
                                  )}
                                  {kStat?.highDemand > 0 && (
                                    <span className="text-amber-700">
                                      · 503×{kStat.highDemand}
                                    </span>
                                  )}
                                </div>
                                <span className="font-mono font-semibold text-slate-700">
                                  {kUsed} / {kLimit} today ({kPct}%)
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                                <div
                                  className={`h-full rounded-full transition-all duration-500 ${kBarCls}`}
                                  style={{ width: `${Math.max(kUsed > 0 ? 2 : 0, kPct)}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700"
        >
          {cancelLabel}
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
        className="animate-backdrop-in fixed inset-0 bg-slate-900/50"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-pop relative flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Omnichannel, SMS, Email &amp; Call Center Settings
            </h2>
            <p className="text-[11px] text-slate-500">
              Configure Meta Cloud API, SMS Gateway, SMTP Mail Server, IP PBX Softphone &amp; Auto Templates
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
