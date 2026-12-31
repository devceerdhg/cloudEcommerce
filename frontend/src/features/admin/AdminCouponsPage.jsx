import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Pencil, Plus, Search, Ticket, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { CustomSelect } from '../../components/common/FormControls';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { PaginationBar } from '../../components/common/PaginationBar';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { formatPrice } from '../../utils/formatPrice';
import { CouponEditorModal } from './components/CouponEditorModal';

const STATUS_TABS = [
  { id: 'ALL', label: 'All' },
  { id: 'ACTIVE', label: 'Active' },
  { id: 'SCHEDULED', label: 'Scheduled' },
  { id: 'INACTIVE', label: 'Paused' },
  { id: 'EXPIRED', label: 'Expired' },
];

const TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'PERCENTAGE', label: 'Percentage (%)' },
  { value: 'FIXED', label: 'Fixed Amount (৳)' },
  { value: 'FREE_SHIPPING', label: 'Free Shipping' },
  { value: 'BUY_X_GET_Y', label: 'Buy X Get Y' },
];

function getComputedStatus(c) {
  const now = new Date();
  if (!c.isActive) return 'INACTIVE';
  if (new Date(c.expiresAt) < now) return 'EXPIRED';
  if (c.startsAt && new Date(c.startsAt) > now) return 'SCHEDULED';
  return 'ACTIVE';
}

function formatDiscountSummary(c) {
  if (c.discountType === 'PERCENTAGE') {
    return `${c.discountValue}% OFF${c.maxDiscount ? ` (Max ${formatPrice(c.maxDiscount)})` : ''}`;
  }
  if (c.discountType === 'FIXED') return `${formatPrice(c.discountValue)} OFF`;
  if (c.discountType === 'FREE_SHIPPING') return 'FREE DELIVERY';
  if (c.discountType === 'BUY_X_GET_Y') {
    const x = c.bogo?.buyQty || 2;
    const y = c.bogo?.getQty || 1;
    const pct = c.bogo?.getDiscountPercent ?? 100;
    return `BUY ${x} GET ${y}${pct < 100 ? ` (${pct}%)` : ''}`;
  }
  return c.discountType;
}

function getRuleChips(c) {
  const chips = [];
  if (Number(c.minOrderAmount || 0) > 0) chips.push(`Min ${formatPrice(c.minOrderAmount)}`);
  if (c.maxOrderAmount) chips.push(`Max ${formatPrice(c.maxOrderAmount)}`);
  if (Number(c.minItemsCount || 0) > 0) chips.push(`Min ${c.minItemsCount} items`);
  if (c.freeShipping && c.discountType !== 'FREE_SHIPPING') chips.push('+ Free Shipping');
  if (c.firstOrderOnly) chips.push('1st Order');
  if (c.registeredUsersOnly) chips.push('Signed-in');
  if (c.perUserLimit) chips.push(`${c.perUserLimit}/User`);
  if (c.excludeSaleItems) chips.push('Excl. Sale');
  if (c.allowWithCampaigns === false) chips.push('No Campaign Stack');
  if ((c.applicableCategories || []).length > 0) {
    chips.push(`${c.applicableCategories.length} Cat`);
  }
  if ((c.applicableProducts || []).length > 0) {
    chips.push(`${c.applicableProducts.length} Prod`);
  }
  if ((c.excludedCategories || []).length > 0 || (c.excludedProducts || []).length > 0) {
    chips.push('Has Exclusions');
  }
  if ((c.allowedPaymentMethods || []).length > 0) {
    chips.push(c.allowedPaymentMethods.join('/'));
  }
  if ((c.allowedDeliveryMethods || []).length > 0) {
    chips.push(c.allowedDeliveryMethods.join('/'));
  }
  if ((c.allowedCities || []).length > 0) chips.push(c.allowedCities.join(', '));
  if ((c.allowedPhones || []).length > 0 || (c.allowedEmails || []).length > 0) {
    chips.push('VIP Only');
  }
  if (c.showOnCheckout) chips.push('Checkout Voucher');
  return chips;
}

export function AdminCouponsPage() {
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 200);
  const [statusTab, setStatusTab] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('');
  const [editorState, setEditorState] = useState({ open: false, coupon: null });

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'coupons'],
    queryFn: () => adminApi.getCouponsWithStats(),
  });

  const coupons = useMemo(() => data?.coupons || [], [data?.coupons]);
  const stats = data?.stats || {
    totalCount: coupons.length,
    activeCount: 0,
    scheduledCount: 0,
    expiredCount: 0,
    totalRedemptions: 0,
  };

  const filteredCoupons = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return coupons.filter((c) => {
      const computed = getComputedStatus(c);
      if (statusTab !== 'ALL' && computed !== statusTab) return false;
      if (typeFilter && c.discountType !== typeFilter) return false;
      if (q) {
        const hay = `${c.code} ${c.title || ''} ${c.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [coupons, debouncedSearch, statusTab, typeFilter]);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusTab, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredCoupons.length / pageSize));
  const curPage = Math.min(page, totalPages);
  const pagedCoupons = filteredCoupons.slice((curPage - 1) * pageSize, curPage * pageSize);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });

  const handleCopyCode = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    toast.success(`Copied ${code}`);
  };

  const toggleActive = async (coupon) => {
    try {
      await adminApi.updateCoupon(coupon._id, { isActive: !coupon.isActive });
      toast.success(`Coupon ${!coupon.isActive ? 'activated' : 'paused'}`);
      invalidate();
    } catch {
      toast.error('Failed to update coupon');
    }
  };

  const handleDuplicate = async (coupon) => {
    try {
      const res = await adminApi.duplicateCoupon(coupon._id);
      toast.success(`Duplicated as ${res.coupon?.code || 'copy'}`);
      invalidate();
    } catch {
      toast.error('Failed to duplicate coupon');
    }
  };

  const handleDelete = async (coupon) => {
    const ok = await confirm({
      title: 'Delete Coupon?',
      message: `Are you sure you want to delete coupon ${coupon.code}?`,
      confirmText: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await adminApi.deleteCoupon(coupon._id);
      toast.success('Coupon deleted');
      invalidate();
    } catch {
      toast.error('Failed to delete coupon');
    }
  };

  return (
    <div className="min-w-0 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Coupons &amp; Conditional Vouchers
          </h1>
          <p className="text-xs text-slate-500">
            Create targeted promo rules by product, category, spend, customer segment, payment, and city
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditorState({ open: true, coupon: null })}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-600"
        >
          <Plus className="h-3.5 w-3.5" /> New Coupon
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setStatusTab('ALL')}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-slate-300"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Total Coupons
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">{stats.totalCount}</p>
        </button>
        <button
          type="button"
          onClick={() => setStatusTab('ACTIVE')}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-emerald-300"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
            Live Now
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">{stats.activeCount}</p>
        </button>
        <button
          type="button"
          onClick={() => setStatusTab('SCHEDULED')}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-indigo-300"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
            Scheduled / Expired
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {stats.scheduledCount} / {stats.expiredCount}
          </p>
        </button>
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">
            Total Redemptions
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">{stats.totalRedemptions}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {STATUS_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStatusTab(t.id)}
              className={`min-h-[34px] shrink-0 rounded-xl px-3 py-1 text-xs font-semibold transition ${
                statusTab === t.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code or title..."
              className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
          <CustomSelect
            value={typeFilter}
            onChange={setTypeFilter}
            className="w-full sm:w-44"
            options={TYPE_OPTIONS}
          />
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {isLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            Loading coupons...
          </div>
        ) : filteredCoupons.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            <Ticket className="mx-auto mb-2 h-7 w-7 text-slate-300" />
            No matching coupons found.
          </div>
        ) : (
          pagedCoupons.map((c) => {
            const status = getComputedStatus(c);
            const chips = getRuleChips(c);
            return (
              <div
                key={c._id}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(c.code)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-sm font-bold text-slate-900"
                      >
                        {c.code} <Copy className="h-3 w-3 text-slate-400" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleActive(c)}
                        className="inline-flex min-h-[36px] items-center"
                      >
                        <StatusBadge status={status} />
                      </button>
                    </div>
                    {(c.title || c.description) && (
                      <p className="mt-1 text-[11px] text-slate-500">{c.title || c.description}</p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700">
                    {formatDiscountSummary(c)}
                  </span>
                </div>

                {chips.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {chips.map((ch, idx) => (
                      <span
                        key={idx}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600"
                      >
                        {ch}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                  <span>
                    Used: <strong className="text-slate-800">{c.usedCount}</strong> /{' '}
                    {c.usageLimit ?? '∞'} · Exp: {new Date(c.expiresAt).toLocaleDateString()}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditorState({ open: true, coupon: c })}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(c)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(c)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Code &amp; Title</th>
                <th className="px-4 py-3">Benefit</th>
                <th className="px-4 py-3">Conditions &amp; Rules</th>
                <th className="px-4 py-3">Usage</th>
                <th className="px-4 py-3">Validity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Loading coupons...
                  </td>
                </tr>
              ) : filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    No matching coupons found.
                  </td>
                </tr>
              ) : (
                pagedCoupons.map((c) => {
                  const status = getComputedStatus(c);
                  const chips = getRuleChips(c);
                  const ratio =
                    c.usageLimit > 0
                      ? Math.min(100, Math.round(((c.usedCount || 0) / c.usageLimit) * 100))
                      : 0;
                  return (
                    <tr key={c._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => handleCopyCode(c.code)}
                          title="Click to copy code"
                          className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-900 hover:text-indigo-600"
                        >
                          {c.code}
                          <Copy className="h-3 w-3 text-slate-400" />
                        </button>
                        {(c.title || c.description) && (
                          <p className="mt-0.5 max-w-[200px] truncate text-[11px] text-slate-500">
                            {c.title || c.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700">
                          {formatDiscountSummary(c)}
                        </span>
                      </td>
                      <td className="max-w-[280px] px-4 py-3.5">
                        {chips.length === 0 ? (
                          <span className="text-[11px] text-slate-400">Storewide · No restrictions</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {chips.slice(0, 5).map((ch, idx) => (
                              <span
                                key={idx}
                                className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                              >
                                {ch}
                              </span>
                            ))}
                            {chips.length > 5 && (
                              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                +{chips.length - 5} more
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 tabular-nums">
                        <p className="font-semibold text-slate-800">
                          {c.usedCount || 0} / {c.usageLimit ?? '∞'}
                        </p>
                        {c.usageLimit > 0 && (
                          <div className="mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-indigo-600"
                              style={{ width: `${ratio}%` }}
                            />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-[11px] text-slate-500">
                        {c.startsAt && (
                          <p>From: {new Date(c.startsAt).toLocaleDateString()}</p>
                        )}
                        <p>Exp: {new Date(c.expiresAt).toLocaleDateString()}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <button type="button" onClick={() => toggleActive(c)}>
                          <StatusBadge status={status} />
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            title="Edit coupon"
                            onClick={() => setEditorState({ open: true, coupon: c })}
                            className="rounded-lg p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Duplicate coupon"
                            onClick={() => handleDuplicate(c)}
                            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Delete coupon"
                            onClick={() => handleDelete(c)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <PaginationBar
        page={curPage}
        pageSize={pageSize}
        total={filteredCoupons.length}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[10, 20, 50, 100]}
      />

      {editorState.open && (
        <CouponEditorModal
          key={editorState.coupon?._id || 'new-coupon'}
          initialCoupon={editorState.coupon}
          onClose={() => setEditorState({ open: false, coupon: null })}
          onSaved={() => invalidate()}
        />
      )}
    </div>
  );
}
