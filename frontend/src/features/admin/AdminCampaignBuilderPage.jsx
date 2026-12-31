import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Tag,
  Copy,
  ExternalLink,
  Pencil,
  Trash2,
  Play,
  Pause,
  CopyPlus,
  Search,
  Layers,
  TrendingUp,
  ShoppingBag,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { campaignApi } from '../../api/campaign.api';
import { adminApi } from '../../api/admin.api';
import {
  CAMPAIGN_RECIPES,
  CAMPAIGN_TYPES,
  getCampaignTheme,
  summarizeCampaignRules,
} from '../../utils/campaignThemes';
import { formatPrice } from '../../utils/formatPrice';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { CampaignEditorStudio } from './components/CampaignEditorStudio';

export function AdminCampaignBuilderPage() {
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();

  const [editingCampaign, setEditingCampaign] = useState(null); // null = list, {} = new, {...} = edit
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'campaigns'],
    queryFn: () => campaignApi.getAdminCampaigns(),
  });

  const { data: productsData } = useQuery({
    queryKey: ['admin', 'campaign-products'],
    queryFn: () => adminApi.getProducts({ limit: 100 }),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => adminApi.getCategories(),
  });

  const campaigns = useMemo(() => data?.campaigns || [], [data?.campaigns]);
  const stats = data?.stats || { total: 0, active: 0, totalOrders: 0, totalRevenue: 0 };
  const products = productsData?.products || [];

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          c.title.toLowerCase().includes(q) ||
          c.slug.toLowerCase().includes(q) ||
          c.campaignType.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [campaigns, statusFilter, searchQuery]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'campaigns'] });
    queryClient.invalidateQueries({ queryKey: ['campaigns', 'active'] });
  };

  const handleSaveCampaign = async (payload) => {
    setSaving(true);
    try {
      if (editingCampaign?._id) {
        await campaignApi.updateCampaign(editingCampaign._id, payload);
        toast.success('Campaign updated');
      } else {
        await campaignApi.createCampaign(payload);
        toast.success('Campaign created');
      }
      invalidateAll();
      setEditingCampaign(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save campaign');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (campaign) => {
    const nextStatus = campaign.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    try {
      await campaignApi.updateStatus(campaign._id, nextStatus);
      toast.success(`Campaign ${nextStatus === 'ACTIVE' ? 'activated' : 'paused'}`);
      invalidateAll();
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleDuplicate = async (campaign) => {
    try {
      await campaignApi.duplicateCampaign(campaign._id);
      toast.success('Campaign duplicated as Draft');
      invalidateAll();
    } catch {
      toast.error('Failed to duplicate campaign');
    }
  };

  const handleDelete = async (campaign) => {
    const ok = await confirm({
      title: 'Delete Campaign?',
      message: `Are you sure you want to delete "${campaign.title}"? Its landing page /campaign/${campaign.slug} will no longer be available.`,
      confirmText: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await campaignApi.deleteCampaign(campaign._id);
      toast.success('Campaign deleted');
      invalidateAll();
    } catch {
      toast.error('Failed to delete campaign');
    }
  };

  const handleCopyUrl = (slug) => {
    const fullUrl = `${window.location.origin}/campaign/${slug}`;
    navigator.clipboard?.writeText(fullUrl).then(
      () => toast.success('Campaign URL copied'),
      () => toast.success(`URL: /campaign/${slug}`)
    );
  };

  if (editingCampaign !== null) {
    return (
      <CampaignEditorStudio
        initialData={editingCampaign}
        products={products}
        categories={categories}
        onSave={handleSaveCampaign}
        onCancel={() => setEditingCampaign(null)}
        saving={saving}
      />
    );
  }

  return (
    <div className="min-w-0 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Campaign Builder
          </h1>
          <p className="text-xs text-slate-500">
            Build Discount, BOGO, Order Bump &amp; Conditional Nominal campaigns with custom rules, banners, countdowns, and ready-made themes
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditingCampaign({})}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" /> Create New Campaign
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          {
            label: 'Total Campaigns',
            val: stats.total,
            icon: Layers,
            tint: 'bg-indigo-50 text-indigo-600',
          },
          {
            label: 'Live Active',
            val: stats.active,
            icon: Tag,
            tint: 'bg-emerald-50 text-emerald-600',
          },
          {
            label: 'Campaign Orders',
            val: stats.totalOrders,
            icon: ShoppingBag,
            tint: 'bg-amber-50 text-amber-600',
          },
          {
            label: 'Campaign Revenue',
            val: formatPrice(stats.totalRevenue),
            icon: TrendingUp,
            tint: 'bg-rose-50 text-rose-600',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {kpi.label}
                </p>
                <p className="mt-1 truncate text-xl font-bold text-slate-900 sm:text-2xl">{kpi.val}</p>
              </div>
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${kpi.tint}`}>
                <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
            </div>
          );
        })}
      </div>

      {/* Quick Start Recipes */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              1-Click Campaign &amp; Logic Templates
            </h2>
            <p className="text-[11px] text-slate-500">
              Start immediately with pre-built logic rules &amp; ready-made themes
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {CAMPAIGN_RECIPES.map((recipe) => (
            <button
              key={recipe.id}
              type="button"
              onClick={() => setEditingCampaign(recipe.preset)}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition hover:border-indigo-400 hover:bg-indigo-50/40"
            >
              <div>
                <span className="inline-block rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-indigo-600 shadow-2xs">
                  {recipe.campaignType}
                </span>
                <p className="mt-2 text-xs font-bold text-slate-900">{recipe.name}</p>
                <p className="mt-1 text-[11px] text-slate-500">{recipe.bnHint}</p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600">
                Use Recipe <Plus className="h-3 w-3" />
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Campaigns List */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="no-scrollbar flex max-w-full flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:pb-0">
            {['ALL', 'ACTIVE', 'DRAFT', 'PAUSED', 'ENDED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === st
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search campaigns..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading campaigns...</div>
        ) : filteredCampaigns.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center">
            <Tag className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-700">No campaigns found</p>
            <p className="mt-1 text-xs text-slate-500">
              Create your first campaign or pick a 1-click recipe above.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredCampaigns.map((camp) => {
              const typeMeta = CAMPAIGN_TYPES.find((t) => t.id === camp.campaignType);
              const themeMeta = getCampaignTheme(camp.design?.themeId);
              const chips = summarizeCampaignRules(camp);

              return (
                <div
                  key={camp._id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-4 transition hover:border-slate-300 lg:flex-row lg:items-center"
                >
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{camp.title}</span>
                      <StatusBadge status={camp.status} />
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                        {typeMeta?.label || camp.campaignType}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: themeMeta.swatches[2] }}
                        />
                        {themeMeta.name}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {chips.length > 0 ? (
                        chips.map((chip) => (
                          <span
                            key={chip}
                            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700 border border-slate-200"
                          >
                            <ShieldCheck className="h-3 w-3 text-indigo-500" />
                            {chip}
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] text-slate-400">No extra logic guards</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                      <span className="max-w-full break-all font-mono text-slate-600">/campaign/{camp.slug}</span>
                      <span>Views: {camp.analytics?.views || 0}</span>
                      <span>Orders: {camp.analytics?.ordersCount || 0}</span>
                      <span>Revenue: {formatPrice(camp.analytics?.revenueGenerated || 0)}</span>
                      {camp.endsAt && (
                        <span>Ends: {new Date(camp.endsAt).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(camp)}
                      title={camp.status === 'ACTIVE' ? 'Pause' : 'Activate'}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:h-8"
                    >
                      {camp.status === 'ACTIVE' ? (
                        <>
                          <Pause className="h-3.5 w-3.5 text-amber-600" /> Pause
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5 text-emerald-600" /> Activate
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyUrl(camp.slug)}
                      title="Copy Landing Page URL"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 sm:h-8 sm:w-8"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>

                    <a
                      href={`/campaign/${camp.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      title="Open Campaign Page"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 sm:h-8 sm:w-8"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={() => setEditingCampaign(camp)}
                      title="Edit Campaign"
                      className="inline-flex h-9 items-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-indigo-600 sm:h-8"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDuplicate(camp)}
                      title="Duplicate Campaign"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 sm:h-8 sm:w-8"
                    >
                      <CopyPlus className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(camp)}
                      title="Delete Campaign"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-rose-500 hover:bg-rose-50 sm:h-8 sm:w-8"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
