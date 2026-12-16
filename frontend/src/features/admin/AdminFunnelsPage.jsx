import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Copy,
  CopyPlus,
  ExternalLink,
  Eye,
  LayoutTemplate,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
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
import { useConfirm } from '../../components/common/ConfirmDialog';
import { FunnelEditorStudio } from './components/FunnelEditorStudio';

export function AdminFunnelsPage() {
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();

  const [editingFunnel, setEditingFunnel] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [nicheFilter, setNicheFilter] = useState('');
  const [galleryNiche, setGalleryNiche] = useState('ALL');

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
    setEditingFunnel(createStarterFunnelDraft(templateId));
  };

  const handleToggleStatus = async (funnel) => {
    const nextStatus = funnel.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    try {
      await funnelApi.updateFunnelStatus(funnel._id, nextStatus);
      toast.success(`Funnel ${nextStatus === 'ACTIVE' ? 'activated' : 'paused'}`);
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
      setEditingFunnel(res.funnel);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Duplicate failed');
    }
  };

  const handleDelete = async (funnel) => {
    const ok = await confirm({
      title: 'Delete Landing Funnel?',
      description: `"${funnel.title}" (/lp/${funnel.slug}) will be permanently removed. Existing orders remain untouched.`,
      confirmText: 'Delete Funnel',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await funnelApi.deleteFunnel(funnel._id);
      toast.success('Funnel deleted');
      queryClient.invalidateQueries({ queryKey: ['admin', 'funnels'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const handleCopyUrl = (slug) => {
    const url = `${window.location.origin}/lp/${slug}`;
    navigator.clipboard.writeText(url);
    toast.success(`Copied: /lp/${slug}`);
  };

  if (editingFunnel) {
    return (
      <FunnelEditorStudio
        initialFunnel={editingFunnel}
        onBack={() => {
          setEditingFunnel(null);
          queryClient.invalidateQueries({ queryKey: ['admin', 'funnels'] });
        }}
        onSaved={(saved) => {
          setEditingFunnel(saved);
          queryClient.invalidateQueries({ queryKey: ['admin', 'funnels'] });
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200/80 pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
            Sales Funnels
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">
            Landing Pages &amp; Funnels
          </h1>
          <p className="mt-1 text-xs text-zinc-500 sm:text-sm">
            Build high-converting product &amp; bundle pages with inline Order Bumps and 20 templates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleCreateFromTemplate('organic-honey-pure')}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800 sm:text-sm"
        >
          <Plus className="h-4 w-4" /> New Funnel
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-zinc-200/90 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Total / Active Funnels</span>
            <LayoutTemplate className="h-4 w-4 text-zinc-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">
            {summary.total}{' '}
            <span className="text-xs font-medium text-emerald-700">({summary.active} Live)</span>
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200/90 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Funnel Views</span>
            <Eye className="h-4 w-4 text-zinc-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">
            {Number(summary.totalViews || 0).toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200/90 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Orders &amp; Conversion</span>
            <ShoppingBag className="h-4 w-4 text-zinc-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">
            {summary.totalOrders}{' '}
            <span className="text-xs font-medium text-zinc-600">({summary.conversionRate}%)</span>
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200/90 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Funnel Revenue</span>
            <TrendingUp className="h-4 w-4 text-zinc-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">
            {formatPrice(summary.totalRevenue || 0)}
          </p>
        </div>
      </div>

      {/* Quick-Start 20 Niche Templates */}
      <div className="rounded-xl border border-zinc-200/90 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-900 sm:text-base">
              <Sparkles className="h-4 w-4 text-zinc-500" /> Templates (20 Designs)
            </h2>
            <p className="text-xs text-zinc-500">
              Choose a niche starter layout and customize packages, copy, and checkout.
            </p>
          </div>
          <div className="flex flex-wrap gap-1">
            {FUNNEL_NICHES.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setGalleryNiche(n.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                  galleryNiche === n.id
                    ? 'bg-zinc-900 text-white'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                }`}
              >
                {n.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-5">
          {quickTemplates.slice(0, galleryNiche === 'ALL' ? 10 : 20).map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleCreateFromTemplate(tpl.id)}
              className="group flex flex-col justify-between rounded-xl border border-zinc-200 bg-zinc-50/60 p-3.5 text-left transition hover:border-zinc-400 hover:bg-white"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-white px-2 py-0.5 text-[10px] font-medium text-zinc-600 ring-1 ring-zinc-200">
                    {tpl.layoutLabel}
                  </span>
                  <div className="flex gap-1">
                    {tpl.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="h-2.5 w-2.5 rounded-full border border-black/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-2.5 text-sm font-semibold text-zinc-900">
                  {tpl.name}
                </p>
                <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">{tpl.description}</p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-900">
                Use This Design <Plus className="h-3 w-3" />
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Filters & Existing Funnels List */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search funnels by name or slug..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-rose-400 focus:bg-white sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="DRAFT">Drafts</option>
              <option value="PAUSED">Paused</option>
            </select>
            <select
              value={nicheFilter}
              onChange={(e) => setNicheFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="">All Niches</option>
              {FUNNEL_NICHES.filter((n) => n.id !== 'ALL').map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="mt-6 space-y-3">
            {[1, 2, 3].map((k) => (
              <div key={k} className="h-20 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : funnels.length === 0 ? (
          <div className="py-14 text-center">
            <LayoutTemplate className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-base font-bold text-slate-800">No Landing Funnels Yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Pick one of the 20 niche designs above or click “Create New Funnel” to launch your first CartFlows-style sales page.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {funnels.map((f) => {
              const tpl = getFunnelTemplate(f.templateId);
              const thumb = f.content?.hero?.heroImageUrl || tpl.starterContent?.hero?.heroImageUrl;
              const conv =
                f.analytics?.views > 0
                  ? ((f.analytics.ordersCount / f.analytics.views) * 100).toFixed(1)
                  : '0.0';

              return (
                <div
                  key={f._id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 p-3.5 transition hover:border-slate-300"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    {thumb && (
                      <img
                        src={thumb}
                        alt={f.title}
                        className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                          {f.title}
                        </h3>
                        <StatusBadge status={f.status} />
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        <span className="font-mono text-rose-700">/lp/{f.slug}</span> · {tpl.name} ·{' '}
                        {f.packages?.length || 0} packages · {f.orderBumps?.length || 0} bumps
                      </p>
                    </div>
                  </div>

                  {/* Funnel Metrics */}
                  <div className="flex items-center gap-5 text-xs">
                    <div>
                      <p className="text-slate-400">Views</p>
                      <p className="font-bold text-slate-800">{f.analytics?.views || 0}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">Orders</p>
                      <p className="font-bold text-slate-800">
                        {f.analytics?.ordersCount || 0}{' '}
                        <span className="text-[11px] font-medium text-emerald-700">({conv}%)</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Revenue</p>
                      <p className="font-bold text-slate-900">
                        {formatPrice(f.analytics?.revenueGenerated || 0)}
                      </p>
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(f)}
                      title={f.status === 'ACTIVE' ? 'Pause Funnel' : 'Activate Funnel'}
                      className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                        f.status === 'ACTIVE'
                          ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      }`}
                    >
                      {f.status === 'ACTIVE' ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {f.status === 'ACTIVE' ? 'Pause' : 'Live'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyUrl(f.slug)}
                      title="Copy Live Funnel Link"
                      className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>

                    <a
                      href={`/lp/${f.slug}${f.status !== 'ACTIVE' ? '?preview=1' : ''}`}
                      target="_blank"
                      rel="noreferrer"
                      title="Open Landing Page"
                      className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={() => setEditingFunnel(f)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDuplicate(f)}
                      title="Duplicate Funnel"
                      className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 px-2.5 text-slate-700 hover:bg-slate-50"
                    >
                      <CopyPlus className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(f)}
                      title="Delete Funnel"
                      className="inline-flex h-8 items-center justify-center rounded-lg border border-rose-200 px-2.5 text-rose-600 hover:bg-rose-50"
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
