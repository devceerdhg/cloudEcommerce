import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  Activity,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  RefreshCw,
  Search,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { CustomSelect } from '../../components/common/FormControls';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';

const CATEGORY_COLORS = {
  order: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  product: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  category: 'bg-teal-50 text-teal-700 border-teal-200',
  staff: 'bg-rose-50 text-rose-700 border-rose-200',
  user: 'bg-amber-50 text-amber-800 border-amber-200',
  settings: 'bg-slate-100 text-slate-700 border-slate-200',
  courier: 'bg-sky-50 text-sky-700 border-sky-200',
  coupon: 'bg-purple-50 text-purple-700 border-purple-200',
  campaign: 'bg-pink-50 text-pink-700 border-pink-200',
  tracking: 'bg-orange-50 text-orange-700 border-orange-200',
  auth: 'bg-slate-100 text-slate-600 border-slate-200',
};

const formatValue = (v) => {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
};

export function AdminActivityLogPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canExport = hasPermission(currentUser, 'activity.export');
  const [searchParams, setSearchParams] = useSearchParams();
  const [days, setDays] = useState(30);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [actorId, setActorId] = useState(searchParams.get('actorId') || '');
  const [systemFilter, setSystemFilter] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [expandedIds, setExpandedIds] = useState({});
  const [exporting, setExporting] = useState(false);

  const filterParams = {
    q: debouncedSearch,
    category,
    actorId,
    system: systemFilter,
    from,
    to,
    page,
    limit: 30,
  };

  const { data: stats } = useQuery({
    queryKey: ['admin', 'activity', 'stats', days],
    queryFn: () => adminApi.getActivityStats(days),
  });

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['admin', 'activity', 'list', filterParams],
    queryFn: () => adminApi.getActivity(filterParams),
    placeholderData: keepPreviousData,
  });

  const logs = data?.logs || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  const toggleExpand = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleActorSelect = (id) => {
    setActorId((prev) => (prev === id ? '' : id));
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (actorId === id || !id) next.delete('actorId');
    else next.set('actorId', id);
    setSearchParams(next, { replace: true });
  };

  const handleExportCsv = async () => {
    if (!canExport) return;
    setExporting(true);
    try {
      const blob = await adminApi.exportActivityCsv({
        q: debouncedSearch,
        category,
        actorId,
        system: systemFilter,
        from,
        to,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `activity-log-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Activity log exported');
    } catch {
      toast.error('Failed to export CSV');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-indigo-600" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Site-Wide Activity &amp; Audit Log
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Immutable WordPress-style audit trail tracking every order, product, staff, settings, and system edit with exact Before &rarr; After diffs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 text-xs">
            {[7, 30, 90].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`rounded-lg px-3 py-1 font-semibold transition ${
                  days === d ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {canExport && (
            <button
              type="button"
              disabled={exporting}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
          )}
        </div>
      </div>

      {/* Stats & Quick Actor/Category Chips */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Events ({days} Days)
          </p>
          <p className="mt-1 text-3xl font-bold text-slate-900 tabular-nums">
            {stats?.total ?? 0}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(stats?.byCategory || []).slice(0, 6).map((c) => (
              <button
                key={c.category}
                type="button"
                onClick={() => {
                  setCategory((prev) => (prev === c.category ? '' : c.category));
                  setPage(1);
                }}
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize transition ${
                  category === c.category
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : CATEGORY_COLORS[c.category] || 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {c.category}: {c.count}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-9">
          <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Most Active Admins &amp; Staff (Click to Filter)
          </p>
          {(stats?.byActor || []).length === 0 ? (
            <p className="py-4 text-xs text-slate-400">No user activity recorded yet in this period.</p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-4">
              {stats.byActor.map((actor) => {
                const selected = actorId === String(actor.id);
                return (
                  <button
                    key={actor.id}
                    type="button"
                    onClick={() => handleActorSelect(String(actor.id))}
                    className={`flex items-center justify-between rounded-xl border p-2.5 text-left text-xs transition ${
                      selected
                        ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600'
                        : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate font-semibold text-slate-900">{actor.name}</p>
                      <p className="truncate text-[10px] text-slate-500">
                        {actor.role} · {actor.count} actions
                      </p>
                    </div>
                    <User className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 sm:flex sm:flex-wrap sm:items-center">
        <div className="relative col-span-2 min-w-0 sm:min-w-[210px] sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search order #, product, user, IP or summary..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-8 pr-3 text-xs outline-none focus:border-indigo-400"
          />
        </div>

        <CustomSelect
          value={category}
          onChange={(v) => {
            setCategory(v);
            setPage(1);
          }}
          className="w-full sm:w-40"
          options={[
            { value: '', label: 'All Categories' },
            { value: 'order', label: 'Orders' },
            { value: 'product', label: 'Products' },
            { value: 'category', label: 'Categories' },
            { value: 'staff', label: 'Staff & RBAC' },
            { value: 'user', label: 'Customers' },
            { value: 'courier', label: 'Couriers' },
            { value: 'coupon', label: 'Coupons' },
            { value: 'campaign', label: 'Campaigns' },
            { value: 'tracking', label: 'Pixels/Tracking' },
            { value: 'settings', label: 'Settings' },
            { value: 'auth', label: 'Sign-Ins' },
          ]}
        />

        <CustomSelect
          value={systemFilter}
          onChange={(v) => {
            setSystemFilter(v);
            setPage(1);
          }}
          className="w-full sm:w-36"
          options={[
            { value: '', label: 'All Actors' },
            { value: 'false', label: 'Human Users' },
            { value: 'only', label: 'System / Gateway' },
          ]}
        />

        <input
          type="date"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700 outline-none sm:w-auto"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700 outline-none sm:w-auto"
        />

        {(category || actorId || systemFilter || from || to || search) && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('');
              setActorId('');
              setSystemFilter('');
              setFrom('');
              setTo('');
              setPage(1);
              setSearchParams({}, { replace: true });
            }}
            className="col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 sm:col-span-1 sm:w-auto"
          >
            Reset
          </button>
        )}
      </div>

      {/* Audit Timeline */}
      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading audit timeline...</div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">
            No audit events match your filters.
          </div>
        ) : (
          logs.map((log) => {
            const hasChanges = (log.changes || []).length > 0;
            const expanded = Boolean(expandedIds[log._id]);
            const catClass =
              CATEGORY_COLORS[log.category] || 'bg-slate-100 text-slate-700 border-slate-200';
            const initials = (log.actor?.name || 'SY')
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <div key={log._id} className="p-4 transition hover:bg-slate-50/50">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${
                        log.isSystem
                          ? 'bg-slate-500'
                          : log.actor?.role === 'ADMIN'
                            ? 'bg-indigo-600'
                            : log.actor?.role === 'STAFF'
                              ? 'bg-slate-900'
                              : 'bg-rose-600'
                      }`}
                    >
                      {initials}
                    </span>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-slate-900">
                          {log.actor?.name || 'System'}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                          {log.actor?.role || 'SYSTEM'}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize ${catClass}`}
                        >
                          {log.category}
                        </span>
                        {log.entityLabel && (
                          <span className="break-all rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                            {log.entityLabel}
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-medium text-slate-700">{log.summary}</p>

                      {log.meta?.note && (
                        <p className="rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1 text-[11px] text-amber-900">
                          Note: {log.meta.note}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex w-full flex-row flex-wrap items-center justify-between gap-1.5 pl-11 text-left text-[11px] text-slate-400 sm:w-auto sm:flex-col sm:items-end sm:pl-0 sm:text-right">
                    <span className="font-medium text-slate-600">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                    <div className="flex items-center gap-2">
                      {log.ip && <span className="font-mono text-[10px]">IP: {log.ip}</span>}
                      {hasChanges && (
                        <button
                          type="button"
                          onClick={() => toggleExpand(log._id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-indigo-600 hover:bg-indigo-50"
                        >
                          {log.changes.length} diff{log.changes.length > 1 ? 's' : ''}
                          {expanded ? (
                            <ChevronUp className="h-3 w-3" />
                          ) : (
                            <ChevronDown className="h-3 w-3" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expandable Field-Level Before -> After Diffs */}
                {hasChanges && expanded && (
                  <div className="mt-3 space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] sm:ml-11">
                    {log.changes.map((c, idx) => (
                      <div
                        key={idx}
                        className="grid gap-2 border-b border-slate-200/70 pb-1.5 last:border-0 last:pb-0 sm:grid-cols-12"
                      >
                        <span className="font-semibold text-slate-700 sm:col-span-3">
                          {c.label || c.field}
                        </span>
                        <div className="flex min-w-0 flex-wrap items-center gap-2 sm:col-span-9">
                          <span className="max-w-full break-all rounded bg-rose-50 px-2 py-0.5 font-mono text-rose-700 line-through">
                            {formatValue(c.from)}
                          </span>
                          <span className="text-slate-400">&rarr;</span>
                          <span className="max-w-full break-all rounded bg-emerald-50 px-2 py-0.5 font-mono font-semibold text-emerald-700">
                            {formatValue(c.to)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>
            Showing page <strong>{pagination.page}</strong> of{' '}
            <strong>{pagination.totalPages}</strong> ({pagination.total} events)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold hover:bg-slate-50 disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
