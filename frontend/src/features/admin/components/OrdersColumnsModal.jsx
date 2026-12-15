import { useState } from 'react';
import { ArrowDown, ArrowUp, Columns3, GripVertical, RotateCcw, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { CustomSelect } from '../../../components/common/FormControls';

const STORAGE_KEY = 'admin-orders-columns-v1';

export const DEFAULT_ORDER_COLUMNS = [
  { id: 'orderNumber', label: 'Order', sortKey: 'orderNumber', visible: true, align: 'left' },
  { id: 'createdAt', label: 'Date', sortKey: 'createdAt', visible: true, align: 'left' },
  { id: 'customer', label: 'Customer', sortKey: 'customer', visible: true, align: 'left' },
  { id: 'courier', label: 'Courier', sortKey: 'courier', visible: true, align: 'left' },
  { id: 'payment', label: 'Payment', sortKey: 'paymentStatus', visible: true, align: 'left' },
  { id: 'orderStatus', label: 'Fulfillment', sortKey: 'orderStatus', visible: true, align: 'left' },
  { id: 'totalAmount', label: 'Total', sortKey: 'totalAmount', visible: true, align: 'right' },
  { id: 'phone', label: 'Phone', sortKey: 'phone', visible: false, align: 'left' },
  { id: 'city', label: 'City', sortKey: 'city', visible: false, align: 'left' },
  { id: 'items', label: 'Items', sortKey: 'subtotal', visible: false, align: 'left' },
  { id: 'settlement', label: 'Settlement', sortKey: 'settlement', visible: false, align: 'left' },
  { id: 'notes', label: 'Notes', sortKey: null, visible: false, align: 'left' },
];

export function loadSavedOrderColumns() {
  if (typeof window === 'undefined') return DEFAULT_ORDER_COLUMNS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ORDER_COLUMNS;
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved) || saved.length === 0) return DEFAULT_ORDER_COLUMNS;

    const byId = new Map(DEFAULT_ORDER_COLUMNS.map((c) => [c.id, c]));
    const merged = [];
    const seen = new Set();

    saved.forEach((item) => {
      const def = byId.get(item?.id);
      if (def && !seen.has(def.id)) {
        seen.add(def.id);
        merged.push({ ...def, visible: Boolean(item.visible) });
      }
    });

    DEFAULT_ORDER_COLUMNS.forEach((def) => {
      if (!seen.has(def.id)) {
        merged.push(def);
      }
    });

    if (!merged.some((c) => c.visible)) {
      merged[0] = { ...merged[0], visible: true };
    }
    return merged;
  } catch {
    return DEFAULT_ORDER_COLUMNS;
  }
}

export function saveOrderColumns(columns) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(columns.map((c) => ({ id: c.id, visible: Boolean(c.visible) })))
    );
  } catch {
    // ignore quota errors
  }
}

export function OrdersColumnsModal({ open, columns = [], onChange, onReset, onClose }) {
  const [dragId, setDragId] = useState(null);

  if (!open) return null;

  const visibleCount = columns.filter((c) => c.visible).length;

  const handleToggle = (id) => {
    const target = columns.find((c) => c.id === id);
    if (target?.visible && visibleCount <= 1) {
      toast.error('At least one column must remain visible');
      return;
    }
    onChange(columns.map((c) => (c.id === id ? { ...c, visible: !c.visible } : c)));
  };

  const moveIndex = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= columns.length || fromIdx === toIdx) return;
    const next = [...columns];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onChange(next);
  };

  const handleDropOn = (targetId) => {
    if (!dragId || dragId === targetId) return;
    const fromIdx = columns.findIndex((c) => c.id === dragId);
    const toIdx = columns.findIndex((c) => c.id === targetId);
    setDragId(null);
    moveIndex(fromIdx, toIdx);
  };

  const positionOptions = columns.map((_, idx) => ({
    value: idx,
    label: `#${idx + 1}`,
  }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div
        className="animate-backdrop-in fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in relative flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Columns3 className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Customize Table Columns</h2>
              <p className="text-[11px] text-slate-500">
                Toggle columns, drag to reorder, or pick exact column position ({visibleCount}/
                {columns.length} shown)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4 text-xs">
          {columns.map((col, idx) => (
            <div
              key={col.id}
              draggable
              onDragStart={() => setDragId(col.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropOn(col.id)}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition ${
                col.visible
                  ? 'border-slate-200 bg-white'
                  : 'border-slate-100 bg-slate-50/70 opacity-75'
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <span
                  className="cursor-grab text-slate-400 hover:text-slate-600"
                  title="Drag to reorder"
                >
                  <GripVertical className="h-4 w-4" />
                </span>
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={col.visible}
                    onChange={() => handleToggle(col.id)}
                  />
                  <span className="truncate font-semibold text-slate-800">{col.label}</span>
                </label>
                {col.sortKey && (
                  <span className="hidden rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500 sm:inline-block">
                    Sortable
                  </span>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <CustomSelect
                  value={idx}
                  onChange={(val) => moveIndex(idx, Number(val))}
                  options={positionOptions}
                  className="w-[74px]"
                  triggerClassName="h-8 px-2 text-[11px]"
                  align="right"
                />
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveIndex(idx, idx - 1)}
                  title="Move up"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === columns.length - 1}
                  onClick={() => moveIndex(idx, idx + 1)}
                  title="Move down"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs">
          <button
            type="button"
            onClick={() => {
              onReset();
              toast.success('Columns reset to default');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-semibold text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Default
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2 font-semibold text-white hover:bg-indigo-600"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
