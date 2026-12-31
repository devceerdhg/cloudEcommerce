import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  Eye,
  EyeOff,
  ExternalLink,
  Layers,
  Megaphone,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShoppingBag,
  TrendingUp,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { metaAdsApi } from '../../api/metaAds.api';
import { funnelApi } from '../../api/funnel.api';
import { CustomSelect } from '../../components/common/FormControls';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { MetaAdsSetupGuide } from './components/MetaAdsSetupGuide';
import { formatPrice } from '../../utils/formatPrice';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';

const DATE_PRESET_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last_3d', label: 'Last 3 Days' },
  { value: 'last_7d', label: 'Last 7 Days' },
  { value: 'last_14d', label: 'Last 14 Days' },
  { value: 'last_30d', label: 'Last 30 Days' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
];

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PAUSED', label: 'Paused' },
];

const OBJECTIVE_OPTIONS = [
  { value: 'OUTCOME_TRAFFIC', label: 'Traffic (Link Clicks / Landing Page Views)' },
  { value: 'OUTCOME_SALES', label: 'Sales (Conversions / Pixel Purchase)' },
];

const CTA_OPTIONS = [
  { value: 'SHOP_NOW', label: 'Shop Now' },
  { value: 'ORDER_NOW', label: 'Order Now' },
  { value: 'LEARN_MORE', label: 'Learn More' },
  { value: 'BUY_NOW', label: 'Buy Now' },
  { value: 'SEND_MESSAGE', label: 'Send Message' },
];

const BID_STRATEGY_OPTIONS = [
  { value: 'LOWEST_COST_WITHOUT_CAP', label: 'Lowest Cost (Highest Volume)' },
  { value: 'COST_CAP', label: 'Cost Per Result Goal (Cost Cap)' },
  { value: 'LOWEST_COST_WITH_BID_CAP', label: 'Bid Cap' },
];

const OPTIMIZATION_GOAL_OPTIONS = [
  { value: 'OFFSITE_CONVERSIONS', label: 'Conversions (Purchase / Pixel)' },
  { value: 'LINK_CLICKS', label: 'Link Clicks' },
  { value: 'LANDING_PAGE_VIEWS', label: 'Landing Page Views' },
  { value: 'REACH', label: 'Reach' },
  { value: 'IMPRESSIONS', label: 'Impressions' },
  { value: 'LEAD_GENERATION', label: 'Leads' },
];

const GENDER_OPTIONS = [
  { value: 'all', label: 'All Genders' },
  { value: '1', label: 'Men Only' },
  { value: '2', label: 'Women Only' },
];

const PLACEMENT_PLATFORMS = [
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'messenger', label: 'Messenger' },
  { id: 'audience_network', label: 'Audience Network' },
];

function toDatetimeLocal(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatMoney(amount, currency = 'USD') {
  const num = Number(amount || 0);
  if (currency === 'BDT') return formatPrice(num);
  return `${currency} ${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function AdminMetaAdsPage() {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const canConfigMeta = hasPermission(currentUser, 'meta_ads.config');

  const [datePreset, setDatePreset] = useState('last_7d');
  const [activeTab, setActiveTab] = useState('campaigns');
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [selectedAdSet, setSelectedAdSet] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Connection & discovery state
  const [showSetup, setShowSetup] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [testingConn, setTestingConn] = useState(false);
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [discovered, setDiscovered] = useState({ adAccounts: [], pages: [] });
  const [configForm, setConfigForm] = useState({
    adAccountId: '',
    pageId: '',
    pixelId: '',
    accessToken: '',
    usdToBdtRate: 120,
    apiVersion: 'v27.0',
  });
  const [syncedConfig, setSyncedConfig] = useState(null);

  // Action modals & inspector drawer state
  const [busyEntityId, setBusyEntityId] = useState('');
  const [budgetModal, setBudgetModal] = useState(null);
  const [budgetValue, setBudgetValue] = useState('');
  const [savingBudget, setSavingBudget] = useState(false);

  const [inspectTarget, setInspectTarget] = useState(null);
  const [syncedDetails, setSyncedDetails] = useState(null);
  const [savingEntity, setSavingEntity] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    status: 'ACTIVE',
    dailyBudget: '',
    lifetimeBudget: '',
    bidStrategy: 'LOWEST_COST_WITHOUT_CAP',
    optimizationGoal: 'OFFSITE_CONVERSIONS',
    startTime: '',
    stopTime: '',
    countries: 'BD',
    ageMin: '18',
    ageMax: '65',
    gender: 'all',
    placementMode: 'auto',
    platforms: ['facebook', 'instagram'],
    headline: '',
    description: '',
    primaryText: '',
    destinationUrl: '',
    callToAction: 'SHOP_NOW',
    imageUrl: '',
    urlTags: '',
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [creatingCampaign, setCreatingCampaign] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    objective: 'OUTCOME_TRAFFIC',
    status: 'PAUSED',
    dailyBudget: '5',
    countryCode: 'BD',
    ageMin: '18',
    ageMax: '55',
    headline: '',
    primaryText: '',
    destinationUrl: '',
    imageUrl: '',
    callToAction: 'SHOP_NOW',
  });

  const { data: config, isLoading: loadingConfig } = useQuery({
    queryKey: ['admin', 'meta-ads', 'config'],
    queryFn: metaAdsApi.getConfig,
  });

  if (config && config !== syncedConfig) {
    setSyncedConfig(config);
    setConfigForm({
      adAccountId: config.adAccountId || '',
      pageId: config.pageId || '',
      pixelId: config.pixelId || '',
      accessToken: config.tokenPreview || '',
      usdToBdtRate: Number(config.usdToBdtRate || 120),
      apiVersion: config.apiVersion || 'v27.0',
    });
  }

  const isConfigured = Boolean(config?.hasAccessToken && config?.adAccountId);
  const setupVisible = showSetup || (!loadingConfig && !isConfigured);

  const { data: accountsData } = useQuery({
    queryKey: ['admin', 'meta-ads', 'ad-accounts'],
    queryFn: metaAdsApi.getAdAccounts,
    enabled: Boolean(config?.hasAccessToken),
    retry: false,
  });
  const adAccounts = accountsData?.adAccounts || [];

  const handleSwitchAdAccount = async (nextAccountId) => {
    if (!nextAccountId || nextAccountId === config?.adAccountId || switchingAccount) return;
    setSwitchingAccount(true);
    try {
      const updated = await metaAdsApi.switchAdAccount(nextAccountId);
      setSelectedCampaign(null);
      setSelectedAdSet(null);
      setActiveTab('campaigns');
      queryClient.setQueryData(['admin', 'meta-ads', 'config'], updated);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'meta-ads'] });
      toast.success(`Switched to ${updated.accountName || updated.adAccountId}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to switch Ad Account');
    } finally {
      setSwitchingAccount(false);
    }
  };

  const {
    data: overview,
    isLoading: loadingOverview,
    error: overviewError,
    isFetching: fetchingOverview,
  } = useQuery({
    queryKey: ['admin', 'meta-ads', 'overview', datePreset],
    queryFn: () => metaAdsApi.getOverview({ datePreset }),
    enabled: isConfigured,
    retry: false,
  });

  const { data: campaigns = [], isLoading: loadingCampaigns } = useQuery({
    queryKey: ['admin', 'meta-ads', 'campaigns', datePreset],
    queryFn: () => metaAdsApi.getCampaigns({ datePreset }),
    enabled: isConfigured && activeTab === 'campaigns',
    retry: false,
  });

  const { data: adSets = [], isLoading: loadingAdSets } = useQuery({
    queryKey: ['admin', 'meta-ads', 'adsets', datePreset, selectedCampaign?.id || ''],
    queryFn: () =>
      metaAdsApi.getAdSets({
        datePreset,
        campaignId: selectedCampaign?.id || '',
      }),
    enabled: isConfigured && activeTab === 'adsets',
    retry: false,
  });

  const { data: ads = [], isLoading: loadingAds } = useQuery({
    queryKey: [
      'admin',
      'meta-ads',
      'ads',
      datePreset,
      selectedCampaign?.id || '',
      selectedAdSet?.id || '',
    ],
    queryFn: () =>
      metaAdsApi.getAds({
        datePreset,
        campaignId: selectedCampaign?.id || '',
        adSetId: selectedAdSet?.id || '',
      }),
    enabled: isConfigured && activeTab === 'ads',
    retry: false,
  });

  const { data: funnelsData } = useQuery({
    queryKey: ['admin', 'funnels', 'for-meta-ads'],
    queryFn: () => funnelApi.getAdminFunnels({ status: 'ACTIVE' }),
    enabled: createOpen,
  });

  const {
    data: entityDetails,
    isLoading: loadingDetails,
    error: detailsError,
  } = useQuery({
    queryKey: [
      'admin',
      'meta-ads',
      'details',
      inspectTarget?.entityType || '',
      inspectTarget?.id || '',
      datePreset,
    ],
    queryFn: () =>
      metaAdsApi.getEntityDetails(inspectTarget.id, {
        entityType: inspectTarget.entityType,
        datePreset,
      }),
    enabled: Boolean(isConfigured && inspectTarget?.id),
    retry: false,
  });

  if (entityDetails && entityDetails !== syncedDetails) {
    setSyncedDetails(entityDetails);
    setEditForm({
      name: entityDetails.name || '',
      status: entityDetails.status === 'ACTIVE' ? 'ACTIVE' : 'PAUSED',
      dailyBudget: entityDetails.dailyBudget ? String(entityDetails.dailyBudget) : '',
      lifetimeBudget: entityDetails.lifetimeBudget ? String(entityDetails.lifetimeBudget) : '',
      bidStrategy: entityDetails.bidStrategy || 'LOWEST_COST_WITHOUT_CAP',
      optimizationGoal: entityDetails.optimizationGoal || 'OFFSITE_CONVERSIONS',
      startTime: toDatetimeLocal(entityDetails.startTime),
      stopTime: toDatetimeLocal(entityDetails.stopTime),
      countries: (entityDetails.targeting?.countries || ['BD']).join(', '),
      ageMin: String(entityDetails.targeting?.ageMin || 18),
      ageMax: String(entityDetails.targeting?.ageMax || 65),
      gender:
        entityDetails.targeting?.genders?.length === 1
          ? String(entityDetails.targeting.genders[0])
          : 'all',
      placementMode:
        entityDetails.targeting?.publisherPlatforms?.length > 0 ? 'manual' : 'auto',
      platforms:
        entityDetails.targeting?.publisherPlatforms?.length > 0
          ? entityDetails.targeting.publisherPlatforms
          : ['facebook', 'instagram'],
      headline: entityDetails.creative?.headline || '',
      description: entityDetails.creative?.description || '',
      primaryText: entityDetails.creative?.primaryText || '',
      destinationUrl: entityDetails.creative?.destinationUrl || '',
      callToAction: entityDetails.creative?.callToAction || 'SHOP_NOW',
      imageUrl: entityDetails.creative?.thumbnailUrl || '',
      urlTags: entityDetails.creative?.urlTags || '',
    });
  }
  const activeFunnels = useMemo(() => funnelsData?.funnels || [], [funnelsData]);

  const funnelOptions = useMemo(
    () => [
      { value: '', label: 'Select a live funnel to auto-fill URL...' },
      ...activeFunnels.map((f) => ({
        value: f.slug,
        label: `${f.title} (/lp/${f.slug})`,
      })),
    ],
    [activeFunnels]
  );

  const accountCurrency = overview?.account?.currency || config?.accountCurrency || 'USD';
  const usdToBdtRate =
    accountCurrency === 'BDT' ? 1 : Number(overview?.summary?.usdToBdtRate || config?.usdToBdtRate || 120);

  const currentRows = useMemo(() => {
    const base =
      activeTab === 'campaigns' ? campaigns : activeTab === 'adsets' ? adSets : ads;
    return base.filter((row) => {
      if (statusFilter && row.status !== statusFilter && row.effectiveStatus !== statusFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          String(row.name || '').toLowerCase().includes(q) ||
          String(row.id || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeTab, campaigns, adSets, ads, statusFilter, search]);

  const hasTableFilter = Boolean(statusFilter || search.trim() || selectedCampaign || selectedAdSet);

  const displaySummary = useMemo(() => {
    if (!hasTableFilter) {
      return overview?.summary || {};
    }
    const agg = currentRows.reduce(
      (acc, row) => {
        const ins = row.insights || {};
        acc.spend += Number(ins.spend || 0);
        acc.impressions += Number(ins.impressions || 0);
        acc.reach += Number(ins.reach || 0);
        acc.clicks += Number(ins.clicks || 0);
        acc.purchases += Number(ins.purchases || 0);
        acc.purchaseValue += Number(ins.purchaseValue || 0);
        return acc;
      },
      { spend: 0, impressions: 0, reach: 0, clicks: 0, purchases: 0, purchaseValue: 0 }
    );
    const spendBdt = agg.spend * usdToBdtRate;
    const storeOrders = overview?.summary?.storeOrders || 0;
    const storeRevenueBdt = overview?.summary?.storeRevenueBdt || 0;
    return {
      ...agg,
      ctr: agg.impressions > 0 ? (agg.clicks / agg.impressions) * 100 : 0,
      cpm: agg.impressions > 0 ? (agg.spend / agg.impressions) * 1000 : 0,
      cpc: agg.clicks > 0 ? agg.spend / agg.clicks : 0,
      cpa: agg.purchases > 0 ? agg.spend / agg.purchases : 0,
      metaRoas: agg.spend > 0 ? agg.purchaseValue / agg.spend : 0,
      spendBdt,
      usdToBdtRate,
      storeOrders,
      storeRevenueBdt,
      blendedRoas: spendBdt > 0 ? storeRevenueBdt / spendBdt : 0,
      costPerStoreOrderBdt: storeOrders > 0 ? spendBdt / storeOrders : 0,
    };
  }, [hasTableFilter, currentRows, overview, usdToBdtRate]);

  const invalidateMetaData = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'meta-ads'] });
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await metaAdsApi.updateConfig(configForm);
      toast.success('Meta Ads configuration saved');
      invalidateMetaData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save configuration');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleTestAndDiscover = async () => {
    setTestingConn(true);
    try {
      await metaAdsApi.updateConfig(configForm);
      const res = await metaAdsApi.testConnection();
      setDiscovered({
        adAccounts: res.adAccounts || [],
        pages: res.pages || [],
      });
      if (res.config) {
        setSyncedConfig(res.config);
        setConfigForm((prev) => ({
          ...prev,
          adAccountId: res.config.adAccountId || prev.adAccountId,
          pageId: res.config.pageId || prev.pageId,
        }));
      }
      toast.success(`Connected! Found ${res.adAccounts?.length || 0} Ad Account(s)`);
      invalidateMetaData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Meta API connection failed');
    } finally {
      setTestingConn(false);
    }
  };

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await Promise.all([
        metaAdsApi.refreshCache().catch(() => {}),
        queryClient.invalidateQueries({ queryKey: ['admin', 'meta-ads'] }),
        new Promise((resolve) => setTimeout(resolve, 450)),
      ]);
      toast.success('Live Meta data refreshed');
    } catch {
      invalidateMetaData();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleToggleStatus = async (row) => {
    const nextStatus = row.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    setBusyEntityId(row.id);
    try {
      await metaAdsApi.updateStatus(row.id, nextStatus);
      toast.success(`${row.name} set to ${nextStatus}`);
      invalidateMetaData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed');
    } finally {
      setBusyEntityId('');
    }
  };

  const openBudgetEditor = (row) => {
    const isLifetime = !row.dailyBudget && Boolean(row.lifetimeBudget);
    setBudgetModal({
      id: row.id,
      name: row.name,
      type: isLifetime ? 'lifetime' : 'daily',
    });
    setBudgetValue(String(isLifetime ? row.lifetimeBudget || '' : row.dailyBudget || ''));
  };

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    if (!budgetModal) return;
    setSavingBudget(true);
    try {
      await metaAdsApi.updateBudget(
        budgetModal.id,
        budgetModal.type === 'lifetime'
          ? { lifetimeBudget: Number(budgetValue) }
          : { dailyBudget: Number(budgetValue) }
      );
      toast.success('Budget updated on Meta');
      setBudgetModal(null);
      invalidateMetaData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update budget');
    } finally {
      setSavingBudget(false);
    }
  };

  const handleQuickCreate = async (e) => {
    e.preventDefault();
    setCreatingCampaign(true);
    try {
      await metaAdsApi.quickCreateCampaign({
        name: createForm.name,
        objective: createForm.objective,
        status: createForm.status,
        dailyBudget: Number(createForm.dailyBudget || 5),
        countryCodes: [createForm.countryCode || 'BD'],
        ageMin: Number(createForm.ageMin || 18),
        ageMax: Number(createForm.ageMax || 55),
        headline: createForm.headline,
        primaryText: createForm.primaryText,
        destinationUrl: createForm.destinationUrl,
        imageUrl: createForm.imageUrl,
        callToAction: createForm.callToAction,
      });
      toast.success('Campaign, Ad Set, and Ad created in Meta Ads Manager');
      setCreateOpen(false);
      setActiveTab('campaigns');
      invalidateMetaData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create Meta campaign');
    } finally {
      setCreatingCampaign(false);
    }
  };

  const handleSaveEntityEdit = async (e) => {
    e.preventDefault();
    if (!inspectTarget) return;
    setSavingEntity(true);
    try {
      const payload = {
        entityType: inspectTarget.entityType,
        name: editForm.name,
        status: editForm.status,
      };
      if (editForm.dailyBudget && Number(editForm.dailyBudget) > 0) {
        payload.dailyBudget = Number(editForm.dailyBudget);
      } else if (editForm.lifetimeBudget && Number(editForm.lifetimeBudget) > 0) {
        payload.lifetimeBudget = Number(editForm.lifetimeBudget);
      }
      if (inspectTarget.entityType === 'campaigns') {
        if (editForm.bidStrategy) payload.bidStrategy = editForm.bidStrategy;
        if (editForm.startTime) payload.startTime = editForm.startTime;
        if (editForm.stopTime) payload.stopTime = editForm.stopTime;
      }
      if (inspectTarget.entityType === 'adsets') {
        payload.countries = editForm.countries
          .split(',')
          .map((c) => c.trim().toUpperCase())
          .filter(Boolean);
        payload.ageMin = Number(editForm.ageMin || 18);
        payload.ageMax = Number(editForm.ageMax || 65);
        payload.genders = editForm.gender === 'all' ? [] : [Number(editForm.gender)];
        payload.publisherPlatforms = editForm.placementMode === 'manual' ? editForm.platforms : [];
        if (editForm.optimizationGoal) payload.optimizationGoal = editForm.optimizationGoal;
        if (editForm.startTime) payload.startTime = editForm.startTime;
        if (editForm.stopTime) payload.stopTime = editForm.stopTime;
      }
      if (inspectTarget.entityType === 'ads') {
        const prev = entityDetails?.creative || {};
        if (editForm.headline !== (prev.headline || '')) payload.headline = editForm.headline;
        if (editForm.description !== (prev.description || '')) {
          payload.description = editForm.description;
        }
        if (editForm.primaryText !== (prev.primaryText || '')) {
          payload.primaryText = editForm.primaryText;
        }
        if (editForm.destinationUrl !== (prev.destinationUrl || '')) {
          payload.destinationUrl = editForm.destinationUrl;
        }
        if (editForm.callToAction !== (prev.callToAction || 'SHOP_NOW')) {
          payload.callToAction = editForm.callToAction;
        }
        if (editForm.imageUrl !== (prev.thumbnailUrl || '')) payload.imageUrl = editForm.imageUrl;
        if (editForm.urlTags !== (prev.urlTags || '')) payload.urlTags = editForm.urlTags;
      }
      await metaAdsApi.updateEntity(inspectTarget.id, payload);
      toast.success('Updated directly on Meta Ads Manager');
      invalidateMetaData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update entity on Meta');
    } finally {
      setSavingEntity(false);
    }
  };

  const loadingTable =
    (activeTab === 'campaigns' && loadingCampaigns) ||
    (activeTab === 'adsets' && loadingAdSets) ||
    (activeTab === 'ads' && loadingAds);

  return (
    <div className="min-w-0 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            Marketing API Integration
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            Meta Ads Manager
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Monitor ad spend, blended store ROAS, and manage Campaigns, Ad Sets &amp; Ads directly.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {isConfigured && (
            <>
              {canConfigMeta && adAccounts.length > 0 && (
                <CustomSelect
                  value={config?.adAccountId || ''}
                  onChange={handleSwitchAdAccount}
                  disabled={switchingAccount}
                  options={adAccounts.map((acc) => ({
                    value: acc.id,
                    label: `${acc.name} (${acc.currency})`,
                  }))}
                  className="w-full sm:w-56"
                />
              )}
              <CustomSelect
                value={datePreset}
                onChange={setDatePreset}
                options={DATE_PRESET_OPTIONS}
                className="flex-1 sm:w-40 sm:flex-none"
              />
              <button
                type="button"
                onClick={handleRefresh}
                disabled={fetchingOverview || isRefreshing}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${fetchingOverview || isRefreshing ? 'animate-spin' : ''}`}
                />
                {isRefreshing ? 'Refreshing...' : 'Refresh'}
              </button>
              {canConfigMeta && (
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" /> Launch Ad
                </button>
              )}
            </>
          )}
          {canConfigMeta && (
            <button
              type="button"
              onClick={() => setShowSetup((v) => !v)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Settings2 className="h-3.5 w-3.5" />
              {setupVisible ? 'Hide Setup' : 'Connection'}
            </button>
          )}
        </div>
      </div>

      {/* Setup & Connection Panel */}
      {canConfigMeta && setupVisible && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                Meta Business Manager Connection
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Connect a Meta System User Token with{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">
                  ads_read
                </code>
                ,{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">
                  ads_management
                </code>{' '}
                and{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">
                  business_management
                </code>{' '}
                permissions.
              </p>
            </div>
            {config?.accountName && (
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{config.accountName} ({config.adAccountId})</span>
              </span>
            )}
          </div>

          <form onSubmit={handleSaveConfig} className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="md:col-span-2 lg:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                System User Permanent Access Token
              </label>
              <div className="relative">
                <input
                  type={showToken ? 'text' : 'password'}
                  value={configForm.accessToken}
                  onChange={(e) => setConfigForm((p) => ({ ...p, accessToken: e.target.value }))}
                  placeholder="EAA..."
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-3 pr-10 font-mono text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Ad Account ID
              </label>
              <input
                type="text"
                value={configForm.adAccountId}
                onChange={(e) => setConfigForm((p) => ({ ...p, adAccountId: e.target.value }))}
                placeholder="act_1234567890"
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Facebook Page ID (for launching ads)
              </label>
              <input
                type="text"
                value={configForm.pageId}
                onChange={(e) => setConfigForm((p) => ({ ...p, pageId: e.target.value }))}
                placeholder="1029384756"
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Meta Pixel ID (for Sales campaigns)
              </label>
              <input
                type="text"
                value={configForm.pixelId}
                onChange={(e) => setConfigForm((p) => ({ ...p, pixelId: e.target.value }))}
                placeholder="333654499719880"
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                USD to BDT Rate (for Blended ROAS)
              </label>
              <input
                type="number"
                min="1"
                step="0.5"
                value={configForm.usdToBdtRate}
                onChange={(e) => setConfigForm((p) => ({ ...p, usdToBdtRate: e.target.value }))}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 md:col-span-2 lg:col-span-3">
              <button
                type="submit"
                disabled={savingConfig}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {savingConfig ? 'Saving...' : 'Save Settings'}
              </button>
              <button
                type="button"
                onClick={handleTestAndDiscover}
                disabled={testingConn}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <Activity className="h-3.5 w-3.5" />
                {testingConn ? 'Connecting...' : 'Test & Discover Accounts'}
              </button>
            </div>
          </form>

          {(discovered.adAccounts.length > 0 || discovered.pages.length > 0) && (
            <div className="mt-4 grid gap-4 border-t border-slate-200 pt-4 md:grid-cols-2">
              {discovered.adAccounts.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-700">
                    Discovered Ad Accounts (click to select)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {discovered.adAccounts.map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setConfigForm((p) => ({ ...p, adAccountId: acc.id }))}
                        className={`rounded-xl border px-3 py-1.5 text-left text-xs transition ${
                          configForm.adAccountId === acc.id
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="block font-semibold">{acc.name}</span>
                        <span className="font-mono text-[10px] opacity-80">
                          {acc.id} · {acc.currency} · {acc.status}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {discovered.pages.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-700">
                    Discovered Facebook Pages (click to select)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {discovered.pages.map((pg) => (
                      <button
                        key={pg.id}
                        type="button"
                        onClick={() => setConfigForm((p) => ({ ...p, pageId: pg.id }))}
                        className={`rounded-xl border px-3 py-1.5 text-left text-xs transition ${
                          configForm.pageId === pg.id
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="block font-semibold">{pg.name}</span>
                        <span className="font-mono text-[10px] opacity-80">{pg.id}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <MetaAdsSetupGuide defaultOpen={!isConfigured} />
        </div>
      )}

      {/* Error Alert if Graph API returns permission/token error */}
      {overviewError && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div>
            <p className="font-semibold">Unable to fetch live Meta Ads data</p>
            <p className="mt-0.5 opacity-90">
              {overviewError.response?.data?.message || overviewError.message}
            </p>
          </div>
        </div>
      )}

      {/* Overview KPIs */}
      {isConfigured && !overviewError && (
        <>
          {hasTableFilter && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs text-indigo-800">
              <span>
                Showing filtered metrics for <strong>{currentRows.length}</strong> {activeTab}
                {selectedCampaign ? ` · Campaign: ${selectedCampaign.name}` : ''}
                {selectedAdSet ? ` · Ad Set: ${selectedAdSet.name}` : ''}
                {statusFilter ? ` · Status: ${statusFilter}` : ''}
              </span>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('');
                  setSearch('');
                  setSelectedCampaign(null);
                  setSelectedAdSet(null);
                  setActiveTab('campaigns');
                }}
                className="font-semibold underline hover:no-underline"
              >
                Reset filters
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>{hasTableFilter ? 'Filtered Ad Spend' : 'Ad Spend'}</span>
                <DollarSign className="h-4 w-4 shrink-0 text-slate-400" />
              </div>
              {loadingOverview || isRefreshing ? (
                <div className="mt-2.5 space-y-2">
                  <div className="h-7 w-28 animate-pulse rounded-lg bg-slate-200/80" />
                  <div className="h-3 w-36 animate-pulse rounded bg-slate-100" />
                </div>
              ) : (
                <>
                  <p className="mt-2 text-lg font-semibold tracking-tight text-slate-900 tabular-nums sm:text-2xl">
                    {formatMoney(displaySummary?.spend, accountCurrency)}
                  </p>
                  {accountCurrency !== 'BDT' && displaySummary?.spendBdt !== undefined && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      ≈ {formatPrice(Math.round(displaySummary.spendBdt))} (1 {accountCurrency} = ৳
                      {displaySummary.usdToBdtRate})
                    </p>
                  )}
                </>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>
                  {hasTableFilter ? 'Meta Purchase Value & ROAS' : 'Store Revenue & Blended ROAS'}
                </span>
                <TrendingUp className="h-4 w-4 shrink-0 text-slate-400" />
              </div>
              {loadingOverview || isRefreshing ? (
                <div className="mt-2.5 space-y-2">
                  <div className="h-7 w-28 animate-pulse rounded-lg bg-slate-200/80" />
                  <div className="h-3 w-36 animate-pulse rounded bg-slate-100" />
                </div>
              ) : (
                <>
                  <p className="mt-2 text-lg font-semibold tracking-tight text-slate-900 tabular-nums sm:text-2xl">
                    {hasTableFilter
                      ? formatMoney(displaySummary?.purchaseValue || 0, accountCurrency)
                      : formatPrice(displaySummary?.storeRevenueBdt || 0)}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-emerald-700">
                    {hasTableFilter
                      ? `${Number(displaySummary?.metaRoas || 0).toFixed(2)}x Meta ROAS · ${displaySummary?.purchases || 0} purchases`
                      : `${Number(displaySummary?.blendedRoas || 0).toFixed(2)}x ROAS · ${displaySummary?.storeOrders || 0} store orders`}
                  </p>
                </>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Impressions &amp; Reach</span>
                <Megaphone className="h-4 w-4 shrink-0 text-slate-400" />
              </div>
              {loadingOverview || isRefreshing ? (
                <div className="mt-2.5 space-y-2">
                  <div className="h-7 w-28 animate-pulse rounded-lg bg-slate-200/80" />
                  <div className="h-3 w-36 animate-pulse rounded bg-slate-100" />
                </div>
              ) : (
                <>
                  <p className="mt-2 text-lg font-semibold tracking-tight text-slate-900 tabular-nums sm:text-2xl">
                    {Number(displaySummary?.impressions || 0).toLocaleString()}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Reach: {Number(displaySummary?.reach || 0).toLocaleString()} · CPM:{' '}
                    {formatMoney(displaySummary?.cpm, accountCurrency)}
                  </p>
                </>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Purchases &amp; {hasTableFilter ? 'Meta CPA' : 'Cost / Purchase'}</span>
                <ShoppingBag className="h-4 w-4 shrink-0 text-emerald-600" />
              </div>
              {loadingOverview || isRefreshing ? (
                <div className="mt-2.5 space-y-2">
                  <div className="h-7 w-28 animate-pulse rounded-lg bg-slate-200/80" />
                  <div className="h-3 w-36 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
                </div>
              ) : (
                <>
                  <p className="mt-2 text-lg font-semibold tracking-tight text-slate-900 tabular-nums sm:text-2xl">
                    {Number(displaySummary?.purchases || 0).toLocaleString()}{' '}
                    <span className="text-xs font-semibold text-emerald-700 sm:text-sm">Purchases</span>
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-emerald-700">
                    CPA:{' '}
                    {displaySummary?.purchases > 0
                      ? formatMoney(displaySummary.cpa, accountCurrency)
                      : '—'}
                    {!hasTableFilter
                      ? ` · ${displaySummary?.storeOrders || 0} Orders (CPO: ${formatPrice(Math.round(displaySummary?.costPerStoreOrderBdt || 0))})`
                      : ''}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Clicks: {Number(displaySummary?.clicks || 0).toLocaleString()} · CTR:{' '}
                    {Number(displaySummary?.ctr || 0).toFixed(2)}%
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Drill-down Campaigns / Ad Sets / Ads Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 sm:px-5">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'campaigns', label: 'Campaigns', icon: Layers },
                  { id: 'adsets', label: 'Ad Sets', icon: ShoppingBag },
                  { id: 'ads', label: 'Ads', icon: Megaphone },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.id);
                        if (tab.id === 'campaigns') {
                          setSelectedCampaign(null);
                          setSelectedAdSet(null);
                        }
                      }}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {tab.label}
                    </button>
                  );
                })}

                {(selectedCampaign || selectedAdSet) && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 sm:ml-2">
                    {selectedCampaign && (
                      <span className="inline-flex max-w-full items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 font-medium text-indigo-700">
                        <span className="max-w-[160px] truncate">{selectedCampaign.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCampaign(null);
                            setSelectedAdSet(null);
                          }}
                        >
                          <X className="h-3 w-3 shrink-0" />
                        </button>
                      </span>
                    )}
                    {selectedAdSet && (
                      <span className="inline-flex max-w-full items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 font-medium text-indigo-700">
                        <span className="max-w-[160px] truncate">{selectedAdSet.name}</span>
                        <button type="button" onClick={() => setSelectedAdSet(null)}>
                          <X className="h-3 w-3 shrink-0" />
                        </button>
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter by name or ID..."
                    className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs outline-none"
                  />
                </div>
                <CustomSelect
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={STATUS_FILTER_OPTIONS}
                  className="w-36"
                />
              </div>
            </div>

            {loadingTable || isRefreshing ? (
              <div className="space-y-3 p-5">
                {[1, 2, 3, 4].map((k) => (
                  <div key={k} className="h-14 animate-pulse rounded-xl bg-slate-100" />
                ))}
              </div>
            ) : currentRows.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <Megaphone className="mx-auto h-9 w-9 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-800">
                  No {activeTab} found for this filter
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Adjust the date range or launch a new campaign using the button above.
                </p>
              </div>
            ) : (
              <>
              {/* Mobile Cards */}
              <div className="divide-y divide-slate-100 md:hidden">
                {currentRows.map((row) => {
                  const budgetAmt = row.dailyBudget ?? row.lifetimeBudget;
                  const budgetKind = row.dailyBudget ? '/day' : row.lifetimeBudget ? ' total' : '';
                  const isBusy = busyEntityId === row.id;
                  const effective = row.effectiveStatus || row.status;
                  const isPaused =
                    row.status === 'PAUSED' || (Boolean(effective) && effective !== 'ACTIVE');

                  return (
                    <div
                      key={row.id}
                      className={`space-y-3 p-4 text-xs ${isPaused ? 'bg-slate-50/80 opacity-75' : ''}`}
                    >
                      <div className="flex items-start gap-3">
                        {row.thumbnailUrl && (
                          <img
                            src={row.thumbnailUrl}
                            alt={row.name}
                            className={`h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover ${
                              isPaused ? 'grayscale-[45%]' : ''
                            }`}
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                if (activeTab === 'campaigns') {
                                  setSelectedCampaign({ id: row.id, name: row.name });
                                  setActiveTab('adsets');
                                } else if (activeTab === 'adsets') {
                                  setSelectedAdSet({ id: row.id, name: row.name });
                                  setActiveTab('ads');
                                } else {
                                  setInspectTarget({ id: row.id, entityType: 'ads', name: row.name });
                                }
                              }}
                              className="text-left text-sm font-semibold text-slate-900 hover:text-indigo-600"
                            >
                              {row.name}
                            </button>
                            <StatusBadge status={row.effectiveStatus || row.status} />
                          </div>
                          <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
                            ID: {row.id}
                            {row.objective ? ` · ${row.objective.replace('OUTCOME_', '')}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center tabular-nums">
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-slate-400">Spend</p>
                          <p className="mt-0.5 font-bold text-slate-900">
                            {formatMoney(row.insights?.spend, accountCurrency)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-slate-400">Clicks</p>
                          <p className="mt-0.5 font-bold text-slate-800">
                            {Number(row.insights?.clicks || 0).toLocaleString()}{' '}
                            <span className="text-[10px] font-normal text-slate-500">
                              ({Number(row.insights?.ctr || 0).toFixed(1)}%)
                            </span>
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-slate-400">Purchases</p>
                          <p className="mt-0.5 font-bold text-emerald-700">
                            {row.insights?.purchases || 0}
                          </p>
                        </div>
                      </div>

                      {activeTab !== 'ads' && budgetAmt !== null && budgetAmt !== undefined && (
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>Budget</span>
                          {canConfigMeta ? (
                            <button
                              type="button"
                              onClick={() => openBudgetEditor(row)}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 font-semibold text-slate-800"
                            >
                              {formatMoney(budgetAmt, accountCurrency)}
                              <span className="text-[10px] font-normal text-slate-500">{budgetKind}</span>
                              <Pencil className="h-3 w-3 text-slate-400" />
                            </button>
                          ) : (
                            <span className="font-semibold text-slate-800">
                              {formatMoney(budgetAmt, accountCurrency)}{budgetKind}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        {canConfigMeta && (
                          <button
                            type="button"
                            onClick={() =>
                              setInspectTarget({ id: row.id, entityType: activeTab, name: row.name })
                            }
                            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700"
                          >
                            <Pencil className="h-3.5 w-3.5" /> Details / Edit
                          </button>
                        )}
                        {canConfigMeta && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleStatus(row)}
                            className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition disabled:opacity-50 ${
                              row.status === 'ACTIVE'
                                ? 'border-amber-200 bg-amber-50 text-amber-800'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            }`}
                          >
                            {row.status === 'ACTIVE' ? (
                              <><Pause className="h-3.5 w-3.5" /> Pause</>
                            ) : (
                              <><Play className="h-3.5 w-3.5" /> Activate</>
                            )}
                          </button>
                        )}
                        <a
                          href={`https://adsmanager.facebook.com/adsmanager/manage/${activeTab}?act=${String(
                            config?.adAccountId || ''
                          ).replace('act_', '')}&${
                            activeTab === 'campaigns'
                              ? `selected_campaign_ids=${row.id}`
                              : activeTab === 'adsets'
                                ? `selected_adset_ids=${row.id}`
                                : `selected_ad_ids=${row.id}`
                          }`}
                          target="_blank"
                          rel="noreferrer"
                          title="Open in Meta Ads Manager"
                          className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-slate-200 text-slate-600"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Name</th>
                      <th className="px-4 py-3">Status</th>
                      {activeTab !== 'ads' && <th className="px-4 py-3 text-right">Budget</th>}
                      <th className="px-4 py-3 text-right">Spend</th>
                      <th className="px-4 py-3 text-right">Impr.</th>
                      <th className="px-4 py-3 text-right">Clicks (CTR)</th>
                      <th className="px-4 py-3 text-right">Meta Purchases</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {currentRows.map((row) => {
                      const budgetAmt = row.dailyBudget ?? row.lifetimeBudget;
                      const budgetKind = row.dailyBudget ? '/day' : row.lifetimeBudget ? ' total' : '';
                      const isBusy = busyEntityId === row.id;
                      const effective = row.effectiveStatus || row.status;
                      const isPaused =
                        row.status === 'PAUSED' || (Boolean(effective) && effective !== 'ACTIVE');

                      return (
                        <tr
                          key={row.id}
                          className={`transition ${
                            isPaused
                              ? 'bg-slate-50/80 opacity-60 hover:bg-slate-100/70 hover:opacity-90'
                              : 'hover:bg-slate-50/70'
                          }`}
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              {row.thumbnailUrl && (
                                <img
                                  src={row.thumbnailUrl}
                                  alt={row.name}
                                  className={`h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover ${
                                    isPaused ? 'grayscale-[45%]' : ''
                                  }`}
                                />
                              )}
                              <div className="min-w-0">
                                {activeTab === 'campaigns' ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedCampaign({ id: row.id, name: row.name });
                                      setActiveTab('adsets');
                                    }}
                                    className={`text-left text-sm font-semibold hover:text-indigo-600 ${
                                      isPaused ? 'text-slate-500' : 'text-slate-900'
                                    }`}
                                  >
                                    {row.name}
                                  </button>
                                ) : activeTab === 'adsets' ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedAdSet({ id: row.id, name: row.name });
                                      setActiveTab('ads');
                                    }}
                                    className={`text-left text-sm font-semibold hover:text-indigo-600 ${
                                      isPaused ? 'text-slate-500' : 'text-slate-900'
                                    }`}
                                  >
                                    {row.name}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setInspectTarget({ id: row.id, entityType: 'ads', name: row.name })
                                    }
                                    className={`text-left text-sm font-semibold hover:text-indigo-600 ${
                                      isPaused ? 'text-slate-500' : 'text-slate-900'
                                    }`}
                                  >
                                    {row.name}
                                  </button>
                                )}
                                <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                                  ID: {row.id}
                                  {row.objective ? ` · ${row.objective.replace('OUTCOME_', '')}` : ''}
                                  {row.optimizationGoal ? ` · ${row.optimizationGoal}` : ''}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3.5">
                            <StatusBadge status={row.effectiveStatus || row.status} />
                          </td>

                          {activeTab !== 'ads' && (
                            <td className="px-4 py-3.5 text-right tabular-nums">
                              {budgetAmt !== null && budgetAmt !== undefined ? (
                                canConfigMeta ? (
                                  <button
                                    type="button"
                                    onClick={() => openBudgetEditor(row)}
                                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-slate-800 hover:bg-slate-100"
                                    title="Edit budget"
                                  >
                                    {formatMoney(budgetAmt, accountCurrency)}
                                    <span className="text-[10px] font-normal text-slate-400">
                                      {budgetKind}
                                    </span>
                                    <Pencil className="h-3 w-3 text-slate-400" />
                                  </button>
                                ) : (
                                  <span className="font-semibold text-slate-800">
                                    {formatMoney(budgetAmt, accountCurrency)}
                                    <span className="ml-0.5 text-[10px] font-normal text-slate-400">
                                      {budgetKind}
                                    </span>
                                  </span>
                                )
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          )}

                          <td className="px-4 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                            {formatMoney(row.insights?.spend, accountCurrency)}
                          </td>

                          <td className="px-4 py-3.5 text-right text-slate-700 tabular-nums">
                            {Number(row.insights?.impressions || 0).toLocaleString()}
                          </td>

                          <td className="px-4 py-3.5 text-right tabular-nums">
                            <span className="font-semibold text-slate-800">
                              {Number(row.insights?.clicks || 0).toLocaleString()}
                            </span>{' '}
                            <span className="text-[11px] text-slate-500">
                              ({Number(row.insights?.ctr || 0).toFixed(2)}%)
                            </span>
                          </td>

                          <td className="px-4 py-3.5 text-right tabular-nums">
                            <span className="font-semibold text-emerald-700">
                              {row.insights?.purchases || 0}
                            </span>
                            {row.insights?.purchases > 0 && (
                              <span className="block text-[10px] text-slate-400">
                                CPA {formatMoney(row.insights.cpa, accountCurrency)}
                              </span>
                            )}
                          </td>

                          <td className="px-5 py-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {canConfigMeta && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setInspectTarget({
                                      id: row.id,
                                      entityType: activeTab,
                                      name: row.name,
                                    })
                                  }
                                  title="View details & edit"
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                >
                                  <Pencil className="h-3 w-3" />
                                  Details / Edit
                                </button>
                              )}

                              {canConfigMeta && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleToggleStatus(row)}
                                  className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition disabled:opacity-50 ${
                                    row.status === 'ACTIVE'
                                      ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                      : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                  }`}
                                >
                                  {row.status === 'ACTIVE' ? (
                                    <Pause className="h-3.5 w-3.5" />
                                  ) : (
                                    <Play className="h-3.5 w-3.5" />
                                  )}
                                  {row.status === 'ACTIVE' ? 'Pause' : 'Activate'}
                                </button>
                              )}

                              <a
                                href={`https://adsmanager.facebook.com/adsmanager/manage/${activeTab}?act=${String(
                                  config?.adAccountId || ''
                                ).replace('act_', '')}&${
                                  activeTab === 'campaigns'
                                    ? `selected_campaign_ids=${row.id}`
                                    : activeTab === 'adsets'
                                      ? `selected_adset_ids=${row.id}`
                                      : `selected_ad_ids=${row.id}`
                                }`}
                                target="_blank"
                                rel="noreferrer"
                                title="Open in Meta Ads Manager"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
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
          </div>
        </>
      )}

      {/* Details & Edit Drawer */}
      {inspectTarget && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50">
          <div className="flex h-[100dvh] w-full max-w-2xl flex-col overflow-hidden border-l border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {inspectTarget.entityType.slice(0, -1)} Details &amp; Editor
                </p>
                <h3 className="truncate text-base font-semibold text-slate-900">
                  {entityDetails?.name || inspectTarget.name}
                </h3>
                <p className="font-mono text-[11px] text-slate-400">ID: {inspectTarget.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setInspectTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {loadingDetails ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((k) => (
                    <div key={k} className="h-20 animate-pulse rounded-xl bg-slate-100" />
                  ))}
                </div>
              ) : detailsError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
                  <p className="font-semibold">Failed to load details from Meta</p>
                  <p className="mt-1">
                    {detailsError.response?.data?.message || detailsError.message}
                  </p>
                </div>
              ) : (
                entityDetails && (
                  <>
                    {/* Detailed Insights Grid */}
                    <div>
                      <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Performance Breakdown
                      </h4>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {[
                          ['Spend', formatMoney(entityDetails.insights?.spend, accountCurrency)],
                          ['Impressions', Number(entityDetails.insights?.impressions || 0).toLocaleString()],
                          ['Reach', Number(entityDetails.insights?.reach || 0).toLocaleString()],
                          ['Frequency', Number(entityDetails.insights?.frequency || 0).toFixed(2)],
                          ['Clicks (All)', Number(entityDetails.insights?.clicks || 0).toLocaleString()],
                          ['Link Clicks', Number(entityDetails.insights?.linkClicks || 0).toLocaleString()],
                          ['LP Views', Number(entityDetails.insights?.landingPageViews || 0).toLocaleString()],
                          ['CTR / CPC', `${Number(entityDetails.insights?.ctr || 0).toFixed(2)}% / ${formatMoney(entityDetails.insights?.cpc, accountCurrency)}`],
                          ['Add to Cart', Number(entityDetails.insights?.addToCart || 0).toLocaleString()],
                          ['Checkouts', Number(entityDetails.insights?.initiateCheckout || 0).toLocaleString()],
                          ['Messages', Number(entityDetails.insights?.messages || 0).toLocaleString()],
                          ['Purchases (CPA)', `${entityDetails.insights?.purchases || 0} (${formatMoney(entityDetails.insights?.cpa, accountCurrency)})`],
                        ].map(([label, val]) => (
                          <div key={label} className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                            <p className="text-[10px] font-medium text-slate-500">{label}</p>
                            <p className="mt-0.5 text-xs font-semibold text-slate-900 tabular-nums">
                              {val}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Ad Creative Preview */}
                    {entityDetails.creative && (
                      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                        <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Ad Creative Details
                        </h4>
                        <div className="flex flex-col gap-3 sm:flex-row">
                          {entityDetails.creative.thumbnailUrl && (
                            <img
                              src={entityDetails.creative.thumbnailUrl}
                              alt={entityDetails.name}
                              className="h-28 w-28 shrink-0 rounded-xl border border-slate-200 object-cover"
                            />
                          )}
                          <div className="min-w-0 space-y-1.5 text-xs">
                            {entityDetails.creative.headline && (
                              <p className="font-semibold text-slate-900">
                                {entityDetails.creative.headline}
                              </p>
                            )}
                            {entityDetails.creative.primaryText && (
                              <p className="whitespace-pre-line text-slate-600">
                                {entityDetails.creative.primaryText}
                              </p>
                            )}
                            {entityDetails.creative.destinationUrl && (
                              <p className="truncate font-mono text-[11px] text-indigo-600">
                                {entityDetails.creative.destinationUrl}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              {entityDetails.creative.callToAction && (
                                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                                  CTA: {entityDetails.creative.callToAction}
                                </span>
                              )}
                              {entityDetails.creative.previewUrl && (
                                <a
                                  href={entityDetails.creative.previewUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline"
                                >
                                  Preview on Meta <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Direct Edit Form */}
                    <form
                      onSubmit={handleSaveEntityEdit}
                      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4"
                    >
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Edit on Meta Ads Manager
                      </h4>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Name
                          </label>
                          <input
                            type="text"
                            required
                            value={editForm.name}
                            onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Status
                          </label>
                          <CustomSelect
                            value={editForm.status}
                            onChange={(v) => setEditForm((p) => ({ ...p, status: v }))}
                            options={[
                              { value: 'ACTIVE', label: 'ACTIVE (Running)' },
                              { value: 'PAUSED', label: 'PAUSED' },
                            ]}
                          />
                        </div>

                        {inspectTarget.entityType !== 'ads' && (
                          <div>
                            <div className="mb-1 flex items-center justify-between gap-2">
                              <label className="text-xs font-semibold text-slate-700">
                                {entityDetails.lifetimeBudget && !entityDetails.dailyBudget
                                  ? `Lifetime Budget (${accountCurrency})`
                                  : `Daily Budget (${accountCurrency})`}
                              </label>
                              <div className="flex gap-1">
                                {[-20, 20].map((pct) => (
                                  <button
                                    key={pct}
                                    type="button"
                                    onClick={() => {
                                      const field =
                                        entityDetails.lifetimeBudget && !entityDetails.dailyBudget
                                          ? 'lifetimeBudget'
                                          : 'dailyBudget';
                                      const cur = Number(editForm[field] || 0);
                                      if (cur > 0) {
                                        setEditForm((p) => ({
                                          ...p,
                                          [field]: String(
                                            Math.max(1, Number((cur * (1 + pct / 100)).toFixed(2)))
                                          ),
                                        }));
                                      }
                                    }}
                                    className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                                  >
                                    {pct > 0 ? `+${pct}%` : `${pct}%`}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <input
                              type="number"
                              min="1"
                              step="0.5"
                              value={
                                entityDetails.lifetimeBudget && !entityDetails.dailyBudget
                                  ? editForm.lifetimeBudget
                                  : editForm.dailyBudget
                              }
                              onChange={(e) => {
                                const field =
                                  entityDetails.lifetimeBudget && !entityDetails.dailyBudget
                                    ? 'lifetimeBudget'
                                    : 'dailyBudget';
                                setEditForm((p) => ({ ...p, [field]: e.target.value }));
                              }}
                              placeholder="Leave blank if managed at Campaign (CBO)"
                              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
                            />
                          </div>
                        )}

                        {inspectTarget.entityType === 'campaigns' && (
                          <>
                            <div className="sm:col-span-2">
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Bid Strategy
                              </label>
                              <CustomSelect
                                value={editForm.bidStrategy}
                                onChange={(v) => setEditForm((p) => ({ ...p, bidStrategy: v }))}
                                options={BID_STRATEGY_OPTIONS}
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Start Schedule
                              </label>
                              <input
                                type="datetime-local"
                                value={editForm.startTime}
                                onChange={(e) =>
                                  setEditForm((p) => ({ ...p, startTime: e.target.value }))
                                }
                                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                End Schedule (Optional)
                              </label>
                              <input
                                type="datetime-local"
                                value={editForm.stopTime}
                                onChange={(e) =>
                                  setEditForm((p) => ({ ...p, stopTime: e.target.value }))
                                }
                                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
                              />
                            </div>
                          </>
                        )}

                        {inspectTarget.entityType === 'adsets' && (
                          <>
                            {!entityDetails.dailyBudget && !entityDetails.lifetimeBudget && (
                              <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-[11px] text-indigo-800 sm:col-span-2">
                                Advantage+ Campaign Budget (CBO) enabled — budget is controlled at the Campaign level.
                              </div>
                            )}

                            <div>
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Optimization Goal
                              </label>
                              <CustomSelect
                                value={editForm.optimizationGoal}
                                onChange={(v) =>
                                  setEditForm((p) => ({ ...p, optimizationGoal: v }))
                                }
                                options={OPTIMIZATION_GOAL_OPTIONS}
                              />
                            </div>

                            <div>
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Gender
                              </label>
                              <CustomSelect
                                value={editForm.gender}
                                onChange={(v) => setEditForm((p) => ({ ...p, gender: v }))}
                                options={GENDER_OPTIONS}
                              />
                            </div>

                            <div>
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Countries (comma-separated ISO)
                              </label>
                              <input
                                type="text"
                                value={editForm.countries}
                                onChange={(e) =>
                                  setEditForm((p) => ({ ...p, countries: e.target.value }))
                                }
                                placeholder="BD"
                                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none"
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-700">
                                  Min Age
                                </label>
                                <input
                                  type="number"
                                  min="13"
                                  max="65"
                                  value={editForm.ageMin}
                                  onChange={(e) =>
                                    setEditForm((p) => ({ ...p, ageMin: e.target.value }))
                                  }
                                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-700">
                                  Max Age
                                </label>
                                <input
                                  type="number"
                                  min="18"
                                  max="65"
                                  value={editForm.ageMax}
                                  onChange={(e) =>
                                    setEditForm((p) => ({ ...p, ageMax: e.target.value }))
                                  }
                                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
                                />
                              </div>
                            </div>

                            <div className="sm:col-span-2">
                              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                                <label className="text-xs font-semibold text-slate-700">
                                  Placements
                                </label>
                                <div className="flex gap-1.5 text-[11px]">
                                  {[
                                    ['auto', 'Advantage+ (All)'],
                                    ['manual', 'Manual'],
                                  ].map(([mode, label]) => (
                                    <button
                                      key={mode}
                                      type="button"
                                      onClick={() =>
                                        setEditForm((p) => ({ ...p, placementMode: mode }))
                                      }
                                      className={`rounded-lg px-2.5 py-1 font-semibold ${
                                        editForm.placementMode === mode
                                          ? 'bg-indigo-600 text-white'
                                          : 'bg-slate-100 text-slate-600'
                                      }`}
                                    >
                                      {label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              {editForm.placementMode === 'manual' && (
                                <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                                  {PLACEMENT_PLATFORMS.map((pl) => {
                                    const checked = editForm.platforms.includes(pl.id);
                                    return (
                                      <label
                                        key={pl.id}
                                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700"
                                      >
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={(e) => {
                                            setEditForm((p) => ({
                                              ...p,
                                              platforms: e.target.checked
                                                ? [...p.platforms, pl.id]
                                                : p.platforms.filter((x) => x !== pl.id),
                                            }));
                                          }}
                                        />
                                        {pl.label}
                                      </label>
                                    );
                                  })}
                                </div>
                              )}
                            </div>

                            <div>
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Start Schedule
                              </label>
                              <input
                                type="datetime-local"
                                value={editForm.startTime}
                                onChange={(e) =>
                                  setEditForm((p) => ({ ...p, startTime: e.target.value }))
                                }
                                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                End Schedule (Optional)
                              </label>
                              <input
                                type="datetime-local"
                                value={editForm.stopTime}
                                onChange={(e) =>
                                  setEditForm((p) => ({ ...p, stopTime: e.target.value }))
                                }
                                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
                              />
                            </div>
                          </>
                        )}

                        {inspectTarget.entityType === 'ads' && (
                          <>
                            <div className="sm:col-span-2">
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Ad Headline
                              </label>
                              <input
                                type="text"
                                value={editForm.headline}
                                onChange={(e) =>
                                  setEditForm((p) => ({ ...p, headline: e.target.value }))
                                }
                                placeholder="Headline shown below creative"
                                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Link Description
                              </label>
                              <input
                                type="text"
                                value={editForm.description}
                                onChange={(e) =>
                                  setEditForm((p) => ({ ...p, description: e.target.value }))
                                }
                                placeholder="Short description below headline"
                                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Primary Text
                              </label>
                              <textarea
                                rows={3}
                                value={editForm.primaryText}
                                onChange={(e) =>
                                  setEditForm((p) => ({ ...p, primaryText: e.target.value }))
                                }
                                placeholder="Main caption / ad copy"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none"
                              />
                            </div>

                            <div>
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Destination URL
                              </label>
                              <input
                                type="url"
                                value={editForm.destinationUrl}
                                onChange={(e) =>
                                  setEditForm((p) => ({ ...p, destinationUrl: e.target.value }))
                                }
                                placeholder="https://..."
                                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none"
                              />
                            </div>

                            <div>
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Call To Action
                              </label>
                              <CustomSelect
                                value={editForm.callToAction}
                                onChange={(v) =>
                                  setEditForm((p) => ({ ...p, callToAction: v }))
                                }
                                options={CTA_OPTIONS}
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Image URL (Optional)
                              </label>
                              <input
                                type="url"
                                value={editForm.imageUrl}
                                onChange={(e) =>
                                  setEditForm((p) => ({ ...p, imageUrl: e.target.value }))
                                }
                                placeholder="https://..."
                                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none"
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className="mb-1 block text-xs font-semibold text-slate-700">
                                URL Parameters / UTM Tags
                              </label>
                              <input
                                type="text"
                                value={editForm.urlTags}
                                onChange={(e) =>
                                  setEditForm((p) => ({ ...p, urlTags: e.target.value }))
                                }
                                placeholder="utm_source=facebook&utm_medium=paid_social&utm_campaign={{campaign.name}}"
                                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none"
                              />
                            </div>
                          </>
                        )}
                      </div>

                      <div className="sticky bottom-0 -mx-5 -mb-5 flex justify-end gap-2 border-t border-slate-200 bg-white px-5 py-3">
                        <button
                          type="button"
                          onClick={() => setInspectTarget(null)}
                          className="h-9 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Close
                        </button>
                        <button
                          type="submit"
                          disabled={savingEntity}
                          className="h-9 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          {savingEntity ? 'Saving to Meta...' : 'Save Changes to Meta'}
                        </button>
                      </div>
                    </form>
                  </>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Budget Edit Modal */}
      {budgetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Edit {budgetModal.type === 'lifetime' ? 'Lifetime' : 'Daily'} Budget
              </h3>
              <button
                type="button"
                onClick={() => setBudgetModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveBudget} className="mt-4 space-y-4">
              <p className="text-xs text-slate-500">{budgetModal.name}</p>
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Amount ({accountCurrency})
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[-20, 20].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => {
                          const base = Number(budgetValue || 0);
                          if (base > 0) {
                            setBudgetValue(String(Math.max(1, Number((base * (1 + pct / 100)).toFixed(2)))));
                          }
                        }}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {pct > 0 ? `+${pct}%` : `${pct}%`}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="number"
                  min="1"
                  step="0.5"
                  required
                  value={budgetValue}
                  onChange={(e) => setBudgetValue(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBudgetModal(null)}
                  className="h-9 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBudget}
                  className="h-9 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {savingBudget ? 'Updating...' : 'Update Budget'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Campaign Launcher Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2.5 sm:p-4">
          <div className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:max-h-[90dvh]">
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Launch New Meta Ad Campaign
                </h3>
                <p className="text-xs text-slate-500">
                  Creates Campaign + Ad Set + Link Ad Creative directly in your Ad Account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleQuickCreate} className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Auto-fill from Store Landing Funnel (Optional)
                </label>
                <CustomSelect
                  value=""
                  onChange={(slug) => {
                    const f = activeFunnels.find((item) => item.slug === slug);
                    if (!f) return;
                    const origin = typeof window !== 'undefined' ? window.location.origin : '';
                    setCreateForm((p) => ({
                      ...p,
                      name: f.title,
                      headline: f.content?.hero?.headline || f.title,
                      primaryText: f.content?.hero?.subheadline || '',
                      destinationUrl: `${origin}/lp/${f.slug}`,
                      imageUrl: f.content?.hero?.heroImageUrl || '',
                    }));
                  }}
                  options={funnelOptions}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Campaign Name *
                </label>
                <input
                  type="text"
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Organic Honey Eid Offer"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Objective</label>
                <CustomSelect
                  value={createForm.objective}
                  onChange={(v) => setCreateForm((p) => ({ ...p, objective: v }))}
                  options={OBJECTIVE_OPTIONS}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Daily Budget ({accountCurrency}) *
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.5"
                  required
                  value={createForm.dailyBudget}
                  onChange={(e) => setCreateForm((p) => ({ ...p, dailyBudget: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Destination URL *
                </label>
                <input
                  type="url"
                  required
                  value={createForm.destinationUrl}
                  onChange={(e) => setCreateForm((p) => ({ ...p, destinationUrl: e.target.value }))}
                  placeholder="https://new.nakfulhouse.com/lp/your-funnel"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Ad Headline
                </label>
                <input
                  type="text"
                  value={createForm.headline}
                  onChange={(e) => setCreateForm((p) => ({ ...p, headline: e.target.value }))}
                  placeholder="Limited Time Offer — Order Now"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Call To Action
                </label>
                <CustomSelect
                  value={createForm.callToAction}
                  onChange={(v) => setCreateForm((p) => ({ ...p, callToAction: v }))}
                  options={CTA_OPTIONS}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Primary Ad Text
                </label>
                <textarea
                  rows={3}
                  value={createForm.primaryText}
                  onChange={(e) => setCreateForm((p) => ({ ...p, primaryText: e.target.value }))}
                  placeholder="Write your ad copy..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Ad Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={createForm.imageUrl}
                  onChange={(e) => setCreateForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  placeholder="https://new.nakfulhouse.com/uploads/..."
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 sm:col-span-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={createForm.status === 'ACTIVE'}
                    onChange={(e) =>
                      setCreateForm((p) => ({
                        ...p,
                        status: e.target.checked ? 'ACTIVE' : 'PAUSED',
                      }))
                    }
                  />
                  Publish immediately as ACTIVE (unchecked creates as PAUSED)
                </label>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingCampaign}
                    className="h-10 rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {creatingCampaign ? 'Creating...' : 'Create Campaign'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
