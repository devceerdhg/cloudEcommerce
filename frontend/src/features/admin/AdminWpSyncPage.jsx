import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CloudDownload,
  CheckSquare,
  Square,
  Search,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { formatPrice } from '../../utils/formatPrice';

export function AdminWpSyncPage() {
  const [siteUrl, setSiteUrl] = useState('');
  const [authType, setAuthType] = useState('wc_keys');
  const [consumerKey, setConsumerKey] = useState('');
  const [consumerSecret, setConsumerSecret] = useState('');
  const [username, setUsername] = useState('');
  const [appPassword, setAppPassword] = useState('');

  const [loadingPreview, setLoadingPreview] = useState(false);
  const [selectingAll, setSelectingAll] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(null);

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
  const [imagePreset, setImagePreset] = useState('product');
  const [importSummary, setImportSummary] = useState(null);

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
    setImportSummary(null);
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

  const handleImportSelected = async () => {
    if (selectedCategoryIds.length === 0 && selectedProductIds.length === 0) {
      toast.error('Select at least one category or product to import');
      return;
    }

    setImporting(true);
    setImportSummary(null);

    const agg = {
      categoriesCreated: 0,
      categoriesUpdated: 0,
      categoriesSkipped: 0,
      productsCreated: 0,
      productsUpdated: 0,
      productsSkipped: 0,
      imagesOptimized: 0,
      errors: [],
    };

    const mergeSummary = (s) => {
      if (!s) return;
      agg.categoriesCreated += s.categoriesCreated || 0;
      agg.categoriesUpdated += s.categoriesUpdated || 0;
      agg.categoriesSkipped += s.categoriesSkipped || 0;
      agg.productsCreated += s.productsCreated || 0;
      agg.productsUpdated += s.productsUpdated || 0;
      agg.productsSkipped += s.productsSkipped || 0;
      agg.imagesOptimized += s.imagesOptimized || 0;
      if (Array.isArray(s.errors) && s.errors.length > 0) {
        agg.errors.push(...s.errors);
      }
    };

    const totalWork = selectedCategoryIds.length + selectedProductIds.length;
    let completedWork = 0;

    try {
      const options = {
        overwriteExisting,
        importImages,
        optimizeImagesToWebp,
        imagePreset,
        imageQuality: 78,
      };

      // Step 1: Import selected categories first (if any)
      if (selectedCategoryIds.length > 0) {
        setImportProgress({
          percent: Math.max(5, Math.round((completedWork / totalWork) * 100)),
          phase: `Importing ${selectedCategoryIds.length} selected category(ies)...`,
          completedItems: completedWork,
          totalItems: totalWork,
          liveSummary: { ...agg },
        });
        const catRes = await adminApi.importWpSelected({
          ...buildCredentials(),
          selectedCategoryIds,
          selectedProductIds: [],
          options,
        });
        mergeSummary(catRes.summary);
        completedWork += selectedCategoryIds.length;
      }

      // Step 2: Import selected products in batches of 5 for live progress & timeout safety
      const BATCH_SIZE = 5;
      for (let i = 0; i < selectedProductIds.length; i += BATCH_SIZE) {
        const batch = selectedProductIds.slice(i, i + BATCH_SIZE);
        setImportProgress({
          percent: Math.max(8, Math.round((completedWork / totalWork) * 100)),
          phase: `Importing products ${i + 1}–${Math.min(i + batch.length, selectedProductIds.length)} of ${selectedProductIds.length}${optimizeImagesToWebp && importImages ? ' & optimizing images to WebP' : ''}...`,
          completedItems: completedWork,
          totalItems: totalWork,
          liveSummary: { ...agg },
        });

        const prodRes = await adminApi.importWpSelected({
          ...buildCredentials(),
          selectedCategoryIds: [],
          selectedProductIds: batch,
          options,
        });
        mergeSummary(prodRes.summary);
        completedWork += batch.length;
      }

      setImportProgress({
        percent: 100,
        phase: 'Finalizing import...',
        completedItems: totalWork,
        totalItems: totalWork,
        liveSummary: { ...agg },
      });
      setImportSummary({ ...agg });
      toast.success('Selected WordPress items imported successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import failed');
      if (completedWork > 0) {
        setImportSummary({ ...agg });
      }
    } finally {
      setImporting(false);
    }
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
            <select
              value={authType}
              onChange={(e) => setAuthType(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
            >
              <option value="wc_keys">WooCommerce REST API (Consumer Key & Secret)</option>
              <option value="wp_app_password">WordPress Admin (Username & Application Password)</option>
            </select>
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
          <button
            type="button"
            disabled={loadingPreview}
            onClick={() => handleFetchPreview(1)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingPreview ? 'animate-spin' : ''}`} />
            {loadingPreview ? 'Fetching Catalog...' : 'Fetch & Preview Data'}
          </button>
          <span className="text-[11px] text-slate-500">
            Preview does not modify your database until you select items and click Import.
          </span>
        </div>
      </section>

      {/* Step 2: Selective Picker */}
      {previewData && (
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

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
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
                      <p className="truncate text-xs font-semibold text-slate-800">{cat.name}</p>
                      <p className="text-[10px] text-slate-500">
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

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleFetchPreview(1)}
                    placeholder="Search WP products..."
                    className="rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none"
                >
                  <option value="">All WP Categories</option>
                  {previewData.categories.map((c) => (
                    <option key={c.wpId} value={c.wpId}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleFetchPreview(1)}
                  className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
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
                        <img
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
                        </p>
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

              <select
                value={imagePreset}
                disabled={!importImages || !optimizeImagesToWebp}
                onChange={(e) => setImagePreset(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 outline-none"
              >
                <option value="product">Crop 4:5 (1000×1250 WebP)</option>
                <option value="square">Crop 1:1 (800×800 WebP)</option>
                <option value="original">Max 1600px (No Crop WebP)</option>
              </select>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={
                  importing ||
                  (selectedCategoryIds.length === 0 && selectedProductIds.length === 0)
                }
                onClick={handleImportSelected}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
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
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  <div>
                    Categories: <strong>{importSummary.categoriesCreated}</strong> created,{' '}
                    <strong>{importSummary.categoriesUpdated}</strong> updated,{' '}
                    <strong>{importSummary.categoriesSkipped}</strong> skipped
                  </div>
                  <div>
                    Products: <strong>{importSummary.productsCreated}</strong> created,{' '}
                    <strong>{importSummary.productsUpdated}</strong> updated,{' '}
                    <strong>{importSummary.productsSkipped}</strong> skipped
                  </div>
                  <div className="flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
                    WebP Optimized: <strong>{importSummary.imagesOptimized}</strong> image(s)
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
    </div>
  );
}
