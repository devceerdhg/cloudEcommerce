import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Star,
  Copy,
  ExternalLink,
  Download,
  CloudDownload,
  ChevronLeft,
  ChevronRight,
  CheckSquare,
  Square,
  Package,
  LayoutGrid,
  List,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { formatPrice } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';
import { CustomSelect } from '../../components/common/FormControls';
import { CategoryTreePicker } from '../../components/common/CategoryTreePicker';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';
import { ProductStudioDrawer } from './components/ProductStudioDrawer';
import { ProductBulkEditPanel } from './components/ProductBulkEditPanel';
import {
  INITIAL_PRODUCT_FORM,
  mapProductToForm,
} from './components/productStudioForm';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Draft' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'out_of_stock', label: 'Out of Stock' },
  { value: 'featured', label: 'Featured' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'stock_asc', label: 'Stock: Low to High' },
  { value: 'stock_desc', label: 'Stock: High to Low' },
  { value: 'top_selling', label: 'Best Selling' },
];

export function AdminProductsPage() {
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const currentUser = useAuthStore((s) => s.user);

  const canCreate = hasPermission(currentUser, 'products.create');
  const canEditContent = hasPermission(currentUser, 'products.edit_content');
  const canEditPricing = hasPermission(currentUser, 'products.edit_pricing');
  const canEditCost = hasPermission(currentUser, 'products.edit_cost');
  const canPublishToggle = hasPermission(currentUser, 'products.publish_toggle');
  const canDelete = hasPermission(currentUser, 'products.delete');
  const canBulkImportExport = hasPermission(currentUser, 'products.bulk_import_export');
  const canAdjustStock = hasPermission(currentUser, 'inventory.adjust_stock');
  const canEditAny =
    canEditContent || canEditPricing || canEditCost || canPublishToggle || canAdjustStock;
  const canBulkAny = canEditContent || canEditPricing || canPublishToggle || canDelete;
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [stockFilter, setStockFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem('admin_products_view_mode') === 'grid' ? 'grid' : 'table';
    } catch {
      return 'table';
    }
  });

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem('admin_products_view_mode', mode);
    } catch {
      // ignore storage errors
    }
  };

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkCategoryId, setBulkCategoryId] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkEditOpen, setBulkEditOpen] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_PRODUCT_FORM);
  const [saving, setSaving] = useState(false);

  const { data: prodData, isLoading } = useQuery({
    queryKey: ['admin', 'products', debouncedSearch, stockFilter, categoryFilter, sortBy, page, perPage],
    queryFn: () =>
      adminApi.getProducts({
        q: debouncedSearch,
        status: stockFilter,
        category: categoryFilter,
        sort: sortBy,
        page,
        limit: perPage,
      }),
    placeholderData: keepPreviousData,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => adminApi.getCategories(),
  });

  const products = prodData?.products || [];
  const stats = prodData?.stats || {
    totalCount: 0,
    activeCount: 0,
    draftCount: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    featuredCount: 0,
  };
  const pagination = prodData?.pagination || { page: 1, totalPages: 1, total: 0 };

  const invalidateProducts = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allOnPageSelected =
    products.length > 0 && products.every((p) => selectedIds.includes(p._id));

  const toggleSelectAllOnPage = () => {
    if (allOnPageSelected) {
      const pageSet = new Set(products.map((p) => p._id));
      setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...products.map((p) => p._id)]);
      setSelectedIds([...merged]);
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedIds.length === 0) return;
    if (action === 'delete') {
      const ok = await confirm({
        title: `Delete ${selectedIds.length} selected product(s)?`,
        message: 'This will remove the products and clean up any unreferenced local images.',
        confirmText: 'Delete Selected',
        tone: 'danger',
      });
      if (!ok) return;
    }
    if (action === 'set_category' && !bulkCategoryId) {
      toast.error('Choose a target category first');
      return;
    }

    setBulkBusy(true);
    try {
      await adminApi.bulkProducts({
        ids: selectedIds,
        action,
        categoryId: bulkCategoryId || undefined,
      });
      toast.success('Bulk action applied');
      setSelectedIds([]);
      invalidateProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Bulk action failed');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleQuickToggle = async (product, field) => {
    try {
      await adminApi.updateProduct(product._id, {
        [field]: !product[field],
      });
      toast.success(
        field === 'isActive'
          ? !product.isActive
            ? 'Product published'
            : 'Moved to draft'
          : !product.isFeatured
            ? 'Marked as featured'
            : 'Removed from featured'
      );
      invalidateProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  const handleDuplicate = async (product) => {
    try {
      await adminApi.duplicateProduct(product._id);
      toast.success(`Duplicated "${product.title}" as draft`);
      invalidateProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to duplicate product');
    }
  };

  const handleExportCsv = () => {
    if (products.length === 0) {
      toast.error('No products on this page to export');
      return;
    }
    const headers = ['Title', 'SKU', 'Category', 'BasePrice', 'DiscountPrice', 'Stock', 'Status', 'Featured'];
    const rows = products.map((p) => [
      `"${String(p.title || '').replace(/"/g, '""')}"`,
      `"${p.sku || ''}"`,
      `"${p.category?.name || ''}"`,
      p.basePrice ?? 0,
      p.discountPrice ?? '',
      p.totalStock ?? 0,
      p.isActive ? 'ACTIVE' : 'DRAFT',
      p.isFeatured ? 'YES' : 'NO',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `products-page-${page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Exported current view to CSV');
  };

  const openCreate = () => {
    setEditingId(null);
    const defaultCat = categories[0]?._id ? String(categories[0]._id) : '';
    setForm({
      ...INITIAL_PRODUCT_FORM,
      category: defaultCat,
      categories: defaultCat ? [defaultCat] : [],
    });
    setDrawerOpen(true);
  };

  const openEdit = (product) => {
    setEditingId(product._id);
    setForm(mapProductToForm(product));
    setDrawerOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!editingId && !canCreate) return;
    if (editingId && !canEditAny) return;
    const chosenCategories =
      Array.isArray(form.categories) && form.categories.length > 0
        ? form.categories
        : form.category
          ? [form.category]
          : [];
    if (chosenCategories.length === 0) {
      toast.error('Please select at least one category');
      return;
    }
    setSaving(true);
    try {
      const tags = (form.tagsText || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        title: form.title,
        ...(form.slug?.trim() ? { slug: form.slug.trim() } : {}),
        shortDescription: form.shortDescription || '',
        brand: form.brand || 'Generic',
        category: chosenCategories[0],
        categories: chosenCategories,
        productType: form.productType || 'SIMPLE',
        sku: form.sku,
        basePrice: Number(form.basePrice),
        discountPrice:
          form.discountPrice === '' || form.discountPrice === null
            ? null
            : Number(form.discountPrice),
        ...((!editingId || canEditCost)
          ? {
              costPrice:
                form.costPrice === '' || form.costPrice === null ? null : Number(form.costPrice),
            }
          : {}),
        totalStock: Number(form.totalStock || 0),
        lowStockThreshold: Number(form.lowStockThreshold ?? 5),
        allowBackorder: Boolean(form.allowBackorder),
        isPreOrder: Boolean(form.isPreOrder),
        preOrderDate: form.preOrderDate || '',
        minOrderQty: Math.max(1, Number(form.minOrderQty || 1)),
        maxOrderQty:
          form.maxOrderQty === '' || form.maxOrderQty === null ? null : Number(form.maxOrderQty),
        tags,
        description: form.description,
        isFeatured: form.isFeatured,
        isActive: form.isActive,
        images: form.images,
        variationAttributes: (form.variationAttributes || [])
          .filter((a) => a.name?.trim() && (a.values?.length > 0 || a.valuesText?.trim()))
          .map((a) => ({
            name: a.name.trim(),
            values:
              Array.isArray(a.values) && a.values.length > 0
                ? a.values
                : String(a.valuesText || '')
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
          })),
        variants: form.variants.map((v) => ({
          size: v.size || '',
          color: v.color || '',
          colorHex: v.colorHex || '',
          material: v.material || '',
          imageUrl: v.imageUrl || '',
          attributes: (v.attributes || []).filter((a) => a.name?.trim() && a.value?.trim()),
          sku: v.sku,
          priceOverride:
            v.priceOverride === '' || v.priceOverride === null
              ? null
              : Number(v.priceOverride),
          stock: Number(v.stock || 0),
        })),
        specifications: (form.specifications || []).filter(
          (s) => s.key?.trim() && s.value?.trim()
        ),
        productAttributes: (form.productAttributes || []).filter(
          (a) => a.attribute && a.slug && Array.isArray(a.values) && a.values.length > 0
        ),
        shipping: {
          weightGrams:
            form.shipping?.weightGrams === '' || form.shipping?.weightGrams === null
              ? null
              : Number(form.shipping.weightGrams),
          lengthCm:
            form.shipping?.lengthCm === '' || form.shipping?.lengthCm === null
              ? null
              : Number(form.shipping.lengthCm),
          widthCm:
            form.shipping?.widthCm === '' || form.shipping?.widthCm === null
              ? null
              : Number(form.shipping.widthCm),
          heightCm:
            form.shipping?.heightCm === '' || form.shipping?.heightCm === null
              ? null
              : Number(form.shipping.heightCm),
          shippingClass: form.shipping?.shippingClass || 'STANDARD',
        },
        seo: {
          metaTitle: form.seo?.metaTitle || '',
          metaDescription: form.seo?.metaDescription || '',
          metaKeywords: form.seo?.metaKeywords || '',
        },
      };

      if (editingId) {
        await adminApi.updateProduct(editingId, payload);
        toast.success('Product updated');
      } else {
        await adminApi.createProduct(payload);
        toast.success('Product created');
      }
      setDrawerOpen(false);
      invalidateProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save product');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    const ok = await confirm({
      title: 'Delete Product?',
      message: `Are you sure you want to delete "${product.title}"?`,
      confirmText: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await adminApi.deleteProduct(product._id);
      toast.success('Product deleted');
      setSelectedIds((prev) => prev.filter((id) => id !== product._id));
      invalidateProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const renderPaginationBar = () => {
    const startItem = pagination.total === 0 ? 0 : (pagination.page - 1) * perPage + 1;
    const endItem = Math.min(pagination.total, pagination.page * perPage);

    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 font-medium text-slate-600">
            <span>Per page:</span>
            <CustomSelect
              value={perPage}
              onChange={(val) => {
                setPerPage(Number(val));
                setPage(1);
              }}
              className="w-20"
              options={[15, 25, 50, 100, 200].map((count) => ({
                value: count,
                label: String(count),
              }))}
            />
          </div>
          <span className="text-slate-500">
            Showing <strong className="text-slate-800">{startItem}–{endItem}</strong> of{' '}
            <strong className="text-slate-800">{pagination.total}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </button>
          <span className="px-1.5 font-semibold text-slate-700">
            {pagination.page} / {Math.max(1, pagination.totalPages)}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-w-0 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Products Catalog
          </h1>
          <p className="text-xs text-slate-500">
            {pagination.total} matching product(s) · Bulk actions, quick toggles, variants &amp; WebP media
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canBulkImportExport && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
          )}
          {canBulkImportExport && (
            <Link
              to="/admin/wp-sync"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <CloudDownload className="h-3.5 w-3.5 text-indigo-600" /> WP Sync
            </Link>
          )}
          {canCreate && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-600"
            >
              <Plus className="h-3.5 w-3.5" /> Add Product
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setStockFilter('');
            setPage(1);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-slate-300"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Total Catalog
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">{stats.totalCount}</p>
        </button>
        <button
          type="button"
          onClick={() => {
            setStockFilter('active');
            setPage(1);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-emerald-300"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Active Live
          </p>
          <p className="mt-1 text-xl font-bold text-emerald-600">{stats.activeCount}</p>
        </button>
        <button
          type="button"
          onClick={() => {
            setStockFilter('low_stock');
            setPage(1);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-amber-300"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Low / Out Stock
          </p>
          <p className="mt-1 text-xl font-bold text-amber-600">
            {stats.lowStockCount} / {stats.outOfStockCount}
          </p>
        </button>
        <button
          type="button"
          onClick={() => {
            setStockFilter('featured');
            setPage(1);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-indigo-300"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Featured
          </p>
          <p className="mt-1 text-xl font-bold text-indigo-600">{stats.featuredCount}</p>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value || 'all'}
                type="button"
                onClick={() => {
                  setStockFilter(tab.value);
                  setPage(1);
                }}
                className={`min-h-[36px] shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  stockFilter === tab.value
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div
            className="inline-flex shrink-0 items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5"
            role="group"
            aria-label="Product view mode"
          >
            <button
              type="button"
              onClick={() => handleViewModeChange('table')}
              aria-label="List view"
              aria-pressed={viewMode === 'table'}
              title="List view"
              className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleViewModeChange('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              title="Grid view"
              className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-12">
          <div className="relative sm:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, SKU, brand..."
              className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <div className="sm:col-span-4">
            <CategoryTreePicker
              categories={categories}
              value={categoryFilter}
              multiple={false}
              allowNoneOption
              noneLabel="All Categories"
              placeholder="All Categories"
              onChange={(val) => {
                setCategoryFilter(val);
                setPage(1);
              }}
            />
          </div>

          <div className="sm:col-span-3">
            <CustomSelect
              value={sortBy}
              align="right"
              onChange={(val) => {
                setSortBy(val);
                setPage(1);
              }}
              options={SORT_OPTIONS}
            />
          </div>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {canBulkAny && selectedIds.length > 0 && (
        <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-3.5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-950">
            <span>{selectedIds.length} product(s) selected</span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="font-semibold text-indigo-600 underline"
            >
              Clear
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(canEditContent || canEditPricing) && (
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => setBulkEditOpen((o) => !o)}
                className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-bold shadow-sm transition ${
                  bulkEditOpen
                    ? 'bg-indigo-700 text-white'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                {bulkEditOpen ? 'Hide Bulk Edit' : 'Bulk Edit'}
              </button>
            )}
            {canPublishToggle && (
              <>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkAction('activate')}
                  className="min-h-[36px] rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 shadow-sm hover:bg-emerald-50"
                >
                  Publish
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkAction('deactivate')}
                  className="min-h-[36px] rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-100"
                >
                  Draft
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkAction('feature')}
                  className="min-h-[36px] rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm hover:bg-indigo-100"
                >
                  Feature
                </button>
              </>
            )}
            {canEditContent && (
              <div className="flex w-full items-center gap-1.5 sm:w-auto">
                <CategoryTreePicker
                  categories={categories}
                  value={bulkCategoryId}
                  onChange={setBulkCategoryId}
                  multiple={false}
                  allowNoneOption
                  noneLabel="Move category..."
                  placeholder="Move category..."
                  className="min-w-0 flex-1 sm:min-w-[180px]"
                />
                <button
                  type="button"
                  disabled={bulkBusy || !bulkCategoryId}
                  onClick={() => handleBulkAction('set_category')}
                  className="min-h-[36px] shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                >
                  Move
                </button>
              </div>
            )}
            {canDelete && (
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkAction('delete')}
                className="min-h-[36px] rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Delete
              </button>
            )}
          </div>
        </div>
      )}

      {/* WooCommerce-Style Bulk Edit Panel */}
      {(canEditContent || canEditPricing) && selectedIds.length > 0 && bulkEditOpen && (
        <ProductBulkEditPanel
          selectedProducts={products.filter((p) => selectedIds.includes(p._id))}
          selectedIds={selectedIds}
          categories={categories}
          onRemoveId={(id) => setSelectedIds((prev) => prev.filter((x) => x !== id))}
          onClose={() => setBulkEditOpen(false)}
          onSuccess={() => {
            setBulkEditOpen(false);
            setSelectedIds([]);
            queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
          }}
        />
      )}

      {/* Top Pagination & Per Page Bar */}
      {renderPaginationBar()}

      {viewMode === 'grid' ? (
        <div className="space-y-3">
          {products.length > 0 && (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
              <button
                type="button"
                onClick={toggleSelectAllOnPage}
                className="inline-flex items-center gap-2 font-semibold text-slate-700"
              >
                {allOnPageSelected ? (
                  <CheckSquare className="h-4 w-4 text-indigo-600" />
                ) : (
                  <Square className="h-4 w-4 text-slate-400" />
                )}
                Select All on Page ({products.length})
              </button>
              <span className="text-[11px] font-medium text-slate-400">Grid View</span>
            </div>
          )}

          {isLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-400">
              Loading products...
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <Package className="mx-auto mb-2 h-7 w-7 text-slate-300" />
              <p className="text-xs text-slate-500">No products match the current filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
              {products.map((prod) => {
                const isSelected = selectedIds.includes(prod._id);
                const categoryLabel =
                  prod.categories?.length > 0
                    ? prod.categories.map((c) => c.name).join(', ')
                    : prod.category?.name || 'Uncategorized';
                return (
                  <div
                    key={prod._id}
                    className={`group flex flex-col overflow-hidden rounded-2xl border bg-white transition ${
                      isSelected
                        ? 'border-indigo-400 ring-1 ring-indigo-200'
                        : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
                    }`}
                  >
                    {/* Image Header */}
                    <div className="relative aspect-square w-full overflow-hidden bg-slate-50">
                      <img
                        loading="lazy"
                        decoding="async"
                        src={prod.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE}
                        alt={prod.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />

                      {canBulkAny && (
                        <button
                          type="button"
                          onClick={() => toggleSelect(prod._id)}
                          aria-label={`Select ${prod.title}`}
                          className="absolute left-2 top-2 flex h-9 w-9 items-center justify-center rounded-lg bg-white/95 shadow-sm transition hover:bg-white"
                        >
                          {isSelected ? (
                            <CheckSquare className="h-4 w-4 text-indigo-600" />
                          ) : (
                            <Square className="h-4 w-4 text-slate-500" />
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={!canPublishToggle}
                        onClick={() => canPublishToggle && handleQuickToggle(prod, 'isActive')}
                        className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase shadow-sm transition disabled:cursor-default ${
                          prod.isActive
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'bg-slate-900/85 text-white hover:bg-slate-900'
                        }`}
                      >
                        {prod.isActive ? 'Active' : 'Draft'}
                      </button>

                      <span
                        className={`absolute bottom-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-bold shadow-sm ${
                          prod.totalStock <= 0
                            ? 'bg-rose-600 text-white'
                            : prod.totalStock <= 8
                              ? 'bg-amber-500 text-white'
                              : 'bg-white/95 text-slate-700'
                        }`}
                      >
                        {prod.totalStock <= 0 ? 'Out' : `${prod.totalStock} stock`}
                        {prod.variants?.length > 0 ? ` · ${prod.variants.length}v` : ''}
                      </span>
                    </div>

                    {/* Card Body */}
                    <div className="flex flex-1 flex-col p-2.5 sm:p-3">
                      <p
                        className="line-clamp-2 min-h-[2.25rem] text-xs font-semibold leading-snug text-slate-900 sm:min-h-[2.5rem] sm:text-sm"
                        title={prod.title}
                      >
                        {prod.title}
                      </p>

                      <p
                        className="mt-1 truncate text-[10px] text-slate-400 sm:text-[11px]"
                        title={`${prod.sku || ''} · ${categoryLabel}`}
                      >
                        {categoryLabel}
                      </p>

                      <div className="mb-2.5 mt-2 flex flex-wrap items-baseline gap-1.5 tabular-nums">
                        <span className="text-xs font-bold text-slate-900 sm:text-sm">
                          {formatPrice(prod.discountPrice ?? prod.basePrice)}
                        </span>
                        {prod.discountPrice && (
                          <span className="text-[10px] text-slate-400 line-through sm:text-[11px]">
                            {formatPrice(prod.basePrice)}
                          </span>
                        )}
                      </div>

                      {/* Compact Action Row */}
                      <div className="mt-auto flex flex-wrap items-center justify-between gap-1 border-t border-slate-100 pt-2.5">
                        <button
                          type="button"
                          disabled={!canPublishToggle}
                          onClick={() => canPublishToggle && handleQuickToggle(prod, 'isFeatured')}
                          title={prod.isFeatured ? 'Unfeature' : 'Mark Featured'}
                          aria-label={prod.isFeatured ? 'Unfeature' : 'Mark Featured'}
                          className={`flex h-9 w-9 min-h-[36px] items-center justify-center rounded-lg transition disabled:cursor-default ${
                            prod.isFeatured
                              ? 'bg-amber-50 text-amber-500'
                              : 'text-slate-400 hover:bg-slate-100 hover:text-amber-500'
                          }`}
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${prod.isFeatured ? 'fill-amber-400 text-amber-500' : ''}`}
                          />
                        </button>

                        <div className="flex items-center gap-1">
                          <Link
                            to={`/product/${prod.slug}`}
                            target="_blank"
                            className="flex h-9 w-9 min-h-[36px] items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                            title="View live product"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          {canCreate && (
                            <button
                              type="button"
                              onClick={() => handleDuplicate(prod)}
                              className="flex h-9 w-9 min-h-[36px] items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                              title="Duplicate as draft"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canEditAny && (
                            <button
                              type="button"
                              onClick={() => openEdit(prod)}
                              className="flex h-9 w-9 min-h-[36px] items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                              title="Edit product"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(prod)}
                              className="flex h-9 w-9 min-h-[36px] items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                              title="Delete product"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Mobile Cards View (md:hidden) */}
          <div className="space-y-3 md:hidden">
        {products.length > 0 && (
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
            <button
              type="button"
              onClick={toggleSelectAllOnPage}
              className="inline-flex items-center gap-2 font-semibold text-slate-700"
            >
              {allOnPageSelected ? (
                <CheckSquare className="h-4 w-4 text-indigo-600" />
              ) : (
                <Square className="h-4 w-4 text-slate-400" />
              )}
              Select All on Page ({products.length})
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            Loading products...
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <Package className="mx-auto mb-2 h-7 w-7 text-slate-300" />
            <p className="text-xs text-slate-500">No products match the current filters.</p>
          </div>
        ) : (
          products.map((prod) => {
            const isSelected = selectedIds.includes(prod._id);
            return (
              <div
                key={prod._id}
                className={`rounded-2xl border bg-white p-4 transition ${
                  isSelected ? 'border-indigo-400 ring-1 ring-indigo-200' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleSelect(prod._id)}
                    className="-m-1.5 mt-0 shrink-0 p-1.5"
                    aria-label={`Select ${prod.title}`}
                  >
                    {isSelected ? (
                      <CheckSquare className="h-5 w-5 text-indigo-600" />
                    ) : (
                      <Square className="h-5 w-5 text-slate-300" />
                    )}
                  </button>

                  <img loading="lazy" decoding="async"
                    src={prod.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE}
                    alt=""
                    className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 object-cover"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold text-slate-900">
                      {prod.title}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      {prod.sku} · {prod.category?.name || 'Uncategorized'}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {formatPrice(prod.discountPrice ?? prod.basePrice)}
                      </span>
                      {prod.discountPrice && (
                        <span className="text-xs text-slate-400 line-through">
                          {formatPrice(prod.basePrice)}
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          prod.totalStock <= 0
                            ? 'bg-rose-100 text-rose-700'
                            : prod.totalStock <= 8
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {prod.totalStock} in stock
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Toggles & Actions */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-3">
                  <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start">
                    <button
                      type="button"
                      disabled={!canPublishToggle}
                      onClick={() => canPublishToggle && handleQuickToggle(prod, 'isActive')}
                      className={`min-h-[38px] rounded-full px-3 py-1 text-[11px] font-bold uppercase disabled:cursor-default ${
                        prod.isActive
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {prod.isActive ? 'Active' : 'Draft'}
                    </button>
                    <button
                      type="button"
                      disabled={!canPublishToggle}
                      onClick={() => canPublishToggle && handleQuickToggle(prod, 'isFeatured')}
                      className={`inline-flex min-h-[38px] items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold disabled:cursor-default ${
                        prod.isFeatured
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${prod.isFeatured ? 'fill-amber-500 text-amber-500' : ''}`}
                      />
                      Featured
                    </button>
                  </div>

                  <div className="flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-end">
                    <Link
                      to={`/product/${prod.slug}`}
                      target="_blank"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600"
                      title="View on storefront"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                    {canCreate && (
                      <button
                        type="button"
                        onClick={() => handleDuplicate(prod)}
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600"
                        title="Duplicate product"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    )}
                    {canEditAny && (
                      <button
                        type="button"
                        onClick={() => openEdit(prod)}
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700"
                        title="Edit product"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(prod)}
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 text-rose-600"
                        title="Delete product"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table View (hidden md:block) */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-10 px-4 py-3">
                  <button
                    type="button"
                    onClick={toggleSelectAllOnPage}
                    aria-label="Select all products on page"
                  >
                    {allOnPageSelected ? (
                      <CheckSquare className="h-4 w-4 text-indigo-600" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-400" />
                    )}
                  </button>
                </th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Inventory</th>
                <th className="px-4 py-3">Visibility</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((prod) => {
                  const isSelected = selectedIds.includes(prod._id);
                  return (
                    <tr
                      key={prod._id}
                      className={isSelected ? 'bg-indigo-50/40' : 'hover:bg-slate-50/70'}
                    >
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleSelect(prod._id)}
                          aria-label={`Select ${prod.title}`}
                        >
                          {isSelected ? (
                            <CheckSquare className="h-4 w-4 text-indigo-600" />
                          ) : (
                            <Square className="h-4 w-4 text-slate-300" />
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img loading="lazy" decoding="async"
                            src={prod.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE}
                            alt=""
                            className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                          />
                          <div className="min-w-0">
                            <p className="max-w-[230px] truncate font-semibold text-slate-900">
                              {prod.title}
                            </p>
                            <p className="font-mono text-[11px] text-slate-400">
                              {prod.sku} · {prod.soldCount || 0} sold
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {prod.categories?.length > 0
                          ? prod.categories.map((c) => c.name).join(', ')
                          : prod.category?.name || '—'}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        <span className="font-semibold text-slate-900">
                          {formatPrice(prod.discountPrice ?? prod.basePrice)}
                        </span>
                        {prod.discountPrice && (
                          <span className="ml-1.5 text-[11px] text-slate-400 line-through">
                            {formatPrice(prod.basePrice)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        <span
                          className={`font-semibold ${
                            prod.totalStock <= 0
                              ? 'text-rose-600'
                              : prod.totalStock <= 8
                                ? 'text-amber-700'
                                : 'text-slate-700'
                          }`}
                        >
                          {prod.totalStock} units
                        </span>
                        {prod.variants?.length > 0 && (
                          <span className="ml-1 text-[11px] text-slate-400">
                            ({prod.variants.length} var)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={!canPublishToggle}
                            onClick={() => canPublishToggle && handleQuickToggle(prod, 'isActive')}
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase transition disabled:cursor-default ${
                              prod.isActive
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {prod.isActive ? 'Active' : 'Draft'}
                          </button>
                          <button
                            type="button"
                            disabled={!canPublishToggle}
                            onClick={() => canPublishToggle && handleQuickToggle(prod, 'isFeatured')}
                            title={prod.isFeatured ? 'Unfeature' : 'Mark Featured'}
                            className="rounded-md p-1 hover:bg-amber-50 disabled:cursor-default"
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                prod.isFeatured
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/product/${prod.slug}`}
                            target="_blank"
                            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                            title="View live product"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          {canCreate && (
                            <button
                              type="button"
                              onClick={() => handleDuplicate(prod)}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              title="Duplicate as draft"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canEditAny && (
                            <button
                              type="button"
                              onClick={() => openEdit(prod)}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              title="Edit product"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(prod)}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete product"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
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
        </>
      )}

      {/* Bottom Pagination & Per Page Bar */}
      {renderPaginationBar()}


      <ProductStudioDrawer
        open={drawerOpen}
        editingId={editingId}
        form={form}
        setForm={setForm}
        categories={categories}
        saving={saving}
        onClose={() => setDrawerOpen(false)}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
