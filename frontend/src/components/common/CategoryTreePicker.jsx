import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  ChevronRight,
  FolderTree,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { buildCategoryTree, flattenCategoryTree } from '../../utils/categoryTree';
import { useFloatingDropdown } from '../../hooks/useFloatingDropdown';
import { CustomSelect } from './FormControls';

/**
 * WordPress-style Hierarchical Category Tree Dropdown Picker.
 * Supports both single-select (multiple=false) and multi-select (multiple=true).
 */
export function CategoryTreePicker({
  categories = [],
  value,
  onChange,
  multiple = false,
  placeholder = 'Select category...',
  excludedIds = new Set(),
  allowNoneOption = false,
  noneLabel = 'None (Root Category)',
  onQuickCreate,
  className = '',
  align = 'left',
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(() => new Set());
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickName, setQuickName] = useState('');
  const [quickParentId, setQuickParentId] = useState('');
  const [creating, setCreating] = useState(false);

  const rootRef = useRef(null);
  const menuRef = useRef(null);
  const { style: menuStyle, portalTarget } = useFloatingDropdown({
    open,
    rootRef,
    menuRef,
    minWidth: 260,
    estimatedHeight: 330,
    maxHeight: 340,
    align,
  });

  const selectedIds = useMemo(() => {
    if (multiple) {
      return Array.isArray(value) ? value.map(String) : [];
    }
    return value ? [String(value)] : [];
  }, [multiple, value]);

  const categoryMap = useMemo(() => {
    const map = new Map();
    categories.forEach((c) => map.set(String(c._id), c));
    return map;
  }, [categories]);

  const tree = useMemo(() => {
    const filtered = categories.filter((c) => !excludedIds.has(String(c._id)));
    return buildCategoryTree(filtered);
  }, [categories, excludedIds]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (
        rootRef.current &&
        !rootRef.current.contains(e.target) &&
        (!menuRef.current || !menuRef.current.contains(e.target))
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const toggleExpand = (id, e) => {
    e.stopPropagation();
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelect = (catId) => {
    const idStr = String(catId);
    if (multiple) {
      const next = selectedIds.includes(idStr)
        ? selectedIds.filter((id) => id !== idStr)
        : [...selectedIds, idStr];
      onChange?.(next);
    } else {
      onChange?.(idStr);
      setOpen(false);
    }
  };

  const handleQuickCreateSubmit = async () => {
    if (!quickName.trim() || !onQuickCreate) return;
    setCreating(true);
    try {
      const created = await onQuickCreate({
        name: quickName.trim(),
        parentId: quickParentId || null,
      });
      if (created?._id) {
        if (multiple) {
          onChange?.([...selectedIds, String(created._id)]);
        } else {
          onChange?.(String(created._id));
        }
      }
      setQuickName('');
      setQuickParentId('');
      setQuickAddOpen(false);
    } finally {
      setCreating(false);
    }
  };

  const normalizedQuery = search.trim().toLowerCase();

  const matchesNodeOrDescendant = (node) => {
    if (!normalizedQuery) return true;
    if ((node.name || '').toLowerCase().includes(normalizedQuery)) return true;
    return (node.children || []).some(matchesNodeOrDescendant);
  };

  const renderTreeNode = (node, depth = 0) => {
    if (!matchesNodeOrDescendant(node)) return null;
    const idStr = String(node._id);
    const hasChildren = (node.children || []).length > 0;
    const isExpanded = normalizedQuery ? true : expanded.has(idStr) || depth === 0;
    const isSelected = selectedIds.includes(idStr);
    const isPrimary = multiple && selectedIds[0] === idStr;

    return (
      <div key={idStr}>
        <div
          onClick={() => handleSelect(idStr)}
          style={{ paddingLeft: `${8 + depth * 18}px` }}
          className={`flex min-h-[36px] cursor-pointer items-center justify-between gap-2 rounded-xl pr-2.5 py-1.5 text-xs transition ${
            isSelected
              ? 'bg-rose-tint/70 font-semibold text-rose-deep'
              : 'text-ink hover:bg-canvas'
          }`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            {hasChildren ? (
              <button
                type="button"
                onClick={(e) => toggleExpand(idStr, e)}
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-ink-muted hover:bg-white hover:text-ink"
                aria-label="Toggle subcategories"
              >
                {isExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>
            ) : (
              <span className="inline-block w-5 shrink-0 text-center text-line">
                {depth > 0 ? '└' : ''}
              </span>
            )}

            {multiple ? (
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                  isSelected
                    ? 'border-rose-brand bg-rose-brand text-white'
                    : 'border-line bg-white'
                }`}
              >
                {isSelected && <Check className="h-3 w-3" />}
              </span>
            ) : null}

            <span className="truncate">{node.name}</span>

            {isPrimary && (
              <span className="shrink-0 rounded-full bg-rose-brand px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                Primary
              </span>
            )}
          </div>

          {!multiple && isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-rose-brand" />}
        </div>

        {hasChildren && isExpanded && (
          <div className="ml-3 border-l border-line/70">
            {node.children.map((child) => renderTreeNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
        className="flex min-h-[42px] w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white px-3 py-1.5 text-left text-xs transition hover:border-rose-brand/60 focus:border-rose-brand focus:outline-none"
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {multiple ? (
            selectedIds.length === 0 ? (
              <span className="text-ink-muted">{placeholder}</span>
            ) : (
              selectedIds.map((id, idx) => {
                const cat = categoryMap.get(id);
                if (!cat) return null;
                return (
                  <span
                    key={id}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      idx === 0
                        ? 'bg-rose-tint text-rose-deep'
                        : 'border border-line bg-canvas text-ink'
                    }`}
                  >
                    <span>{cat.name}</span>
                    {idx === 0 && selectedIds.length > 1 && (
                      <span className="text-[9px] uppercase opacity-75">(Main)</span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onChange?.(selectedIds.filter((item) => item !== id));
                      }}
                      className="rounded-full p-0.5 hover:bg-white/70"
                      aria-label={`Remove ${cat.name}`}
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </span>
                );
              })
            )
          ) : (
            <span className="flex items-center gap-2 truncate">
              <FolderTree className="h-3.5 w-3.5 shrink-0 text-rose-brand" />
              <span className={selectedIds[0] ? 'font-medium text-ink' : 'text-ink-muted'}>
                {selectedIds[0]
                  ? categoryMap.get(selectedIds[0])?.name || placeholder
                  : allowNoneOption && value === ''
                    ? noneLabel
                    : placeholder}
              </span>
            </span>
          )}
        </div>

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-rose-brand transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </div>

      {open &&
        portalTarget &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={menuStyle}
            className="animate-dropdown-down overflow-hidden rounded-2xl border border-line bg-white shadow-[0_14px_34px_rgba(31,23,26,0.14)]"
          >
          {/* Search */}
          <div className="border-b border-line p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search category tree..."
                className="min-h-[36px] w-full rounded-xl border border-line bg-canvas pl-8 pr-3 text-xs text-ink outline-none focus:border-rose-brand"
              />
            </div>
          </div>

          {/* Tree List */}
          <div className="max-h-60 overflow-y-auto p-1.5">
            {allowNoneOption && !multiple && (
              <button
                type="button"
                onClick={() => {
                  onChange?.('');
                  setOpen(false);
                }}
                className={`mb-1 flex min-h-[36px] w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs transition ${
                  !value
                    ? 'bg-rose-tint font-semibold text-rose-deep'
                    : 'text-ink hover:bg-canvas'
                }`}
              >
                <span>{noneLabel}</span>
                {!value && <Check className="h-3.5 w-3.5 text-rose-brand" />}
              </button>
            )}

            {tree.length === 0 ? (
              <p className="py-6 text-center text-xs text-ink-muted">No categories found</p>
            ) : (
              tree.map((node) => renderTreeNode(node, 0))
            )}
          </div>

          {/* Quick Add Category (WordPress-style) */}
          {onQuickCreate && (
            <div className="border-t border-line bg-canvas p-2.5">
              {!quickAddOpen ? (
                <button
                  type="button"
                  onClick={() => setQuickAddOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-brand hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Add New Category
                </button>
              ) : (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={quickName}
                    onChange={(e) => setQuickName(e.target.value)}
                    placeholder="New category name"
                    className="min-h-[36px] w-full rounded-lg border border-line bg-white px-3 text-xs outline-none focus:border-rose-brand"
                  />
                  <CustomSelect
                    value={quickParentId}
                    onChange={setQuickParentId}
                    placeholder="Parent: Root"
                    options={[
                      { value: '', label: 'Parent: Root' },
                      ...flattenCategoryTree(tree).map((c) => ({
                        value: c._id,
                        label: `${'— '.repeat(c.depth)}${c.name}`,
                      })),
                    ]}
                  />
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={creating || !quickName.trim()}
                      onClick={handleQuickCreateSubmit}
                      className="min-h-[34px] rounded-lg bg-ink px-3 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {creating ? 'Adding...' : 'Add'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickAddOpen(false)}
                      className="min-h-[34px] rounded-lg border border-line bg-white px-3 text-xs font-semibold text-ink-muted"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>,
          portalTarget
        )}
    </div>
  );
}
