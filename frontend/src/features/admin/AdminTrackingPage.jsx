import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Link2,
  Play,
  Radio,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { trackingApi } from '../../api/tracking.api';
import { campaignApi } from '../../api/campaign.api';
import { CustomSelect } from '../../components/common/FormControls';
import { applyTrackingConfig } from '../../utils/tracker';
import { formatPrice } from '../../utils/formatPrice';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';
import { MetaCatalogFeedCard } from './components/MetaCatalogFeedCard';

const EMPTY_CONFIG = {
  currency: 'BDT',
  purchaseTriggerMode: 'SMART',
  facebook: {
    enabled: false,
    pixelId: '',
    capiEnabled: false,
    accessToken: '',
    testEventCode: '',
    advancedMatching: true,
  },
  google: {
    ga4Enabled: false,
    measurementId: '',
    mpEnabled: false,
    apiSecret: '',
    googleAdsEnabled: false,
    googleAdsId: '',
    googleAdsPurchaseLabel: '',
    gtmEnabled: false,
    gtmContainerId: '',
  },
  tiktok: {
    enabled: false,
    pixelId: '',
    eventsApiEnabled: false,
    accessToken: '',
    testEventCode: '',
  },
  events: {
    pageView: true,
    viewContent: true,
    search: true,
    addToCart: true,
    addToWishlist: true,
    initiateCheckout: true,
    addPaymentInfo: true,
    purchase: true,
    viewCampaign: true,
  },
};

const EVENT_LABELS = [
  { key: 'pageView', title: 'PageView', desc: 'Every storefront route visit (SPA-aware)' },
  { key: 'viewContent', title: 'ViewContent / view_item', desc: 'Product details page view with SKU & price' },
  { key: 'viewCampaign', title: 'ViewCampaign / select_promotion', desc: 'Campaign landing page visits (/campaign/:slug)' },
  { key: 'search', title: 'Search', desc: 'Catalog keyword search queries' },
  { key: 'addToCart', title: 'AddToCart / add_to_cart', desc: 'Product or order bump added to shopping bag' },
  { key: 'addToWishlist', title: 'AddToWishlist / add_to_wishlist', desc: 'Product saved to customer wishlist' },
  { key: 'initiateCheckout', title: 'InitiateCheckout / begin_checkout', desc: 'Customer enters checkout with items' },
  { key: 'addPaymentInfo', title: 'AddPaymentInfo / add_payment_info', desc: 'Checkout submission with payment method & customer hints' },
  { key: 'purchase', title: 'Purchase / CompletePayment', desc: 'Deduplicated browser + server CAPI purchase conversion' },
];

const UTM_PRESETS = [
  {
    id: 'facebook',
    label: 'Facebook Ads',
    source: 'facebook',
    medium: 'paid_social',
    content: '{{ad.name}}',
    term: '{{adset.name}}',
  },
  {
    id: 'instagram',
    label: 'Instagram Ads',
    source: 'instagram',
    medium: 'paid_social',
    content: '{{ad.name}}',
    term: '{{adset.name}}',
  },
  {
    id: 'google',
    label: 'Google Ads',
    source: 'google',
    medium: 'cpc',
    content: '{creative}',
    term: '{keyword}',
  },
  {
    id: 'tiktok',
    label: 'TikTok Ads',
    source: 'tiktok',
    medium: 'paid_social',
    content: '__CID_NAME__',
    term: '__AID_NAME__',
  },
];

export function AdminTrackingPage() {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const canManageTracking = hasPermission(currentUser, 'tracking.manage');

  const [selectedTab, setActiveTab] = useState(canManageTracking ? 'facebook' : 'logs');
  const activeTab =
    !canManageTracking && ['facebook', 'google', 'tiktok'].includes(selectedTab)
      ? 'logs'
      : selectedTab;
  const [form, setForm] = useState(EMPTY_CONFIG);
  const [saving, setSaving] = useState(false);
  const [testingPlatform, setTestingPlatform] = useState('');
  const [showSecrets, setShowSecrets] = useState({
    fbToken: false,
    gaSecret: false,
    ttToken: false,
  });
  const [analyticsDays, setAnalyticsDays] = useState(30);

  // UTM Builder state
  const [utmTarget, setUtmTarget] = useState('/shop');
  const [utmSource, setUtmSource] = useState('facebook');
  const [utmMedium, setUtmMedium] = useState('paid_social');
  const [utmCampaign, setUtmCampaign] = useState('eid_collection');
  const [utmContent, setUtmContent] = useState('');
  const [utmTerm, setUtmTerm] = useState('');

  const { data: remoteConfig, isLoading } = useQuery({
    queryKey: ['admin', 'tracking', 'config'],
    queryFn: () => trackingApi.getAdminConfig(),
    enabled: canManageTracking,
  });

  const { data: analytics, refetch: refetchAnalytics, isFetching: fetchingLogs } = useQuery({
    queryKey: ['admin', 'tracking', 'analytics', analyticsDays],
    queryFn: () => trackingApi.getAdminAnalytics(analyticsDays),
  });

  const { data: campaignsData } = useQuery({
    queryKey: ['admin', 'campaigns', 'for-utm'],
    queryFn: () => campaignApi.getAdminCampaigns(),
  });
  const adminCampaigns = campaignsData?.campaigns || [];

  const [syncedRemoteConfig, setSyncedRemoteConfig] = useState(null);
  if (remoteConfig && remoteConfig !== syncedRemoteConfig) {
    setSyncedRemoteConfig(remoteConfig);
    setForm({
      ...EMPTY_CONFIG,
      ...remoteConfig,
      facebook: { ...EMPTY_CONFIG.facebook, ...(remoteConfig.facebook || {}) },
      google: { ...EMPTY_CONFIG.google, ...(remoteConfig.google || {}) },
      tiktok: { ...EMPTY_CONFIG.tiktok, ...(remoteConfig.tiktok || {}) },
      events: { ...EMPTY_CONFIG.events, ...(remoteConfig.events || {}) },
    });
  }

  const updateSection = (section, patch) => {
    setForm((prev) => ({
      ...prev,
      [section]: { ...prev[section], ...patch },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await trackingApi.updateAdminConfig(form);
      queryClient.setQueryData(['admin', 'tracking', 'config'], saved);
      const pub = await trackingApi.getPublicConfig();
      applyTrackingConfig(pub);
      toast.success('Tracking & Conversion API settings saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save tracking configuration');
    } finally {
      setSaving(false);
    }
  };

  const handleTestEvent = async (platform) => {
    setTestingPlatform(platform);
    try {
      await trackingApi.updateAdminConfig(form);
      const res = await trackingApi.sendTestEvent({ platform, eventName: 'ViewContent' });
      const ok = res?.data?.result?.status === 'SUCCESS';
      if (ok) {
        toast.success(res.message || 'Test event accepted!');
      } else {
        toast.error(res.message || 'Platform rejected test event');
      }
      refetchAnalytics();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Test event dispatch failed');
    } finally {
      setTestingPlatform('');
    }
  };

  const handleClearLogs = async () => {
    try {
      await trackingApi.clearAdminLogs();
      toast.success('Event delivery logs cleared');
      refetchAnalytics();
    } catch {
      toast.error('Failed to clear logs');
    }
  };

  const builtTrackingUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://new.nakfulhouse.com';
    const cleanPath = utmTarget.startsWith('/') ? utmTarget : `/${utmTarget}`;
    const params = new URLSearchParams();
    if (utmSource.trim()) params.set('utm_source', utmSource.trim());
    if (utmMedium.trim()) params.set('utm_medium', utmMedium.trim());
    if (utmCampaign.trim()) params.set('utm_campaign', utmCampaign.trim());
    if (utmContent.trim()) params.set('utm_content', utmContent.trim());
    if (utmTerm.trim()) params.set('utm_term', utmTerm.trim());
    const qs = params.toString();
    // Preserve readable ad macros like {{ad.name}} or {keyword}
    const decodedQs = qs.replace(/%7B/gi, '{').replace(/%7D/gi, '}');
    return `${origin}${cleanPath}${decodedQs ? `?${decodedQs}` : ''}`;
  }, [utmTarget, utmSource, utmMedium, utmCampaign, utmContent, utmTerm]);

  const applyPreset = (preset) => {
    setUtmSource(preset.source);
    setUtmMedium(preset.medium);
    setUtmContent(preset.content);
    setUtmTerm(preset.term);
  };

  if (isLoading) {
    return <div className="h-80 animate-pulse rounded-2xl bg-slate-200/70" />;
  }

  const fbActive = form.facebook.enabled && Boolean(form.facebook.pixelId);
  const googleActive =
    (form.google.ga4Enabled && Boolean(form.google.measurementId)) ||
    (form.google.googleAdsEnabled && Boolean(form.google.googleAdsId)) ||
    (form.google.gtmEnabled && Boolean(form.google.gtmContainerId));
  const ttActive = form.tiktok.enabled && Boolean(form.tiktok.pixelId);

  return (
    <div className="min-w-0 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="h-5 w-5 text-rose-600" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Pixels, Conversion API &amp; Attribution
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Browser Pixel + Server-Side CAPI deduplicated tracking for Meta (Facebook), Google (GA4 / Ads / GTM), and TikTok
          </p>
        </div>

        {canManageTracking && (
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-rose-600 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        )}
      </div>

      {/* Live Status Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex min-w-0 items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Meta (Facebook)</p>
            <p className="mt-0.5 break-all text-xs font-semibold text-slate-800">
              {fbActive
                ? `Pixel ${form.facebook.pixelId}${form.facebook.capiEnabled ? ' + Server CAPI' : ' (Browser only)'}`
                : 'Not enabled'}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
              fbActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
            }`}
          >
            {fbActive ? 'ACTIVE' : 'OFF'}
          </span>
        </div>

        <div className="flex min-w-0 items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Google Tracking</p>
            <p className="mt-0.5 break-words text-xs font-semibold text-slate-800">
              {googleActive
                ? [
                    form.google.ga4Enabled && form.google.measurementId ? `GA4${form.google.mpEnabled ? '+MP' : ''}` : null,
                    form.google.googleAdsEnabled && form.google.googleAdsId ? 'Google Ads' : null,
                    form.google.gtmEnabled && form.google.gtmContainerId ? 'GTM' : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : 'Not enabled'}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
              googleActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
            }`}
          >
            {googleActive ? 'ACTIVE' : 'OFF'}
          </span>
        </div>

        <div className="flex min-w-0 items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">TikTok Tracking</p>
            <p className="mt-0.5 break-all text-xs font-semibold text-slate-800">
              {ttActive
                ? `Pixel ${form.tiktok.pixelId}${form.tiktok.eventsApiEnabled ? ' + Events API' : ' (Browser only)'}`
                : 'Not enabled'}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
              ttActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
            }`}
          >
            {ttActive ? 'ACTIVE' : 'OFF'}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto border-b border-slate-200 pb-3 sm:flex-wrap">
        {[
          ...(canManageTracking
            ? [
                { id: 'facebook', label: 'Meta (Facebook) CAPI' },
                { id: 'google', label: 'Google (GA4 / Ads / GTM)' },
                { id: 'tiktok', label: 'TikTok Pixel & API' },
              ]
            : []),
          { id: 'utm', label: canManageTracking ? 'Event Rules & UTM Builder' : 'UTM Builder' },
          { id: 'logs', label: 'Attribution & Live Logs' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === tab.id
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: META / FACEBOOK */}
      {canManageTracking && activeTab === 'facebook' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Meta Pixel &amp; Conversion API (CAPI)</h2>
                <p className="text-[11px] text-slate-500">
                  Sends deduplicated Browser + Server events via Graph API v21.0 using identical event_id
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.facebook.enabled}
                  onChange={(e) => updateSection('facebook', { enabled: e.target.checked })}
                  className="h-4 w-4 accent-slate-900"
                />
                Enable Meta Tracking
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Dataset / Pixel ID
                </label>
                <input
                  type="text"
                  value={form.facebook.pixelId}
                  onChange={(e) => updateSection('facebook', { pixelId: e.target.value.trim() })}
                  placeholder="e.g. 123456789012345"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Test Event Code (Optional)
                </label>
                <input
                  type="text"
                  value={form.facebook.testEventCode}
                  onChange={(e) => updateSection('facebook', { testEventCode: e.target.value.trim() })}
                  placeholder="e.g. TEST48291 (leave blank in live prod)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <label className="flex cursor-pointer items-center justify-between text-xs font-semibold text-slate-800">
                <span>Enable Server-Side Conversion API (Bypasses iOS 14+ &amp; Ad-Blockers)</span>
                <input
                  type="checkbox"
                  checked={form.facebook.capiEnabled}
                  onChange={(e) => updateSection('facebook', { capiEnabled: e.target.checked })}
                  className="h-4 w-4 accent-slate-900"
                />
              </label>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  CAPI System User Access Token (Server-Only Secret)
                </label>
                <div className="relative">
                  <input
                    type={showSecrets.fbToken ? 'text' : 'password'}
                    value={form.facebook.accessToken}
                    onChange={(e) => updateSection('facebook', { accessToken: e.target.value.trim() })}
                    placeholder="EAA..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-3.5 pr-10 text-xs outline-none focus:border-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecrets((s) => ({ ...s, fbToken: !s.fbToken }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showSecrets.fbToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={form.facebook.advancedMatching}
                  onChange={(e) => updateSection('facebook', { advancedMatching: e.target.checked })}
                  className="h-4 w-4 accent-slate-900"
                />
                <span>
                  Enable SHA-256 Advanced Customer Matching (BD Phone <code>8801...</code>, Email, Name, City, <code>_fbc</code>, <code>_fbp</code>, Client IP)
                </span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleTestEvent('FACEBOOK_CAPI')}
                disabled={testingPlatform === 'FACEBOOK_CAPI'}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5 text-rose-600" />
                {testingPlatform === 'FACEBOOK_CAPI' ? 'Sending...' : 'Send Test Event to Meta CAPI'}
              </button>
              <span className="text-[11px] text-slate-400">
                Tokens are stored encrypted/server-only and never exposed to browsers.
              </span>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <div className="flex items-center gap-2 text-slate-900">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <h3 className="text-sm font-bold">How Meta Deduplication Works</h3>
            </div>
            <ul className="space-y-2.5 text-xs leading-relaxed text-slate-600">
              <li>
                <strong>1. Identical Event ID:</strong> Every checkout order generates a deterministic ID (<code>purchase_ORD-...</code>) sent by both Browser <code>fbq</code> and Server Graph API so Meta merges them with 0 duplicate counting.
              </li>
              <li>
                <strong>2. High Event Match Quality (EMQ):</strong> Automatically hashes Bangladesh mobile numbers (<code>8801XXXXXXXXX</code>), customer email, city, IP, User-Agent, <code>_fbp</code>, and <code>fbclid → _fbc</code>.
              </li>
              <li>
                <strong>3. Testing Tip:</strong> Paste your Events Manager <em>Test Events</em> code above, click <strong>Send Test Event</strong>, then remove the test code once verified for live ads.
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* TAB 2: GOOGLE */}
      {canManageTracking && activeTab === 'google' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
            {/* GA4 */}
            <div className="space-y-3 border-b border-slate-100 pb-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Google Analytics 4 (GA4 + Measurement Protocol)</h2>
                  <p className="text-[11px] text-slate-500">Full eCommerce funnel events (view_item, add_to_cart, begin_checkout, purchase)</p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.google.ga4Enabled}
                    onChange={(e) => updateSection('google', { ga4Enabled: e.target.checked })}
                    className="h-4 w-4 accent-slate-900"
                  />
                  Enable GA4
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">GA4 Measurement ID</label>
                  <input
                    type="text"
                    value={form.google.measurementId}
                    onChange={(e) => updateSection('google', { measurementId: e.target.value.trim() })}
                    placeholder="G-XXXXXXXXXX"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-slate-900"
                  />
                </div>

                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>MP API Secret (Server-Side)</span>
                    <label className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                      <input
                        type="checkbox"
                        checked={form.google.mpEnabled}
                        onChange={(e) => updateSection('google', { mpEnabled: e.target.checked })}
                      />
                      Enable MP
                    </label>
                  </label>
                  <div className="relative">
                    <input
                      type={showSecrets.gaSecret ? 'text' : 'password'}
                      value={form.google.apiSecret}
                      onChange={(e) => updateSection('google', { apiSecret: e.target.value.trim() })}
                      placeholder="GA4 Measurement Protocol Secret"
                      className="w-full rounded-xl border border-slate-200 py-2 pl-3.5 pr-10 text-xs outline-none focus:border-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSecrets((s) => ({ ...s, gaSecret: !s.gaSecret }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showSecrets.gaSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleTestEvent('GOOGLE_MP')}
                disabled={testingPlatform === 'GOOGLE_MP'}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5 text-rose-600" />
                {testingPlatform === 'GOOGLE_MP' ? 'Validating...' : 'Validate with GA4 Debug Endpoint'}
              </button>
            </div>

            {/* Google Ads */}
            <div className="space-y-3 border-b border-slate-100 pb-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Google Ads Purchase Conversion</h2>
                  <p className="text-[11px] text-slate-500">Fires gtag conversion with order value, currency &amp; transaction_id</p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.google.googleAdsEnabled}
                    onChange={(e) => updateSection('google', { googleAdsEnabled: e.target.checked })}
                    className="h-4 w-4 accent-slate-900"
                  />
                  Enable Google Ads
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Conversion ID</label>
                  <input
                    type="text"
                    value={form.google.googleAdsId}
                    onChange={(e) => updateSection('google', { googleAdsId: e.target.value.trim() })}
                    placeholder="AW-123456789"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Purchase Conversion Label</label>
                  <input
                    type="text"
                    value={form.google.googleAdsPurchaseLabel}
                    onChange={(e) => updateSection('google', { googleAdsPurchaseLabel: e.target.value.trim() })}
                    placeholder="AbCdEfGhIjKlMnOpQr"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* Google Tag Manager */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Google Tag Manager (GTM DataLayer)</h2>
                  <p className="text-[11px] text-slate-500">Pushes standardized GA4 ecommerce dataLayer objects for custom workspace tags</p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.google.gtmEnabled}
                    onChange={(e) => updateSection('google', { gtmEnabled: e.target.checked })}
                    className="h-4 w-4 accent-slate-900"
                  />
                  Enable GTM
                </label>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">GTM Container ID</label>
                <input
                  type="text"
                  value={form.google.gtmContainerId}
                  onChange={(e) => updateSection('google', { gtmContainerId: e.target.value.trim() })}
                  placeholder="GTM-XXXXXXX"
                  className="w-full max-w-xs rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <h3 className="text-sm font-bold text-slate-900">Google Setup Guide</h3>
            <ul className="space-y-2.5 text-xs leading-relaxed text-slate-600">
              <li>
                <strong>GA4 API Secret:</strong> In Google Analytics → <em>Admin → Data Streams → Your Web Stream → Measurement Protocol API secrets</em> → Create secret.
              </li>
              <li>
                <strong>Google Ads Label:</strong> In Google Ads → <em>Goals → Conversions → Purchase action → Tag setup → Use Google Tag</em> to copy <code>AW-XXXX</code> and the Purchase label.
              </li>
              <li>
                <strong>GCLID Auto-Capture:</strong> Landing URLs containing <code>?gclid=...</code> are automatically persisted through checkout and attributed on orders.
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* TAB 3: TIKTOK */}
      {canManageTracking && activeTab === 'tiktok' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">TikTok Pixel &amp; Events API (v1.3)</h2>
                <p className="text-[11px] text-slate-500">
                  Tracks ViewContent, AddToCart, InitiateCheckout, and CompletePayment with event_id deduplication
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.tiktok.enabled}
                  onChange={(e) => updateSection('tiktok', { enabled: e.target.checked })}
                  className="h-4 w-4 accent-slate-900"
                />
                Enable TikTok Tracking
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">TikTok Pixel ID</label>
                <input
                  type="text"
                  value={form.tiktok.pixelId}
                  onChange={(e) => updateSection('tiktok', { pixelId: e.target.value.trim() })}
                  placeholder="e.g. C8ABCDEF1234567890"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Test Event Code (Optional)</label>
                <input
                  type="text"
                  value={form.tiktok.testEventCode}
                  onChange={(e) => updateSection('tiktok', { testEventCode: e.target.value.trim() })}
                  placeholder="e.g. TEST19283"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <label className="flex cursor-pointer items-center justify-between text-xs font-semibold text-slate-800">
                <span>Enable TikTok Server-Side Events API</span>
                <input
                  type="checkbox"
                  checked={form.tiktok.eventsApiEnabled}
                  onChange={(e) => updateSection('tiktok', { eventsApiEnabled: e.target.checked })}
                  className="h-4 w-4 accent-slate-900"
                />
              </label>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Events API Access Token (Server-Only Secret)
                </label>
                <div className="relative">
                  <input
                    type={showSecrets.ttToken ? 'text' : 'password'}
                    value={form.tiktok.accessToken}
                    onChange={(e) => updateSection('tiktok', { accessToken: e.target.value.trim() })}
                    placeholder="TikTok Events API Access Token"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-3.5 pr-10 text-xs outline-none focus:border-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecrets((s) => ({ ...s, ttToken: !s.ttToken }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showSecrets.ttToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleTestEvent('TIKTOK_EVENTS_API')}
              disabled={testingPlatform === 'TIKTOK_EVENTS_API'}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 text-rose-600" />
              {testingPlatform === 'TIKTOK_EVENTS_API' ? 'Sending...' : 'Send Test Event to TikTok Events API'}
            </button>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <h3 className="text-sm font-bold text-slate-900">TikTok Attribution &amp; Matching</h3>
            <ul className="space-y-2.5 text-xs leading-relaxed text-slate-600">
              <li>
                <strong>Click ID &amp; Cookie:</strong> Captures <code>?ttclid=...</code> from ad clicks along with the <code>_ttp</code> browser cookie and forwards both to TikTok Events API.
              </li>
              <li>
                <strong>E.164 Hashed PII:</strong> Hashes customer phones in E.164 format (<code>+8801...</code>) and emails using SHA-256 per TikTok Business API v1.3 spec.
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* TAB 4: EVENT RULES & CAMPAIGN UTM LINK BUILDER */}
      {activeTab === 'utm' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Event Rules */}
          {canManageTracking && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6">
            <h2 className="text-sm font-bold text-slate-900">Conversion Rules &amp; Funnel Events</h2>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Purchase Conversion Trigger</label>
                <CustomSelect
                  value={form.purchaseTriggerMode}
                  onChange={(val) => setForm((p) => ({ ...p, purchaseTriggerMode: val }))}
                  options={[
                    { value: 'SMART', label: 'Smart ROAS Guard (COD on Order, Online on Paid)' },
                    { value: 'ON_ORDER_CREATE', label: 'Fire immediately on all order creations' },
                  ]}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Currency</label>
                <input
                  type="text"
                  value={form.currency}
                  onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value.toUpperCase() }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {EVENT_LABELS.map((ev) => (
                <label
                  key={ev.key}
                  className="flex cursor-pointer items-center justify-between px-3.5 py-2.5 hover:bg-slate-50"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-800">{ev.title}</p>
                    <p className="text-[11px] text-slate-500">{ev.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(form.events[ev.key])}
                    onChange={(e) => updateSection('events', { [ev.key]: e.target.checked })}
                    className="h-4 w-4 accent-slate-900"
                  />
                </label>
              ))}
            </div>
          </div>
          )}

          {/* Campaign UTM Link Builder */}
          <div className={`space-y-4 rounded-2xl border border-slate-200 bg-white p-6 ${canManageTracking ? 'lg:col-span-6' : 'lg:col-span-12'}`}>
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-rose-600" />
              <h2 className="text-sm font-bold text-slate-900">Campaign Ad Tracking URL Builder</h2>
            </div>
            <p className="text-xs text-slate-500">
              Generate ready-to-paste destination URLs for Facebook Ads Manager, Google Ads, and TikTok Ads Manager with automatic campaign attribution.
            </p>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">1. Choose Ad Platform Preset</label>
              <div className="flex flex-wrap gap-2">
                {UTM_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      utmSource === p.source
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  2. Landing Destination (Campaign or Storefront Path)
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <CustomSelect
                    value={utmTarget}
                    onChange={(val) => {
                      setUtmTarget(val);
                      if (val.startsWith('/campaign/')) {
                        setUtmCampaign(val.replace('/campaign/', ''));
                      }
                    }}
                    className="w-full sm:w-1/2"
                    options={[
                      { value: '/', label: 'Home Page (/)' },
                      { value: '/shop', label: 'All Products (/shop)' },
                      { value: '/campaigns', label: 'All Campaigns (/campaigns)' },
                      ...adminCampaigns.map((c) => ({
                        value: `/campaign/${c.slug}`,
                        label: `Campaign: ${c.title} (/campaign/${c.slug})`,
                      })),
                    ]}
                  />
                  <input
                    type="text"
                    value={utmTarget}
                    onChange={(e) => setUtmTarget(e.target.value)}
                    placeholder="/campaign/eid-sale or /product/..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none sm:w-1/2"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">utm_source</label>
                <input
                  type="text"
                  value={utmSource}
                  onChange={(e) => setUtmSource(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">utm_medium</label>
                <input
                  type="text"
                  value={utmMedium}
                  onChange={(e) => setUtmMedium(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">utm_campaign</label>
                <input
                  type="text"
                  value={utmCampaign}
                  onChange={(e) => setUtmCampaign(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">utm_content (Ad Creative)</label>
                <input
                  type="text"
                  value={utmContent}
                  onChange={(e) => setUtmContent(e.target.value)}
                  placeholder="video_ad_1 or {{ad.name}}"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Generated Tracking URL
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(builtTrackingUrl);
                    toast.success('Tracking URL copied to clipboard');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1 text-[11px] font-semibold text-white hover:bg-rose-600"
                >
                  <Copy className="h-3 w-3" /> Copy URL
                </button>
              </div>
              <p className="mt-2 break-all font-mono text-xs text-slate-800">{builtTrackingUrl}</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ATTRIBUTION ANALYTICS & SERVER CAPI DELIVERY LOGS */}
      {activeTab === 'logs' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {[7, 30, 90].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setAnalyticsDays(d)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    analyticsDays === d
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  Last {d} Days
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => refetchAnalytics()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${fetchingLogs ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              {canManageTracking && (
                <button
                  type="button"
                  onClick={handleClearLogs}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear Logs
                </button>
              )}
            </div>
          </div>

          {/* Server CAPI Delivery Health */}
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { key: 'FACEBOOK_CAPI', label: 'Meta CAPI Delivery' },
              { key: 'GOOGLE_MP', label: 'Google GA4 MP Delivery' },
              { key: 'TIKTOK_EVENTS_API', label: 'TikTok Events API Delivery' },
            ].map((p) => {
              const stat = analytics?.platformSummary?.[p.key] || { success: 0, failed: 0 };
              return (
                <div key={p.key} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-bold text-slate-500">{p.label}</p>
                  <div className="mt-2 flex items-baseline gap-4">
                    <span className="inline-flex items-center gap-1 text-lg font-bold text-emerald-600">
                      <CheckCircle2 className="h-4 w-4" /> {stat.success} sent
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600">
                      <XCircle className="h-3.5 w-3.5" /> {stat.failed} failed
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Source & Campaign Attribution Tables */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <TrendingUp className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Revenue by Traffic Platform / Source</h3>
              </div>
              <div className="mt-3 divide-y divide-slate-100 text-xs">
                {(analytics?.sourceAttribution || []).length === 0 ? (
                  <p className="py-6 text-center text-slate-400">No attributed orders in this period yet.</p>
                ) : (
                  analytics.sourceAttribution.map((row) => (
                    <div key={row.source} className="flex items-center justify-between py-2.5">
                      <span className="font-semibold capitalize text-slate-800">{row.source}</span>
                      <div className="flex items-center gap-4">
                        <span className="text-slate-500">{row.orders} orders</span>
                        <span className="font-bold text-slate-900">{formatPrice(row.revenue)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <TrendingUp className="h-4 w-4 text-rose-600" />
                <h3 className="text-sm font-bold text-slate-900">Top Converting Ad Campaigns (utm_campaign)</h3>
              </div>
              <div className="mt-3 divide-y divide-slate-100 text-xs">
                {(analytics?.campaignAttribution || []).length === 0 ? (
                  <p className="py-6 text-center text-slate-400">
                    Orders placed via UTM or Campaign links will appear here automatically.
                  </p>
                ) : (
                  analytics.campaignAttribution.map((row, idx) => (
                    <div key={`${row.campaign}-${idx}`} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="font-semibold text-slate-800">{row.campaign}</p>
                        <p className="text-[11px] text-slate-400">
                          {row.source} / {row.medium}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-slate-500">{row.orders} orders</span>
                        <span className="font-bold text-slate-900">{formatPrice(row.revenue)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Live Server CAPI Event Log */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Activity className="h-4 w-4 text-slate-700" />
              <h3 className="text-sm font-bold text-slate-900">Recent Server-Side CAPI / Events API Dispatches</h3>
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="py-2 pr-3">Time</th>
                    <th className="py-2 pr-3">Platform</th>
                    <th className="py-2 pr-3">Event</th>
                    <th className="py-2 pr-3">Event ID / Order</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Platform Response</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(analytics?.recentLogs || []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No server-side events dispatched yet. Enable CAPI/MP above or send a Test Event.
                      </td>
                    </tr>
                  ) : (
                    analytics.recentLogs.map((log) => (
                      <tr key={log._id}>
                        <td className="whitespace-nowrap py-2.5 pr-3 text-slate-500">
                          {new Date(log.createdAt).toLocaleTimeString()}
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-3 font-semibold text-slate-800">
                          {log.platform}
                          {log.isTest && (
                            <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                              TEST
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-3 font-medium text-slate-700">
                          {log.eventName}
                          {log.value > 0 ? ` (${formatPrice(log.value)})` : ''}
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-3 font-mono text-[11px] text-slate-500">
                          {log.orderNumber || log.eventId}
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              log.status === 'SUCCESS'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {log.status} {log.httpStatus ? `(${log.httpStatus})` : ''}
                          </span>
                        </td>
                        <td className="max-w-xs truncate py-2.5 text-slate-600" title={log.responseMessage}>
                          {log.responseMessage}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Meta / Facebook Product Catalog Feed */}
      <MetaCatalogFeedCard />
    </div>
  );
}
