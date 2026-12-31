import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useLiveOrdersStore } from '../../store/liveOrdersStore';
import {
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  Truck,
  ShoppingBag,
  Printer,
  ClipboardCheck,
  PackageCheck,
  Package,
  SlidersHorizontal,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Columns3,
  Check,
  CheckCircle2,
  Clock,
  XCircle,
  X,
  RotateCcw,
  Pencil,
  StickyNote,
  LayoutGrid,
  BadgeCheck,
  CreditCard,
  Eye,
  Minus,
  Plus,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { useAuthStore } from '../../store/authStore';
import { hasAnyPermission, hasPermission } from '../../utils/permissions';

function maskPhone(phone) {
  const s = String(phone || '').trim();
  if (!s) return '';
  if (s.length <= 5) return '•••••';
  return `${s.slice(0, 3)}${'•'.repeat(Math.max(3, s.length - 5))}${s.slice(-2)}`;
}
import { CallActionButton } from './components/CallActionButton';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/admin/StatusBadge';
import { CustomSelect } from '../../components/common/FormControls';
import { DateTimeRangePicker } from './components/DateTimeRangePicker';
import { ToolbarIconSelect } from './components/ToolbarIconSelect';
import { OrderInspectorDrawer } from './components/OrderInspectorDrawer';
import { EditOrderModal } from './components/EditOrderModal';
import { CreateAdminOrderModal } from './components/CreateAdminOrderModal';
import { CourierDispatchModal } from './components/CourierDispatchModal';
import { OrdersColumnsModal } from './components/OrdersColumnsModal';
import {
  DEFAULT_ORDER_COLUMNS,
  loadSavedOrderColumns,
  saveOrderColumns,
} from './components/ordersColumnsConfig';
import { formatPrice } from '../../utils/formatPrice';
import { getOrderChannelInfo } from '../../utils/orderChannel';
import { OrderChannelBadge } from './components/OrderChannelBadge';
import { useAdminMockStore } from '../../store/adminMockStore';
import { getOrderStatusMeta, normalizeOrderStatuses } from '../../utils/orderStatuses';
import { useDateFormat } from '../../utils/formatDate';
import {
  printCourierPackingSlips,
  printOrderInvoices,
  printOrderPicklist,
} from '../../utils/invoicePrinter';

const STATUS_TABS = ['', 'PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const ALLOWED_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const STATUS_TAB_META = {
  '': { label: 'All', Icon: LayoutGrid, activeCls: 'bg-slate-900 text-white' },
  PENDING: { label: 'Pending', Icon: Clock, activeCls: 'bg-amber-600 text-white' },
  CONFIRMED: { label: 'Confirmed', Icon: BadgeCheck, activeCls: 'bg-sky-600 text-white' },
  PROCESSING: { label: 'Processing', Icon: Package, activeCls: 'bg-violet-600 text-white' },
  SHIPPED: { label: 'Shipped', Icon: Truck, activeCls: 'bg-indigo-600 text-white' },
  DELIVERED: { label: 'Delivered', Icon: PackageCheck, activeCls: 'bg-emerald-600 text-white' },
  CANCELLED: { label: 'Cancelled', Icon: XCircle, activeCls: 'bg-rose-600 text-white' },
};

const PAYMENT_STATUS_OPTIONS = [
  { value: '', label: 'All Payment Status' },
  { value: 'PAID', label: 'Paid' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'REFUNDED', label: 'Refunded' },
];

const PAYMENT_METHOD_OPTIONS = [
  { value: '', label: 'All Methods' },
  { value: 'COD', label: 'Cash on Delivery' },
  { value: 'SSLCOMMERZ', label: 'SSLCommerz' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'amount_desc', label: 'Amount: High to Low' },
  { value: 'amount_asc', label: 'Amount: Low to High' },
];

export function AdminOrdersPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canCreateOrder = hasPermission(currentUser, 'orders.create_manual');
  const canExportOrders = hasPermission(currentUser, 'orders.export');
  const canCourierHub = hasAnyPermission(currentUser, ['couriers.view', 'couriers.book', 'couriers.bulk_book', 'couriers.cod_overview']);
  const canBookCourier = hasPermission(currentUser, 'couriers.book');
  const canBulkBookCourier = hasPermission(currentUser, 'couriers.bulk_book');
  const canPrintStudio = hasPermission(currentUser, 'print.templates_manage');
  const canPrintDocuments = hasPermission(currentUser, 'print.invoices_labels');
  const canBulkStatus = hasPermission(currentUser, 'orders.bulk_action');
  const canEditLockedOrders = hasPermission(currentUser, 'orders.edit_locked');
  const canEditOrderPerm = hasAnyPermission(currentUser, ['orders.edit_items', 'orders.edit_customer', 'orders.edit_pricing', 'orders.edit_locked']);
  const canViewPii = hasPermission(currentUser, 'customers.view_unmasked_pii');
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    connected: liveConnected,
    highlightedIds,
    clearHighlight,
    markOrderRead,
  } = useLiveOrdersStore();
  const rawOrderStatuses = useAdminMockStore((s) => s.orderStatuses);
  const configuredStatuses = normalizeOrderStatuses(rawOrderStatuses);
  const { formatDate, formatDateTime } = useDateFormat();
  const statusTabs = ['', ...configuredStatuses.map((s) => s.key)];
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortField, setSortField] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const searchInputRef = useRef(null);
  const debouncedSearch = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);

  const [columns, setColumns] = useState(() => loadSavedOrderColumns());
  const [columnsModalOpen, setColumnsModalOpen] = useState(false);
  const [draggedColId, setDraggedColId] = useState(null);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('PROCESSING');
  const [bulkApplying, setBulkApplying] = useState(false);
  const [dispatchOrders, setDispatchOrders] = useState([]);

  const isOrderEditable = (o) => {
    if (canEditLockedOrders) return true;
    const meta = getOrderStatusMeta(o?.orderStatus, rawOrderStatuses);
    if (meta.behavior?.lockEditing !== undefined) {
      return !meta.behavior.lockEditing;
    }
    return ['PENDING', 'CONFIRMED', 'PROCESSING'].includes(o?.orderStatus);
  };

  const inspectOrderNumber = searchParams.get('inspect');
  useEffect(() => {
    if (!inspectOrderNumber) return undefined;
    let cancelled = false;
    adminApi
      .getOrders({ q: inspectOrderNumber, limit: 5 })
      .then((res) => {
        if (cancelled) return;
        const match =
          res?.orders?.find((o) => o.orderNumber === inspectOrderNumber) || res?.orders?.[0];
        if (match) {
          setSelectedOrder(match);
          clearHighlight(match._id);
          markOrderRead(match._id);
        }
        const next = new URLSearchParams(searchParams);
        next.delete('inspect');
        setSearchParams(next, { replace: true });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [inspectOrderNumber, searchParams, setSearchParams, clearHighlight, markOrderRead]);

  const handleOpenOrder = (order) => {
    clearHighlight(order._id);
    markOrderRead(order._id);
    setSelectedOrder(order);
  };

  const visibleColumns = columns.filter((c) => c.visible);

  const activePresetSort =
    sortField === 'createdAt' && sortDir === 'desc'
      ? 'newest'
      : sortField === 'createdAt' && sortDir === 'asc'
        ? 'oldest'
        : sortField === 'totalAmount' && sortDir === 'desc'
          ? 'amount_desc'
          : sortField === 'totalAmount' && sortDir === 'asc'
            ? 'amount_asc'
            : 'custom';

  const activeFilterCount =
    (paymentStatusFilter ? 1 : 0) +
    (paymentMethodFilter ? 1 : 0) +
    (dateFrom || dateTo ? 1 : 0) +
    (activePresetSort !== 'newest' ? 1 : 0);

  const applyMobileDatePreset = (presetId) => {
    const pad = (n) => String(n).padStart(2, '0');
    const toDt = (d) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0);
    const endToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59);
    if (presetId === 'today') {
      setDateFrom(toDt(startToday));
      setDateTo(toDt(endToday));
    } else if (presetId === 'yesterday') {
      const s = new Date(startToday);
      s.setDate(s.getDate() - 1);
      const e = new Date(endToday);
      e.setDate(e.getDate() - 1);
      setDateFrom(toDt(s));
      setDateTo(toDt(e));
    } else if (presetId === '7d') {
      const s = new Date(startToday);
      s.setDate(s.getDate() - 6);
      setDateFrom(toDt(s));
      setDateTo(toDt(endToday));
    } else if (presetId === 'month') {
      const s = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0);
      setDateFrom(toDt(s));
      setDateTo(toDt(endToday));
    } else {
      setDateFrom('');
      setDateTo('');
    }
    setPage(1);
  };

  const resetAllFilters = () => {
    setPaymentStatusFilter('');
    setPaymentMethodFilter('');
    setDateFrom('');
    setDateTo('');
    setSortField('createdAt');
    setSortDir('desc');
    setPage(1);
  };

  const toIsoBound = (val, isEnd = false) => {
    if (!val) return '';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return '';
    if (isEnd && String(val).length === 16) d.setSeconds(59, 999);
    return d.toISOString();
  };

  const { data, isLoading } = useQuery({
    queryKey: [
      'admin',
      'orders',
      statusFilter,
      paymentStatusFilter,
      paymentMethodFilter,
      dateFrom,
      dateTo,
      sortField,
      sortDir,
      debouncedSearch,
      page,
      perPage,
    ],
    queryFn: () =>
      adminApi.getOrders({
        status: statusFilter,
        paymentStatus: paymentStatusFilter,
        paymentMethod: paymentMethodFilter,
        dateFrom: toIsoBound(dateFrom, false),
        dateTo: toIsoBound(dateTo, true),
        sortBy: sortField,
        sortDir,
        q: debouncedSearch,
        page,
        limit: perPage,
      }),
    placeholderData: keepPreviousData,
  });

  const updateColumns = (nextCols) => {
    setColumns(nextCols);
    saveOrderColumns(nextCols);
  };

  const handleColumnSort = (sortKey) => {
    if (!sortKey) return;
    if (sortField !== sortKey) {
      setSortField(sortKey);
      setSortDir('asc');
    } else {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    }
    setPage(1);
  };

  const handlePresetSortChange = (preset) => {
    if (preset === 'newest') {
      setSortField('createdAt');
      setSortDir('desc');
    } else if (preset === 'oldest') {
      setSortField('createdAt');
      setSortDir('asc');
    } else if (preset === 'amount_desc') {
      setSortField('totalAmount');
      setSortDir('desc');
    } else if (preset === 'amount_asc') {
      setSortField('totalAmount');
      setSortDir('asc');
    }
    setPage(1);
  };

  const handleHeaderDrop = (targetColId) => {
    if (!draggedColId || draggedColId === targetColId) return;
    const fromIdx = columns.findIndex((c) => c.id === draggedColId);
    const toIdx = columns.findIndex((c) => c.id === targetColId);
    setDraggedColId(null);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...columns];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    updateColumns(next);
  };

  const orders = data?.orders || [];
  const stats = data?.stats || {
    totalCount: 0,
    pendingCount: 0,
    inTransitCount: 0,
    deliveredCount: 0,
    deliveredRevenue: 0,
  };
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  const invalidateOrders = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });
  };

  const toggleSelectOrder = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (orders.length > 0 && selectedIds.length === orders.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(orders.map((o) => o._id));
    }
  };

  const handleBulkApply = async () => {
    if (selectedIds.length === 0) return;
    setBulkApplying(true);
    try {
      await Promise.all(
        selectedIds.map((id) =>
          adminApi.updateOrderStatus(id, {
            orderStatus: bulkStatus,
            note: `Bulk updated to ${bulkStatus}`,
          })
        )
      );
      toast.success(`Updated ${selectedIds.length} order(s) to ${bulkStatus}`);
      setSelectedIds([]);
      invalidateOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Some orders could not be updated');
    } finally {
      setBulkApplying(false);
    }
  };

  const handleBulkPrintInvoices = () => {
    const selectedOrders = orders.filter((o) => selectedIds.includes(o._id));
    const ok = printOrderInvoices(selectedOrders);
    if (!ok) toast.error('Please allow pop-ups to print invoices');
  };

  const handleBulkPrintPicklist = () => {
    const selectedOrders = orders.filter((o) => selectedIds.includes(o._id));
    const ok = printOrderPicklist(selectedOrders);
    if (!ok) toast.error('Please allow pop-ups to print picklist');
  };

  const handleBulkPrintSlips = () => {
    const selectedOrders = orders.filter((o) => selectedIds.includes(o._id));
    const ok = printCourierPackingSlips(selectedOrders);
    if (!ok) toast.error('Please allow pop-ups to print courier slips');
  };

  const handleExportCsv = () => {
    if (orders.length === 0) return;
    const headers = [
      'OrderNumber',
      'Customer',
      'Phone',
      'Email',
      'Street',
      'City',
      'Courier',
      'Channel',
      'AdOrCampaign',
      'TrackingNumber',
      'PaymentMethod',
      'PaymentStatus',
      'OrderStatus',
      'TotalAmount',
      'Date',
    ];
    const rows = orders.map((o) => [
      o.orderNumber,
      `"${String(o.shippingAddress?.fullName || '').replace(/"/g, '""')}"`,
      `"${o.shippingAddress?.phone || ''}"`,
      `"${o.shippingAddress?.email || ''}"`,
      `"${String(o.shippingAddress?.street || '').replace(/"/g, '""')}"`,
      `"${o.shippingAddress?.city || ''}"`,
      `"${o.tracking?.courierName || ''}"`,
      `"${getOrderChannelInfo(o).channel}"`,
      `"${String(getOrderChannelInfo(o).adName || getOrderChannelInfo(o).campaignName || '').replace(/"/g, '""')}"`,
      `"${o.tracking?.trackingNumber || ''}"`,
      o.paymentMethod,
      o.paymentStatus,
      o.orderStatus,
      o.totalAmount,
      new Date(o.createdAt).toISOString(),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orders-page-${page}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Orders exported to CSV');
  };

  const renderPaginationBar = () => {
    const startItem = pagination.total === 0 ? 0 : (pagination.page - 1) * perPage + 1;
    const endItem = Math.min(pagination.total, pagination.page * perPage);

    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-xs sm:px-4">
        <div className="flex items-center gap-2">
          <div title="Items per page">
            <CustomSelect
              value={perPage}
              onChange={(val) => {
                setPerPage(Number(val));
                setPage(1);
              }}
              className="w-[76px]"
              triggerClassName="h-9 rounded-xl px-2.5 gap-1"
              options={[15, 25, 50, 100, 200].map((c) => ({ value: c, label: String(c) }))}
            />
          </div>
          <span className="font-mono text-[11px] font-medium text-slate-500 tabular-nums">
            {startItem}–{endItem}/{pagination.total}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            title="Previous page"
            aria-label="Previous page"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-1.5 font-mono text-[11px] font-semibold text-slate-700 tabular-nums">
            {pagination.page}/{Math.max(1, pagination.totalPages)}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            title="Next page"
            aria-label="Next page"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-w-0 space-y-3">
      {/* Header (icon-centric) */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 sm:text-2xl">
            Orders
          </h1>
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700 tabular-nums">
            {pagination.total}
          </span>
          <span
            title={liveConnected ? 'Live Updates Connected' : 'Auto-Sync Mode'}
            aria-label={liveConnected ? 'Live Updates Connected' : 'Auto-Sync Mode'}
            className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center"
          >
            {liveConnected && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
            )}
            <span
              className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                liveConnected ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {canCreateOrder && (
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              title="Create Direct Order"
              aria-label="Create Direct Order"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">New Order</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setColumnsModalOpen(true)}
            title={`Columns (${visibleColumns.length}/${columns.length})`}
            aria-label={`Columns (${visibleColumns.length}/${columns.length})`}
            className="hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-indigo-600 transition hover:bg-slate-50 md:inline-flex"
          >
            <Columns3 className="h-4 w-4" />
          </button>
          {canCourierHub && (
            <Link
              to="/admin/couriers"
              title="Courier Hub"
              aria-label="Courier Hub"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white transition hover:bg-indigo-600"
            >
              <Truck className="h-4 w-4" />
            </Link>
          )}
          {canPrintStudio && (
            <Link
              to="/admin/print-templates"
              title="Print Templates"
              aria-label="Print Templates"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </Link>
          )}
          {canExportOrders && (
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={orders.length === 0}
              title="Export CSV"
              aria-label="Export CSV"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip (icon-centric) */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <button
          type="button"
          onClick={() => {
            setStatusFilter('');
            setPage(1);
          }}
          title="Total Orders"
          aria-label={`Total Orders: ${stats.totalCount}`}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left transition hover:border-slate-300"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <ShoppingBag className="h-4 w-4" />
          </span>
          <span className="min-w-0 truncate text-lg font-bold text-slate-900 tabular-nums sm:text-xl">
            {stats.totalCount}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            setStatusFilter('PENDING');
            setPage(1);
          }}
          title="Pending Action"
          aria-label={`Pending Action: ${stats.pendingCount}`}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left transition hover:border-amber-300"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Clock className="h-4 w-4" />
          </span>
          <span className="min-w-0 truncate text-lg font-bold text-amber-600 tabular-nums sm:text-xl">
            {stats.pendingCount}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            setStatusFilter('SHIPPED');
            setPage(1);
          }}
          title="In Transit / Active"
          aria-label={`In Transit: ${stats.inTransitCount}`}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left transition hover:border-indigo-300"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Truck className="h-4 w-4" />
          </span>
          <span className="min-w-0 truncate text-lg font-bold text-indigo-600 tabular-nums sm:text-xl">
            {stats.inTransitCount}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            setStatusFilter('DELIVERED');
            setPage(1);
          }}
          title={`Delivered (${stats.deliveredCount})`}
          aria-label={`Delivered ${stats.deliveredCount}: ${formatPrice(stats.deliveredRevenue)}`}
          className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left transition hover:border-emerald-300"
        >
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
            <span className="absolute -right-1 -top-1 rounded-full bg-emerald-600 px-1 font-mono text-[9px] font-bold text-white">
              {stats.deliveredCount}
            </span>
          </span>
          <span className="min-w-0 truncate text-base font-bold text-emerald-600 tabular-nums sm:text-lg">
            {formatPrice(stats.deliveredRevenue)}
          </span>
        </button>
      </div>

      {/* Single-Line Compact Filters, Tabs & Pagination Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white px-2.5 py-2 sm:px-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="no-scrollbar flex min-w-0 max-w-full gap-1 overflow-x-auto">
            {statusTabs.map((tab) => {
              const meta = tab
                ? getOrderStatusMeta(tab, rawOrderStatuses)
                : STATUS_TAB_META[''];
              const TabIcon = meta.Icon;
              const active = statusFilter === tab;
              return (
                <button
                  key={tab || 'ALL'}
                  type="button"
                  title={meta.label}
                  aria-label={meta.label}
                  onClick={() => {
                    setStatusFilter(tab);
                    setPage(1);
                  }}
                  className={`inline-flex h-9 min-w-9 shrink-0 items-center justify-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold transition sm:h-8 sm:min-w-8 ${
                    active ? meta.activeCls : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <TabIcon className="h-3.5 w-3.5 shrink-0" />
                  {active && <span className="whitespace-nowrap">{meta.label}</span>}
                </button>
              );
            })}
          </div>

          {/* Right group: Expandable Search + Icon Filters (Desktop) / Filter Drawer Trigger (Mobile) + Pagination */}
          <div className="flex w-full items-center justify-between gap-1.5 text-[11px] sm:ml-auto sm:w-auto sm:shrink-0 sm:justify-end">
            <div className={`flex items-center gap-1.5 ${searchOpen || search ? 'min-w-0 flex-1 sm:flex-none' : 'shrink-0'}`}>
              {/* Expandable Search */}
              {searchOpen || search ? (
                <div className="relative flex h-9 w-full min-w-0 items-center sm:h-8 sm:w-52">
                  <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={search}
                    autoFocus
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        if (!search) setSearchOpen(false);
                        else {
                          setSearch('');
                          setPage(1);
                        }
                      }
                    }}
                    onBlur={() => {
                      if (!search) setSearchOpen(false);
                    }}
                    placeholder="Order #, phone, city..."
                    className="h-9 w-full rounded-lg border border-indigo-300 bg-white pl-8 pr-7 text-[11px] text-slate-900 outline-none ring-2 ring-indigo-500/15 transition-all sm:h-8"
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setSearch('');
                      setSearchOpen(false);
                      setPage(1);
                    }}
                    title="Close search"
                    aria-label="Close search"
                    className="absolute right-1.5 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(true);
                    setTimeout(() => searchInputRef.current?.focus(), 0);
                  }}
                  title="Search order #, phone, city..."
                  aria-label="Search orders"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-slate-300 hover:bg-white sm:h-8 sm:w-8"
                >
                  <Search className="h-3.5 w-3.5" />
                </button>
              )}

              {/* Mobile Floating Filter Sidebar Trigger */}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                aria-label="Open filters"
                title="Filters"
                className={`relative inline-flex h-9 min-w-9 shrink-0 items-center justify-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition sm:hidden ${
                  activeFilterCount > 0
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-white'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[9px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {/* Desktop Inline Icon Filters */}
              <div className="hidden items-center gap-1.5 sm:flex">
                <ToolbarIconSelect
                  icon={Wallet}
                  title="Payment Status"
                  value={paymentStatusFilter}
                  options={PAYMENT_STATUS_OPTIONS}
                  onChange={(val) => {
                    setPaymentStatusFilter(val);
                    setPage(1);
                  }}
                />

                <ToolbarIconSelect
                  icon={CreditCard}
                  title="Payment Method"
                  value={paymentMethodFilter}
                  options={PAYMENT_METHOD_OPTIONS}
                  onChange={(val) => {
                    setPaymentMethodFilter(val);
                    setPage(1);
                  }}
                />

                <ToolbarIconSelect
                  icon={ArrowUpDown}
                  title="Sort Orders"
                  value={activePresetSort}
                  defaultValue="newest"
                  options={[
                    ...SORT_OPTIONS,
                    ...(activePresetSort === 'custom'
                      ? [{ value: 'custom', label: `Sorted: ${sortField} (${sortDir.toUpperCase()})` }]
                      : []),
                  ]}
                  onChange={handlePresetSortChange}
                />

                <DateTimeRangePicker
                  dateFrom={dateFrom}
                  dateTo={dateTo}
                  onChange={(nextFrom, nextTo) => {
                    setDateFrom(nextFrom);
                    setDateTo(nextTo);
                    setPage(1);
                  }}
                />

                <span className="mx-0.5 h-5 w-px bg-slate-200" />
              </div>
            </div>

            <div className={`shrink-0 items-center gap-1.5 ${searchOpen || search ? 'hidden sm:flex' : 'flex'}`}>
              <div title="Items per page" className="hidden sm:block">
                <CustomSelect
                  value={perPage}
                  onChange={(val) => {
                    setPerPage(Number(val));
                    setPage(1);
                  }}
                  className="w-[78px]"
                  triggerClassName="h-8 rounded-lg px-2.5 gap-1 whitespace-nowrap"
                  options={[15, 25, 50, 100, 200].map((c) => ({ value: c, label: String(c) }))}
                />
              </div>
              <span className="hidden font-mono text-slate-500 tabular-nums sm:inline">
                {pagination.total === 0 ? 0 : (pagination.page - 1) * perPage + 1}–{Math.min(pagination.total, pagination.page * perPage)}/{pagination.total}
              </span>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                title="Previous page"
                aria-label="Previous page"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 sm:h-8 sm:w-8"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono font-semibold text-slate-700 tabular-nums">
                {pagination.page}/{Math.max(1, pagination.totalPages)}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                title="Next page"
                aria-label="Next page"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 sm:h-8 sm:w-8"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Action Bar (icon-centric) */}
      {selectedIds.length > 0 && (
        <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-xs shadow-md sm:px-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-indigo-600 px-2 font-mono text-[11px] font-bold text-white">
              {selectedIds.length}
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              title="Clear selection"
              aria-label="Clear selection"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-100 sm:h-7 sm:w-7"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto">
            {canBulkStatus && (
              <div className="flex w-full items-center gap-1.5 sm:w-auto">
                <CustomSelect
                  value={bulkStatus}
                  onChange={(val) => setBulkStatus(val)}
                  className="flex-1 sm:w-36 sm:flex-none"
                  options={configuredStatuses.map((st) => ({ value: st.key, label: st.label }))}
                />
                <button
                  type="button"
                  disabled={bulkApplying}
                  onClick={handleBulkApply}
                  title="Apply bulk status"
                  aria-label="Apply bulk status"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            )}
            {canBulkBookCourier && (
              <button
                type="button"
                onClick={() => setDispatchOrders(orders.filter((o) => selectedIds.includes(o._id)))}
                title={`Book Courier (${selectedIds.length})`}
                aria-label={`Book Courier (${selectedIds.length})`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white hover:bg-slate-800"
              >
                <Truck className="h-4 w-4" />
              </button>
            )}
            {canPrintDocuments && (
              <>
                <button
                  type="button"
                  onClick={handleBulkPrintInvoices}
                  title={`Print Invoices (${selectedIds.length})`}
                  aria-label={`Print Invoices (${selectedIds.length})`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                >
                  <Printer className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleBulkPrintSlips}
                  title={`Print Courier Slips (${selectedIds.length})`}
                  aria-label={`Print Courier Slips (${selectedIds.length})`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                >
                  <PackageCheck className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleBulkPrintPicklist}
                  title={`Print Picklist (${selectedIds.length})`}
                  aria-label={`Print Picklist (${selectedIds.length})`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                >
                  <ClipboardCheck className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Mobile Cards View (md:hidden) */}
      <div className="space-y-2 md:hidden">
        {orders.length > 0 && (
          <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs">
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={orders.length > 0 && selectedIds.length === orders.length}
                onChange={toggleSelectAll}
              />
              Select All ({orders.length})
            </label>
          </div>
        )}

        {isLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-400">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
            <ShoppingBag className="mx-auto mb-2 h-7 w-7 text-slate-300" />
            <p className="text-xs text-slate-500">No matching orders found.</p>
          </div>
        ) : (
          orders.map((order, idx) => {
            const isSelected = selectedIds.includes(order._id);
            const isJustArrived = Boolean(highlightedIds[order._id]);
            const isAltRow = idx % 2 === 1;
            return (
              <div
                key={order._id}
                onClick={() => handleOpenOrder(order)}
                className={`relative overflow-hidden rounded-xl border px-3 py-2.5 transition active:scale-[0.995] ${
                  isJustArrived
                    ? 'animate-new-order-card border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50/95 to-rose-50/85 pl-4'
                    : isSelected
                      ? 'border-indigo-300 bg-indigo-50/80'
                      : isAltRow
                        ? 'border-slate-200/90 bg-slate-100/75 shadow-2xs'
                        : 'border-slate-200/75 bg-white shadow-2xs'
                }`}
              >
                {isJustArrived && (
                  <>
                    <span
                      aria-hidden="true"
                      className="animate-warm-side-bar pointer-events-none absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-amber-500 via-orange-500 to-rose-500"
                    />
                    <span
                      aria-hidden="true"
                      className="animate-warm-side-bar pointer-events-none absolute inset-y-0 right-0 w-1 bg-gradient-to-b from-amber-400/80 via-orange-400/80 to-rose-400/80"
                    />
                  </>
                )}

                {/* Row 1: Checkbox + Order # + NEW + Time | Total */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <label
                      onClick={(e) => e.stopPropagation()}
                      className="-m-2 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center p-2"
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOrder(order._id)}
                      />
                    </label>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate font-mono text-xs font-bold text-slate-900">
                          {order.orderNumber}
                        </p>
                        {isJustArrived && (
                          <span className="animate-new-order-pill shrink-0 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-xs">
                            NEW
                          </span>
                        )}
                        <span
                          title={formatDateTime(order.createdAt)}
                          className="hidden text-[10px] text-slate-400 min-[390px]:inline"
                        >
                          · {formatDate(order.createdAt)}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 min-[390px]:hidden">
                        {formatDateTime(order.createdAt)}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-bold text-slate-900 tabular-nums">
                    {formatPrice(order.totalAmount)}
                  </span>
                </div>

                {/* Row 2: Customer · City + Phone */}
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px]">
                  <p className="min-w-0 truncate font-semibold text-slate-800">
                    {order.shippingAddress?.fullName}
                    {order.shippingAddress?.city ? (
                      <span className="font-normal text-slate-500"> · {order.shippingAddress.city}</span>
                    ) : null}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {canViewPii ? (
                      <>
                        <CallActionButton
                          phone={order.shippingAddress?.phone}
                          orderId={order._id}
                          variant="inline"
                          showDirectSoftphone
                        />
                        {order.shippingAddress?.additionalPhone && (
                          <CallActionButton
                            phone={order.shippingAddress.additionalPhone}
                            orderId={order._id}
                            label={`Alt: ${order.shippingAddress.additionalPhone}`}
                            variant="pill"
                          />
                        )}
                      </>
                    ) : (
                      <span className="font-mono text-slate-500">
                        {maskPhone(order.shippingAddress?.phone) || '—'}
                      </span>
                    )}
                  </div>
                </div>

                {(order.adminNotes || order.notes || order.tracking?.trackingNumber) && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {(order.adminNotes || order.notes) && (
                      <p className="line-clamp-1 inline-flex max-w-full items-center gap-1 rounded bg-amber-50/90 px-1.5 py-0.5 text-[10px] text-amber-900">
                        <StickyNote className="h-2.5 w-2.5 shrink-0 text-amber-600" />
                        <span className="truncate">{order.adminNotes || order.notes}</span>
                      </p>
                    )}
                    {order.tracking?.trackingNumber && (
                      <p className="inline-flex items-center gap-1 rounded bg-white/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                        <Truck className="h-2.5 w-2.5 shrink-0 text-slate-400" />
                        {order.tracking.trackingNumber}
                      </p>
                    )}
                  </div>
                )}

                {/* Row 3: Compact Status Icons & Quick Actions */}
                <div
                  className={`mt-2 flex items-center justify-between gap-1.5 border-t pt-2 ${
                    isAltRow && !isJustArrived && !isSelected ? 'border-slate-200/80' : 'border-slate-100'
                  }`}
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-1">
                    <OrderStatusBadge status={order.orderStatus} iconOnly />
                    <PaymentStatusBadge status={order.paymentStatus} method={order.paymentMethod} iconOnly />
                    <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                      {order.paymentMethod}
                    </span>
                    <OrderChannelBadge order={order} compact />
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {canBookCourier &&
                      !order.tracking?.trackingNumber &&
                      !['CANCELLED', 'DELIVERED'].includes(order.orderStatus) && (
                        <button
                          type="button"
                          title="Book Courier"
                          aria-label="Book Courier"
                          onClick={(e) => {
                            e.stopPropagation();
                            clearHighlight(order._id);
                            markOrderRead(order._id);
                            setDispatchOrders([order]);
                          }}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700"
                        >
                          <Truck className="h-3.5 w-3.5" />
                        </button>
                      )}
                    {canEditOrderPerm && isOrderEditable(order) && (
                      <button
                        type="button"
                        title="Edit order"
                        aria-label="Edit order"
                        onClick={(e) => {
                          e.stopPropagation();
                          clearHighlight(order._id);
                          markOrderRead(order._id);
                          setEditingOrder(order);
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <span
                      title="Inspect order"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Orders Table (hidden md:block) */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={orders.length > 0 && selectedIds.length === orders.length}
                    onChange={toggleSelectAll}
                  />
                </th>
                {visibleColumns.map((col) => {
                  const isSorted = col.sortKey && sortField === col.sortKey;
                  return (
                    <th
                      key={col.id}
                      draggable
                      onDragStart={() => setDraggedColId(col.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleHeaderDrop(col.id)}
                      title="Drag to reorder column"
                      className={`px-4 py-3 select-none ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      }`}
                    >
                      {col.sortKey ? (
                        <button
                          type="button"
                          onClick={() => handleColumnSort(col.sortKey)}
                          className={`inline-flex items-center gap-1 uppercase tracking-wider transition hover:text-indigo-600 ${
                            isSorted ? 'font-bold text-indigo-600' : ''
                          } ${col.align === 'right' ? 'justify-end' : ''}`}
                        >
                          <span>{col.label}</span>
                          {isSorted ? (
                            sortDir === 'asc' ? (
                              <ArrowUp className="h-3 w-3" />
                            ) : (
                              <ArrowDown className="h-3 w-3" />
                            )
                          ) : (
                            <ArrowUpDown className="h-3 w-3 opacity-40" />
                          )}
                        </button>
                      ) : (
                        <span>{col.label}</span>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={visibleColumns.length + 1}
                    className="px-5 py-10 text-center text-slate-400"
                  >
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td
                    colSpan={visibleColumns.length + 1}
                    className="px-5 py-10 text-center text-slate-400"
                  >
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const isSelected = selectedIds.includes(order._id);
                  const isJustArrived = Boolean(highlightedIds[order._id]);
                  return (
                  <tr
                    key={order._id}
                    onClick={() => handleOpenOrder(order)}
                    className={`cursor-pointer transition ${
                      isJustArrived
                        ? 'animate-new-order-row bg-gradient-to-r from-amber-50 via-orange-50/90 to-rose-50/80 hover:from-amber-100/85 hover:to-orange-100/80'
                        : isSelected
                          ? 'bg-indigo-50/85 hover:bg-indigo-100/60'
                          : 'bg-white hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(order._id)}
                        onChange={() => toggleSelectOrder(order._id)}
                      />
                    </td>
                    {visibleColumns.map((col) => {
                      if (col.id === 'orderNumber') {
                        return (
                          <td key={col.id} className="px-4 py-3.5">
                            <div className="flex items-center gap-1.5">
                              <p className="font-mono font-bold text-slate-900">{order.orderNumber}</p>
                              {isJustArrived && (
                                <span className="rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-xs">
                                  NEW
                                </span>
                              )}
                              {(order.adminNotes || order.notes) && (
                                <span
                                  title={order.adminNotes || order.notes}
                                  className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-amber-100 text-amber-700"
                                >
                                  <StickyNote className="h-2.5 w-2.5" />
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                              <span title={`${order.items?.length || 0} item(s)`} className="inline-flex items-center gap-1 tabular-nums">
                                <Package className="h-3 w-3" /> {order.items?.length || 0}
                              </span>
                              {canEditOrderPerm && isOrderEditable(order) && (
                                <button
                                  type="button"
                                  title="Edit order"
                                  aria-label="Edit order"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    clearHighlight(order._id);
                                    markOrderRead(order._id);
                                    setEditingOrder(order);
                                  }}
                                  className="inline-flex h-5 w-5 items-center justify-center rounded bg-slate-100 text-slate-600 transition hover:bg-indigo-100 hover:text-indigo-700"
                                >
                                  <Pencil className="h-2.5 w-2.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        );
                      }
                      if (col.id === 'createdAt') {
                        const fullDateTime = formatDateTime(order.createdAt);
                        return (
                          <td key={col.id} className="px-4 py-3.5 text-slate-500">
                            <span
                              title={fullDateTime}
                              className="group relative inline-flex cursor-default items-center whitespace-nowrap rounded px-1 py-0.5 transition hover:bg-slate-100 hover:text-slate-800"
                            >
                              <span>{formatDate(order.createdAt)}</span>
                              <span
                                role="tooltip"
                                className="pointer-events-none invisible absolute bottom-full left-1/2 z-30 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:opacity-100"
                              >
                                {fullDateTime}
                                <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-slate-900" />
                              </span>
                            </span>
                          </td>
                        );
                      }
                      if (col.id === 'customer') {
                        return (
                          <td key={col.id} className="px-4 py-3.5">
                            <p className="font-semibold text-slate-900">
                              {order.shippingAddress?.fullName}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                              {canViewPii ? (
                                <>
                                  <CallActionButton
                                    phone={order.shippingAddress?.phone}
                                    orderId={order._id}
                                    variant="inline"
                                    showDirectSoftphone
                                  />
                                  {order.shippingAddress?.additionalPhone && (
                                    <CallActionButton
                                      phone={order.shippingAddress.additionalPhone}
                                      orderId={order._id}
                                      label={`Alt: ${order.shippingAddress.additionalPhone}`}
                                      variant="pill"
                                    />
                                  )}
                                </>
                              ) : (
                                <span className="font-mono text-slate-500">
                                  {maskPhone(order.shippingAddress?.phone) || '—'}
                                </span>
                              )}
                              <span>· {order.shippingAddress?.city}</span>
                            </div>
                          </td>
                        );
                      }
                      if (col.id === 'channel') {
                        return (
                          <td key={col.id} className="px-4 py-3.5">
                            <OrderChannelBadge order={order} />
                          </td>
                        );
                      }
                      if (col.id === 'phone') {
                        return (
                          <td key={col.id} className="px-4 py-3.5 font-mono text-slate-700">
                            {canViewPii ? (
                              <>
                                <CallActionButton
                                  phone={order.shippingAddress?.phone}
                                  orderId={order._id}
                                  variant="inline"
                                  showDirectSoftphone
                                />
                                {order.shippingAddress?.additionalPhone && (
                                  <div className="mt-1">
                                    <CallActionButton
                                      phone={order.shippingAddress.additionalPhone}
                                      orderId={order._id}
                                      label={`Alt: ${order.shippingAddress.additionalPhone}`}
                                      variant="pill"
                                    />
                                  </div>
                                )}
                              </>
                            ) : (
                              <span>{maskPhone(order.shippingAddress?.phone) || '—'}</span>
                            )}
                          </td>
                        );
                      }
                      if (col.id === 'city') {
                        return (
                          <td key={col.id} className="px-4 py-3.5 text-slate-700">
                            {order.shippingAddress?.city || '—'}
                          </td>
                        );
                      }
                      if (col.id === 'items') {
                        const qtyTotal = (order.items || []).reduce(
                          (s, i) => s + Number(i.quantity || 0),
                          0
                        );
                        return (
                          <td key={col.id} className="px-4 py-3.5 text-slate-700">
                            <span
                              title={`${qtyTotal} pcs (${order.items?.length || 0} SKU)`}
                              className="inline-flex items-center gap-1 font-mono text-xs tabular-nums"
                            >
                              <Package className="h-3.5 w-3.5 text-slate-400" />
                              {qtyTotal}
                            </span>
                          </td>
                        );
                      }
                      if (col.id === 'courier') {
                        return (
                          <td
                            key={col.id}
                            className="px-4 py-3.5 text-slate-600"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {order.tracking?.trackingNumber ? (
                              <div className="flex items-start justify-between gap-1.5">
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <p className="font-semibold text-slate-800">
                                      {order.tracking.courierName || 'Courier'}
                                    </p>
                                    {order.tracking.settlementStatus === 'SETTLED' && (
                                      <span className="rounded bg-emerald-50 px-1 py-0.5 text-[9px] font-bold text-emerald-700">
                                        SETTLED
                                      </span>
                                    )}
                                  </div>
                                  <p className="font-mono text-[10px] text-slate-400">
                                    {order.tracking.trackingNumber}
                                  </p>
                                </div>
                                {canBookCourier && (
                                  <button
                                    type="button"
                                    onClick={() => setDispatchOrders([order])}
                                    title="Re-book or change courier"
                                    className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                                  >
                                    <Truck className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            ) : canBookCourier && !['CANCELLED', 'DELIVERED'].includes(order.orderStatus) ? (
                              <button
                                type="button"
                                title="Book Courier"
                                aria-label="Book Courier"
                                onClick={() => setDispatchOrders([order])}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                              >
                                <Truck className="h-3.5 w-3.5" />
                              </button>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        );
                      }
                      if (col.id === 'payment') {
                        return (
                          <td key={col.id} className="px-4 py-3.5">
                            <div className="inline-flex items-center gap-2">
                              <span className="font-medium text-slate-700">
                                {order.paymentMethod}
                              </span>
                              <PaymentStatusBadge status={order.paymentStatus} method={order.paymentMethod} iconOnly />
                            </div>
                          </td>
                        );
                      }
                      if (col.id === 'orderStatus') {
                        return (
                          <td key={col.id} className="px-4 py-3.5">
                            <OrderStatusBadge status={order.orderStatus} iconOnly />
                          </td>
                        );
                      }
                      if (col.id === 'settlement') {
                        const st = order.tracking?.settlementStatus || 'NA';
                        return (
                          <td key={col.id} className="px-4 py-3.5">
                            <span
                              title={st}
                              aria-label={`Settlement: ${st}`}
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-full ${
                                st === 'SETTLED'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : st === 'PENDING'
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-slate-100 text-slate-400'
                              }`}
                            >
                              {st === 'SETTLED' ? (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              ) : st === 'PENDING' ? (
                                <Clock className="h-3.5 w-3.5" />
                              ) : (
                                <Minus className="h-3.5 w-3.5" />
                              )}
                            </span>
                          </td>
                        );
                      }
                      if (col.id === 'notes') {
                        const hasAdmin = Boolean(order.adminNotes);
                        const hasCust = Boolean(order.notes);
                        return (
                          <td
                            key={col.id}
                            title={[
                              hasAdmin ? `Admin: ${order.adminNotes}` : '',
                              hasCust ? `Customer: ${order.notes}` : '',
                            ]
                              .filter(Boolean)
                              .join('\n')}
                            className="max-w-[200px] px-4 py-3.5 text-slate-500"
                          >
                            {!hasAdmin && !hasCust ? (
                              '—'
                            ) : (
                              <div className="space-y-0.5">
                                {hasAdmin && (
                                  <p className="truncate font-medium text-indigo-700">
                                    Admin: {order.adminNotes}
                                  </p>
                                )}
                                {hasCust && <p className="truncate text-slate-500">{order.notes}</p>}
                              </div>
                            )}
                          </td>
                        );
                      }
                      if (col.id === 'totalAmount') {
                        return (
                          <td
                            key={col.id}
                            className="px-4 py-3.5 text-right font-bold text-slate-900 tabular-nums"
                          >
                            {formatPrice(order.totalAmount)}
                          </td>
                        );
                      }
                      return <td key={col.id} className="px-4 py-3.5">—</td>;
                    })}
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Pagination */}
      {renderPaginationBar()}

      {/* Order Inspector Modal */}
      <OrderInspectorDrawer
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onEditOrder={canEditOrderPerm ? (o) => setEditingOrder(o) : undefined}
        onOrderUpdated={(updated) => {
          setSelectedOrder(updated);
          invalidateOrders();
        }}
        onOrderDeleted={(deletedId) => {
          if (deletedId) {
            clearHighlight(deletedId);
            markOrderRead(deletedId);
          }
          invalidateOrders();
        }}
      />

      {canCreateOrder && (
        <CreateAdminOrderModal
          open={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          statusOptions={configuredStatuses}
          onCreated={(created) => {
            invalidateOrders();
            if (created) setSelectedOrder(created);
          }}
        />
      )}

      <EditOrderModal
        order={editingOrder}
        onClose={() => setEditingOrder(null)}
        onSaved={(updated) => {
          setEditingOrder(null);
          if (selectedOrder?._id === updated?._id) {
            setSelectedOrder(updated);
          }
          invalidateOrders();
        }}
      />

      <CourierDispatchModal
        open={dispatchOrders.length > 0}
        orders={dispatchOrders}
        onClose={() => setDispatchOrders([])}
        onDispatched={() => {
          setSelectedIds([]);
          invalidateOrders();
        }}
      />

      <OrdersColumnsModal
        open={columnsModalOpen}
        columns={columns}
        onChange={updateColumns}
        onReset={() => updateColumns(DEFAULT_ORDER_COLUMNS)}
        onClose={() => setColumnsModalOpen(false)}
      />

      {/* Mobile Floating Filter Sidebar */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 sm:hidden">
          <div
            className="absolute inset-0 bg-slate-900/45"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <aside className="absolute inset-y-0 right-0 flex h-[100dvh] w-[86vw] max-w-[320px] flex-col rounded-l-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Filter Orders</h3>
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-100 px-1.5 text-[10px] font-bold text-indigo-700">
                    {activeFilterCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 text-xs">
              {/* Date & Time Range */}
              <div className="space-y-2">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Date &amp; Time Range
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'today', label: 'Today' },
                    { id: 'yesterday', label: 'Yesterday' },
                    { id: '7d', label: 'Last 7d' },
                    { id: 'month', label: 'This Month' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyMobileDatePreset(p.id)}
                      className="h-8 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <label className="block space-y-1">
                  <span className="text-[10px] font-semibold text-slate-500">From</span>
                  <input
                    type="datetime-local"
                    value={dateFrom}
                    onChange={(e) => {
                      setDateFrom(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[10px] font-semibold text-slate-500">To</span>
                  <input
                    type="datetime-local"
                    value={dateTo}
                    onChange={(e) => {
                      setDateTo(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>
              </div>

              {/* Payment Status */}
              <div className="space-y-1.5">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Payment Status
                </p>
                <CustomSelect
                  value={paymentStatusFilter}
                  onChange={(val) => {
                    setPaymentStatusFilter(val);
                    setPage(1);
                  }}
                  options={PAYMENT_STATUS_OPTIONS}
                />
              </div>

              {/* Payment Method */}
              <div className="space-y-1.5">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Payment Method
                </p>
                <CustomSelect
                  value={paymentMethodFilter}
                  onChange={(val) => {
                    setPaymentMethodFilter(val);
                    setPage(1);
                  }}
                  options={PAYMENT_METHOD_OPTIONS}
                />
              </div>

              {/* Sort Orders */}
              <div className="space-y-1.5">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Sort By
                </p>
                <CustomSelect
                  value={activePresetSort}
                  onChange={handlePresetSortChange}
                  options={[
                    ...SORT_OPTIONS,
                    ...(activePresetSort === 'custom'
                      ? [{ value: 'custom', label: `Sorted: ${sortField} (${sortDir.toUpperCase()})` }]
                      : []),
                  ]}
                />
              </div>

              {/* Per Page */}
              <div className="space-y-1.5">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Orders Per Page
                </p>
                <CustomSelect
                  value={perPage}
                  onChange={(val) => {
                    setPerPage(Number(val));
                    setPage(1);
                  }}
                  options={[15, 25, 50, 100, 200].map((c) => ({ value: c, label: `${c} orders` }))}
                />
              </div>
            </div>

            <div className="flex items-center gap-2 border-t border-slate-100 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={resetAllFilters}
                className="h-10 flex-1 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reset All
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="h-10 flex-1 rounded-xl bg-indigo-600 text-xs font-bold text-white hover:bg-indigo-700"
              >
                Done
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
