import { useState } from 'react';
import { X, Check, Layers, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { CategoryTreePicker } from '../../../components/common/CategoryTreePicker';
import { GlobalAttributesPicker } from './GlobalAttributesPicker';

const INITIAL_CHANGES = {
  statusMode: 'no_change',
  featuredMode: 'no_change',
  brand: '',
  categoryMode: 'no_change',
  categoryIds: [],
  attributeMode: 'no_change',
  productAttributes: [],
  priceMode: 'no_change',
  priceValue: '',
  salePriceMode: 'no_change',
  salePriceValue: '',
  stockMode: 'no_change',
  stockValue: '',
  tagsMode: 'no_change',
  tagsText: '',
};

export function ProductBulkEditPanel({
  selectedProducts = [],
  selectedIds = [],
  categories = [],
  onRemoveId,
  onClose,
  onSuccess,
}) {
  const [changes, setChanges] = useState(INITIAL_CHANGES);
  const [saving, setSaving] = useState(false);

  const upd = (patch) => setChanges((prev) => ({ ...prev, ...patch }));

  const handleApply = async (e) => {
    e.preventDefault();
    if (selectedIds.length === 0) return;

    setSaving(true);
    try {
      const res = await adminApi.bulkProducts({
        ids: selectedIds,
        action: 'bulk_edit',
        changes: {
          ...changes,
          priceValue: changes.priceValue === '' ? null : Number(changes.priceValue),
          salePriceValue: changes.salePriceValue === '' ? null : Number(changes.salePriceValue),
          stockValue: changes.stockValue === '' ? null : Number(changes.stockValue),
        },
      });
      const count = res?.modifiedCount ?? selectedIds.length;
      toast.success(`Updated ${count} product${count === 1 ? '' : 's'}!`);
      setChanges(INITIAL_CHANGES);
      onSuccess?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Bulk edit failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleApply}
      className="space-y-4 rounded-2xl border-2 border-indigo-200 bg-white p-4 shadow-md sm:p-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-900">
            <Layers className="h-4 w-4 text-indigo-600" />
            Bulk Edit ({selectedIds.length} Selected)
          </h3>
          <p className="text-[11px] text-slate-500">
            Fields left as <strong>— No Change —</strong> will stay untouched on all selected products.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          aria-label="Close bulk editor"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Selected Products Chips */}
      {selectedProducts.length > 0 && (
        <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-2.5">
          {selectedProducts.map((p) => (
            <span
              key={p._id}
              className="inline-flex max-w-[220px] items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
            >
              <span className="truncate">{p.title}</span>
              {onRemoveId && (
                <button
                  type="button"
                  onClick={() => onRemoveId(p._id)}
                  className="shrink-0 text-slate-400 hover:text-rose-600"
                  aria-label={`Remove ${p.title}`}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      {/* Main Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Status & Visibility */}
        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
            Status &amp; Brand
          </p>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Status</label>
            <select
              value={changes.statusMode}
              onChange={(e) => upd({ statusMode: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
            >
              <option value="no_change">— No Change —</option>
              <option value="active">Published (Active)</option>
              <option value="draft">Draft (Hidden)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Featured</label>
            <select
              value={changes.featuredMode}
              onChange={(e) => upd({ featuredMode: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
            >
              <option value="no_change">— No Change —</option>
              <option value="yes">Yes (Featured)</option>
              <option value="no">No</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Brand <span className="font-normal text-slate-400">(blank = no change)</span>
            </label>
            <input
              type="text"
              value={changes.brand}
              onChange={(e) => upd({ brand: e.target.value })}
              placeholder="Leave empty for no change"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Regular & Sale Price */}
        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
            Pricing (৳)
          </p>
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-slate-600">Regular Price</label>
            <div className="flex flex-col gap-1.5 min-[380px]:flex-row">
              <select
                value={changes.priceMode}
                onChange={(e) => upd({ priceMode: e.target.value })}
                className="min-h-[40px] min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
              >
                <option value="no_change">— No Change —</option>
                <option value="set">Set to exact ৳</option>
                <option value="inc_fixed">Increase by ৳</option>
                <option value="dec_fixed">Decrease by ৳</option>
                <option value="inc_pct">Increase by %</option>
                <option value="dec_pct">Decrease by %</option>
              </select>
              {changes.priceMode !== 'no_change' && (
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={changes.priceValue}
                  onChange={(e) => upd({ priceValue: e.target.value })}
                  placeholder="0"
                  className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold outline-none focus:border-indigo-500 min-[380px]:w-24"
                />
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-slate-600">Sale / Discount Price</label>
            <div className="flex flex-col gap-1.5 min-[380px]:flex-row">
              <select
                value={changes.salePriceMode}
                onChange={(e) => upd({ salePriceMode: e.target.value })}
                className="min-h-[40px] min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
              >
                <option value="no_change">— No Change —</option>
                <option value="set">Set exact ৳</option>
                <option value="pct_off">% off Regular</option>
                <option value="clear">Clear Sale Price</option>
              </select>
              {(changes.salePriceMode === 'set' || changes.salePriceMode === 'pct_off') && (
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={changes.salePriceValue}
                  onChange={(e) => upd({ salePriceValue: e.target.value })}
                  placeholder={changes.salePriceMode === 'pct_off' ? '%' : '৳'}
                  className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold outline-none focus:border-indigo-500 min-[380px]:w-24"
                />
              )}
            </div>
          </div>
        </div>

        {/* Stock & Tags */}
        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
            Stock &amp; Tags
          </p>
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-slate-600">Stock Quantity</label>
            <div className="flex flex-col gap-1.5 min-[380px]:flex-row">
              <select
                value={changes.stockMode}
                onChange={(e) => upd({ stockMode: e.target.value })}
                className="min-h-[40px] min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
              >
                <option value="no_change">— No Change —</option>
                <option value="set">Set exact qty</option>
                <option value="inc">Increase by</option>
                <option value="dec">Decrease by</option>
              </select>
              {changes.stockMode !== 'no_change' && (
                <input
                  type="number"
                  min="0"
                  value={changes.stockValue}
                  onChange={(e) => upd({ stockValue: e.target.value })}
                  placeholder="0"
                  className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold outline-none focus:border-indigo-500 min-[380px]:w-20"
                />
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-slate-600">Tags</label>
            <select
              value={changes.tagsMode}
              onChange={(e) => upd({ tagsMode: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
            >
              <option value="no_change">— No Change —</option>
              <option value="add">Add tags</option>
              <option value="replace">Replace tags</option>
              <option value="clear">Clear all tags</option>
            </select>
            {(changes.tagsMode === 'add' || changes.tagsMode === 'replace') && (
              <input
                type="text"
                value={changes.tagsText}
                onChange={(e) => upd({ tagsText: e.target.value })}
                placeholder="Comma-separated (e.g. eid, bridal)"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs outline-none focus:border-indigo-500"
              />
            )}
          </div>
        </div>
      </div>

      {/* Categories Bulk Editor */}
      <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
            Categories
          </p>
          <select
            value={changes.categoryMode}
            onChange={(e) => upd({ categoryMode: e.target.value })}
            className="min-h-[36px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 sm:w-auto"
          >
            <option value="no_change">— No Change —</option>
            <option value="add">Add to selected categories</option>
            <option value="replace">Replace all categories</option>
            <option value="remove">Remove from selected categories</option>
          </select>
        </div>
        {changes.categoryMode !== 'no_change' && (
          <CategoryTreePicker
            categories={categories}
            value={changes.categoryIds}
            onChange={(val) => upd({ categoryIds: Array.isArray(val) ? val : val ? [val] : [] })}
            multiple
            placeholder="Select categories..."
          />
        )}
      </div>

      {/* Global Attributes Bulk Editor */}
      <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
            Global Attributes (Material, Stone Type, etc.)
          </p>
          <select
            value={changes.attributeMode}
            onChange={(e) => upd({ attributeMode: e.target.value })}
            className="min-h-[36px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 sm:w-auto"
          >
            <option value="no_change">— No Change —</option>
            <option value="add">Add / Merge attributes</option>
            <option value="replace">Replace all attributes</option>
            <option value="remove">Remove selected values</option>
          </select>
        </div>
        {changes.attributeMode !== 'no_change' && (
          <div className="bg-white rounded-2xl">
            <GlobalAttributesPicker
              value={changes.productAttributes}
              onChange={(nextAttrs) => upd({ productAttributes: nextAttrs })}
            />
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-3">
        <button
          type="button"
          onClick={onClose}
          className="h-10 flex-1 justify-center rounded-xl border border-slate-200 bg-white px-5 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:flex-none"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50 sm:flex-none"
        >
          {saving ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Updating...
            </>
          ) : (
            <>
              <Check className="h-3.5 w-3.5" /> Update {selectedIds.length} Product
              {selectedIds.length === 1 ? '' : 's'}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
