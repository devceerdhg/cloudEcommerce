import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowUpRight,
  Code2,
  Copy,
  CopyPlus,
  ExternalLink,
  Eye,
  LayoutTemplate,
  Package,
  Pause,
  Play,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  TrendingUp,
  SlidersHorizontal,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { funnelApi } from '../../api/funnel.api';
import {
  FUNNEL_NICHES,
  FUNNEL_TEMPLATES,
  createStarterFunnelDraft,
  getFunnelTemplate,
} from '../../utils/funnelTemplates';
import { formatPrice } from '../../utils/formatPrice';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { CustomSelect } from '../../components/common/FormControls';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';
import { FunnelCommerceModal } from './components/FunnelCommerceModal';
import { AiFunnelClonerModal } from './components/AiFunnelClonerModal';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'ACTIVE', label: 'Active Only' },
  { value: 'DRAFT', label: 'Drafts' },
  { value: 'PAUSED', label: 'Paused' },
];

function resolveFunnelThumb(f, tpl) {
  for (const sec of f.builderData?.sections || []) {
    for (const col of sec.columns || []) {
      for (const w of col.widgets || []) {
        if (w.widgetType === 'IMAGE' && w.content?.src) return w.content.src;
      }
    }
  }
  const pkgImg = f.packages?.[0]?.imageUrl;
  if (pkgImg) return pkgImg;
  const prod = f.packages?.[0]?.items?.[0]?.productId;
  if (prod && typeof prod === 'object') {
    const firstImg = prod.images?.find((i) => i?.isPrimary)?.url || prod.images?.[0]?.url || prod.images?.[0];
    if (typeof firstImg === 'string' && firstImg) return firstImg;
  }
  return f.content?.hero?.heroImageUrl || tpl?.starterContent?.hero?.heroImageUrl || '';
}

export function AdminFunnelsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const currentUser = useAuthStore((s) => s.user);
  const canCreateEdit = hasPermission(currentUser, 'funnels.create_edit');
  const canAiCloner = hasPermission(currentUser, 'funnels.ai_cloner');
  const canCommerceConfig = hasPermission(currentUser, 'funnels.commerce_config');
  const canPublishDelete = hasPermission(currentUser, 'funnels.publish_delete');

  const [commerceModalFunnel, setCommerceModalFunnel] = useState(null);
  const [showAiCloner, setShowAiCloner] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [nicheFilter, setNicheFilter] = useState('');
  const [galleryNiche, setGalleryNiche] = useState('ALL');
  const [showAllTemplates, setShowAllTemplates] = useState(false);

  const nicheFilterOptions = useMemo(
    () => [
      { value: '', label: 'All Categories' },
      ...FUNNEL_NICHES.filter((n) => n.id !== 'ALL').map((n) => ({
        value: n.id,
        label: n.label,
      })),
    ],
    []
  );

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'funnels', search, statusFilter, nicheFilter],
    queryFn: () =>
      funnelApi.getAdminFunnels({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        niche: nicheFilter || undefined,
      }),
  });

  const funnels = data?.funnels || [];
  const summary = data?.summary || {
    total: 0,
    active: 0,
    draft: 0,
    paused: 0,
    totalViews: 0,
    totalOrders: 0,
    totalRevenue: 0,
    conversionRate: 0,
  };

  const quickTemplates = useMemo(
    () =>
      galleryNiche === 'ALL'
        ? FUNNEL_TEMPLATES
        : FUNNEL_TEMPLATES.filter((t) => t.niche === galleryNiche),
    [galleryNiche]
  );

  const handleCreateFromTemplate = (templateId) => {
    setCommerceModalFunnel(createStarterFunnelDraft(templateId));
  };

  const handleToggleStatus = async (funnel) => {
    const nextStatus = funnel.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    if (nextStatus === 'ACTIVE' && (!funnel.packages || funnel.packages.length === 0)) {
      toast.error('Please add at least 1 product package before publishing live');
      setCommerceModalFunnel(funnel);
      return;
    }
    try {
      await funnelApi.updateFunnelStatus(funnel._id, nextStatus);
      toast.success(`Funnel ${nextStatus === 'ACTIVE' ? 'published live' : 'paused'}`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'funnels'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed');
    }
  };

  const handleDuplicate = async (funnel) => {
    try {
      const res = await funnelApi.duplicateFunnel(funnel._id);
      toast.success('Funnel duplicated as Draft');
      queryClient.invalidateQueries({ queryKey: ['admin', 'funnels'] });
      if (res?.funnel?._id) {
        navigate(`/admin/funnels/builder/${res.funnel._id}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Duplicate failed');
    }
  };

  const handleDelete = async (funnel) => {
    const ok = await confirm({
      title: 'Delete Landing Funnel?',
      description: `"${funnel.title}" (/lp/${funnel.slug}) and its exclusive uploaded images/assets will be permanently removed. Shared assets and existing orders remain untouched.`,
      confirmText: 'Delete Funnel',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      const res = await funnelApi.deleteFunnel(funnel._id);
      toast.success(res?.message || 'Funnel deleted');
      queryClient.invalidateQueries({ queryKey: ['admin', 'funnels'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const siteOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopyUrl = (slug) => {
    const url = `${siteOrigin}/lp/${slug}`;
    navigator.clipboard.writeText(url);
    toast.success(`Copied: ${url}`);
  };

  return (
    <div className="min-w-0 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C25972]">
            Visual Sales Funnels
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            Landing Pages &amp; Funnels
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Design conversion landing pages in our Visual Page Builder with dedicated bundle tiers, order bumps, and 1-step checkout.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canAiCloner && (
            <button
              type="button"
              onClick={() => setShowAiCloner(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E8CBD3] bg-[#F9EEF1] px-4 py-2.5 text-xs font-semibold text-[#1F171A] transition hover:border-[#C25972] hover:bg-[#F3E2E7] sm:text-sm"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#C25972]" /> AI Clone (URL / Screenshot)
            </button>
          )}
          {canCreateEdit && (
            <button
              type="button"
              onClick={() => handleCreateFromTemplate('organic-honey-pure')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1F171A] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#C25972] sm:text-sm"
            >
              <Plus className="h-4 w-4" /> New Funnel
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Funnels</span>
            <LayoutTemplate className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {summary.total}{' '}
            <span className="text-xs font-medium text-emerald-700">({summary.active} live)</span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Page Views</span>
            <Eye className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {Number(summary.totalViews || 0).toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Orders &amp; Conversion</span>
            <ShoppingBag className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {summary.totalOrders}{' '}
            <span className="text-xs font-medium text-slate-500">({summary.conversionRate}%)</span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Revenue</span>
            <TrendingUp className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {formatPrice(summary.totalRevenue || 0)}
          </p>
        </div>
      </div>

      {/* Starter Templates */}
      {canCreateEdit && (
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
              Visual Builder Starter Templates ({FUNNEL_TEMPLATES.length})
            </h2>
            <p className="text-xs text-slate-500">
              Pick a niche starter layout — every section opens inside our drag-and-drop Visual Page Builder with the Funnel Checkout widget pre-connected.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {FUNNEL_NICHES.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setGalleryNiche(n.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  galleryNiche === n.id
                    ? 'bg-[#1F171A] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {n.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-5">
          {quickTemplates
            .slice(0, galleryNiche === 'ALL' && !showAllTemplates ? 10 : 20)
            .map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleCreateFromTemplate(tpl.id)}
                className="group flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition hover:border-[#C25972] hover:bg-white"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600">
                      {tpl.layoutLabel}
                    </span>
                    <div className="flex items-center gap-1">
                      <span
                        className="h-2.5 w-5 rounded-full"
                        style={{ backgroundColor: tpl.swatches[2] || tpl.swatches[0] }}
                      />
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/10"
                        style={{ backgroundColor: tpl.swatches[0] }}
                      />
                    </div>
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-slate-900">{tpl.name}</p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                    {tpl.description}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#C25972]">
                  Start in Visual Builder
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </button>
            ))}
        </div>

        {galleryNiche === 'ALL' && quickTemplates.length > 10 && (
          <div className="mt-3.5 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAllTemplates((v) => !v)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              {showAllTemplates
                ? 'Show fewer templates'
                : `View all ${quickTemplates.length} templates`}
            </button>
          </div>
        )}
      </div>
      )}

      {/* Filters & Existing Funnels Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 sm:px-5">
          <div className="relative w-full sm:max-w-sm sm:flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by funnel title or slug..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none focus:border-[#C25972] focus:bg-white sm:text-sm"
            />
          </div>

          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            <CustomSelect
              value={statusFilter}
              onChange={setStatusFilter}
              options={STATUS_FILTER_OPTIONS}
              className="w-full sm:w-40"
            />
            <CustomSelect
              value={nicheFilter}
              onChange={setNicheFilter}
              options={nicheFilterOptions}
              className="w-full sm:w-44"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3].map((k) => (
              <div key={k} className="h-16 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : funnels.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <LayoutTemplate className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-base font-semibold text-slate-800">No Landing Funnels Yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Select any starter template above or click “New Funnel” to build your first landing page.
            </p>
          </div>
        ) : (
          <>
          {/* Mobile Cards */}
          <div className="divide-y divide-slate-100 md:hidden">
            {funnels.map((f) => {
              const tpl = getFunnelTemplate(f.templateId);
              const thumb = resolveFunnelThumb(f, tpl);
              const pkgCount = f.packages?.length || 0;
              const bumpCount = f.orderBumps?.length || 0;
              const conv =
                f.analytics?.views > 0
                  ? ((f.analytics.ordersCount / f.analytics.views) * 100).toFixed(1)
                  : '0.0';

              return (
                <div key={f._id} className="space-y-3 p-4 text-xs">
                  <div className="flex items-start gap-3">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={f.title}
                        className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
                        <LayoutTemplate className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-slate-900">{f.title}</span>
                        <StatusBadge status={f.status} />
                        {f.renderMode === 'raw_html' && (
                          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                            HTML
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 break-all text-[11px] text-slate-500">
                        <a
                          href={`/lp/${f.slug}${f.status !== 'ACTIVE' ? '?preview=1' : ''}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-[#C25972] hover:underline"
                        >
                          /lp/{f.slug}
                        </a>
                        {' · '}
                        {pkgCount} pkg · {bumpCount} bump
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center tabular-nums">
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-slate-400">Views</p>
                      <p className="mt-0.5 font-bold text-slate-800">
                        {Number(f.analytics?.views || 0).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-slate-400">Orders</p>
                      <p className="mt-0.5 font-bold text-slate-800">
                        {f.analytics?.ordersCount || 0}{' '}
                        <span className="text-[10px] font-medium text-emerald-700">({conv}%)</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-slate-400">Revenue</p>
                      <p className="mt-0.5 font-bold text-slate-900">
                        {formatPrice(f.analytics?.revenueGenerated || 0)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canCreateEdit && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            f.renderMode === 'raw_html'
                              ? `/admin/funnels/html-editor/${f._id}`
                              : `/admin/funnels/builder/${f._id}`
                          )
                        }
                        className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1F171A] px-3 text-xs font-semibold text-white transition hover:bg-[#C25972]"
                      >
                        {f.renderMode === 'raw_html' ? (
                          <><Code2 className="h-3.5 w-3.5" /> HTML Editor</>
                        ) : (
                          <><LayoutTemplate className="h-3.5 w-3.5" /> Builder</>
                        )}
                      </button>
                    )}

                    {canCommerceConfig && (
                      <button
                        type="button"
                        onClick={() => setCommerceModalFunnel(f)}
                        className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition ${
                          pkgCount === 0
                            ? 'border-amber-300 bg-amber-50 text-amber-900'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      >
                        <Package className="h-3.5 w-3.5" /> Packages ({pkgCount})
                      </button>
                    )}

                    {canPublishDelete && (
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(f)}
                        className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border px-3 text-xs font-semibold transition ${
                          f.status === 'ACTIVE'
                            ? 'border-amber-200 bg-amber-50 text-amber-800'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        }`}
                      >
                        {f.status === 'ACTIVE' ? (
                          <><Pause className="h-3.5 w-3.5" /> Pause</>
                        ) : (
                          <><Play className="h-3.5 w-3.5" /> Live</>
                        )}
                      </button>
                    )}

                    <div className="flex w-full items-center justify-end gap-1.5 border-t border-slate-100 pt-2">
                      <button
                        type="button"
                        onClick={() => handleCopyUrl(f.slug)}
                        title="Copy Live Funnel Link"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <a
                        href={`/lp/${f.slug}${f.status !== 'ACTIVE' ? '?preview=1' : ''}`}
                        target="_blank"
                        rel="noreferrer"
                        title="Open Landing Page"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      {canCreateEdit && (
                        <button
                          type="button"
                          onClick={() => handleDuplicate(f)}
                          title="Duplicate Funnel"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600"
                        >
                          <CopyPlus className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {canPublishDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(f)}
                          title="Delete Funnel"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Funnel</th>
                  <th className="px-4 py-3 text-right">Views</th>
                  <th className="px-4 py-3 text-right">Orders</th>
                  <th className="px-4 py-3 text-right">Revenue</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {funnels.map((f) => {
                  const tpl = getFunnelTemplate(f.templateId);
                  const thumb = resolveFunnelThumb(f, tpl);
                  const pkgCount = f.packages?.length || 0;
                  const bumpCount = f.orderBumps?.length || 0;
                  const conv =
                    f.analytics?.views > 0
                      ? ((f.analytics.ordersCount / f.analytics.views) * 100).toFixed(1)
                      : '0.0';

                  return (
                    <tr key={f._id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={f.title}
                              className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
                              <LayoutTemplate className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {canCreateEdit ? (
                                f.renderMode === 'raw_html' ? (
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/admin/funnels/html-editor/${f._id}`)}
                                    className="truncate text-sm font-semibold text-slate-900 hover:text-[#C25972]"
                                  >
                                    {f.title}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/admin/funnels/builder/${f._id}`)}
                                    className="truncate text-sm font-semibold text-slate-900 hover:text-[#C25972]"
                                  >
                                    {f.title}
                                  </button>
                                )
                              ) : (
                                <span className="truncate text-sm font-semibold text-slate-900">
                                  {f.title}
                                </span>
                              )}
                              <StatusBadge status={f.status} />
                              {f.renderMode === 'raw_html' && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                                  Standalone HTML
                                </span>
                              )}
                              {pkgCount === 0 && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                  <AlertCircle className="h-3 w-3" /> Add products
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">
                              <a
                                href={`/lp/${f.slug}${f.status !== 'ACTIVE' ? '?preview=1' : ''}`}
                                target="_blank"
                                rel="noreferrer"
                                className="font-mono text-[#C25972] hover:underline"
                              >
                                {siteOrigin}/lp/{f.slug}
                              </a>
                              {' · '}
                              {pkgCount} package{pkgCount === 1 ? '' : 's'}
                              {' · '}
                              {bumpCount} bump{bumpCount === 1 ? '' : 's'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-right font-semibold text-slate-800 tabular-nums">
                        {Number(f.analytics?.views || 0).toLocaleString()}
                      </td>

                      <td className="px-4 py-3.5 text-right tabular-nums">
                        <span className="font-semibold text-slate-800">
                          {f.analytics?.ordersCount || 0}
                        </span>{' '}
                        <span className="text-[11px] font-medium text-emerald-700">({conv}%)</span>
                      </td>

                      <td className="px-4 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                        {formatPrice(f.analytics?.revenueGenerated || 0)}
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {canCreateEdit && (
                            f.renderMode === 'raw_html' ? (
                              <button
                                type="button"
                                onClick={() => navigate(`/admin/funnels/html-editor/${f._id}`)}
                                title="Edit in HTML Page Studio"
                                className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#1F171A] px-3 text-xs font-semibold text-white transition hover:bg-[#C25972]"
                              >
                                <Code2 className="h-3.5 w-3.5" /> HTML Editor
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => navigate(`/admin/funnels/builder/${f._id}`)}
                                title="Design in Visual Page Builder"
                                className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#1F171A] px-3 text-xs font-semibold text-white transition hover:bg-[#C25972]"
                              >
                                <LayoutTemplate className="h-3.5 w-3.5" /> Visual Builder
                              </button>
                            )
                          )}

                          {canCommerceConfig && (
                            <button
                              type="button"
                              onClick={() => setCommerceModalFunnel(f)}
                              title="Configure Packages, Order Bumps & Shipping"
                              className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition ${
                                pkgCount === 0
                                  ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <Package className="h-3.5 w-3.5" /> Packages ({pkgCount})
                            </button>
                          )}

                          {canPublishDelete && (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(f)}
                              title={f.status === 'ACTIVE' ? 'Pause Funnel' : 'Publish Funnel Live'}
                              className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition ${
                                f.status === 'ACTIVE'
                                  ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              }`}
                            >
                              {f.status === 'ACTIVE' ? (
                                <Pause className="h-3.5 w-3.5" />
                              ) : (
                                <Play className="h-3.5 w-3.5" />
                              )}
                              {f.status === 'ACTIVE' ? 'Pause' : 'Live'}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleCopyUrl(f.slug)}
                            title="Copy Live Funnel Link"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>

                          <a
                            href={`/lp/${f.slug}${f.status !== 'ACTIVE' ? '?preview=1' : ''}`}
                            target="_blank"
                            rel="noreferrer"
                            title="Open Landing Page"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>

                          {canCreateEdit && (
                            <button
                              type="button"
                              onClick={() => handleDuplicate(f)}
                              title="Duplicate Funnel & Open in Builder"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                            >
                              <CopyPlus className="h-3.5 w-3.5" />
                            </button>
                          )}

                          {canPublishDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(f)}
                              title="Delete Funnel"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-600 transition hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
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

      {/* Unified Packages, Order Bumps & Checkout Modal */}
      <FunnelCommerceModal
        open={Boolean(commerceModalFunnel) && (canCommerceConfig || canCreateEdit)}
        onClose={() => setCommerceModalFunnel(null)}
        initialFunnel={commerceModalFunnel}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ['admin', 'funnels'] });
        }}
        onOpenBuilder={(saved) => {
          setCommerceModalFunnel(null);
          if (saved?._id && canCreateEdit) {
            navigate(`/admin/funnels/builder/${saved._id}`);
          }
        }}
      />
      <AiFunnelClonerModal
        open={showAiCloner && canAiCloner}
        onClose={() => setShowAiCloner(false)}
        onCreateFunnel={(created, warnings) => {
          setShowAiCloner(false);
          queryClient.invalidateQueries({ queryKey: ['admin', 'funnels'] });
          if (created?.renderMode === 'raw_html') {
            if (created._id) {
              navigate(`/admin/funnels/html-editor/${created._id}`);
            }
            return;
          }
          if (created?._id) {
            navigate(`/admin/funnels/builder/${created._id}`, {
              state: { aiWarnings: warnings || [] },
            });
          }
        }}
      />
    </div>
  );
}
