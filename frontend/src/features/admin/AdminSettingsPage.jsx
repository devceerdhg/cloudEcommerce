import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Save, Lock, ShieldCheck, RefreshCw, Trash2, Plus, Palette, Globe, Upload, Image as ImageIcon, Images, Tag, Volume2, Bell, BellRing, PhoneIncoming, Play, Check, Send, Smartphone, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { DEFAULT_CHECKOUT_CONFIG, useAdminMockStore } from '../../store/adminMockStore';
import { clearAppCache } from '../../utils/clearCache';
import { CustomSelect } from '../../components/common/FormControls';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { useUrlTab } from '../../hooks/useUrlTab';
import { AdminThemeCustomizer } from './components/AdminThemeCustomizer';
import { OrderStatusesManager } from './components/OrderStatusesManager';
import { MediaPickerModal } from './components/MediaPickerModal';
import {
  DATE_FORMAT_OPTIONS,
  TIME_FORMAT_OPTIONS,
  formatDate,
  formatTime,
} from '../../utils/formatDate';
import { useAuthStore } from '../../store/authStore';
import { hasAnyPermission, hasPermission } from '../../utils/permissions';
import {
  CALL_TUNES,
  ORDER_TUNES,
  getCallSoundTune,
  getOrderSoundTune,
  isOrderSoundEnabled,
  playIncomingCallSound,
  playNewOrderSound,
  setCallSoundTune,
  setOrderSoundEnabled,
  setOrderSoundTune,
} from '../../utils/orderSound';
import {
  getCurrentPushSubscription,
  getPushPermission,
  isPushSupported,
  subscribeToAdminPush,
  unsubscribeFromAdminPush,
} from '../../utils/pushNotifications';

const SETTINGS_TABS = [
  { id: 'general', label: 'General & Brand', icon: Save, perm: 'settings.general' },
  { id: 'statuses', label: 'Order Statuses', icon: Tag, perm: 'settings.checkout' },
  { id: 'checkout', label: 'Checkout Fields', icon: ShieldCheck, perm: 'settings.checkout' },
  { id: 'sounds', label: 'Sounds & Alerts', icon: Volume2, anyPerm: ['settings.general', 'orders.view'] },
  { id: 'seo', label: 'Site SEO & Meta', icon: Globe, perm: 'settings.seo' },
  { id: 'theme', label: 'Admin Theme', icon: Palette, perm: 'settings.admin_theme' },
  { id: 'cache', label: 'Cache & Reset', icon: RefreshCw, anyPerm: ['system.cache_clear', 'system.backup_updates'] },
];

const CUSTOM_FIELD_TYPES = [
  { value: 'text', label: 'Text' },
  { value: 'email', label: 'Email' },
  { value: 'tel', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'textarea', label: 'Long Text (Textarea)' },
];

export function AdminSettingsPage() {
  const user = useAuthStore((s) => s.user);
  const canClearCache = hasPermission(user, 'system.cache_clear');
  const canResetStoreDb = hasPermission(user, 'system.backup_updates');
  const visibleTabs = SETTINGS_TABS.filter((tab) =>
    tab.perm ? hasPermission(user, tab.perm) : hasAnyPermission(user, tab.anyPerm || [])
  );
  const visibleTabIds = visibleTabs.map((t) => t.id);

  const { confirm } = useConfirm();
  const {
    generalSettings,
    updateGeneralSettings,
    checkoutConfig: rawCheckoutConfig,
    updateCheckoutConfig,
    toggleShippingField,
    updateShippingField,
    addCustomShippingField,
    updateCustomShippingField,
    deleteCustomShippingField,
    resetStoreConfigOnServer,
  } = useAdminMockStore();
  const checkoutConfig = rawCheckoutConfig ?? DEFAULT_CHECKOUT_CONFIG;
  const shippingFields = {
    ...DEFAULT_CHECKOUT_CONFIG.shippingFields,
    ...(checkoutConfig.shippingFields ?? {}),
  };
  const customShippingFields = Array.isArray(checkoutConfig.customShippingFields)
    ? checkoutConfig.customShippingFields
    : [];
  const [newField, setNewField] = useState({
    label: '',
    type: 'text',
    placeholder: '',
    required: false,
  });
  const [form, setForm] = useState(generalSettings);
  const [activeTab, setActiveTab] = useUrlTab(visibleTabIds, visibleTabIds[0] || 'general');
  const queryClient = useQueryClient();
  const [clearingCache, setClearingCache] = useState(false);
  const [uploadingField, setUploadingField] = useState('');
  const [mediaPickerField, setMediaPickerField] = useState('');
  const [orderSoundOn, setOrderSoundOn] = useState(() => isOrderSoundEnabled());
  const [orderTune, setOrderTune] = useState(() => getOrderSoundTune() || generalSettings?.orderSoundTune || 'classic-chime');
  const [callTune, setCallTune] = useState(() => getCallSoundTune() || generalSettings?.callSoundTune || 'classic-phone');

  const [pushSupported] = useState(() => isPushSupported());
  const [pushPerm, setPushPerm] = useState(() => getPushPermission());
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushServerEnabled, setPushServerEnabled] = useState(true);
  const [pushDeviceCount, setPushDeviceCount] = useState(0);
  const [pushOrders, setPushOrders] = useState(true);
  const [pushCalls, setPushCalls] = useState(true);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushTesting, setPushTesting] = useState(false);
  const [pushDevices, setPushDevices] = useState([]);
  const [pushCurrentEndpoint, setPushCurrentEndpoint] = useState('');

  const canSaveGeneral = hasPermission(user, 'settings.general');

  useEffect(() => {
    if (activeTab !== 'sounds') return undefined;
    let cancelled = false;
    (async () => {
      try {
        const [keyInfo, subList, currentSub] = await Promise.all([
          adminApi.getPushPublicKey().catch(() => ({ enabled: false })),
          adminApi.getPushSubscriptions().catch(() => ({ count: 0, subscriptions: [] })),
          getCurrentPushSubscription().catch(() => null),
        ]);
        if (cancelled) return;
        setPushServerEnabled(Boolean(keyInfo?.enabled));
        setPushDeviceCount(Number(subList?.count || 0));
        setPushDevices(subList?.subscriptions || []);
        setPushCurrentEndpoint(currentSub?.endpoint || '');
        setPushPerm(getPushPermission());
        const matched = currentSub
          ? (subList?.subscriptions || []).find((s) => s.endpoint === currentSub.endpoint)
          : null;
        setPushSubscribed(Boolean(currentSub && matched));
        if (matched) {
          setPushOrders(matched.notifyOrders !== false);
          setPushCalls(matched.notifyCalls !== false);
        }
      } catch {
        // ignore initial push status check errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  const handleTogglePush = async () => {
    if (pushBusy) return;
    setPushBusy(true);
    try {
      if (pushSubscribed) {
        await unsubscribeFromAdminPush();
        setPushSubscribed(false);
        setPushDeviceCount((c) => Math.max(0, c - 1));
        toast.success('Push notifications disabled on this device');
      } else {
        await subscribeToAdminPush({ notifyOrders: pushOrders, notifyCalls: pushCalls });
        setPushSubscribed(true);
        setPushPerm(getPushPermission());
        const subList = await adminApi.getPushSubscriptions().catch(() => null);
        if (subList) setPushDeviceCount(Number(subList.count || 0));
        toast.success('Push notifications enabled on this device!');
      }
    } catch (err) {
      setPushPerm(getPushPermission());
      toast.error(err?.response?.data?.message || err?.message || 'Failed to update push settings');
    } finally {
      setPushBusy(false);
    }
  };

  const handleUpdatePushPrefs = async (nextOrders, nextCalls) => {
    setPushOrders(nextOrders);
    setPushCalls(nextCalls);
    if (!pushSubscribed) return;
    try {
      await subscribeToAdminPush({ notifyOrders: nextOrders, notifyCalls: nextCalls });
      toast.success('Push preferences updated');
    } catch {
      toast.error('Failed to update preferences');
    }
  };

  const handleTestPush = async () => {
    setPushTesting(true);
    const startedAt = Date.now();
    try {
      const res = await adminApi.sendTestPush();
      if (!res?.sent) {
        const why = res?.results?.[0]?.error || 'push service rejected the message';
        toast.error(`Test push failed: ${why}`);
        return;
      }
      toast.success('Test push sent — waiting for your device to confirm...');
      await new Promise((resolve) => setTimeout(resolve, 3500));
      const subList = await adminApi.getPushSubscriptions().catch(() => null);
      if (subList) {
        setPushDevices(subList.subscriptions || []);
        setPushDeviceCount(Number(subList.count || 0));
        const mine = (subList.subscriptions || []).find((s) => s.endpoint === pushCurrentEndpoint);
        const gotIt = mine?.lastReceivedAt && new Date(mine.lastReceivedAt).getTime() >= startedAt - 1000;
        if (gotIt) {
          toast.success('Device confirmed: notification was delivered to this device.');
        } else {
          toast.error(
            'Push service accepted it but this device has not confirmed yet. Check phone notification settings, Do Not Disturb and Battery → Unrestricted for Chrome.',
            { duration: 8000 }
          );
        }
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send test push');
    } finally {
      setPushTesting(false);
    }
  };

  const handleToggleOrderSound = () => {
    const next = !orderSoundOn;
    setOrderSoundOn(next);
    setOrderSoundEnabled(next);
    if (next) playNewOrderSound(orderTune);
    toast.success(next ? 'New order alert sound enabled' : 'New order alert sound muted');
  };

  const handleSelectOrderTune = (tuneId) => {
    setOrderTune(tuneId);
    setOrderSoundTune(tuneId);
    playNewOrderSound(tuneId);
    if (canSaveGeneral) {
      updateGeneralSettings({ orderSoundTune: tuneId });
    }
    const found = ORDER_TUNES.find((t) => t.id === tuneId);
    toast.success(`Order tune set: ${found?.name || tuneId}`);
  };

  const handleSelectCallTune = (tuneId) => {
    setCallTune(tuneId);
    setCallSoundTune(tuneId);
    playIncomingCallSound(tuneId);
    if (canSaveGeneral) {
      updateGeneralSettings({ callSoundTune: tuneId });
    }
    const found = CALL_TUNES.find((t) => t.id === tuneId);
    toast.success(`Call ringtone set: ${found?.name || tuneId}`);
  };

  const handleImageUpload = async (field, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(field);
    try {
      const files = await adminApi.uploadImages([file], { preset: 'logo' });
      const url = files?.[0]?.url;
      if (url) {
        setForm((prev) => ({ ...prev, [field]: url }));
        toast.success('Image uploaded — click Save to apply');
      } else {
        toast.error('Upload succeeded without a URL');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to upload image');
    } finally {
      setUploadingField('');
      e.target.value = '';
    }
  };

  const handleClearApiCache = async () => {
    setClearingCache(true);
    try {
      await clearAppCache(queryClient);
      toast.success('API & browser cache cleared');
    } finally {
      setClearingCache(false);
    }
  };

  const handleResetLocalCache = async () => {
    const ok = await confirm({
      title: 'Reset Storefront Customizations?',
      message:
        'Reset saved storefront appearance & checkout customizations in database to default?',
      confirmText: 'Reset to Default',
      tone: 'danger',
    });
    if (!ok) {
      return;
    }
    try {
      await resetStoreConfigOnServer();
      toast.success('Database store settings reset to default');
    } catch {
      toast.error('Unable to reset database store settings');
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    updateGeneralSettings({
      ...form,
      taxRate: Number(form.taxRate || 0),
      lowStockThreshold: Number(form.lowStockThreshold || 8),
    });
    toast.success('Store settings saved');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            Settings &amp; Admin Theme
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Customize Admin Light/Semi-Dark/Dark themes, store identity, checkout fields, and cache.
          </p>
        </div>

        <div className="no-scrollbar -mx-4 flex w-[calc(100%+2rem)] gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:w-auto sm:flex-wrap sm:px-0">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
                style={active ? { backgroundColor: 'var(--adm-primary, #3B5BDB)' } : undefined}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {visibleTabIds.includes('theme') && activeTab === 'theme' && <AdminThemeCustomizer />}

      {visibleTabIds.includes('statuses') && activeTab === 'statuses' && <OrderStatusesManager />}

      {visibleTabIds.includes('general') && activeTab === 'general' && (
      <form onSubmit={handleSave} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-4 text-xs sm:p-8">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">Website Title / Store Name</label>
            <input
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">Subtitle / Tagline</label>
            <input
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>

          {/* Website Logo Upload */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
            <label className="mb-2 block font-semibold text-slate-700">Website Logo</label>
            <div className="flex flex-col items-start gap-3 min-[420px]:flex-row min-[420px]:items-center">
              <div className="flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1">
                {form.logoUrl ? (
                  <img src={form.logoUrl} alt="Logo" className="h-full w-full object-contain" />
                ) : (
                  <ImageIcon className="h-5 w-5 text-slate-300" />
                )}
              </div>
              <div className="w-full min-w-0 flex-1 space-y-2">
                <input
                  value={form.logoUrl || ''}
                  onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                  placeholder="https://... or upload logo"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none focus:border-indigo-500"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-600">
                    <Upload className="h-3 w-3" />
                    {uploadingField === 'logoUrl' ? 'Uploading...' : 'Upload Logo'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload('logoUrl', e)}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setMediaPickerField('logoUrl')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Images className="h-3 w-3" /> Gallery
                  </button>
                  {form.logoUrl && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, logoUrl: '' })}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Favicon Upload */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
            <label className="mb-2 block font-semibold text-slate-700">Browser Favicon (32x32 / SVG / PNG)</label>
            <div className="flex flex-col items-start gap-3 min-[420px]:flex-row min-[420px]:items-center">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-2">
                {form.faviconUrl ? (
                  <img src={form.faviconUrl} alt="Favicon" className="h-8 w-8 object-contain" />
                ) : (
                  <Globe className="h-5 w-5 text-slate-300" />
                )}
              </div>
              <div className="w-full min-w-0 flex-1 space-y-2">
                <input
                  value={form.faviconUrl || ''}
                  onChange={(e) => setForm({ ...form, faviconUrl: e.target.value })}
                  placeholder="/favicon.svg or upload icon"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none focus:border-indigo-500"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-600">
                    <Upload className="h-3 w-3" />
                    {uploadingField === 'faviconUrl' ? 'Uploading...' : 'Upload Favicon'}
                    <input
                      type="file"
                      accept="image/*,.ico,.svg"
                      className="hidden"
                      onChange={(e) => handleImageUpload('faviconUrl', e)}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setMediaPickerField('faviconUrl')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Images className="h-3 w-3" /> Gallery
                  </button>
                  {form.faviconUrl && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, faviconUrl: '' })}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">Support Email</label>
            <input
              type="email"
              value={form.supportEmail}
              onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">Support Phone</label>
            <input
              value={form.supportPhone}
              onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">Default Currency</label>
            <input
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">Order Prefix</label>
            <input
              value={form.orderPrefix}
              onChange={(e) => setForm({ ...form, orderPrefix: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">VAT / Tax Rate (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              value={form.taxRate}
              onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">Low Stock Threshold</label>
            <input
              type="number"
              min="1"
              value={form.lowStockThreshold}
              onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">
              System Date Format
            </label>
            <CustomSelect
              value={form.dateFormat || 'DD/MM/YYYY'}
              onChange={(val) => setForm({ ...form, dateFormat: val })}
              options={DATE_FORMAT_OPTIONS.map((opt) => ({
                value: opt.value,
                label: `${opt.label}  (${opt.example})`,
              }))}
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Preview: <span className="font-mono font-semibold text-slate-800">{formatDate(new Date(), form.dateFormat || 'DD/MM/YYYY')}</span>
            </p>
          </div>

          <div>
            <label className="mb-1.5 block font-semibold text-slate-700">
              System Time Format
            </label>
            <CustomSelect
              value={form.timeFormat || '12h'}
              onChange={(val) => setForm({ ...form, timeFormat: val })}
              options={TIME_FORMAT_OPTIONS.map((opt) => ({
                value: opt.value,
                label: `${opt.label}  (${opt.example})`,
              }))}
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Preview: <span className="font-mono font-semibold text-slate-800">{formatTime(new Date(), form.timeFormat || '12h')}</span>
            </p>
          </div>
        </div>

        <div className="space-y-3 border-t border-slate-100 pt-5">
          <h3 className="font-bold text-slate-900">SEO &amp; Store Status</h3>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Meta Title</label>
            <input
              value={form.seoTitle}
              onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Meta Description</label>
            <textarea
              rows={2}
              value={form.seoDescription}
              onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 pt-1 font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={form.maintenanceMode}
              onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
              className="rounded border-slate-300"
            />
            Enable Storefront Maintenance Mode
          </label>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-semibold text-white transition hover:opacity-90"
          style={{ backgroundColor: 'var(--adm-primary, #3B5BDB)' }}
        >
          <Save className="h-3.5 w-3.5" /> Save Settings
        </button>
      </form>
      )}

      {visibleTabIds.includes('seo') && activeTab === 'seo' && (
      <form onSubmit={handleSave} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-4 text-xs sm:p-8">
        <div>
          <h2 className="text-base font-bold text-slate-900">Main Website SEO &amp; Social Meta</h2>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Controls Google Search appearance, Open Graph social previews, canonical URL, and search console verification.
          </p>
        </div>

        {/* Live Google Search Preview */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Google Search Result Preview
          </p>
          <div className="space-y-1">
            <p className="break-all text-[11px] text-slate-600">
              {form.canonicalUrl || (typeof window !== 'undefined' ? window.location.origin : 'https://yourdomain.com')}
            </p>
            <p className="text-base font-semibold text-indigo-700">
              {form.seoTitle || `${form.storeName || 'Store'} — ${form.tagline || ''}`}
            </p>
            <p className="line-clamp-2 max-w-2xl text-xs text-slate-600">
              {form.seoDescription || form.tagline || 'Add a meta description for search engines.'}
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <div className="mb-1 flex items-center justify-between">
              <label className="font-semibold text-slate-700">SEO Meta Title</label>
              <span className="text-[10px] text-slate-400">{(form.seoTitle || '').length} / 60 chars</span>
            </div>
            <input
              value={form.seoTitle || ''}
              onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
              placeholder="Maison Rose — Everyday Essentials & Modern Living"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="mb-1 flex items-center justify-between">
              <label className="font-semibold text-slate-700">SEO Meta Description</label>
              <span className="text-[10px] text-slate-400">{(form.seoDescription || '').length} / 160 chars</span>
            </div>
            <textarea
              rows={3}
              value={form.seoDescription || ''}
              onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
              placeholder="Describe your store for Google Search and social shares..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block font-semibold text-slate-700">SEO Keywords (Comma-separated)</label>
            <input
              value={form.seoKeywords || ''}
              onChange={(e) => setForm({ ...form, seoKeywords: e.target.value })}
              placeholder="online shopping bangladesh, fashion, electronics, cash on delivery"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Canonical Base URL</label>
            <input
              value={form.canonicalUrl || ''}
              onChange={(e) => setForm({ ...form, canonicalUrl: e.target.value })}
              placeholder="https://new.nakfulhouse.com"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Search Engine Indexing (Robots)</label>
            <CustomSelect
              value={form.robotsMeta || 'index, follow'}
              onChange={(val) => setForm({ ...form, robotsMeta: val })}
              options={[
                { value: 'index, follow', label: 'Index & Follow (Recommended)' },
                { value: 'noindex, follow', label: 'Noindex, Follow' },
                { value: 'noindex, nofollow', label: 'Noindex, Nofollow (Private / Staging)' },
              ]}
            />
          </div>

          <div className="sm:col-span-2 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
            <label className="mb-2 block font-semibold text-slate-700">Open Graph / Social Share Image (1200×630)</label>
            <div className="flex flex-wrap items-center gap-3">
              {form.ogImageUrl && (
                <img
                  src={form.ogImageUrl}
                  alt="OG Preview"
                  className="h-16 w-28 rounded-xl border border-slate-200 object-cover"
                />
              )}
              <input
                value={form.ogImageUrl || ''}
                onChange={(e) => setForm({ ...form, ogImageUrl: e.target.value })}
                placeholder="https://... or upload social share banner"
                className="min-w-0 w-full flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] outline-none sm:w-auto sm:min-w-[200px]"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-[11px] font-semibold text-white hover:bg-indigo-600">
                <Upload className="h-3.5 w-3.5" />
                {uploadingField === 'ogImageUrl' ? 'Uploading...' : 'Upload OG Image'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload('ogImageUrl', e)}
                />
              </label>
              <button
                type="button"
                onClick={() => setMediaPickerField('ogImageUrl')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Images className="h-3.5 w-3.5" /> Gallery
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Google Site Verification Code</label>
            <input
              value={form.googleSiteVerification || ''}
              onChange={(e) => setForm({ ...form, googleSiteVerification: e.target.value })}
              placeholder="Paste Google meta content token"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Facebook Domain Verification</label>
            <input
              value={form.facebookDomainVerification || ''}
              onChange={(e) => setForm({ ...form, facebookDomainVerification: e.target.value })}
              placeholder="Paste Meta domain verification token"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-semibold text-white transition hover:opacity-90"
          style={{ backgroundColor: 'var(--adm-primary, #3B5BDB)' }}
        >
          <Save className="h-3.5 w-3.5" /> Save SEO &amp; Metadata
        </button>
      </form>
      )}

      {/* Checkout & Shipping Details Customization */}
      {visibleTabIds.includes('checkout') && activeTab === 'checkout' && (
      <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-4 text-xs sm:p-6">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <ShieldCheck className="h-5 w-5 text-indigo-600" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Checkout Authentication &amp; Shipping Fields
            </h2>
            <p className="text-xs text-slate-500">
              Control guest checkout login policy and customize Shipping Details fields
            </p>
          </div>
        </div>

        {/* Login Required vs Optional */}
        <div className="space-y-2.5">
          <label className="block font-bold text-slate-800">Checkout Login Requirement</label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                !checkoutConfig.requireLogin
                  ? 'border-indigo-600 bg-indigo-50/50'
                  : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <input
                type="radio"
                name="checkoutLoginMode"
                checked={!checkoutConfig.requireLogin}
                onChange={() => {
                  updateCheckoutConfig({ requireLogin: false });
                  toast.success('Guest checkout enabled (Login Optional)');
                }}
              />
              <div>
                <span className="block font-bold text-slate-900">Optional (Guest Checkout)</span>
                <span className="text-[11px] text-slate-500">
                  Customers can order without logging in, or optionally sign in / sign up.
                </span>
              </div>
            </label>

            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                checkoutConfig.requireLogin
                  ? 'border-indigo-600 bg-indigo-50/50'
                  : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <input
                type="radio"
                name="checkoutLoginMode"
                checked={Boolean(checkoutConfig.requireLogin)}
                onChange={() => {
                  updateCheckoutConfig({ requireLogin: true });
                  toast.success('Login is now required for checkout');
                }}
              />
              <div>
                <span className="block font-bold text-slate-900">Login Required</span>
                <span className="text-[11px] text-slate-500">
                  Customers must sign in or create an account before placing an order.
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Default Delivery Area Selection */}
        <div className="space-y-2.5 border-t border-slate-100 pt-5">
          <label className="block font-bold text-slate-800">Default Delivery Area</label>
          <p className="text-[11px] text-slate-500">
            Choose which delivery zone is selected by default on the checkout page.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { id: 'DHAKA_CITY', label: 'Dhaka City (Inside Dhaka)', desc: 'Pre-select Inside Dhaka shipping rate.' },
              { id: 'OUTSIDE_DHAKA', label: 'Outside Dhaka City', desc: 'Pre-select Outside Dhaka shipping rate.' },
            ].map((opt) => {
              const active = (checkoutConfig.defaultDeliveryArea || 'DHAKA_CITY') === opt.id;
              return (
                <label
                  key={opt.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                    active
                      ? 'border-indigo-600 bg-indigo-50/50'
                      : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <input
                    type="radio"
                    name="defaultDeliveryArea"
                    checked={active}
                    onChange={() => {
                      updateCheckoutConfig({ defaultDeliveryArea: opt.id });
                      toast.success(`Default delivery area set to ${opt.label}`);
                    }}
                  />
                  <div>
                    <span className="block font-bold text-slate-900">{opt.label}</span>
                    <span className="text-[11px] text-slate-500">{opt.desc}</span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Shipping Details Fields */}
        <div className="space-y-4 border-t border-slate-100 pt-5">
          <div>
            <h3 className="font-bold text-slate-900">Shipping Details Fields</h3>
            <p className="text-[11px] text-slate-500">
              Enable, disable, mark required, or rename built-in fields (including Email). Full Name, Phone Number, and Street Address are always required.
            </p>
          </div>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {Object.entries(shippingFields).map(([key, field]) => (
              <div
                key={key}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex min-w-0 w-full flex-1 items-center gap-3 sm:w-auto sm:min-w-[200px]">
                  <input
                    value={field.label}
                    onChange={(e) => updateShippingField(key, { label: e.target.value })}
                    className="h-9 w-full max-w-[220px] rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-900 outline-none focus:border-indigo-500"
                  />
                  {field.locked && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                      <Lock className="h-3 w-3" /> Always Required
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  {!field.locked && (
                    <label className="flex items-center gap-1.5 font-medium text-slate-600">
                      <input
                        type="checkbox"
                        checked={Boolean(field.required)}
                        onChange={() =>
                          updateShippingField(key, { required: !field.required })
                        }
                      />
                      <span>Required</span>
                    </label>
                  )}

                  <label className="flex items-center gap-2 font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      disabled={field.locked}
                      checked={field.locked ? true : field.enabled !== false}
                      onChange={() => {
                        toggleShippingField(key);
                        toast.success(
                          `${field.label} ${field.enabled ? 'disabled' : 'enabled'}`
                        );
                      }}
                    />
                    <span>{field.locked ? 'Locked On' : field.enabled ? 'Enabled' : 'Disabled'}</span>
                  </label>
                </div>
              </div>
            ))}
          </div>

          {/* Custom Shipping Fields Builder */}
          <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
            <div>
              <h4 className="font-bold text-indigo-950">Custom Checkout Fields</h4>
              <p className="text-[11px] text-slate-600">
                Add extra fields to Shipping Details (e.g. Alternative Phone, Preferred Delivery Time, Facebook Profile).
              </p>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-12">
              <input
                type="text"
                value={newField.label}
                onChange={(e) => setNewField({ ...newField, label: e.target.value })}
                placeholder="Field Label (e.g. Alternative Phone)"
                className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-indigo-500 sm:col-span-4"
              />
              <div className="sm:col-span-3">
                <CustomSelect
                  value={newField.type}
                  onChange={(type) => setNewField({ ...newField, type })}
                  options={CUSTOM_FIELD_TYPES}
                />
              </div>
              <input
                type="text"
                value={newField.placeholder}
                onChange={(e) => setNewField({ ...newField, placeholder: e.target.value })}
                placeholder="Placeholder text..."
                className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-indigo-500 sm:col-span-3"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newField.label.trim()) {
                    toast.error('Enter a field label');
                    return;
                  }
                  const slugKey = newField.label
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '_')
                    .replace(/^_|_$/g, '');
                  addCustomShippingField({
                    ...newField,
                    label: newField.label.trim(),
                    key: slugKey || `field_${Date.now()}`,
                  });
                  toast.success(`Added "${newField.label.trim()}" field`);
                  setNewField({ label: '', type: 'text', placeholder: '', required: false });
                }}
                className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-indigo-600 sm:col-span-2"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={newField.required}
                onChange={(e) => setNewField({ ...newField, required: e.target.checked })}
              />
              Make new field mandatory on checkout
            </label>

            {customShippingFields.length > 0 && (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {customShippingFields.map((cf) => (
                  <div
                    key={cf.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5"
                  >
                    <div className="flex min-w-0 w-full flex-1 items-center gap-2 sm:w-auto sm:min-w-[180px]">
                      <input
                        value={cf.label}
                        onChange={(e) =>
                          updateCustomShippingField(cf.id, { label: e.target.value })
                        }
                        className="h-8 w-full max-w-[190px] rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-900"
                      />
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                        {cf.type}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                        <input
                          type="checkbox"
                          checked={Boolean(cf.required)}
                          onChange={() =>
                            updateCustomShippingField(cf.id, { required: !cf.required })
                          }
                        />
                        Required
                      </label>
                      <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={cf.enabled !== false}
                          onChange={() =>
                            updateCustomShippingField(cf.id, {
                              enabled: cf.enabled === false,
                            })
                          }
                        />
                        Enabled
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          deleteCustomShippingField(cf.id);
                          toast.success(`Removed "${cf.label}"`);
                        }}
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        title="Delete custom field"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Sounds & Alerts */}
      {visibleTabIds.includes('sounds') && activeTab === 'sounds' && (
      <div className="min-w-0 space-y-4 text-xs sm:space-y-5">
        {/* Browser & Mobile Push Notifications Card */}
        <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <BellRing className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <h2 className="text-sm font-bold text-slate-900">Push Notifications (PC &amp; Mobile)</h2>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      !pushSupported
                        ? 'bg-slate-100 text-slate-500'
                        : !pushServerEnabled
                          ? 'bg-amber-50 text-amber-700'
                          : pushPerm === 'denied'
                            ? 'bg-rose-50 text-rose-700'
                            : pushSubscribed
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {!pushSupported
                      ? 'Not Supported'
                      : !pushServerEnabled
                        ? 'Server Keys Missing'
                        : pushPerm === 'denied'
                          ? 'Blocked in Browser'
                          : pushSubscribed
                            ? 'Active on this device'
                            : 'Not enabled'}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                  Receive instant OS notifications for new orders &amp; incoming calls even when the browser tab is closed.
                </p>
              </div>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
              {pushSubscribed && (
                <button
                  type="button"
                  disabled={pushTesting}
                  onClick={handleTestPush}
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:h-9 sm:w-auto"
                >
                  {pushTesting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  Send Test Push
                </button>
              )}
              <button
                type="button"
                disabled={pushBusy || !pushSupported || !pushServerEnabled || pushPerm === 'denied'}
                onClick={handleTogglePush}
                className={`inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white transition disabled:opacity-50 sm:h-9 sm:w-auto ${
                  pushSubscribed
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-slate-900 hover:bg-indigo-600'
                }`}
              >
                {pushBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {pushSubscribed ? 'Disable on This Device' : 'Enable Push Notifications'}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 font-semibold text-slate-700 sm:min-h-0">
                <input
                  type="checkbox"
                  checked={pushOrders}
                  onChange={(e) => handleUpdatePushPrefs(e.target.checked, pushCalls)}
                  className="h-4 w-4 accent-indigo-600"
                />
                New Order Alerts
              </label>
              <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 font-semibold text-slate-700 sm:min-h-0">
                <input
                  type="checkbox"
                  checked={pushCalls}
                  onChange={(e) => handleUpdatePushPrefs(pushOrders, e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
                Incoming Call Alerts
              </label>
            </div>

            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-500 sm:bg-transparent sm:px-0 sm:py-0">
              <Smartphone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              {pushDeviceCount} active device{pushDeviceCount === 1 ? '' : 's'} linked to your account
            </span>
          </div>

          {pushDevices.length > 0 && (
            <div className="space-y-2">
              {pushDevices.map((d) => {
                const isMine = d.endpoint === pushCurrentEndpoint;
                const ago = (v) => {
                  if (!v) return '—';
                  const mins = Math.max(0, Math.round((Date.now() - new Date(v).getTime()) / 60000));
                  if (mins < 1) return 'just now';
                  if (mins < 60) return `${mins}m ago`;
                  if (mins < 1440) return `${Math.round(mins / 60)}h ago`;
                  return `${Math.round(mins / 1440)}d ago`;
                };
                return (
                  <div
                    key={d._id}
                    className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2.5 text-[11px] text-slate-600 sm:bg-white sm:py-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex min-w-0 flex-wrap items-center gap-1.5 font-semibold text-slate-800">
                        <span className="truncate">{d.deviceLabel || 'Device'}</span>
                        {isMine && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            This device
                          </span>
                        )}
                      </span>
                      {d.lastError ? (
                        <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                          Last error: {d.lastStatusCode || 'network'}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1.5 grid grid-cols-1 gap-0.5 text-slate-500 sm:mt-1 sm:flex sm:flex-wrap sm:gap-x-4">
                      <span>Sent to push service: <strong className="font-semibold text-slate-700">{ago(d.lastSuccessAt)}</strong></span>
                      <span>Received by device: <strong className="font-semibold text-slate-700">{ago(d.lastReceivedAt)}</strong></span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-[11px] leading-relaxed text-slate-500">
            <strong>Tip:</strong> On Android/PC Chrome or Edge, push works even when the browser is closed. On iPhone (iOS 16.4+), add the site to your Home Screen first, then open it and enable push here. Logging out or revoking access automatically removes the device subscription.
          </p>
        </div>

      <div className="grid min-w-0 gap-4 sm:gap-5 lg:grid-cols-2">
        {/* New Order Alert Tunes */}
        <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex min-w-0 items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Bell className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900">New Order Alert Tune</h2>
                <p className="text-[11px] leading-snug text-slate-500">
                  Choose the sound played when a new order arrives.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={orderSoundOn}
              aria-label="Toggle new order sound"
              onClick={handleToggleOrderSound}
              className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                orderSoundOn ? 'justify-end bg-emerald-600' : 'justify-start bg-slate-300'
              }`}
            >
              <span className="h-5 w-5 rounded-full bg-white shadow-xs" />
            </button>
          </div>

          <div className="space-y-2.5">
            {ORDER_TUNES.map((tune) => {
              const selected = orderTune === tune.id;
              return (
                <div
                  key={tune.id}
                  onClick={() => handleSelectOrderTune(tune.id)}
                  role="radio"
                  aria-checked={selected}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectOrderTune(tune.id);
                    }
                  }}
                  className={`flex min-w-0 cursor-pointer items-center justify-between gap-2.5 rounded-xl border p-3 transition sm:gap-3 ${
                    selected
                      ? 'border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                        selected
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3" strokeWidth={2.8} />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 sm:truncate">{tune.name}</p>
                      <p className="text-[11px] leading-snug text-slate-500 sm:truncate">{tune.desc}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playNewOrderSound(tune.id);
                    }}
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 transition hover:border-indigo-400 hover:text-indigo-700 sm:h-8"
                  >
                    <Play className="h-3 w-3" /> Preview
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Incoming Call Ringtones */}
        <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
          <div className="flex items-start gap-2.5 border-b border-slate-100 pb-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <PhoneIncoming className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900">Incoming Call Ringtone</h2>
              <p className="text-[11px] leading-snug text-slate-500">
                Choose the ringtone played for incoming softphone calls.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {CALL_TUNES.map((tune) => {
              const selected = callTune === tune.id;
              return (
                <div
                  key={tune.id}
                  onClick={() => handleSelectCallTune(tune.id)}
                  role="radio"
                  aria-checked={selected}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectCallTune(tune.id);
                    }
                  }}
                  className={`flex min-w-0 cursor-pointer items-center justify-between gap-2.5 rounded-xl border p-3 transition sm:gap-3 ${
                    selected
                      ? 'border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                        selected
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3" strokeWidth={2.8} />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 sm:truncate">{tune.name}</p>
                      <p className="text-[11px] leading-snug text-slate-500 sm:truncate">{tune.desc}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playIncomingCallSound(tune.id);
                    }}
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 transition hover:border-indigo-400 hover:text-indigo-700 sm:h-8"
                  >
                    <Play className="h-3 w-3" /> Preview
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      </div>
      )}

      {/* Cache & Storage Management */}
      {visibleTabIds.includes('cache') && activeTab === 'cache' && (
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 text-xs sm:p-6">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <RefreshCw className="h-5 w-5 text-indigo-600" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Cache &amp; Storage Management</h2>
            <p className="text-xs text-slate-500">
              Clear cached API responses, browser cache storage, or reset local storefront customization cache
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canClearCache && (
            <button
              type="button"
              disabled={clearingCache}
              onClick={handleClearApiCache}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${clearingCache ? 'animate-spin' : ''}`} />
              {clearingCache ? 'Clearing...' : 'Clear API & Browser Cache'}
            </button>
          )}

          {canResetStoreDb && (
            <button
              type="button"
              onClick={handleResetLocalCache}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Reset DB Store Settings
            </button>
          )}
        </div>
      </div>
      )}

      <MediaPickerModal
        open={Boolean(mediaPickerField)}
        onClose={() => setMediaPickerField('')}
        title="Select Image from Gallery"
        onSelect={(url) => {
          if (mediaPickerField) {
            setForm((prev) => ({ ...prev, [mediaPickerField]: url }));
            toast.success('Image selected — click Save to apply');
          }
          setMediaPickerField('');
        }}
      />
    </div>
  );
}
