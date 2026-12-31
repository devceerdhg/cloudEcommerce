import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  CornerDownRight,
  FolderPlus,
  GripVertical,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { categoryApi } from '../../../api/category.api';
import { StyledSelect } from '../../../components/common/StyledControls';
import { useConfirm } from '../../../components/common/ConfirmDialog';

function toGroupKey(name) {
  return String(name || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
}

function makeItemId() {
  return `mi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function MenuGroupsManager({ pages = [], posts = [] }) {
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();

  const { data: menus = [], isLoading: menusLoading } = useQuery({
    queryKey: ['admin', 'cms-menus'],
    queryFn: () => adminApi.getAdminCmsMenus(),
  });

  const { data: productCatData } = useQuery({
    queryKey: ['admin', 'menu-product-categories'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 60 * 1000,
  });

  const productCategories = useMemo(
    () =>
      Array.isArray(productCatData?.categories)
        ? productCatData.categories
        : Array.isArray(productCatData)
        ? productCatData
        : [],
    [productCatData]
  );

  const postCategories = useMemo(() => {
    const set = new Set();
    posts.forEach((p) => {
      const cat = String(p.category || '').trim();
      if (cat) set.add(cat);
    });
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [posts]);

  const [activeLoc, setActiveLoc] = useState('HEADER');
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  // Create / rename group state
  const [newGroupName, setNewGroupName] = useState('');
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [renamingGroup, setRenamingGroup] = useState(false);
  const [renameText, setRenameText] = useState('');

  // Left source panel
  const [sourceTab, setSourceTab] = useState('PRODUCT_CAT');
  const [customLabel, setCustomLabel] = useState('');
  const [customUrl, setCustomUrl] = useState('');

  // Drag & Drop state
  const [dragInfo, setDragInfo] = useState(null); // { kind: 'main' | 'sub', itemId, parentId? }
  const [dropTarget, setDropTarget] = useState(null);

  // Multi-select & bulk actions
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [bulkParentId, setBulkParentId] = useState('');

  const resolvedActiveLoc =
    menus.some((m) => m.location === activeLoc) ? activeLoc : menus[0]?.location || 'HEADER';

  const serverMenu = menus.find((m) => m.location === resolvedActiveLoc) || {
    location: resolvedActiveLoc,
    name: resolvedActiveLoc,
    items: [],
  };

  const currentMenu =
    draft && draft.location === resolvedActiveLoc ? draft : serverMenu;
  const items = Array.isArray(currentMenu.items) ? currentMenu.items : [];

  const updateItems = (updater) => {
    setDraft((prev) => {
      const base = prev && prev.location === resolvedActiveLoc ? prev : serverMenu;
      const baseItems = Array.isArray(base.items) ? base.items : [];
      const nextItems = typeof updater === 'function' ? updater(baseItems) : updater;
      return { ...base, items: nextItems };
    });
  };

  const refreshMenus = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'cms-menus'] });
    queryClient.invalidateQueries({ queryKey: ['cms', 'public', 'bootstrap'] });
  };

  const handleSelectGroup = (loc) => {
    setActiveLoc(loc);
    setDraft(null);
    setSelectedIds(new Set());
    setRenamingGroup(false);
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    const name = newGroupName.trim();
    const key = toGroupKey(name);
    if (!name || !key) {
      toast.error('Enter a valid menu group name');
      return;
    }
    if (menus.some((m) => m.location === key)) {
      toast.error(`Menu group "${key}" already exists`);
      return;
    }
    setCreatingGroup(true);
    try {
      await adminApi.saveAdminCmsMenu(key, { name, items: [] });
      await refreshMenus();
      setActiveLoc(key);
      setDraft(null);
      setNewGroupName('');
      toast.success(`Menu group "${name}" created`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create menu group');
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleRenameGroup = async () => {
    const nextName = renameText.trim();
    if (!nextName) return;
    try {
      await adminApi.saveAdminCmsMenu(resolvedActiveLoc, { name: nextName, items });
      await refreshMenus();
      setDraft(null);
      setRenamingGroup(false);
      toast.success('Menu group renamed');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Rename failed');
    }
  };

  const handleDeleteGroup = async () => {
    if (menus.length <= 1) {
      toast.error('At least one menu group is required');
      return;
    }
    const ok = await confirm({
      title: `Delete menu group "${currentMenu.name}"?`,
      message: 'All links inside this menu group will be deleted permanently.',
      confirmLabel: 'Delete Group',
      danger: true,
    });
    if (!ok) return;
    try {
      await adminApi.deleteAdminCmsMenu(resolvedActiveLoc);
      await refreshMenus();
      const next = menus.find((m) => m.location !== resolvedActiveLoc);
      setActiveLoc(next?.location || 'HEADER');
      setDraft(null);
      setSelectedIds(new Set());
      toast.success('Menu group deleted');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Delete failed');
    }
  };

  const handleSaveMenu = async () => {
    setSaving(true);
    try {
      await adminApi.saveAdminCmsMenu(resolvedActiveLoc, {
        name: currentMenu.name || resolvedActiveLoc,
        items,
      });
      await refreshMenus();
      setDraft(null);
      toast.success(`Menu group "${currentMenu.name}" saved`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save menu');
    } finally {
      setSaving(false);
    }
  };

  const addItem = (label, url, type = 'CUSTOM') => {
    updateItems((list) => [
      ...list,
      { id: makeItemId(), label, url, type, badge: '', openInNewTab: false, children: [] },
    ]);
    toast.success(`Added "${label}"`);
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Delete single main item (strictly blocked if it has sub-menus!)
  const handleDeleteMainItem = (item) => {
    if (Array.isArray(item.children) && item.children.length > 0) {
      toast.error('Cannot delete a main menu that has sub-menus. Move or delete its sub-menus first.');
      return;
    }
    updateItems((list) => list.filter((it) => it.id !== item.id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(item.id);
      return next;
    });
  };

  const handleDeleteSubItem = (parentId, subId) => {
    updateItems((list) =>
      list.map((it) =>
        it.id === parentId
          ? { ...it, children: (it.children || []).filter((ch) => ch.id !== subId) }
          : it
      )
    );
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(subId);
      return next;
    });
  };

  // Drag & Drop handlers
  const handleDropOnMain = (targetMainId) => {
    if (!dragInfo) return;
    const { kind, itemId, parentId } = dragInfo;
    setDragInfo(null);
    setDropTarget(null);

    if (kind === 'main') {
      if (itemId === targetMainId) return;
      updateItems((list) => {
        const fromIdx = list.findIndex((it) => it.id === itemId);
        const toIdx = list.findIndex((it) => it.id === targetMainId);
        if (fromIdx === -1 || toIdx === -1) return list;
        const copy = [...list];
        const [moved] = copy.splice(fromIdx, 1); // carries all its children automatically!
        copy.splice(toIdx, 0, moved);
        return copy;
      });
    } else if (kind === 'sub') {
      // Drop sub-item onto a main item -> move inside that main item as a child
      if (parentId === targetMainId) return;
      updateItems((list) => {
        let movedSub = null;
        const without = list.map((it) => {
          if (it.id !== parentId) return it;
          const found = (it.children || []).find((c) => c.id === subIdFallback(itemId));
          if (found) movedSub = found;
          return { ...it, children: (it.children || []).filter((c) => c.id !== itemId) };
        });
        if (!movedSub) return list;
        return without.map((it) =>
          it.id === targetMainId ? { ...it, children: [...(it.children || []), movedSub] } : it
        );
      });
    }
  };

  const subIdFallback = (id) => id;

  const handleDropOnSub = (targetParentId, targetSubId) => {
    if (!dragInfo) return;
    const { kind, itemId, parentId } = dragInfo;
    setDragInfo(null);
    setDropTarget(null);

    if (kind === 'sub') {
      if (itemId === targetSubId && parentId === targetParentId) return;
      updateItems((list) => {
        let movedSub = null;
        const stripped = list.map((it) => {
          if (it.id !== parentId) return it;
          const found = (it.children || []).find((c) => c.id === itemId);
          if (found) movedSub = found;
          return { ...it, children: (it.children || []).filter((c) => c.id !== itemId) };
        });
        if (!movedSub) return list;
        return stripped.map((it) => {
          if (it.id !== targetParentId) return it;
          const ch = [...(it.children || [])];
          const toIdx = ch.findIndex((c) => c.id === targetSubId);
          if (toIdx === -1) ch.push(movedSub);
          else ch.splice(toIdx, 0, movedSub);
          return { ...it, children: ch };
        });
      });
    } else if (kind === 'main') {
      // Nest a childless main item as sub-menu under targetParentId
      if (itemId === targetParentId) return;
      updateItems((list) => {
        const source = list.find((it) => it.id === itemId);
        if (!source) return list;
        if ((source.children || []).length > 0) {
          toast.error('Move or remove sub-menus before nesting this main item');
          return list;
        }
        const newSub = {
          id: source.id,
          label: source.label,
          url: source.url,
          openInNewTab: Boolean(source.openInNewTab),
        };
        return list
          .filter((it) => it.id !== itemId)
          .map((it) => {
            if (it.id !== targetParentId) return it;
            const ch = [...(it.children || [])];
            const toIdx = ch.findIndex((c) => c.id === targetSubId);
            if (toIdx === -1) ch.push(newSub);
            else ch.splice(toIdx, 0, newSub);
            return { ...it, children: ch };
          });
      });
    }
  };

  const handleDropToMainZone = () => {
    if (!dragInfo || dragInfo.kind !== 'sub') return;
    const { itemId, parentId } = dragInfo;
    setDragInfo(null);
    setDropTarget(null);
    updateItems((list) => {
      let moved = null;
      const stripped = list.map((it) => {
        if (it.id !== parentId) return it;
        const found = (it.children || []).find((c) => c.id === itemId);
        if (found) moved = found;
        return { ...it, children: (it.children || []).filter((c) => c.id !== itemId) };
      });
      if (!moved) return list;
      return [
        ...stripped,
        { id: moved.id, label: moved.label, url: moved.url, type: 'CUSTOM', badge: '', openInNewTab: Boolean(moved.openInNewTab), children: [] },
      ];
    });
  };

  // --- Bulk Actions ---
  const handleBulkMoveToMain = () => {
    if (selectedIds.size === 0) return;
    let movedCount = 0;
    updateItems((list) => {
      const promoted = [];
      const cleaned = list.map((it) => {
        const remaining = [];
        (it.children || []).forEach((ch) => {
          if (selectedIds.has(ch.id)) {
            movedCount += 1;
            promoted.push({
              id: ch.id,
              label: ch.label,
              url: ch.url,
              type: 'CUSTOM',
              badge: '',
              openInNewTab: Boolean(ch.openInNewTab),
              children: [],
            });
          } else {
            remaining.push(ch);
          }
        });
        return { ...it, children: remaining };
      });
      return [...cleaned, ...promoted];
    });
    setSelectedIds(new Set());
    toast.success(movedCount ? `Moved ${movedCount} item(s) to main menu` : 'Selected items are already main items');
  };

  const handleBulkMoveUnderParent = () => {
    if (!bulkParentId || selectedIds.size === 0) {
      toast.error('Choose a target parent menu first');
      return;
    }
    let blockedParents = 0;
    let movedCount = 0;
    updateItems((list) => {
      const collected = [];
      const keptMains = [];

      list.forEach((it) => {
        // Extract selected children first
        const remainingChildren = [];
        (it.children || []).forEach((ch) => {
          if (selectedIds.has(ch.id) && it.id !== bulkParentId) {
            collected.push({
              id: ch.id,
              label: ch.label,
              url: ch.url,
              openInNewTab: Boolean(ch.openInNewTab),
            });
            movedCount += 1;
          } else {
            remainingChildren.push(ch);
          }
        });

        const updatedMain = { ...it, children: remainingChildren };

        if (selectedIds.has(it.id) && it.id !== bulkParentId) {
          if (remainingChildren.length > 0) {
            blockedParents += 1;
            keptMains.push(updatedMain);
          } else {
            collected.push({
              id: it.id,
              label: it.label,
              url: it.url,
              openInNewTab: Boolean(it.openInNewTab),
            });
            movedCount += 1;
          }
        } else {
          keptMains.push(updatedMain);
        }
      });

      return keptMains.map((it) =>
        it.id === bulkParentId
          ? { ...it, children: [...(it.children || []), ...collected] }
          : it
      );
    });

    setSelectedIds(new Set());
    setBulkParentId('');
    if (blockedParents > 0) {
      toast.error(`${blockedParents} main item(s) skipped because they still have sub-menus`);
    }
    if (movedCount > 0) {
      toast.success(`Moved ${movedCount} item(s) as sub-menu`);
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    let blockedCount = 0;
    let deletedCount = 0;
    updateItems((list) => {
      const next = [];
      list.forEach((it) => {
        const remainingChildren = (it.children || []).filter((ch) => {
          if (selectedIds.has(ch.id)) {
            deletedCount += 1;
            return false;
          }
          return true;
        });
        if (selectedIds.has(it.id)) {
          if (remainingChildren.length > 0) {
            blockedCount += 1;
            next.push({ ...it, children: remainingChildren });
          } else {
            deletedCount += 1;
          }
        } else {
          next.push({ ...it, children: remainingChildren });
        }
      });
      return next;
    });
    setSelectedIds(new Set());
    if (blockedCount > 0) {
      toast.error(`${blockedCount} main item(s) kept because they still contain sub-menus`);
    }
    if (deletedCount > 0) {
      toast.success(`Removed ${deletedCount} item(s)`);
    }
  };

  const parentOptions = items.map((it) => ({ value: it.id, label: it.label || 'Untitled' }));

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Menu Group Selector + Item Sources */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-xs lg:col-span-5">
        {/* Menu Groups */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="font-bold text-slate-800">Menu Group</label>
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
              {resolvedActiveLoc}
            </span>
          </div>

          <StyledSelect
            value={resolvedActiveLoc}
            onChange={handleSelectGroup}
            options={menus.map((m) => ({
              value: m.location,
              label: `${m.name || m.location} (${(m.items || []).length})`,
            }))}
            placeholder={menusLoading ? 'Loading groups...' : 'Select Menu Group'}
          />

          <form onSubmit={handleCreateGroup} className="flex items-center gap-1.5 pt-1">
            <input
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="New group name (e.g. Organic Menu)"
              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] outline-none focus:border-indigo-500 focus:bg-white"
            />
            <button
              type="submit"
              disabled={creatingGroup}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-600 disabled:opacity-50"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              Create
            </button>
          </form>
        </div>

        {/* Source Picker Tabs */}
        <div className="border-t border-slate-100 pt-4">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {[
              { id: 'PRODUCT_CAT', label: 'Product Cat' },
              { id: 'PAGE', label: 'Pages' },
              { id: 'POST', label: 'Posts' },
              { id: 'POST_CAT', label: 'Post Cat' },
              { id: 'CUSTOM', label: 'Custom Link' },
            ].map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => setSourceTab(q.id)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                  sourceTab === q.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>

          {sourceTab === 'PRODUCT_CAT' && (
            <div className="max-h-60 space-y-1.5 overflow-y-auto">
              <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/50 px-3 py-2">
                <span className="font-semibold text-indigo-900">All Products (/shop)</span>
                <button
                  type="button"
                  onClick={() => addItem('All Products', '/shop', 'SHOP')}
                  className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-bold text-indigo-600 shadow-2xs"
                >
                  + Add
                </button>
              </div>
              {productCategories.map((c) => (
                <div key={c._id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                  <span className="truncate font-medium text-slate-800">{c.name}</span>
                  <button
                    type="button"
                    onClick={() => addItem(c.name, `/category/${c.slug}`, 'CATEGORY')}
                    className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-bold text-indigo-600 shadow-2xs hover:bg-indigo-50"
                  >
                    + Add
                  </button>
                </div>
              ))}
              {productCategories.length === 0 && (
                <p className="py-4 text-center text-[11px] text-slate-400">No product categories found.</p>
              )}
            </div>
          )}

          {sourceTab === 'PAGE' && (
            <div className="max-h-60 space-y-1.5 overflow-y-auto">
              {pages.map((p) => (
                <div key={p._id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                  <span className="truncate font-medium text-slate-800">{p.title}</span>
                  <button
                    type="button"
                    onClick={() => addItem(p.title, `/page/${p.slug}`, 'PAGE')}
                    className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-bold text-indigo-600 shadow-2xs hover:bg-indigo-50"
                  >
                    + Add
                  </button>
                </div>
              ))}
            </div>
          )}

          {sourceTab === 'POST' && (
            <div className="max-h-60 space-y-1.5 overflow-y-auto">
              <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/50 px-3 py-2">
                <span className="font-semibold text-indigo-900">All Updates &amp; Blog</span>
                <button
                  type="button"
                  onClick={() => addItem('Updates & Blog', '/updates', 'POST')}
                  className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-bold text-indigo-600 shadow-2xs"
                >
                  + Add
                </button>
              </div>
              {posts.map((p) => (
                <div key={p._id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                  <span className="truncate font-medium text-slate-800">{p.title}</span>
                  <button
                    type="button"
                    onClick={() => addItem(p.title, `/updates/${p.slug}`, 'POST')}
                    className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-bold text-indigo-600 shadow-2xs"
                  >
                    + Add
                  </button>
                </div>
              ))}
            </div>
          )}

          {sourceTab === 'POST_CAT' && (
            <div className="max-h-60 space-y-1.5 overflow-y-auto">
              {postCategories.map((cat) => (
                <div key={cat} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                  <span className="truncate font-medium text-slate-800">{cat}</span>
                  <button
                    type="button"
                    onClick={() =>
                      addItem(cat, `/updates?category=${encodeURIComponent(cat)}`, 'POST_CATEGORY')
                    }
                    className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-bold text-indigo-600 shadow-2xs hover:bg-indigo-50"
                  >
                    + Add
                  </button>
                </div>
              ))}
              {postCategories.length === 0 && (
                <p className="py-4 text-center text-[11px] text-slate-400">
                  No post categories yet. Add categories to your posts first.
                </p>
              )}
            </div>
          )}

          {sourceTab === 'CUSTOM' && (
            <div className="space-y-2.5">
              <input
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder="Menu Label (e.g. Track Order)"
                className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3"
              />
              <input
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="URL (e.g. /shop or https://...)"
                className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  if (!customLabel.trim() || !customUrl.trim()) {
                    toast.error('Label and URL are required');
                    return;
                  }
                  addItem(customLabel.trim(), customUrl.trim(), 'CUSTOM');
                  setCustomLabel('');
                  setCustomUrl('');
                }}
                className="w-full rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
              >
                + Add to Menu Group
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right: Drag & Drop Menu Structure Editor + Bulk Actions */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-3.5 text-xs sm:p-5 lg:col-span-7">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="min-w-0 flex-1">
            {renamingGroup ? (
              <div className="flex items-center gap-1.5">
                <input
                  value={renameText}
                  onChange={(e) => setRenameText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleRenameGroup();
                    if (e.key === 'Escape') setRenamingGroup(false);
                  }}
                  className="rounded-lg border border-indigo-300 px-2.5 py-1 text-xs font-bold outline-none"
                  autoFocus
                />
                <button type="button" onClick={handleRenameGroup} className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white">
                  Save
                </button>
                <button type="button" onClick={() => setRenamingGroup(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h3 className="truncate text-sm font-bold text-slate-900">{currentMenu.name}</h3>
                <button
                  type="button"
                  onClick={() => {
                    setRenamingGroup(true);
                    setRenameText(currentMenu.name || resolvedActiveLoc);
                  }}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  title="Rename menu group"
                >
                  <Pencil className="h-3 w-3" />
                </button>
                {menus.length > 1 && (
                  <button
                    type="button"
                    onClick={handleDeleteGroup}
                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete menu group"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}
            <p className="text-[11px] text-slate-500">
              Drag handle to reorder (main items carry their sub-menus automatically). Multi-select for bulk actions.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveMenu}
            disabled={saving}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Menu'}
          </button>
        </div>

        {/* Multi-Select Bulk Action Bar */}
        {selectedIds.size > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 p-2.5">
            <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10.5px] font-bold text-white">
              {selectedIds.size} selected
            </span>

            <button
              type="button"
              onClick={handleBulkMoveToMain}
              className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100"
            >
              Move to Main
            </button>

            <div className="flex min-w-0 flex-1 items-center gap-1 sm:flex-none">
              <StyledSelect
                value={bulkParentId}
                onChange={setBulkParentId}
                options={parentOptions}
                placeholder="Sub of..."
                className="flex-1 sm:w-36 sm:flex-none"
              />
              <button
                type="button"
                onClick={handleBulkMoveUnderParent}
                className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-600"
              >
                Move
              </button>
            </div>

            <button
              type="button"
              onClick={handleBulkDelete}
              className="ml-auto inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700"
            >
              <Trash2 className="h-3 w-3" /> Delete
            </button>

            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="rounded-lg p-1 text-slate-500 hover:bg-white"
              title="Clear selection"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Drop-to-Main Zone while dragging a sub-item */}
        {dragInfo?.kind === 'sub' && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDropTarget('MAIN_ZONE');
            }}
            onDragLeave={() => setDropTarget(null)}
            onDrop={(e) => {
              e.preventDefault();
              handleDropToMainZone();
            }}
            className={`rounded-xl border-2 border-dashed py-2.5 text-center text-[11px] font-bold transition ${
              dropTarget === 'MAIN_ZONE'
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                : 'border-slate-300 bg-slate-50 text-slate-500'
            }`}
          >
            Drop here to promote sub-menu to Main Menu
          </div>
        )}

        {/* Menu Items Tree */}
        {items.length === 0 ? (
          <p className="py-10 text-center text-slate-400">
            No items in this menu group yet. Add links from the left panel.
          </p>
        ) : (
          <div className="space-y-2.5">
            {items.map((item, mainIdx) => {
              const children = Array.isArray(item.children) ? item.children : [];
              const hasChildren = children.length > 0;
              const isDropMain = dropTarget === `main-${item.id}`;
              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={(e) => {
                    setDragInfo({ kind: 'main', itemId: item.id });
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    setDropTarget(`main-${item.id}`);
                  }}
                  onDragLeave={() => {
                    if (dropTarget === `main-${item.id}`) setDropTarget(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropOnMain(item.id);
                  }}
                  onDragEnd={() => {
                    setDragInfo(null);
                    setDropTarget(null);
                  }}
                  className={`space-y-2 rounded-xl border p-2.5 transition sm:p-3 ${
                    isDropMain
                      ? 'border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-400'
                      : 'border-slate-200 bg-slate-50/70'
                  }`}
                >
                  {/* Main Menu Row */}
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
                      <span className="hidden cursor-grab text-slate-400 hover:text-slate-600 active:cursor-grabbing sm:inline-flex" title="Drag to reorder">
                        <GripVertical className="h-4 w-4" />
                      </span>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(item.id)}
                        onChange={() => toggleSelect(item.id)}
                        className="h-4 w-4 shrink-0 rounded border-slate-300 accent-indigo-600"
                      />
                      <input
                        value={item.label}
                        onChange={(e) =>
                          updateItems((list) =>
                            list.map((it) => (it.id === item.id ? { ...it, label: e.target.value } : it))
                          )
                        }
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold"
                      />
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          disabled={mainIdx === 0}
                          onClick={() =>
                            updateItems((list) => {
                              if (mainIdx <= 0) return list;
                              const next = [...list];
                              [next[mainIdx - 1], next[mainIdx]] = [next[mainIdx], next[mainIdx - 1]];
                              return next;
                            })
                          }
                          title="Move up"
                          className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={mainIdx === items.length - 1}
                          onClick={() =>
                            updateItems((list) => {
                              if (mainIdx >= list.length - 1) return list;
                              const next = [...list];
                              [next[mainIdx], next[mainIdx + 1]] = [next[mainIdx + 1], next[mainIdx]];
                              return next;
                            })
                          }
                          title="Move down"
                          className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateItems((list) =>
                              list.map((it) =>
                                it.id === item.id
                                  ? {
                                      ...it,
                                      children: [
                                        ...(it.children || []),
                                        { id: makeItemId(), label: 'Sub Link', url: '/shop', openInNewTab: false },
                                      ],
                                    }
                                  : it
                              )
                            )
                          }
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-bold text-slate-700 hover:bg-slate-100"
                          title="Add sub-menu item"
                        >
                          <Plus className="h-3 w-3" /> Sub
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMainItem(item)}
                          title={
                            hasChildren
                              ? 'Cannot delete: remove or move sub-menus first'
                              : 'Delete menu item'
                          }
                          className={`inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg transition ${
                            hasChildren
                              ? 'cursor-not-allowed text-slate-300'
                              : 'text-slate-400 hover:bg-rose-50 hover:text-rose-600'
                          }`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <input
                      value={item.url}
                      onChange={(e) =>
                        updateItems((list) =>
                          list.map((it) => (it.id === item.id ? { ...it, url: e.target.value } : it))
                        )
                      }
                      className="min-w-0 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-600 sm:min-w-[140px] sm:w-auto sm:flex-1"
                    />
                  </div>

                  {/* Nested Sub-Menu Children */}
                  {hasChildren && (
                    <div className="ml-2.5 space-y-1.5 border-l-2 border-indigo-200 pl-2 sm:ml-6 sm:pl-3">
                      {children.map((ch, subIdx) => {
                        const isDropSub = dropTarget === `sub-${ch.id}`;
                        return (
                          <div
                            key={ch.id}
                            draggable
                            onDragStart={(e) => {
                              e.stopPropagation();
                              setDragInfo({ kind: 'sub', itemId: ch.id, parentId: item.id });
                              e.dataTransfer.effectAllowed = 'move';
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              e.dataTransfer.dropEffect = 'move';
                              setDropTarget(`sub-${ch.id}`);
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleDropOnSub(item.id, ch.id);
                            }}
                            onDragEnd={(e) => {
                              e.stopPropagation();
                              setDragInfo(null);
                              setDropTarget(null);
                            }}
                            className={`flex flex-col gap-1.5 rounded-lg border bg-white p-2 transition sm:flex-row sm:flex-wrap sm:items-center sm:py-1.5 ${
                              isDropSub ? 'border-indigo-500 ring-1 ring-indigo-300' : 'border-slate-200'
                            }`}
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-1.5">
                              <span className="hidden cursor-grab text-slate-300 hover:text-slate-600 sm:inline-flex">
                                <GripVertical className="h-3.5 w-3.5" />
                              </span>
                              <CornerDownRight className="h-3 w-3 shrink-0 text-indigo-400" />
                              <input
                                type="checkbox"
                                checked={selectedIds.has(ch.id)}
                                onChange={() => toggleSelect(ch.id)}
                                className="h-4 w-4 shrink-0 rounded border-slate-300 accent-indigo-600"
                              />
                              <input
                                value={ch.label}
                                onChange={(e) =>
                                  updateItems((list) =>
                                    list.map((it) =>
                                      it.id === item.id
                                        ? {
                                            ...it,
                                            children: (it.children || []).map((c) =>
                                              c.id === ch.id ? { ...c, label: e.target.value } : c
                                            ),
                                          }
                                        : it
                                    )
                                  )
                                }
                                className="min-w-0 flex-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-medium"
                              />
                              <div className="flex shrink-0 items-center gap-0.5">
                                <button
                                  type="button"
                                  disabled={subIdx === 0}
                                  onClick={() =>
                                    updateItems((list) =>
                                      list.map((it) => {
                                        if (it.id !== item.id) return it;
                                        const arr = [...(it.children || [])];
                                        if (subIdx <= 0) return it;
                                        [arr[subIdx - 1], arr[subIdx]] = [arr[subIdx], arr[subIdx - 1]];
                                        return { ...it, children: arr };
                                      })
                                    )
                                  }
                                  title="Move sub-item up"
                                  className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={subIdx === children.length - 1}
                                  onClick={() =>
                                    updateItems((list) =>
                                      list.map((it) => {
                                        if (it.id !== item.id) return it;
                                        const arr = [...(it.children || [])];
                                        if (subIdx >= arr.length - 1) return it;
                                        [arr[subIdx], arr[subIdx + 1]] = [arr[subIdx + 1], arr[subIdx]];
                                        return { ...it, children: arr };
                                      })
                                    )
                                  }
                                  title="Move sub-item down"
                                  className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSubItem(item.id, ch.id)}
                                  className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                  title="Delete sub-item"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                            <input
                              value={ch.url}
                              onChange={(e) =>
                                updateItems((list) =>
                                  list.map((it) =>
                                    it.id === item.id
                                      ? {
                                          ...it,
                                          children: (it.children || []).map((c) =>
                                            c.id === ch.id ? { ...c, url: e.target.value } : c
                                          ),
                                        }
                                      : it
                                  )
                                )
                              }
                              className="min-w-0 w-full rounded border border-slate-200 px-2 py-1 font-mono text-[10.5px] text-slate-500 sm:min-w-[120px] sm:w-auto sm:flex-1"
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
