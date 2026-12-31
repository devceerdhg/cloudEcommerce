import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  MessageCircle,
  Phone,
  Search,
  Tag,
  UserCog,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { CustomSelect } from '../../components/common/FormControls';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useAuthStore } from '../../store/authStore';
import { formatPrice } from '../../utils/formatPrice';
import { hasAnyPermission, hasPermission } from '../../utils/permissions';
import { Customer360Drawer, buildWhatsAppLink } from './components/Customer360Drawer';

function maskPhone(phone) {
  const s = String(phone || '').trim();
  if (!s) return '';
  if (s.length <= 5) return '•••••';
  return `${s.slice(0, 3)}${'•'.repeat(Math.max(3, s.length - 5))}${s.slice(-2)}`;
}

function maskEmail(email) {
  const s = String(email || '').trim();
  if (!s) return '';
  const [local, domain] = s.split('@');
  if (!domain) return '•••••';
  return `${local.slice(0, Math.min(2, local.length))}•••@${domain}`;
}

const SEGMENT_TABS = [
  { id: 'ALL', label: 'All Customers' },
  { id: 'VIP', label: 'VIP' },
  { id: 'REPEAT', label: 'Repeat' },
  { id: 'NEW', label: 'New' },
  { id: 'AT_RISK', label: 'At Risk' },
  { id: 'GUEST', label: 'Guest Buyers' },
  { id: 'HIGH_RISK', label: 'High Risk' },
];

const SORT_OPTIONS = [
  { value: 'spend', label: 'Top Lifetime Spend' },
  { value: 'orders', label: 'Most Orders' },
  { value: 'recent', label: 'Most Recent Order' },
  { value: 'success_asc', label: 'Lowest Delivery Success' },
];

const SEGMENT_BADGES = {
  VIP: 'bg-amber-50 text-amber-800 border-amber-200',
  REPEAT: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  NEW: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  AT_RISK: 'bg-orange-50 text-orange-800 border-orange-200',
  LEAD: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function AdminUsersPage() {
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const [segment, setSegment] = useState('ALL');
  const [sortBy, setSortBy] = useState('spend');
  const [tagFilter, setTagFilter] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);

  const [selectedKeys, setSelectedKeys] = useState([]);
  const [bulkTagInput, setBulkTagInput] = useState('');
  const [activeCustomerKey, setActiveCustomerKey] = useState(null);

  const canEditCustomers = hasPermission(currentUser, 'customers.edit');
  const canExportCustomers = hasPermission(currentUser, 'customers.export_delete');
  const canViewPii = hasPermission(currentUser, 'customers.view_unmasked_pii');
  const canManageStaff = hasAnyPermission(currentUser, ['staff.view', 'roles.view']);

  const { data, isLoading } = useQuery({
    queryKey: ['crm', 'customers', segment, sortBy, tagFilter, debouncedSearch, page],
    queryFn: () =>
      adminApi.getCrmCustomers({
        segment,
        sortBy,
        tag: tagFilter,
        q: debouncedSearch,
        page,
        limit: 20,
      }),
    placeholderData: keepPreviousData,
  });

  const customers = data?.customers || [];
  const stats = data?.stats || {
    totalCustomers: 0,
    registeredCount: 0,
    guestCount: 0,
    vipCount: 0,
    atRiskCount: 0,
    highRiskCount: 0,
  };
  const allTags = data?.allTags || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  const toggleSelect = (key) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const toggleSelectAll = () => {
    if (customers.length > 0 && selectedKeys.length === customers.length) {
      setSelectedKeys([]);
    } else {
      setSelectedKeys(customers.map((c) => c.customerKey));
    }
  };

  const handleBulkTag = async () => {
    const clean = bulkTagInput.trim();
    if (!clean || selectedKeys.length === 0) return;
    try {
      const res = await adminApi.bulkTagCrmCustomers({
        customerKeys: selectedKeys,
        tag: clean,
        action: 'add',
      });
      toast.success(`Tagged ${res.updated} customer(s)`);
      setBulkTagInput('');
      setSelectedKeys([]);
      queryClient.invalidateQueries({ queryKey: ['crm', 'customers'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Bulk tag failed');
    }
  };

  const handleExportCsv = () => {
    if (!canExportCustomers || customers.length === 0) return;
    const headers = [
      'Name',
      'Phone',
      'Email',
      'Type',
      'Segment',
      'RiskLevel',
      'Orders',
      'DeliverySuccessPct',
      'LifetimeSpend',
      'Cities',
      'Tags',
    ];
    const rows = customers.map((c) => [
      `"${String(c.name || '').replace(/"/g, '""')}"`,
      `"${canViewPii ? (c.phone || '') : maskPhone(c.phone)}"`,
      `"${canViewPii ? (c.email || '') : maskEmail(c.email)}"`,
      c.isRegistered ? 'Registered' : 'Guest',
      c.segment,
      c.riskLevel,
      c.totalOrders,
      c.deliverySuccessRate,
      c.lifetimeSpend,
      `"${(c.cities || []).join(', ')}"`,
      `"${(c.tags || []).join(', ')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `crm-customers-${segment.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CRM customers exported');
  };

  return (
    <div className="min-w-0 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Unified Customer CRM
          </h1>
          <p className="text-xs text-slate-500">
            360° profiles merging registered &amp; guest buyers · Delivery success, risk &amp; VIP rewards
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canExportCustomers && (
            <button
              type="button"
              disabled={customers.length === 0}
              onClick={handleExportCsv}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          )}
          {canManageStaff && (
            <Link
              to="/admin/staff"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
            >
              <UserCog className="h-3.5 w-3.5" /> Manage Team &amp; Staff &rarr;
            </Link>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setSegment('ALL');
            setPage(1);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-slate-300"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Total Customers
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">{stats.totalCustomers}</p>
          <p className="text-[10px] text-slate-400">
            {stats.registeredCount} Registered · {stats.guestCount} Guest
          </p>
        </button>
        <button
          type="button"
          onClick={() => {
            setSegment('VIP');
            setPage(1);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-amber-300"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">
            VIP Buyers
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">{stats.vipCount}</p>
        </button>
        <button
          type="button"
          onClick={() => {
            setSegment('AT_RISK');
            setPage(1);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-orange-300"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-orange-600">
            At-Risk (Dormant)
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">{stats.atRiskCount}</p>
        </button>
        <button
          type="button"
          onClick={() => {
            setSegment('HIGH_RISK');
            setPage(1);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-rose-300"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-600">
            High Risk / Blocked
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">{stats.highRiskCount}</p>
        </button>
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          {SEGMENT_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSegment(t.id);
                setPage(1);
              }}
              className={`min-h-[34px] shrink-0 rounded-xl px-3 py-1 text-xs font-semibold transition ${
                segment === t.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:min-w-[220px] sm:flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, phone, email, city, or tag..."
              className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
          {allTags.length > 0 && (
            <CustomSelect
              value={tagFilter}
              onChange={(val) => {
                setTagFilter(val);
                setPage(1);
              }}
              className="w-full sm:w-40"
              options={[
                { value: '', label: 'All Tags' },
                ...allTags.map((tg) => ({ value: tg, label: tg })),
              ]}
            />
          )}
          <CustomSelect
            value={sortBy}
            onChange={(val) => {
              setSortBy(val);
              setPage(1);
            }}
            className="w-full sm:w-48"
            options={SORT_OPTIONS}
          />
        </div>
      </div>

      {/* Bulk Tag Bar */}
      {canEditCustomers && selectedKeys.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs">
          <span className="font-semibold text-indigo-900">
            {selectedKeys.length} customer(s) selected
          </span>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <input
              value={bulkTagInput}
              onChange={(e) => setBulkTagInput(e.target.value)}
              placeholder="Tag name (e.g. VIP)"
              className="min-h-[34px] min-w-0 flex-1 rounded-xl border border-indigo-200 bg-white px-3"
            />
            <button
              type="button"
              onClick={handleBulkTag}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3.5 font-semibold text-white hover:bg-indigo-600"
            >
              <Tag className="h-3.5 w-3.5" /> Apply Tag
            </button>
          </div>
        </div>
      )}

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {canEditCustomers && customers.length > 0 && (
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs">
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={customers.length > 0 && selectedKeys.length === customers.length}
                onChange={toggleSelectAll}
              />
              Select All ({customers.length})
            </label>
          </div>
        )}
        {isLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            Loading customers...
          </div>
        ) : customers.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            <Users className="mx-auto mb-2 h-7 w-7 text-slate-300" />
            No customers found.
          </div>
        ) : (
          customers.map((c) => (
            <div
              key={c.customerKey}
              onClick={() => setActiveCustomerKey(c.customerKey)}
              className={`space-y-2.5 rounded-2xl border p-4 text-xs transition ${
                selectedKeys.includes(c.customerKey)
                  ? 'border-indigo-300 bg-indigo-50/50'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2.5">
                  {canEditCustomers && (
                    <label
                      onClick={(e) => e.stopPropagation()}
                      className="-m-1.5 flex h-8 w-8 shrink-0 items-center justify-center p-1.5"
                    >
                      <input
                        type="checkbox"
                        checked={selectedKeys.includes(c.customerKey)}
                        onChange={() => toggleSelect(c.customerKey)}
                      />
                    </label>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900">{c.name}</p>
                    <p className="truncate font-mono text-[11px] text-slate-500">
                      {canViewPii ? (c.phone || c.email) : (maskPhone(c.phone) || maskEmail(c.email))}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                    SEGMENT_BADGES[c.segment] || SEGMENT_BADGES.NEW
                  }`}
                >
                  {c.segment}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                <span>
                  {c.totalOrders} orders ({c.deliverySuccessRate}% success)
                </span>
                <span className="font-bold text-slate-900 tabular-nums">{formatPrice(c.lifetimeSpend)}</span>
              </div>
              {canViewPii && c.phone && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5"
                >
                  <a
                    href={`tel:${c.phone}`}
                    title="Call customer"
                    aria-label="Call customer"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-indigo-600"
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                  <a
                    href={buildWhatsAppLink(c.phone)}
                    target="_blank"
                    rel="noreferrer"
                    title="Open WhatsApp"
                    aria-label="Open WhatsApp"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </a>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={customers.length > 0 && selectedKeys.length === customers.length}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Segment &amp; Risk</th>
                <th className="px-4 py-3">Tags</th>
                <th className="px-4 py-3">Orders &amp; Success</th>
                <th className="px-4 py-3 text-right">LTV Spend</th>
                <th className="px-4 py-3 text-right">Quick Contact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Loading CRM customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    No matching customers found.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr
                    key={c.customerKey}
                    onClick={() => setActiveCustomerKey(c.customerKey)}
                    className="cursor-pointer transition hover:bg-indigo-50/40"
                  >
                    <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedKeys.includes(c.customerKey)}
                        onChange={() => toggleSelect(c.customerKey)}
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-900">{c.name}</p>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                            c.isRegistered
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {c.isRegistered ? 'Account' : 'Guest'}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-slate-500">
                        {c.phone ? (canViewPii ? c.phone : maskPhone(c.phone)) : '—'}
                        {c.cities?.[0] ? ` · ${c.cities[0]}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                            SEGMENT_BADGES[c.segment] || SEGMENT_BADGES.NEW
                          }`}
                        >
                          {c.segment}
                        </span>
                        {c.riskLevel !== 'NORMAL' && (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                            {c.riskLevel}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      {c.tags?.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {c.tags.slice(0, 3).map((t) => (
                            <span
                              key={t}
                              className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums">
                      <p className="font-semibold text-slate-800">{c.totalOrders} order(s)</p>
                      <p
                        className={`text-[11px] font-semibold ${
                          c.deliverySuccessRate >= 80
                            ? 'text-emerald-600'
                            : c.deliverySuccessRate >= 50
                              ? 'text-amber-600'
                              : 'text-rose-600'
                        }`}
                      >
                        {c.deliverySuccessRate}% delivery success
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-slate-900 tabular-nums">
                      {formatPrice(c.lifetimeSpend)}
                    </td>
                    <td className="px-4 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5">
                        {canViewPii && c.phone ? (
                          <>
                            <a
                              href={`tel:${c.phone}`}
                              title="Call customer"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-indigo-600"
                            >
                              <Phone className="h-3.5 w-3.5" />
                            </a>
                            <a
                              href={buildWhatsAppLink(c.phone)}
                              target="_blank"
                              rel="noreferrer"
                              title="Open WhatsApp"
                              className="rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                            </a>
                          </>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs">
          <span className="text-slate-500">
            Showing page <strong>{pagination.page}</strong> of{' '}
            <strong>{pagination.totalPages}</strong> ({pagination.total} customers)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {activeCustomerKey && (
        <Customer360Drawer
          key={activeCustomerKey}
          customerKey={activeCustomerKey}
          onClose={() => setActiveCustomerKey(null)}
        />
      )}
    </div>
  );
}
