import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  CloudDownload,
  CheckSquare,
  Square,
  Search,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  ShoppingCart,
  Package,
  BarChart3,
  Zap,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { useWpSyncStore } from '../../store/wpSyncStore';
import { formatPrice } from '../../utils/formatPrice';
import { CustomSelect } from '../../components/common/FormControls';

export function AdminWpSyncPage() {
  const queryClient = useQueryClient();
  const catalogJob = useWpSyncStore((s) => s.catalogJob);
  const ordersJob = useWpSyncStore((s) => s.ordersJob);
  const lastSiteUrl = useWpSyncStore((s) => s.lastSiteUrl);
  const startCatalogImport = useWpSyncStore((s) => s.startCatalogImport);
  const startOrdersImport = useWpSyncStore((s) => s.startOrdersImport);
  const clearCatalogJob = useWpSyncStore((s) => s.clearCatalogJob);
  const clearOrdersJob = useWpSyncStore((s) => s.clearOrdersJob);

  const [siteUrl, setSiteUrl] = useState(() => lastSiteUrl || '');
  const [authType, setAuthType] = useState('wc_keys');
  const [consumerKey, setConsumerKey] = useState('');
  const [consumerSecret, setConsumerSecret] = useState('');
  const [username, setUsername] = useState('');
  const [appPassword, setAppPassword] = useState('');

  const [loadingPreview, setLoadingPreview] = useState(false);
  const [selectingAll, setSelectingAll] = useState(false);

  const [previewData, setPreviewData] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [selectedCategoryIds, setSelectedCategoryIds] = useState([]);
  const [selectedProductIds, setSelectedProductIds] = useState([]);

  // Selective Import Options
  const [overwriteExisting, setOverwriteExisting] = useState(false);
  const [importImages, setImportImages] = useState(true);
  const [optimizeImagesToWebp, setOptimizeImagesToWebp] = useState(true);
  const [imagePreset, setImagePreset] = useState('original');

  // Active tab: 'catalog' | 'orders'
  const [activeTab, setActiveTab] = useState('catalog');

  // Orders & Sales Analytics Import state
  const [orderStatusFilter, setOrderStatusFilter] = useState('any');
  const [orderAfterDate, setOrderAfterDate] = useState('');
  const [orderBeforeDate, setOrderBeforeDate] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderPage, setOrderPage] = useState(1);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersPreview, setOrdersPreview] = useState(null);
  const [selectedOrderIds, setSelectedOrderIds] = useState([]);
  const [selectingAllOrders, setSelectingAllOrders] = useState(false);
  const [overwriteOrders, setOverwriteOrders] = useState(false);

  const importing = catalogJob?.status === 'RUNNING';
  const importProgress = catalogJob
    ? {
        percent: catalogJob.percent || 0,
        phase: catalogJob.phase || '',
        completedItems: catalogJob.completedItems || 0,
        totalItems: catalogJob.totalItems || 0,
        liveSummary: catalogJob.summary || {},
      }
    : null;
  const importSummary =
    catalogJob && ['COMPLETED', 'FAILED', 'INTERRUPTED'].includes(catalogJob.status)
      ? catalogJob.summary
      : null;

  const importingOrders = ordersJob?.status === 'RUNNING';
  const orderProgress = ordersJob
    ? {
        percent: ordersJob.percent || 0,
        phase: ordersJob.phase || '',
        done: ordersJob.completedItems || 0,
        total: ordersJob.totalItems || 0,
      }
    : null;
  const orderSummary =
    ordersJob && ['COMPLETED', 'FAILED', 'INTERRUPTED'].includes(ordersJob.status)
      ? ordersJob.summary
      : null;

  // Warn before accidental browser refresh / tab close while an import is actively running
  useEffect(() => {
    if (!importing && !importingOrders) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = 'WordPress import is still running. Leaving or reloading may interrupt it.';
      return e.returnValue;
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [importing, importingOrders]);

  const buildCredentials = () => ({
    siteUrl,
    authType,
    consumerKey,
    consumerSecret,
    username,
    appPassword,
  });

  const handleFetchPreview = async (targetPage = 1) => {
    if (!siteUrl.trim()) {
      toast.error('Enter your WordPress site URL');
      return;
    }
    setLoadingPreview(true);
    try {
      const data = await adminApi.previewWpSync({
        ...buildCredentials(),
        page: targetPage,
        perPage: 20,
        search,
        categoryId: categoryFilter,
      });
      setPreviewData(data);
      setPage(targetPage);
      toast.success(
        `Fetched ${data.categories.length} categories & ${data.products.length} products`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to connect to WordPress');
    } finally {
      setLoadingPreview(false);
    }
  };

  const toggleCategory = (wpId) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(wpId) ? prev.filter((id) => id !== wpId) : [...prev, wpId]
    );
  };

  const toggleProduct = (wpId) => {
    setSelectedProductIds((prev) =>
      prev.includes(wpId) ? prev.filter((id) => id !== wpId) : [...prev, wpId]
    );
  };

  const selectNewProductsOnly = () => {
    if (!previewData) return;
    const newIds = previewData.products.filter((p) => !p.alreadyExists).map((p) => p.wpId);
    setSelectedProductIds(newIds);
    toast.success(`Selected ${newIds.length} new products on this page`);
  };

  const handleSelectAllProducts = async () => {
    if (!siteUrl.trim()) return;
    setSelectingAll(true);
    try {
      const data = await adminApi.getAllWpProductIds({
        ...buildCredentials(),
        search,
        categoryId: categoryFilter,
      });
      setSelectedProductIds(data.productIds || []);
      toast.success(`Selected all ${data.total} matching products across all pages`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to fetch all product IDs');
    } finally {
      setSelectingAll(false);
    }
  };

  const handleImportSelected = () => {
    if (selectedCategoryIds.length === 0 && selectedProductIds.length === 0) {
      toast.error('Select at least one category or product to import');
      return;
    }
    startCatalogImport({
      credentials: buildCredentials(),
      selectedCategoryIds,
      selectedProductIds,
      options: {
        overwriteExisting,
        importImages,
        optimizeImagesToWebp,
        imagePreset,
        imageQuality: 78,
      },
    });
  };

  const handleFetchOrders = async (targetPage = 1) => {
    if (!siteUrl.trim()) {
      toast.error('Enter your WordPress site URL');
      return;
    }
    setLoadingOrders(true);
    try {
      const data = await adminApi.previewWpOrders({
        ...buildCredentials(),
        page: targetPage,
        perPage: 25,
        status: orderStatusFilter,
        after: orderAfterDate,
        before: orderBeforeDate,
        search: orderSearch,
      });
      setOrdersPreview(data);
      setOrderPage(targetPage);
      toast.success(`Fetched ${data.orders.length} order(s) (total: ${data.pagination?.total || 0})`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to fetch WordPress orders');
    } finally {
      setLoadingOrders(false);
    }
  };

  const toggleOrder = (wpId) => {
    setSelectedOrderIds((prev) =>
      prev.includes(wpId) ? prev.filter((id) => id !== wpId) : [...prev, wpId]
    );
  };

  const handleSelectAllOrders = async () => {
    if (!siteUrl.trim()) return;
    setSelectingAllOrders(true);
    try {
      const data = await adminApi.getAllWpOrderIds({
        ...buildCredentials(),
        status: orderStatusFilter,
        after: orderAfterDate,
        before: orderBeforeDate,
        search: orderSearch,
      });
      setSelectedOrderIds(data.orderIds || []);
      toast.success(`Selected all ${data.total} matching order(s) across all pages`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to fetch all order IDs');
    } finally {
      setSelectingAllOrders(false);
    }
  };

  const handleImportOrders = () => {
    if (selectedOrderIds.length === 0) {
      toast.error('Select at least one order to import');
      return;
    }
    startOrdersImport({
      credentials: buildCredentials(),
      selectedOrderIds,
      overwriteExisting: overwriteOrders,
      onCompleted: () => {
        queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });
      },
    });
  };

  const handleImportAllOrdersOneClick = () => {
    if (!siteUrl.trim()) {
      toast.error('Enter your WordPress site URL and API keys first');
      return;
    }
    startOrdersImport({
      credentials: buildCredentials(),
      selectedOrderIds: null, // auto-fetch ALL matching orders across all pages
      filters: {
        status: orderStatusFilter,
        after: orderAfterDate,
        before: orderBeforeDate,
        search: orderSearch,
      },
      overwriteExisting: overwriteOrders,
      onCompleted: () => {
        queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            WordPress Direct Selective Sync
          </h1>
          <p className="text-xs text-slate-500">
            Connect via WooCommerce REST API or WordPress Application Password, preview items, and import only what you select.
          </p>
        </div>
        <Link
          to="/admin/products"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          View Products <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Persistent Import Status Banner (ALWAYS visible even after reload/navigation!) */}
      {(catalogJob || ordersJob) && (
        <div className="space-y-2.5">
          {catalogJob && (
            <div
              className={`rounded-2xl border p-4 text-xs ${
                catalogJob.status === 'RUNNING'
                  ? 'border-indigo-200 bg-indigo-50/80 text-indigo-950'
                  : catalogJob.status === 'COMPLETED'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold">
                  {catalogJob.status === 'RUNNING' ? (
                    <RefreshCw className="h-4 w-4 animate-spin text-indigo-600" />
                  ) : catalogJob.status === 'COMPLETED' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-amber-600" />
                  )}
                  <span>
                    Catalog Import — {catalogJob.status} ({catalogJob.percent || 0}%)
                  </span>
                </div>
                {catalogJob.status !== 'RUNNING' && (
                  <button
                    type="button"
                    onClick={clearCatalogJob}
                    className="rounded-lg p-1 opacity-60 hover:bg-black/5 hover:opacity-100"
                    title="Dismiss status"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <p className="mt-1 opacity-90">{catalogJob.phase}</p>
              {catalogJob.status === 'RUNNING' && (
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-indigo-100">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                    style={{ width: `${Math.max(5, catalogJob.percent || 0)}%` }}
                  />
                </div>
              )}
              {catalogJob.summary && (
                <p className="mt-2 text-[11px] opacity-85">
                  Categories: <strong>{catalogJob.summary.categoriesCreated || 0}</strong> new /{' '}
                  <strong>{catalogJob.summary.categoriesUpdated || 0}</strong> updated /{' '}
                  <strong>{catalogJob.summary.categoriesSkipped || 0}</strong> skipped · Products:{' '}
                  <strong>{catalogJob.summary.productsCreated || 0}</strong> new /{' '}
                  <strong>{catalogJob.summary.productsUpdated || 0}</strong> updated /{' '}
                  <strong>{catalogJob.summary.productsSkipped || 0}</strong> skipped · Variations:{' '}
                  <strong>{catalogJob.summary.variationsImported || 0}</strong> · WebP:{' '}
                  <strong>{catalogJob.summary.imagesOptimized || 0}</strong> prod +{' '}
                  <strong>{catalogJob.summary.variationImagesOptimized || 0}</strong> var
                </p>
              )}
            </div>
          )}

          {ordersJob && (
            <div
              className={`rounded-2xl border p-4 text-xs ${
                ordersJob.status === 'RUNNING'
                  ? 'border-indigo-200 bg-indigo-50/80 text-indigo-950'
                  : ordersJob.status === 'COMPLETED'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold">
                  {ordersJob.status === 'RUNNING' ? (
                    <RefreshCw className="h-4 w-4 animate-spin text-indigo-600" />
                  ) : ordersJob.status === 'COMPLETED' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-amber-600" />
                  )}
                  <span>
                    Orders &amp; Analytics Import — {ordersJob.status} ({ordersJob.percent || 0}%)
                  </span>
                </div>
                {ordersJob.status !== 'RUNNING' && (
                  <button
                    type="button"
                    onClick={clearOrdersJob}
                    className="rounded-lg p-1 opacity-60 hover:bg-black/5 hover:opacity-100"
                    title="Dismiss status"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <p className="mt-1 opacity-90">{ordersJob.phase}</p>
              {ordersJob.status === 'RUNNING' && (
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-indigo-100">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                    style={{ width: `${Math.max(5, ordersJob.percent || 0)}%` }}
                  />
                </div>
              )}
              {ordersJob.summary && (
                <p className="mt-2 text-[11px] opacity-85">
                  Orders: <strong>{ordersJob.summary.ordersCreated || 0}</strong> new /{' '}
                  <strong>{ordersJob.summary.ordersUpdated || 0}</strong> updated /{' '}
                  <strong>{ordersJob.summary.ordersSkipped || 0}</strong> skipped · Revenue:{' '}
                  <strong>{formatPrice(ordersJob.summary.totalRevenueImported || 0)}</strong>
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Step 1: Connection Credentials */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
          1. Connect WordPress / WooCommerce Site
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              WordPress Site URL
            </label>
            <input
              type="url"
              value={siteUrl}
              onChange={(e) => setSiteUrl(e.target.value)}
              placeholder="https://yourstore.com"
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Authentication Method
            </label>
            <CustomSelect
              value={authType}
              onChange={setAuthType}
              options={[
                { value: 'wc_keys', label: 'WooCommerce REST API (Consumer Key & Secret)' },
                { value: 'wp_app_password', label: 'WordPress Admin (Username & Application Password)' },
              ]}
            />
          </div>

          {authType === 'wc_keys' ? (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Consumer Key (ck_...)
                </label>
                <input
                  type="text"
                  value={consumerKey}
                  onChange={(e) => setConsumerKey(e.target.value)}
                  placeholder="ck_xxxxxxxxxxxxxxxxxxxx"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Consumer Secret (cs_...)
                </label>
                <input
                  type="password"
                  value={consumerSecret}
                  onChange={(e) => setConsumerSecret(e.target.value)}
                  placeholder="cs_xxxxxxxxxxxxxxxxxxxx"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  WordPress Admin Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Application Password
                </label>
                <input
                  type="password"
                  value={appPassword}
                  onChange={(e) => setAppPassword(e.target.value)}
                  placeholder="xxxx xxxx xxxx xxxx"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
            </>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {activeTab === 'catalog' ? (
            <button
              type="button"
              disabled={loadingPreview}
              onClick={() => handleFetchPreview(1)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingPreview ? 'animate-spin' : ''}`} />
              {loadingPreview ? 'Fetching Catalog...' : 'Fetch & Preview Catalog'}
            </button>
          ) : (
            <button
              type="button"
              disabled={loadingOrders}
              onClick={() => handleFetchOrders(1)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
              {loadingOrders ? 'Fetching Orders...' : 'Fetch & Preview Orders'}
            </button>
          )}
          <span className="text-[11px] text-slate-500">
            Preview does not modify your database until you select items and click Import.
          </span>
        </div>
      </section>

      {/* Mode Switcher */}
      <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 sm:flex-row">
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:flex-none ${
            activeTab === 'catalog'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Package className="h-4 w-4" />
          Catalog (Categories, Products &amp; Variants)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:flex-none ${
            activeTab === 'orders'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ShoppingCart className="h-4 w-4" />
          Orders &amp; Sales Analytics
        </button>
      </div>

      {/* Step 2: Selective Picker (Catalog Tab) */}
      {activeTab === 'catalog' && previewData && (
        <div className="space-y-6">
          {/* Categories Selection */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  2A. Select Categories ({selectedCategoryIds.length} selected)
                </h2>
                <p className="text-xs text-slate-500">
                  Choose which WordPress categories to import.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryIds(previewData.categories.map((c) => c.wpId))}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategoryIds([])}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-50"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4">
              {previewData.categories.map((cat) => {
                const checked = selectedCategoryIds.includes(cat.wpId);
                return (
                  <button
                    key={cat.wpId}
                    type="button"
                    onClick={() => toggleCategory(cat.wpId)}
                    className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition ${
                      checked
                        ? 'border-indigo-500 bg-indigo-50/50'
                        : 'border-slate-200 bg-slate-50 hover:bg-white'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-indigo-600" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-800">
                        {cat.depth > 0 ? `${'↳ '.repeat(Math.min(cat.depth, 3))}` : ''}
                        {cat.name}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {cat.parentName ? `${cat.parentName} › ` : ''}
                        {cat.count} items · {cat.alreadyExists ? 'Exists' : 'New'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Products Selection */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  2B. Select Products ({selectedProductIds.length} selected)
                </h2>
                <p className="text-xs text-slate-500">
                  Filter and check only the products you want to bring into ShopBD.
                </p>
              </div>

              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                <div className="relative w-full sm:w-auto">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleFetchPreview(1)}
                    placeholder="Search WP products..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-indigo-500 sm:w-auto"
                  />
                </div>
                <CustomSelect
                  value={categoryFilter}
                  onChange={setCategoryFilter}
                  className="w-full sm:w-auto sm:min-w-[170px]"
                  options={[
                    { value: '', label: 'All WP Categories' },
                    ...previewData.categories.map((c) => ({ value: String(c.wpId), label: c.name })),
                  ]}
                />
                <button
                  type="button"
                  onClick={() => handleFetchPreview(1)}
                  className="w-full rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white sm:w-auto"
                >
                  Filter
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={selectingAll}
                onClick={handleSelectAllProducts}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-60"
              >
                {selectingAll && <RefreshCw className="h-3 w-3 animate-spin" />}
                {selectingAll
                  ? 'Selecting All...'
                  : `Select All Products (${previewData.pagination?.total || previewData.products.length})`}
              </button>
              <button
                type="button"
                onClick={() =>
                  setSelectedProductIds(previewData.products.map((p) => p.wpId))
                }
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Select Page ({previewData.products.length})
              </button>
              <button
                type="button"
                onClick={selectNewProductsOnly}
                className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                Select New Only
              </button>
              <button
                type="button"
                onClick={() => setSelectedProductIds([])}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-50"
              >
                Clear All
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
              {previewData.products.map((prod) => {
                const checked = selectedProductIds.includes(prod.wpId);
                return (
                  <div
                    key={prod.wpId}
                    onClick={() => toggleProduct(prod.wpId)}
                    className={`flex cursor-pointer flex-wrap items-center justify-between gap-3 p-3 transition ${
                      checked ? 'bg-indigo-50/40' : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      {checked ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-indigo-600" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      {prod.thumbnail ? (
                        <img loading="lazy" decoding="async"
                          src={prod.thumbnail}
                          alt={prod.title}
                          className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="h-11 w-11 shrink-0 rounded-lg bg-slate-100" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {prod.title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          SKU: {prod.sku} · Stock: {prod.stock} · {prod.imageCount} img(s)
                          {prod.variationCount > 0 ? ` · ${prod.variationCount} var(s)` : ''}
                          {prod.brand && prod.brand !== 'Generic' ? ` · ${prod.brand}` : ''}
                        </p>
                        {prod.tags?.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {prod.tags.slice(0, 4).map((t) => (
                              <span
                                key={t}
                                className="rounded bg-slate-100 px-1.5 py-0.5 text-[9.5px] font-medium text-slate-600"
                              >
                                #{t}
                              </span>
                            ))}
                            {prod.tags.length > 4 && (
                              <span className="text-[9.5px] text-slate-400">
                                +{prod.tags.length - 4}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          prod.alreadyExists
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {prod.alreadyExists ? 'Exists' : 'New'}
                      </span>
                      <span className="text-xs font-bold text-slate-900">
                        {formatPrice(prod.discountPrice ?? prod.basePrice)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {previewData.pagination?.totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between text-xs">
                <button
                  type="button"
                  disabled={page <= 1 || loadingPreview}
                  onClick={() => handleFetchPreview(page - 1)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-slate-500">
                  Page {page} of {previewData.pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= previewData.pagination.totalPages || loadingPreview}
                  onClick={() => handleFetchPreview(page + 1)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </section>

          {/* Step 3: Import Options & Execute */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
              3. Import &amp; WebP Optimization Options
            </h2>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={importImages}
                  onChange={(e) => setImportImages(e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
                Import Product Images
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={optimizeImagesToWebp}
                  disabled={!importImages}
                  onChange={(e) => setOptimizeImagesToWebp(e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
                Auto-Convert to Tiny WebP
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={overwriteExisting}
                  onChange={(e) => setOverwriteExisting(e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
                Overwrite Existing SKU/Slug
              </label>

              <CustomSelect
                value={imagePreset}
                disabled={!importImages || !optimizeImagesToWebp}
                onChange={setImagePreset}
                options={[
                  { value: 'original', label: 'Max 1600px (No Crop WebP)' },
                  { value: 'product', label: 'Max 1000×1250 (No Crop WebP)' },
                  { value: 'square', label: 'Max 800×800 (No Crop WebP)' },
                ]}
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={
                  importing ||
                  (selectedCategoryIds.length === 0 && selectedProductIds.length === 0)
                }
                onClick={handleImportSelected}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-center text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50 sm:w-auto"
              >
                {importing ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <CloudDownload className="h-4 w-4" />
                )}
                {importing
                  ? `Importing... (${importProgress?.percent || 0}%)`
                  : `Import Selected (${selectedCategoryIds.length} Categories, ${selectedProductIds.length} Products)`}
              </button>
            </div>

            {importing && importProgress && (
              <div className="mt-5 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-indigo-950">
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-2.5 w-2.5 animate-ping rounded-full bg-indigo-600" />
                    <span>{importProgress.phase}</span>
                  </div>
                  <span className="font-bold text-indigo-700">
                    {importProgress.completedItems} / {importProgress.totalItems} ({importProgress.percent}%)
                  </span>
                </div>

                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-indigo-100">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                    style={{ width: `${importProgress.percent}%` }}
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-indigo-800">
                  <span>
                    Created: <strong>{importProgress.liveSummary.productsCreated}</strong> products,{' '}
                    <strong>{importProgress.liveSummary.categoriesCreated}</strong> categories
                  </span>
                  <span>
                    Updated: <strong>{importProgress.liveSummary.productsUpdated}</strong>
                  </span>
                  <span>
                    Skipped: <strong>{importProgress.liveSummary.productsSkipped}</strong>
                  </span>
                  <span>
                    WebP Optimized: <strong>{importProgress.liveSummary.imagesOptimized}</strong>
                  </span>
                </div>
              </div>
            )}

            {importSummary && (
              <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Import Completed
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    Categories: <strong>{importSummary.categoriesCreated}</strong> created,{' '}
                    <strong>{importSummary.categoriesUpdated}</strong> updated,{' '}
                    <strong>{importSummary.categoriesSkipped}</strong> skipped
                    {importSummary.categoryHierarchyLinked > 0 && (
                      <span className="block text-[11px] text-emerald-700">
                        Hierarchy linked: <strong>{importSummary.categoryHierarchyLinked}</strong>
                      </span>
                    )}
                  </div>
                  <div>
                    Products: <strong>{importSummary.productsCreated}</strong> created,{' '}
                    <strong>{importSummary.productsUpdated}</strong> updated,{' '}
                    <strong>{importSummary.productsSkipped}</strong> skipped
                  </div>
                  <div>
                    Variations: <strong>{importSummary.variationsImported || 0}</strong> imported
                  </div>
                  <div className="flex flex-col justify-center">
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                      Product WebP: <strong>{importSummary.imagesOptimized}</strong>
                    </span>
                    <span className="text-[11px] text-emerald-700">
                      Variation WebP: <strong>{importSummary.variationImagesOptimized || 0}</strong>
                    </span>
                  </div>
                </div>
                {importSummary.errors?.length > 0 && (
                  <div className="mt-3 rounded-xl bg-amber-50 p-3 text-amber-900">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <AlertCircle className="h-3.5 w-3.5" /> Some items had warnings:
                    </div>
                    <ul className="mt-1 list-disc pl-5">
                      {importSummary.errors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Orders & Sales Analytics Tab */}
      {activeTab === 'orders' && (
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                  Import Orders &amp; Historical Sales Analytics
                </h2>
                <p className="text-xs text-slate-500">
                  Guest orders imported directly with original WooCommerce dates (`createdAt`), so Sales Analytics charts &amp; revenue update automatically.
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  to="/admin/orders"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Orders <ArrowRight className="h-3 w-3" />
                </Link>
                <Link
                  to="/admin/analytics"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  <BarChart3 className="h-3.5 w-3.5" /> Analytics
                </Link>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs text-emerald-950">
                  <p className="font-bold">এক ক্লিকে সব অর্ডার ও সেলস অ্যানালিটিক্স ইমপোর্ট করুন</p>
                  <p className="mt-0.5 text-[11px] text-emerald-800">
                    সেলস অ্যানালিটিক্স আলাদা করে ইমপোর্ট করতে হয় না — সব অর্ডার আসল তারিখসহ এলেই রেভিনিউ, AOV ও চার্ট অটো আপডেট হয়ে যায়। (চাইলে নিচে ফিল্টার করে নির্দিষ্ট অর্ডারও নিতে পারেন।)
                  </p>
                </div>
                <button
                  type="button"
                  disabled={importingOrders}
                  onClick={handleImportAllOrdersOneClick}
                  className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {importingOrders ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Zap className="h-4 w-4" />
                  )}
                  {importingOrders
                    ? `Importing (${orderProgress?.percent || 0}%)`
                    : 'Import All Orders & Analytics'}
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <CustomSelect
                value={orderStatusFilter}
                onChange={setOrderStatusFilter}
                options={[
                  { value: 'any', label: 'All Statuses' },
                  { value: 'completed', label: 'Completed' },
                  { value: 'processing', label: 'Processing' },
                  { value: 'on-hold', label: 'On Hold' },
                  { value: 'pending', label: 'Pending' },
                  { value: 'cancelled', label: 'Cancelled' },
                  { value: 'refunded', label: 'Refunded' },
                ]}
              />
              <input
                type="date"
                value={orderAfterDate}
                onChange={(e) => setOrderAfterDate(e.target.value)}
                title="From Date"
                className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
              />
              <input
                type="date"
                value={orderBeforeDate}
                onChange={(e) => setOrderBeforeDate(e.target.value)}
                title="To Date"
                className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
              />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleFetchOrders(1)}
                placeholder="Search order #, phone, name..."
                className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                disabled={loadingOrders}
                onClick={() => handleFetchOrders(1)}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
                Filter Orders
              </button>
            </div>

            {ordersPreview && (
              <>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={selectingAllOrders}
                    onClick={handleSelectAllOrders}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
                  >
                    {selectingAllOrders && <RefreshCw className="h-3 w-3 animate-spin" />}
                    {selectingAllOrders
                      ? 'Selecting All...'
                      : `Select All Matching (${ordersPreview.pagination?.total || ordersPreview.orders.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedOrderIds(ordersPreview.orders.map((o) => o.wpId))}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Select Page ({ordersPreview.orders.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedOrderIds([])}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-50"
                  >
                    Clear
                  </button>
                  <span className="ml-auto text-xs font-semibold text-indigo-700">
                    {selectedOrderIds.length} selected
                  </span>
                </div>

                <div className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
                  {ordersPreview.orders.map((ord) => {
                    const checked = selectedOrderIds.includes(ord.wpId);
                    return (
                      <div
                        key={ord.wpId}
                        onClick={() => toggleOrder(ord.wpId)}
                        className={`flex cursor-pointer flex-wrap items-center justify-between gap-3 p-3 text-xs transition ${
                          checked ? 'bg-indigo-50/50' : 'bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          {checked ? (
                            <CheckSquare className="h-4 w-4 shrink-0 text-indigo-600" />
                          ) : (
                            <Square className="h-4 w-4 shrink-0 text-slate-400" />
                          )}
                          <div className="min-w-0">
                            <p className="font-mono font-bold text-slate-900">
                              {ord.orderNumber}{' '}
                              <span className="font-sans font-normal text-slate-500">
                                · {new Date(ord.createdAt).toLocaleDateString()}
                              </span>
                            </p>
                            <p className="truncate text-[11px] text-slate-600">
                              {ord.customerName} {ord.phone ? `· ${ord.phone}` : ''}{' '}
                              {ord.city ? `· ${ord.city}` : ''} · {ord.itemCount} item(s)
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                            {ord.wpStatus} → {ord.mappedStatus}
                          </span>
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                            {ord.paymentMethod} · {ord.paymentStatus}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              ord.alreadyExists
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {ord.alreadyExists ? 'Exists' : 'New'}
                          </span>
                          <span className="min-w-[72px] text-right font-bold text-slate-900">
                            {formatPrice(ord.totalAmount)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {ordersPreview.pagination?.totalPages > 1 && (
                  <div className="mt-4 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      disabled={orderPage <= 1 || loadingOrders}
                      onClick={() => handleFetchOrders(orderPage - 1)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <span className="text-slate-500">
                      Page {orderPage} of {ordersPreview.pagination.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={orderPage >= ordersPreview.pagination.totalPages || loadingOrders}
                      onClick={() => handleFetchOrders(orderPage + 1)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800">
                    <input
                      type="checkbox"
                      checked={overwriteOrders}
                      onChange={(e) => setOverwriteOrders(e.target.checked)}
                      className="h-4 w-4 accent-indigo-600"
                    />
                    Overwrite Existing Imported Orders
                  </label>
                  <button
                    type="button"
                    disabled={importingOrders || selectedOrderIds.length === 0}
                    onClick={handleImportOrders}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {importingOrders ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <CloudDownload className="h-4 w-4" />
                    )}
                    {importingOrders
                      ? `Importing (${orderProgress?.percent || 0}%)`
                      : `Import Selected Orders (${selectedOrderIds.length})`}
                  </button>
                </div>

                {importingOrders && orderProgress && (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs">
                    <div className="flex items-center justify-between font-semibold text-emerald-900">
                      <span>{orderProgress.phase}</span>
                      <span>{orderProgress.percent}%</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-emerald-100">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all"
                        style={{ width: `${orderProgress.percent}%` }}
                      />
                    </div>
                  </div>
                )}

                {orderSummary && (
                  <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                    <div className="flex items-center gap-2 font-bold">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Orders &amp; Analytics Import Completed
                    </div>
                    <div className="mt-2 grid gap-2 sm:grid-cols-3">
                      <div>
                        Orders: <strong>{orderSummary.ordersCreated}</strong> created,{' '}
                        <strong>{orderSummary.ordersUpdated}</strong> updated,{' '}
                        <strong>{orderSummary.ordersSkipped}</strong> skipped
                      </div>
                      <div>
                        Imported Revenue:{' '}
                        <strong>{formatPrice(orderSummary.totalRevenueImported)}</strong>
                      </div>
                      <div>
                        Range:{' '}
                        <strong>
                          {orderSummary.earliestDate
                            ? new Date(orderSummary.earliestDate).toLocaleDateString()
                            : '—'}{' '}
                          →{' '}
                          {orderSummary.latestDate
                            ? new Date(orderSummary.latestDate).toLocaleDateString()
                            : '—'}
                        </strong>
                      </div>
                    </div>
                    {orderSummary.errors?.length > 0 && (
                      <div className="mt-3 rounded-xl bg-amber-50 p-3 text-amber-900">
                        <div className="flex items-center gap-1.5 font-semibold">
                          <AlertCircle className="h-3.5 w-3.5" /> Warnings:
                        </div>
                        <ul className="mt-1 list-disc pl-5">
                          {orderSummary.errors.slice(0, 10).map((err, i) => (
                            <li key={i}>{err}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
