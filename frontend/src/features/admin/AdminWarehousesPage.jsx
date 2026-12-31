import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeftRight,
  Bell,
  Boxes,
  Check,
  ClipboardList,
  Edit3,
  History,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  Send,
  SlidersHorizontal,
  Truck,
  Warehouse,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { useUrlTab } from '../../hooks/useUrlTab';
import { CustomSelect } from '../../components/common/FormControls';
import { formatPrice } from '../../utils/formatPrice';

const TAB_IDS = ['hubs', 'stock', 'restock', 'transfers', 'movements', 'alerts'];

const URGENCY_STYLES = {
  CRITICAL: 'bg-rose-50 text-rose-700 border-rose-200',
  HIGH: 'bg-amber-50 text-amber-800 border-amber-200',
  MEDIUM: 'bg-sky-50 text-sky-700 border-sky-200',
  LOW: 'bg-slate-100 text-slate-600 border-slate-200',
};

const TRANSFER_STYLES = {
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
  IN_TRANSIT: 'bg-sky-50 text-sky-700 border-sky-200',
  PARTIALLY_RECEIVED: 'bg-amber-50 text-amber-800 border-amber-200',
  RECEIVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
};

const EMPTY_WH_FORM = {
  name: '',
  code: '',
  type: 'REGIONAL',
  city: '',
  address: '',
  contactPerson: '',
  phone: '',
  maxCapacityUnits: 5000,
  priority: 2,
  isDefault: false,
  isActive: true,
};

export function AdminWarehousesPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useUrlTab(TAB_IDS, 'hubs');

  // Shared Warehouse Modal
  const [whModalOpen, setWhModalOpen] = useState(false);
  const [editingWh, setEditingWh] = useState(null);
  const [whForm, setWhForm] = useState(EMPTY_WH_FORM);
  const [savingWh, setSavingWh] = useState(false);

  // Stock Matrix State
  const [stockWh, setStockWh] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [stockSearch, setStockSearch] = useState('');
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustForm, setAdjustForm] = useState({
    mode: 'ADD',
    quantity: '',
    bucket: 'onHand',
    reason: 'Restock / Count adjustment',
    binLocation: '',
  });
  const [savingAdjust, setSavingAdjust] = useState(false);

  // Restock State
  const [restockWh, setRestockWh] = useState('');
  const [velocityDays, setVelocityDays] = useState('30');
  const [coverageDays, setCoverageDays] = useState('30');
  const [restockUrgency, setRestockUrgency] = useState('');
  const [restockSearch, setRestockSearch] = useState('');
  const [selectedRestock, setSelectedRestock] = useState({});
  const [draftPoModalOpen, setDraftPoModalOpen] = useState(false);
  const [draftPoSupplier, setDraftPoSupplier] = useState('');
  const [draftingPo, setDraftingPo] = useState(false);

  // Transfer State
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferForm, setTransferForm] = useState({
    fromWarehouseId: '',
    toWarehouseId: '',
    courierOrDriver: '',
    notes: '',
    items: [{ productId: '', requestedQty: 5 }],
  });
  const [savingTransfer, setSavingTransfer] = useState(false);

  // Movement Ledger State
  const [movWh, setMovWh] = useState('');
  const [movType, setMovType] = useState('');
  const [movSearch, setMovSearch] = useState('');

  // Queries
  const { data: whData, isLoading: loadingWh } = useQuery({
    queryKey: ['admin', 'warehouses'],
    queryFn: () => adminApi.getWarehouses(),
  });
  const warehouses = whData?.warehouses || [];
  const kpis = whData?.kpis || {};

  const { data: stockData, isLoading: loadingStock } = useQuery({
    queryKey: ['admin', 'warehouse-stock', stockWh, stockFilter, stockSearch],
    queryFn: () =>
      adminApi.getWarehouseStock({
        warehouseId: stockWh,
        filter: stockFilter,
        q: stockSearch,
        limit: 100,
      }),
    enabled: activeTab === 'stock',
  });

  const { data: restockData, isLoading: loadingRestock } = useQuery({
    queryKey: ['admin', 'restock-suggestions', restockWh, velocityDays, coverageDays, restockUrgency, restockSearch],
    queryFn: () =>
      adminApi.getRestockSuggestions({
        warehouseId: restockWh,
        velocityDays,
        coverageDays,
        urgency: restockUrgency,
        q: restockSearch,
      }),
    enabled: activeTab === 'restock',
  });

  const { data: suppliersData } = useQuery({
    queryKey: ['purchases', 'suppliers'],
    queryFn: () => adminApi.getSuppliers(),
    enabled: draftPoModalOpen,
  });

  const { data: transfers = [], isLoading: loadingTransfers } = useQuery({
    queryKey: ['admin', 'stock-transfers'],
    queryFn: () => adminApi.getStockTransfers(),
    enabled: activeTab === 'transfers',
  });

  const { data: productsForTransfer } = useQuery({
    queryKey: ['admin', 'products', 'transfer-picker'],
    queryFn: () => adminApi.getProducts({ limit: 200 }),
    enabled: transferModalOpen,
  });

  const { data: movementsData, isLoading: loadingMovements } = useQuery({
    queryKey: ['admin', 'stock-movements', movWh, movType, movSearch],
    queryFn: () =>
      adminApi.getStockMovements({ warehouseId: movWh, type: movType, q: movSearch, limit: 80 }),
    enabled: activeTab === 'movements',
  });

  const { data: alerts = [], isLoading: loadingAlerts } = useQuery({
    queryKey: ['admin', 'stock-alerts'],
    queryFn: () => adminApi.getStockAlertsAdmin(),
    enabled: activeTab === 'alerts',
  });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'warehouses'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'warehouse-stock'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'restock-suggestions'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'stock-transfers'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'stock-movements'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
  };

  // Warehouse CRUD Handlers
  const openCreateWh = () => {
    setEditingWh(null);
    setWhForm(EMPTY_WH_FORM);
    setWhModalOpen(true);
  };
  const openEditWh = (wh) => {
    setEditingWh(wh);
    setWhForm({
      name: wh.name || '',
      code: wh.code || '',
      type: wh.type || 'REGIONAL',
      city: wh.city || '',
      address: wh.address || '',
      contactPerson: wh.contactPerson || '',
      phone: wh.phone || '',
      maxCapacityUnits: wh.maxCapacityUnits ?? 5000,
      priority: wh.priority ?? 2,
      isDefault: Boolean(wh.isDefault),
      isActive: wh.isActive !== false,
    });
    setWhModalOpen(true);
  };
  const handleSaveWh = async (e) => {
    e.preventDefault();
    setSavingWh(true);
    try {
      if (editingWh) {
        await adminApi.updateWarehouse(editingWh._id, whForm);
        toast.success('Warehouse updated');
      } else {
        await adminApi.createWarehouse(whForm);
        toast.success('Warehouse created');
      }
      setWhModalOpen(false);
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save warehouse');
    } finally {
      setSavingWh(false);
    }
  };

  // Quick Stock Adjust Handler
  const openAdjust = (row) => {
    setAdjustTarget(row);
    setAdjustForm({
      mode: 'ADD',
      quantity: '',
      bucket: 'onHand',
      reason: 'Manual adjustment',
      binLocation: row.binLocation || '',
    });
  };
  const handleSaveAdjust = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const qty = Number(adjustForm.quantity || 0);
    let delta = qty;
    let type = 'MANUAL_ADJUST';
    if (adjustForm.mode === 'REMOVE') delta = -Math.abs(qty);
    else if (adjustForm.mode === 'DAMAGE') {
      delta = Math.abs(qty);
      type = 'DAMAGE_WRITEOFF';
    } else if (adjustForm.mode === 'SET') {
      const cur = adjustForm.bucket === 'damaged' ? adjustTarget.damaged : adjustTarget.onHand;
      delta = qty - Number(cur || 0);
      type = 'STOCKTAKE_RECONCILE';
    }

    setSavingAdjust(true);
    try {
      const res = await adminApi.adjustWarehouseStock({
        warehouseId: adjustTarget.warehouseId?._id || adjustTarget.warehouseId,
        productId: adjustTarget.productId?._id || adjustTarget.productId,
        variantId: adjustTarget.variantId || null,
        delta,
        bucket: adjustForm.mode === 'DAMAGE' ? 'damaged' : adjustForm.bucket,
        type,
        reason: adjustForm.reason,
        binLocation: adjustForm.binLocation,
      });
      toast.success(
        res.pendingAlertCount > 0
          ? `Stock updated! ${res.pendingAlertCount} customer(s) waiting for Back-in-Stock alert.`
          : 'Stock adjusted & recorded in ledger'
      );
      setAdjustTarget(null);
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Stock adjustment failed');
    } finally {
      setSavingAdjust(false);
    }
  };

  // Restock Bulk Draft PO
  const restockItems = restockData?.suggestions || [];
  const selectedRestockList = useMemo(
    () => restockItems.filter((it) => selectedRestock[it.key]),
    [restockItems, selectedRestock]
  );

  const handleBulkDraftPo = async (e) => {
    e.preventDefault();
    if (!draftPoSupplier && selectedRestockList.some((x) => !x.defaultSupplierId)) {
      toast.error('Select a fallback supplier');
      return;
    }
    setDraftingPo(true);
    try {
      const res = await adminApi.createRestockDraftPo({
        warehouseId: restockWh || restockData?.defaultWarehouseId,
        fallbackSupplierId: draftPoSupplier,
        items: selectedRestockList.map((x) => ({
          productId: x.productId,
          variantId: x.variantId,
          variantLabel: x.variantLabel,
          titleSnapshot: x.title,
          sku: x.sku,
          quantity: selectedRestock[x.key]?.qty || x.suggestedQty,
          unitCost: x.unitCost || 0,
          supplierId: x.defaultSupplierId || draftPoSupplier,
        })),
      });
      toast.success(`Created ${res.createdCount} Draft PO(s)! Review under Suppliers & POs.`);
      setSelectedRestock({});
      setDraftPoModalOpen(false);
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to draft PO');
    } finally {
      setDraftingPo(false);
    }
  };

  // Transfer Handlers
  const handleCreateTransfer = async (e) => {
    e.preventDefault();
    setSavingTransfer(true);
    try {
      await adminApi.createStockTransfer(transferForm);
      toast.success('Transfer draft created');
      setTransferModalOpen(false);
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create transfer');
    } finally {
      setSavingTransfer(false);
    }
  };

  const handleDispatchTransfer = async (id) => {
    try {
      await adminApi.dispatchStockTransfer(id);
      toast.success('Transfer dispatched (In-Transit)');
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Dispatch failed');
    }
  };

  const handleReceiveTransfer = async (id) => {
    try {
      await adminApi.receiveStockTransfer(id, {});
      toast.success('Transfer received & stock added!');
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Receive failed');
    }
  };

  const handleNotifyAlert = async (productId) => {
    try {
      const res = await adminApi.notifyStockAlerts(productId);
      toast.success(`Notified ${res.notifiedCount} customer(s)`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'stock-alerts'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Notification failed');
    }
  };

  const whOptions = [
    { value: '', label: 'All Warehouses' },
    ...warehouses.map((w) => ({ value: w._id, label: `${w.name} (${w.code})` })),
  ];

  const groupedAlerts = useMemo(() => {
    const map = new Map();
    for (const a of alerts) {
      const pid = String(a.product?._id || a.product || '');
      if (!pid) continue;
      if (!map.has(pid)) {
        map.set(pid, {
          productId: pid,
          title: a.product?.title || 'Product',
          sku: a.product?.sku || '',
          totalStock: a.product?.totalStock ?? 0,
          pending: 0,
          notified: 0,
        });
      }
      const g = map.get(pid);
      if (a.status === 'PENDING') g.pending += 1;
      else g.notified += 1;
    }
    return [...map.values()].sort((a, b) => b.pending - a.pending);
  }, [alerts]);

  return (
    <div className="min-w-0 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Warehouses &amp; Inventory Command
          </h1>
          <p className="text-xs text-slate-500">
            Real multi-warehouse stock matrix, sales-velocity restock engine, transfers &amp; immutable audit ledger
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/finance?tab=suppliers"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ClipboardList className="h-3.5 w-3.5 text-indigo-600" />
            Suppliers &amp; POs
          </Link>
          <button
            type="button"
            onClick={openCreateWh}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
          >
            <Plus className="h-3.5 w-3.5" /> Add Warehouse
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Available Units</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {(kpis.totalAvailable || 0).toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {kpis.totalWarehouses || 0} hubs · {kpis.totalSkus || 0} SKU rows
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Incoming (PO / Transit)</p>
          <p className="mt-1 text-2xl font-bold text-sky-700 tabular-nums">
            {(kpis.totalIncoming || 0).toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">Prevents duplicate ordering</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Damaged / Quarantine</p>
          <p className="mt-1 text-2xl font-bold text-rose-600 tabular-nums">
            {(kpis.totalDamaged || 0).toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">Excluded from storefront</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Inventory Valuation</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
            {kpis.totalStockValue !== null && kpis.totalStockValue !== undefined
              ? formatPrice(kpis.totalStockValue)
              : 'Restricted'}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">At Weighted Avg Cost (WAC)</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 text-xs">
        {[
          { id: 'hubs', label: 'Warehouses', icon: Warehouse },
          { id: 'stock', label: 'Stock Matrix', icon: Boxes },
          { id: 'restock', label: 'Smart Restock', icon: RefreshCw },
          { id: 'transfers', label: 'Transfers', icon: ArrowLeftRight },
          { id: 'movements', label: 'Ledger', icon: History },
          { id: 'alerts', label: 'Back-in-Stock', icon: Bell },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 font-semibold transition ${
                active
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* ─── TAB 1: WAREHOUSE HUBS ─── */}
      {activeTab === 'hubs' && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {loadingWh ? (
            <p className="text-xs text-slate-400">Loading warehouses...</p>
          ) : (
            warehouses.map((wh) => (
              <div
                key={wh._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Warehouse className="h-4 w-4" />
                    </span>
                    <div className="flex items-center gap-1.5">
                      {wh.isDefault && (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                          DEFAULT
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          wh.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {wh.isActive ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </div>
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-slate-900">{wh.name}</h3>
                  <p className="font-mono text-[11px] text-slate-400">
                    {wh.code} · {wh.type} {wh.city ? `· ${wh.city}` : ''}
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-[11px]">
                    <div>
                      <span className="block font-bold text-slate-900 tabular-nums">{wh.availableUnits}</span>
                      <span className="text-slate-400">Available</span>
                    </div>
                    <div>
                      <span className="block font-bold text-sky-700 tabular-nums">{wh.incomingUnits}</span>
                      <span className="text-slate-400">Incoming</span>
                    </div>
                    <div>
                      <span className="block font-bold text-rose-600 tabular-nums">{wh.damagedUnits}</span>
                      <span className="text-slate-400">Damaged</span>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1 text-xs">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500">Capacity used</span>
                      <span className="font-bold text-slate-700 tabular-nums">{wh.capacityPct}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          wh.capacityPct > 85 ? 'bg-rose-500' : 'bg-indigo-600'
                        }`}
                        style={{ width: `${wh.capacityPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setStockWh(wh._id);
                      setActiveTab('stock');
                    }}
                    className="font-semibold text-indigo-600 hover:underline"
                  >
                    View Stock ({wh.skuCount} SKUs)
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditWh(wh)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ─── TAB 2: STOCK MATRIX ─── */}
      {activeTab === 'stock' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
            <div className="relative w-full sm:min-w-[200px] sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                placeholder="Search product, SKU, variant or bin code..."
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div className="w-full sm:w-52">
              <CustomSelect value={stockWh} onChange={setStockWh} options={whOptions} />
            </div>
            <div className="w-full sm:w-40">
              <CustomSelect
                value={stockFilter}
                onChange={setStockFilter}
                options={[
                  { value: 'all', label: 'All Stock' },
                  { value: 'low_stock', label: 'Low Stock (≤10)' },
                  { value: 'out_of_stock', label: 'Out of Stock' },
                  { value: 'incoming', label: 'Has Incoming PO' },
                  { value: 'damaged', label: 'Has Damaged' },
                ]}
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Product / Variant</th>
                    <th className="px-4 py-3">Warehouse</th>
                    <th className="px-4 py-3">Bin</th>
                    <th className="px-4 py-3 text-right">On-Hand</th>
                    <th className="px-4 py-3 text-right">Incoming</th>
                    <th className="px-4 py-3 text-right">Damaged</th>
                    <th className="px-4 py-3 text-right">Available</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingStock ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-8 text-center text-slate-400">
                        Loading stock matrix...
                      </td>
                    </tr>
                  ) : (stockData?.items || []).length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-8 text-center text-slate-400">
                        No matching stock records found.
                      </td>
                    </tr>
                  ) : (
                    (stockData?.items || []).map((row) => (
                      <tr key={row._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3">
                          <div className="font-semibold text-slate-900">{row.productTitle}</div>
                          <div className="font-mono text-[10px] text-slate-400">
                            {row.sku} {row.variantLabel ? `· ${row.variantLabel}` : ''}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{row.warehouseId?.code || '—'}</td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                          {row.binLocation || '—'}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">{row.onHand}</td>
                        <td className="px-4 py-3 text-right font-semibold text-sky-700 tabular-nums">
                          {row.incoming || 0}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-rose-600 tabular-nums">
                          {row.damaged || 0}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-bold tabular-nums ${
                            row.available === 0
                              ? 'text-rose-600'
                              : row.available <= row.lowStockThreshold
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {row.available}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openAdjust(row)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <SlidersHorizontal className="h-3 w-3" /> Adjust
                          </button>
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

      {/* ─── TAB 3: SMART RESTOCK ENGINE ─── */}
      {activeTab === 'restock' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3">
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
              <div className="relative col-span-2 sm:w-52">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={restockSearch}
                  onChange={(e) => setRestockSearch(e.target.value)}
                  placeholder="Filter SKU / product..."
                  className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-indigo-500"
                />
              </div>
              <div className="col-span-2 sm:w-44">
                <CustomSelect value={restockWh} onChange={setRestockWh} options={whOptions} />
              </div>
              <div className="w-full sm:w-32">
                <CustomSelect
                  value={velocityDays}
                  onChange={setVelocityDays}
                  options={[
                    { value: '7', label: '7d pace' },
                    { value: '14', label: '14d pace' },
                    { value: '30', label: '30d pace' },
                    { value: '60', label: '60d pace' },
                  ]}
                />
              </div>
              <div className="w-full sm:w-36">
                <CustomSelect
                  value={coverageDays}
                  onChange={setCoverageDays}
                  options={[
                    { value: '14', label: 'Cover 14d' },
                    { value: '30', label: 'Cover 30d' },
                    { value: '45', label: 'Cover 45d' },
                    { value: '60', label: 'Cover 60d' },
                  ]}
                />
              </div>
              <div className="col-span-2 sm:w-32">
                <CustomSelect
                  value={restockUrgency}
                  onChange={setRestockUrgency}
                  options={[
                    { value: '', label: 'All Urgency' },
                    { value: 'CRITICAL', label: 'Critical' },
                    { value: 'HIGH', label: 'High' },
                    { value: 'MEDIUM', label: 'Medium' },
                  ]}
                />
              </div>
            </div>

            <button
              type="button"
              disabled={selectedRestockList.length === 0}
              onClick={() => setDraftPoModalOpen(true)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-40 sm:w-auto"
            >
              <PackageCheck className="h-3.5 w-3.5" />
              Draft PO ({selectedRestockList.length})
            </button>
          </div>

          {restockData?.summary && (
            <div className="flex flex-wrap gap-3 text-xs">
              <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 font-bold text-rose-700">
                Critical: {restockData.summary.criticalCount}
              </span>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 font-bold text-amber-800">
                High: {restockData.summary.highCount}
              </span>
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1 font-semibold text-slate-700">
                Suggested Total: {restockData.summary.totalSuggestedUnits} units
              </span>
              {restockData.summary.estimatedReorderCost !== null && (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-bold text-emerald-700">
                  Est. Cost: {formatPrice(restockData.summary.estimatedReorderCost)}
                </span>
              )}
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        checked={restockItems.length > 0 && selectedRestockList.length === restockItems.length}
                        onChange={(e) => {
                          if (e.target.checked) {
                            const next = {};
                            restockItems.forEach((it) => {
                              next[it.key] = { qty: it.suggestedQty };
                            });
                            setSelectedRestock(next);
                          } else {
                            setSelectedRestock({});
                          }
                        }}
                        className="h-3.5 w-3.5 accent-indigo-600"
                      />
                    </th>
                    <th className="px-4 py-3">Product / Variant</th>
                    <th className="px-3 py-3">Urgency</th>
                    <th className="px-3 py-3 text-right">Avail</th>
                    <th className="px-3 py-3 text-right">Incoming</th>
                    <th className="px-3 py-3 text-right">{velocityDays}d Sold</th>
                    <th className="px-3 py-3 text-right">Days Left</th>
                    <th className="px-4 py-3 text-right">Reorder Qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingRestock ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-8 text-center text-slate-400">
                        Calculating real sales velocity &amp; stockout ETA...
                      </td>
                    </tr>
                  ) : restockItems.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-8 text-center text-emerald-700">
                        All SKUs look healthy for the selected window!
                      </td>
                    </tr>
                  ) : (
                    restockItems.map((it) => {
                      const checked = Boolean(selectedRestock[it.key]);
                      return (
                        <tr key={it.key} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setSelectedRestock((prev) => {
                                  const next = { ...prev };
                                  if (e.target.checked) next[it.key] = { qty: it.suggestedQty };
                                  else delete next[it.key];
                                  return next;
                                })
                              }
                              className="h-3.5 w-3.5 accent-indigo-600"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">{it.title}</div>
                            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-slate-400">
                              <span>
                                {it.sku} {it.variantLabel ? `· ${it.variantLabel}` : ''}
                              </span>
                              {it.pendingAlerts > 0 && (
                                <span className="rounded bg-amber-100 px-1.5 py-0.5 font-sans font-bold text-amber-800">
                                  {it.pendingAlerts} alert(s)
                                </span>
                              )}
                              {it.transferHint && (
                                <span className="rounded bg-sky-100 px-1.5 py-0.5 font-sans font-bold text-sky-700">
                                  Transfer hint: {it.transferHint.available} in {it.transferHint.warehouseCode}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                URGENCY_STYLES[it.urgency] || URGENCY_STYLES.LOW
                              }`}
                            >
                              {it.urgency}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right font-bold text-amber-700 tabular-nums">
                            {it.available}
                          </td>
                          <td className="px-3 py-3 text-right font-semibold text-sky-700 tabular-nums">
                            {it.incoming}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums text-slate-600">
                            {it.soldInWindow}
                          </td>
                          <td className="px-3 py-3 text-right font-semibold tabular-nums">
                            {it.daysLeft !== null ? `${it.daysLeft}d` : '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <input
                              type="number"
                              min={1}
                              value={selectedRestock[it.key]?.qty ?? it.suggestedQty}
                              onChange={(e) =>
                                setSelectedRestock((prev) => ({
                                  ...prev,
                                  [it.key]: { qty: Math.max(1, Number(e.target.value || 1)) },
                                }))
                              }
                              className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-right font-bold text-indigo-700 outline-none focus:border-indigo-500"
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 4: INTER-WAREHOUSE TRANSFERS ─── */}
      {activeTab === 'transfers' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Inter-Warehouse Stock Transfers</h2>
            <button
              type="button"
              onClick={() => {
                setTransferForm({
                  fromWarehouseId: warehouses[0]?._id || '',
                  toWarehouseId: warehouses[1]?._id || '',
                  courierOrDriver: '',
                  notes: '',
                  items: [{ productId: '', requestedQty: 5 }],
                });
                setTransferModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
            >
              <Plus className="h-3.5 w-3.5" /> New Transfer
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Transfer #</th>
                    <th className="px-4 py-3">Route</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingTransfers ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                        Loading transfers...
                      </td>
                    </tr>
                  ) : transfers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                        No inter-warehouse transfers yet.
                      </td>
                    </tr>
                  ) : (
                    transfers.map((tr) => (
                      <tr key={tr._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-mono font-bold text-slate-900">
                          {tr.transferNumber}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {tr.fromWarehouseId?.code || '—'} → {tr.toWarehouseId?.code || '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {(tr.items || []).reduce((s, i) => s + Number(i.requestedQty || 0), 0)} units (
                          {(tr.items || []).length} SKUs)
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              TRANSFER_STYLES[tr.status] || TRANSFER_STYLES.DRAFT
                            }`}
                          >
                            {tr.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          {tr.status === 'DRAFT' && (
                            <button
                              type="button"
                              onClick={() => handleDispatchTransfer(tr._id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-sky-700"
                            >
                              <Truck className="h-3 w-3" /> Dispatch
                            </button>
                          )}
                          {['IN_TRANSIT', 'PARTIALLY_RECEIVED'].includes(tr.status) && (
                            <button
                              type="button"
                              onClick={() => handleReceiveTransfer(tr._id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                            >
                              <Check className="h-3 w-3" /> Receive All
                            </button>
                          )}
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

      {/* ─── TAB 5: STOCK MOVEMENT LEDGER ─── */}
      {activeTab === 'movements' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
            <div className="relative w-full sm:min-w-[200px] sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={movSearch}
                onChange={(e) => setMovSearch(e.target.value)}
                placeholder="Search SKU, PO/Transfer ref or reason..."
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div className="w-full sm:w-48">
              <CustomSelect value={movWh} onChange={setMovWh} options={whOptions} />
            </div>
            <div className="w-full sm:w-44">
              <CustomSelect
                value={movType}
                onChange={setMovType}
                options={[
                  { value: '', label: 'All Types' },
                  { value: 'PO_RECEIVE', label: 'PO Receive' },
                  { value: 'MANUAL_ADJUST', label: 'Manual Adjust' },
                  { value: 'STOCKTAKE_RECONCILE', label: 'Stocktake' },
                  { value: 'DAMAGE_WRITEOFF', label: 'Damage' },
                  { value: 'TRANSFER_OUT', label: 'Transfer Out' },
                  { value: 'TRANSFER_IN', label: 'Transfer In' },
                  { value: 'INITIAL_SEED', label: 'Initial Seed' },
                ]}
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Product / SKU</th>
                    <th className="px-4 py-3">Hub</th>
                    <th className="px-4 py-3 text-right">Delta</th>
                    <th className="px-4 py-3 text-right">Before → After</th>
                    <th className="px-4 py-3">By / Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingMovements ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                        Loading ledger...
                      </td>
                    </tr>
                  ) : (movementsData?.movements || []).length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                        No stock movements recorded yet.
                      </td>
                    </tr>
                  ) : (
                    (movementsData?.movements || []).map((m) => (
                      <tr key={m._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 whitespace-nowrap text-[11px] text-slate-500">
                          {new Date(m.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                            {m.type}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="font-semibold text-slate-900">{m.titleSnapshot}</div>
                          <div className="font-mono text-[10px] text-slate-400">
                            {m.sku} {m.variantLabel ? `· ${m.variantLabel}` : ''}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">{m.warehouseId?.code || '—'}</td>
                        <td
                          className={`px-4 py-2.5 text-right font-bold tabular-nums ${
                            m.quantityDelta > 0 ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-[11px] tabular-nums text-slate-600">
                          {m.beforeQty} → {m.afterQty}
                        </td>
                        <td className="px-4 py-2.5 text-[11px] text-slate-600">
                          <span className="font-semibold">{m.performedBy?.name || 'System'}</span>
                          {m.reason ? ` — ${m.reason}` : ''}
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

      {/* ─── TAB 6: BACK-IN-STOCK ALERTS ─── */}
      {activeTab === 'alerts' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-4 py-3 text-right">Stock</th>
                  <th className="px-4 py-3 text-right">Pending Waitlist</th>
                  <th className="px-4 py-3 text-right">Notified</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingAlerts ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                      Loading stock alerts...
                    </td>
                  </tr>
                ) : groupedAlerts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                      No back-in-stock subscriptions yet.
                    </td>
                  </tr>
                ) : (
                  groupedAlerts.map((g) => (
                    <tr key={g.productId} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <div className="font-semibold text-slate-900">{g.title}</div>
                        <div className="font-mono text-[10px] text-slate-400">{g.sku}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">{g.totalStock}</td>
                      <td className="px-4 py-3 text-right font-bold text-amber-700 tabular-nums">
                        {g.pending}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-500 tabular-nums">{g.notified}</td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          disabled={g.pending === 0 || g.totalStock <= 0}
                          onClick={() => handleNotifyAlert(g.productId)}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-600 disabled:opacity-40"
                        >
                          <Send className="h-3 w-3" /> Notify Waitlist
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── MODAL: CREATE / EDIT WAREHOUSE ─── */}
      {whModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/45" onClick={() => setWhModalOpen(false)} />
          <form
            onSubmit={handleSaveWh}
            className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingWh ? 'Edit Warehouse' : 'Add New Warehouse'}
              </h3>
              <button type="button" onClick={() => setWhModalOpen(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold">Name *</label>
                <input
                  required
                  value={whForm.name}
                  onChange={(e) => setWhForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Code *</label>
                <input
                  required
                  value={whForm.code}
                  onChange={(e) => setWhForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                  placeholder="DHK-02"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Type</label>
                <CustomSelect
                  value={whForm.type}
                  onChange={(v) => setWhForm((p) => ({ ...p, type: v }))}
                  options={[
                    { value: 'MAIN', label: 'Main Hub' },
                    { value: 'REGIONAL', label: 'Regional Depot' },
                    { value: 'STORE', label: 'Retail Store' },
                    { value: 'THIRD_PARTY', label: '3PL / Courier Hub' },
                  ]}
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Max Capacity (Units)</label>
                <input
                  type="number"
                  min={0}
                  value={whForm.maxCapacityUnits}
                  onChange={(e) => setWhForm((p) => ({ ...p, maxCapacityUnits: Number(e.target.value) }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">City</label>
                <input
                  value={whForm.city}
                  onChange={(e) => setWhForm((p) => ({ ...p, city: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Phone</label>
                <input
                  value={whForm.phone}
                  onChange={(e) => setWhForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold">Address</label>
                <input
                  value={whForm.address}
                  onChange={(e) => setWhForm((p) => ({ ...p, address: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
                />
              </div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={whForm.isDefault}
                  onChange={(e) => setWhForm((p) => ({ ...p, isDefault: e.target.checked }))}
                  className="accent-indigo-600"
                />
                Set as Default Hub
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={whForm.isActive}
                  onChange={(e) => setWhForm((p) => ({ ...p, isActive: e.target.checked }))}
                  className="accent-indigo-600"
                />
                Active
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setWhModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingWh}
                className="rounded-xl bg-slate-900 px-5 py-2 font-semibold text-white hover:bg-indigo-600"
              >
                {savingWh ? 'Saving...' : 'Save Warehouse'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ─── MODAL: QUICK STOCK ADJUST ─── */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/45" onClick={() => setAdjustTarget(null)} />
          <form
            onSubmit={handleSaveAdjust}
            className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Adjust Stock</h3>
                <p className="text-[11px] text-slate-500">
                  {adjustTarget.productTitle} {adjustTarget.variantLabel ? `· ${adjustTarget.variantLabel}` : ''}
                </p>
              </div>
              <button type="button" onClick={() => setAdjustTarget(null)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-semibold">Action</label>
                <CustomSelect
                  value={adjustForm.mode}
                  onChange={(v) => setAdjustForm((p) => ({ ...p, mode: v }))}
                  options={[
                    { value: 'ADD', label: 'Add (+)' },
                    { value: 'REMOVE', label: 'Remove (-)' },
                    { value: 'SET', label: 'Set Exact Count' },
                    { value: 'DAMAGE', label: 'Mark Damaged' },
                  ]}
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Quantity *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={adjustForm.quantity}
                  onChange={(e) => setAdjustForm((p) => ({ ...p, quantity: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block font-semibold">Bin / Rack Location</label>
                <input
                  value={adjustForm.binLocation}
                  onChange={(e) => setAdjustForm((p) => ({ ...p, binLocation: e.target.value }))}
                  placeholder="e.g. A2-R3-B1"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono outline-none focus:border-indigo-500"
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block font-semibold">Reason *</label>
                <input
                  required
                  value={adjustForm.reason}
                  onChange={(e) => setAdjustForm((p) => ({ ...p, reason: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingAdjust}
                className="rounded-xl bg-slate-900 px-5 py-2 font-semibold text-white hover:bg-indigo-600"
              >
                {savingAdjust ? 'Saving...' : 'Save Adjustment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ─── MODAL: BULK DRAFT PO FROM RESTOCK ─── */}
      {draftPoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/45" onClick={() => setDraftPoModalOpen(false)} />
          <form
            onSubmit={handleBulkDraftPo}
            className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-2xl sm:p-6"
          >
            <h3 className="text-base font-bold text-slate-900">
              Draft PO for {selectedRestockList.length} Selected Item(s)
            </h3>
            <p className="text-[11px] text-slate-500">
              Items are grouped by supplier. Choose a fallback supplier for items without a default supplier.
            </p>
            <div>
              <label className="mb-1 block font-semibold">Fallback Supplier *</label>
              <CustomSelect
                value={draftPoSupplier}
                onChange={setDraftPoSupplier}
                options={[
                  { value: '', label: 'Select supplier...' },
                  ...(suppliersData?.suppliers || []).map((s) => ({
                    value: s._id,
                    label: `${s.name} ${s.companyName ? `(${s.companyName})` : ''}`,
                  })),
                ]}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDraftPoModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={draftingPo}
                className="rounded-xl bg-slate-900 px-5 py-2 font-semibold text-white hover:bg-indigo-600"
              >
                {draftingPo ? 'Creating...' : 'Create Draft PO'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ─── MODAL: NEW TRANSFER ─── */}
      {transferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/45" onClick={() => setTransferModalOpen(false)} />
          <form
            onSubmit={handleCreateTransfer}
            className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-2xl sm:p-6"
          >
            <h3 className="text-base font-bold text-slate-900">Create Stock Transfer</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold">From Warehouse *</label>
                <CustomSelect
                  value={transferForm.fromWarehouseId}
                  onChange={(v) => setTransferForm((p) => ({ ...p, fromWarehouseId: v }))}
                  options={warehouses.map((w) => ({ value: w._id, label: `${w.name} (${w.code})` }))}
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">To Warehouse *</label>
                <CustomSelect
                  value={transferForm.toWarehouseId}
                  onChange={(v) => setTransferForm((p) => ({ ...p, toWarehouseId: v }))}
                  options={warehouses.map((w) => ({ value: w._id, label: `${w.name} (${w.code})` }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="block font-semibold">Product &amp; Quantity</label>
              {transferForm.items.map((it, idx) => (
                <div key={idx} className="flex gap-2">
                  <div className="flex-1">
                    <CustomSelect
                      value={it.productId}
                      onChange={(v) =>
                        setTransferForm((p) => {
                          const next = [...p.items];
                          next[idx] = { ...next[idx], productId: v };
                          return { ...p, items: next };
                        })
                      }
                      options={[
                        { value: '', label: 'Select product...' },
                        ...(productsForTransfer?.products || []).map((pr) => ({
                          value: pr._id,
                          label: `${pr.title} (${pr.sku})`,
                        })),
                      ]}
                    />
                  </div>
                  <input
                    type="number"
                    min={1}
                    value={it.requestedQty}
                    onChange={(e) =>
                      setTransferForm((p) => {
                        const next = [...p.items];
                        next[idx] = { ...next[idx], requestedQty: Number(e.target.value || 1) };
                        return { ...p, items: next };
                      })
                    }
                    className="w-20 rounded-xl border border-slate-200 px-2 py-2 text-right outline-none"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTransferModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingTransfer}
                className="rounded-xl bg-slate-900 px-5 py-2 font-semibold text-white hover:bg-indigo-600"
              >
                {savingTransfer ? 'Saving...' : 'Create Draft Transfer'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
