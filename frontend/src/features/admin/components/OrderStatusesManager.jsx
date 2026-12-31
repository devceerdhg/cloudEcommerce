import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Plus, RotateCcw, Save, Trash2, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../../store/adminMockStore';
import {
  DEFAULT_ORDER_STATUSES,
  STATUS_COLOR_OPTIONS,
  STATUS_ICON_OPTIONS,
  getStatusColorMeta,
  getStatusIconComponent,
  normalizeOrderStatuses,
  slugifyStatusKey,
} from '../../../utils/orderStatuses';
import { useConfirm } from '../../../components/common/ConfirmDialog';

function StatusIconPicker({ value, statusKey, onChange, align = 'right' }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const ActiveIcon = getStatusIconComponent(value, statusKey);

  useEffect(() => {
    if (!open) return undefined;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Change status icon"
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:border-indigo-400 hover:text-indigo-600"
      >
        <ActiveIcon className="h-4 w-4" />
      </button>
      {open && (
        <div
          className={`absolute top-full z-40 mt-1.5 w-60 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-2 shadow-xl ${
            align === 'left' ? 'left-0' : 'right-0 sm:left-0 sm:right-auto'
          }`}
        >
          <p className="mb-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Select Icon
          </p>
          <div className="grid grid-cols-6 gap-1">
            {STATUS_ICON_OPTIONS.map(({ id, label, Icon }) => {
              const selected = value === id;
              return (
                <button
                  key={id}
                  type="button"
                  title={label}
                  onClick={() => {
                    onChange(id);
                    setOpen(false);
                  }}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                    selected
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-transparent text-slate-600 hover:border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

const BEHAVIOR_FLAGS = [
  { key: 'markCodPaid', label: 'Mark COD Paid' },
  { key: 'awardPoints', label: 'Award Points' },
  { key: 'restockOnEnter', label: 'Restore Stock' },
  { key: 'lockEditing', label: 'Lock Editing' },
];

export function OrderStatusesManager() {
  const { confirm } = useConfirm();
  const rawStatuses = useAdminMockStore((s) => s.orderStatuses);
  const updateOrderStatuses = useAdminMockStore((s) => s.updateOrderStatuses);

  const [items, setItems] = useState(() => normalizeOrderStatuses(rawStatuses));
  const [newLabel, setNewLabel] = useState('');
  const [newKey, setNewKey] = useState('');
  const [newColor, setNewColor] = useState('teal');
  const [newIcon, setNewIcon] = useState('Tag');
  const [dragKey, setDragKey] = useState('');
  const [dragOverKey, setDragOverKey] = useState('');
  const [newBehavior, setNewBehavior] = useState({
    markCodPaid: false,
    awardPoints: false,
    restockOnEnter: false,
    lockEditing: false,
  });

  const patchItem = (key, patch) => {
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...patch } : it)));
  };

  const toggleBehavior = (key, flag) => {
    setItems((prev) =>
      prev.map((it) =>
        it.key === key
          ? {
              ...it,
              behavior: {
                ...(it.behavior || {}),
                [flag]: !it.behavior?.[flag],
              },
            }
          : it
      )
    );
  };

  const handleAdd = () => {
    const label = newLabel.trim();
    const key = slugifyStatusKey(newKey || label);
    if (!label) {
      toast.error('Please enter a status name');
      return;
    }
    if (!key || key.length < 2) {
      toast.error('Status key must be at least 2 characters (letters/numbers)');
      return;
    }
    if (items.some((it) => it.key === key)) {
      toast.error(`Status key "${key}" already exists`);
      return;
    }
    setItems((prev) => [
      ...prev,
      {
        key,
        label,
        color: newColor,
        icon: newIcon,
        isCore: false,
        behavior: { ...newBehavior },
      },
    ]);
    setNewLabel('');
    setNewKey('');
    setNewColor('teal');
    setNewIcon('Tag');
    setNewBehavior({
      markCodPaid: false,
      awardPoints: false,
      restockOnEnter: false,
      lockEditing: false,
    });
    toast.success(`Added "${label}" — click Save Changes to apply`);
  };

  const handleDelete = async (item) => {
    if (item.isCore) return;
    const ok = await confirm({
      title: `Remove "${item.label}"?`,
      message:
        'Existing orders with this status will keep their stored value, but it will no longer appear in status dropdowns.',
      confirmText: 'Remove Status',
      tone: 'danger',
    });
    if (!ok) return;
    setItems((prev) => prev.filter((it) => it.key !== item.key));
  };

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset Order Statuses?',
      message: 'Restore the 6 default order statuses, labels, colors, and behaviors?',
      confirmText: 'Reset Defaults',
      tone: 'danger',
    });
    if (!ok) return;
    setItems(DEFAULT_ORDER_STATUSES);
    updateOrderStatuses(DEFAULT_ORDER_STATUSES);
    toast.success('Order statuses reset to defaults');
  };

  const handleSave = () => {
    const cleaned = items.map((it) => ({
      ...it,
      label: String(it.label || it.key).trim() || it.key,
    }));
    updateOrderStatuses(cleaned);
    toast.success('Order statuses saved');
  };

  const reorderByKeys = (fromKey, toKey) => {
    if (!fromKey || !toKey || fromKey === toKey) return;
    setItems((prev) => {
      const fromIdx = prev.findIndex((it) => it.key === fromKey);
      const toIdx = prev.findIndex((it) => it.key === toKey);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const moveItem = (index, delta) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 text-xs sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Order Statuses &amp; Behavior</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Rename existing statuses, pick badge colors, add custom workflow statuses, and configure automatic behaviors.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-semibold text-white transition hover:opacity-90"
            style={{ backgroundColor: 'var(--adm-primary, #3B5BDB)' }}
          >
            <Save className="h-3.5 w-3.5" /> Save Changes
          </button>
        </div>
      </div>

      {/* Existing statuses */}
      <div className="space-y-2.5">
        {items.map((item, idx) => {
          const colorMeta = getStatusColorMeta(item.color);
          const Icon = getStatusIconComponent(item.icon, item.key);
          const isDragging = dragKey === item.key;
          const isDragOver = dragOverKey === item.key && dragKey !== item.key;
          return (
            <div
              key={item.key}
              draggable
              onDragStart={(e) => {
                setDragKey(item.key);
                e.dataTransfer.effectAllowed = 'move';
                try {
                  e.dataTransfer.setData('text/plain', item.key);
                } catch {}
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dragOverKey !== item.key) setDragOverKey(item.key);
              }}
              onDragLeave={() => {
                if (dragOverKey === item.key) setDragOverKey('');
              }}
              onDrop={(e) => {
                e.preventDefault();
                const from = dragKey || e.dataTransfer.getData('text/plain');
                reorderByKeys(from, item.key);
                setDragKey('');
                setDragOverKey('');
              }}
              onDragEnd={() => {
                setDragKey('');
                setDragOverKey('');
              }}
              className={`rounded-xl border bg-slate-50/50 p-3.5 transition ${
                isDragging
                  ? 'border-indigo-400 opacity-55 shadow-md'
                  : isDragOver
                  ? 'border-indigo-500 ring-2 ring-indigo-500/30'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                {/* Drag handle + mobile up/down */}
                <div className="flex shrink-0 items-center gap-1">
                  <span
                    title="Drag to reorder"
                    className="hidden h-8 w-6 cursor-grab items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 active:cursor-grabbing sm:inline-flex"
                  >
                    <GripVertical className="h-4 w-4" />
                  </span>
                  <div className="flex items-center gap-1 sm:hidden">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      aria-label="Move up"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      aria-label="Move down"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Preview badge */}
                <span
                  className={`inline-flex w-28 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${colorMeta.badgeCls}`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{item.label || item.key}</span>
                </span>

                {/* Icon Picker */}
                <StatusIconPicker
                  value={item.icon}
                  statusKey={item.key}
                  onChange={(icon) => patchItem(item.key, { icon })}
                />

                {/* Rename input */}
                <div className="min-w-[160px] flex-1">
                  <input
                    type="text"
                    value={item.label}
                    onChange={(e) => patchItem(item.key, { label: e.target.value })}
                    placeholder="Display name"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Color selector */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {STATUS_COLOR_OPTIONS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      title={c.label}
                      onClick={() => patchItem(item.key, { color: c.id })}
                      className={`h-7 w-7 rounded-full sm:h-5 sm:w-5 ${c.swatch} transition ${
                        item.color === c.id ? 'ring-2 ring-slate-900 ring-offset-1' : 'opacity-65 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>

                {/* Key + core/delete */}
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-200/70 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                    {item.key}
                  </span>
                  {item.isCore ? (
                    <span
                      title="Core status (cannot be deleted, can be renamed & styled)"
                      className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200"
                    >
                      <Lock className="h-2.5 w-2.5" /> Core
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      title="Remove custom status"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Behavior toggles */}
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-200/70 pt-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Behavior:
                </span>
                {BEHAVIOR_FLAGS.map((flag) => (
                  <label
                    key={flag.key}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(item.behavior?.[flag.key])}
                      onChange={() => toggleBehavior(item.key, flag.key)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    {flag.label}
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add new custom status */}
      <div className="space-y-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/40 p-4">
        <p className="text-xs font-bold text-slate-900">Add New Custom Order Status</p>
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Status Name *
            </label>
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="e.g. On Hold, Packed, Returned"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Status Key (optional)
            </label>
            <input
              type="text"
              value={newKey}
              onChange={(e) => setNewKey(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ''))}
              placeholder={slugifyStatusKey(newLabel) || 'AUTO_GENERATED'}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs uppercase outline-none focus:border-indigo-500"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Icon
            </label>
            <StatusIconPicker value={newIcon} onChange={setNewIcon} align="left" />
          </div>
          <div className="sm:col-span-4">
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Badge Color
            </label>
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {STATUS_COLOR_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={c.label}
                  onClick={() => setNewColor(c.id)}
                  className={`h-7 w-7 rounded-full sm:h-5 sm:w-5 ${c.swatch} transition ${
                    newColor === c.id ? 'ring-2 ring-slate-900 ring-offset-1' : 'opacity-65 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {BEHAVIOR_FLAGS.map((flag) => (
              <label
                key={flag.key}
                className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-700"
              >
                <input
                  type="checkbox"
                  checked={Boolean(newBehavior[flag.key])}
                  onChange={() =>
                    setNewBehavior((prev) => ({ ...prev, [flag.key]: !prev[flag.key] }))
                  }
                  className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                {flag.label}
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
          >
            <Plus className="h-3.5 w-3.5" /> Add Status
          </button>
        </div>
      </div>
    </div>
  );
}
