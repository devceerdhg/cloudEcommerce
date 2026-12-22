import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  LayoutTemplate,
  Palette,
  Plus,
  Save,
  Trash2,
  X,
  Eye,
  LayoutGrid,
  List,
  CheckCircle2,
  Sparkles,
  Wand2,
  Home,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { CustomSelect } from '../../components/common/FormControls';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { ThemeTemplatePreview } from '../../components/admin/ThemeTemplatePreview';
import { ACTIVE_THEME_PARTS_KEY } from '../../hooks/useActiveThemeParts';
import { useAdminMockStore } from '../../store/adminMockStore';
import {
  buildThemeHomepageBuilderData,
  getThemeLabel,
} from '../cms/builder/themeHomepageBuilder';

const THEME_TYPES = [
  { value: 'HEADER', label: 'Header' },
  { value: 'FOOTER', label: 'Footer' },
  { value: 'SINGLE_PRODUCT', label: 'Single Product' },
  { value: 'PRODUCT_ARCHIVE', label: 'Shop Archive' },
  { value: 'CART_PAGE', label: 'Cart Page' },
  { value: 'CHECKOUT_PAGE', label: 'Checkout Page' },
  { value: 'NOT_FOUND_404', label: '404 Page' },
  { value: 'POPUP', label: 'Popup Modal' },
];

const CONDITION_OPTIONS = [
  { value: 'ENTIRE_SITE', label: 'Entire Site' },
  { value: 'HOME', label: 'Homepage Only' },
  { value: 'ALL_PRODUCTS', label: 'All Products' },
  { value: 'SHOP', label: 'Shop / Archive' },
  { value: 'CART', label: 'Cart Page' },
  { value: 'CHECKOUT', label: 'Checkout Page' },
];

export function AdminThemeBuilderPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { confirm } = useConfirm();
  const [openingHome, setOpeningHome] = useState(false);
  const siteThemeConfig = useAdminMockStore((s) => s.siteThemeConfig);
  const activeTheme = siteThemeConfig?.activeTheme || 'default';
  const activeThemeLabel = getThemeLabel(activeTheme);
  const [section, setSection] = useState('PARTS'); // PARTS | GLOBAL_KIT
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('GRID'); // GRID | TABLE
  const [modal, setModal] = useState(null);
  const [previewTpl, setPreviewTpl] = useState(null);
  const [savingTpl, setSavingTpl] = useState(false);

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['cms', 'admin', 'templates'],
    queryFn: () => adminApi.getAdminCmsTemplates(),
  });

  const { data: serverKit } = useQuery({
    queryKey: ['cms', 'admin', 'global-kit'],
    queryFn: () => adminApi.getAdminCmsGlobalKit(),
  });

  const [kitDraft, setKitDraft] = useState(null);
  const [savingKit, setSavingKit] = useState(false);

  useEffect(() => {
    if (serverKit && !kitDraft) {
      setKitDraft(JSON.parse(JSON.stringify(serverKit)));
    }
  }, [serverKit, kitDraft]);

  const allThemeParts = templates.filter(
    (t) => t.type !== 'PAGE_TEMPLATE' && t.type !== 'SECTION_BLOCK'
  );

  const { data: cmsPages = [] } = useQuery({
    queryKey: ['cms', 'admin', 'pages'],
    queryFn: () => adminApi.getAdminCmsPages(),
  });
  const homePageDoc = cmsPages.find((p) => p.isHomepage) || cmsPages.find((p) => p.slug === 'home') || null;
  const homeHasSections =
    Array.isArray(homePageDoc?.builderData?.sections) &&
    homePageDoc.builderData.sections.length > 0;

  const handleOpenHomepageBuilder = async () => {
    setOpeningHome(true);
    try {
      if (homePageDoc?._id) {
        navigate(`/admin/pages/builder/${homePageDoc._id}`, {
          state: !homeHasSections ? { autoSeedTheme: activeTheme } : undefined,
        });
        return;
      }
      const seededBuilder = buildThemeHomepageBuilderData(activeTheme, siteThemeConfig);
      const created = await adminApi.createAdminCmsPage({
        title: 'Storefront Homepage',
        slug: 'home',
        status: 'DRAFT',
        isHomepage: true,
        layoutMode: 'DEFAULT',
        builderData: seededBuilder,
      });
      queryClient.invalidateQueries({ queryKey: ['cms'] });
      if (created?._id) {
        toast.success(`Initialized homepage from ${activeThemeLabel} theme!`);
        navigate(`/admin/pages/builder/${created._id}`);
      } else {
        toast.error('Could not open homepage builder');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not initialize homepage builder');
    } finally {
      setOpeningHome(false);
    }
  };

  const countByType = (type) => allThemeParts.filter((t) => t.type === type).length;

  const themeParts = allThemeParts.filter((t) => {
    if (typeFilter !== 'ALL' && t.type !== typeFilter) return false;
    return true;
  });

  const handleToggleStatus = async (tpl) => {
    const nextStatus = tpl.status === 'ACTIVE' ? 'DRAFT' : 'ACTIVE';
    try {
      await adminApi.updateAdminCmsTemplate(tpl._id, { status: nextStatus });
      const isExclusive = tpl.type !== 'POPUP';
      toast.success(
        nextStatus === 'ACTIVE'
          ? isExclusive
            ? `"${tpl.name}" is now LIVE on storefront! Other ${tpl.type} designs set to DRAFT.`
            : `"${tpl.name}" popup is now ACTIVE!`
          : `"${tpl.name}" set to DRAFT (falls back to Appearance Theme).`
      );
      queryClient.invalidateQueries({ queryKey: ['cms', 'admin', 'templates'] });
      queryClient.invalidateQueries({ queryKey: ACTIVE_THEME_PARTS_KEY });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    if (!modal?.name?.trim()) {
      toast.error('Template name is required');
      return;
    }
    setSavingTpl(true);
    try {
      const payload = {
        ...modal,
        displayConditions: {
          include: modal.includeCondition ? [modal.includeCondition] : ['ENTIRE_SITE'],
          exclude: [],
        },
      };
      if (modal._id) {
        await adminApi.updateAdminCmsTemplate(modal._id, payload);
        toast.success('Theme template updated');
      } else {
        await adminApi.createAdminCmsTemplate(payload);
        toast.success('Theme template created');
      }
      setModal(null);
      queryClient.invalidateQueries({ queryKey: ['cms', 'admin', 'templates'] });
      queryClient.invalidateQueries({ queryKey: ACTIVE_THEME_PARTS_KEY });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save template');
    } finally {
      setSavingTpl(false);
    }
  };

  const handleDeleteTemplate = async (tpl) => {
    const ok = await confirm({
      title: 'Delete Template?',
      message: `Delete "${tpl.name}"?`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await adminApi.deleteAdminCmsTemplate(tpl._id);
      toast.success('Template deleted');
      queryClient.invalidateQueries({ queryKey: ['cms', 'admin', 'templates'] });
      queryClient.invalidateQueries({ queryKey: ACTIVE_THEME_PARTS_KEY });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  const handleSaveKit = async () => {
    if (!kitDraft) return;
    setSavingKit(true);
    try {
      await adminApi.saveAdminCmsGlobalKit(kitDraft);
      toast.success('Global Design Kit saved');
      queryClient.invalidateQueries({ queryKey: ['cms'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save global kit');
    } finally {
      setSavingKit(false);
    }
  };

  const colorKeys = [
    ['primary', 'Primary Brand'],
    ['secondary', 'Secondary / Ink'],
    ['accent', 'Accent'],
    ['surface', 'Surface Card'],
    ['canvas', 'Page Canvas'],
    ['text', 'Body Text'],
    ['muted', 'Muted Text'],
    ['border', 'Border Line'],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Theme Builder &amp; Global Kit
          </h1>
          <p className="text-xs text-slate-500">
            40 ready designs across Header, Footer, Single Product, Shop Archive, Cart, Checkout, 404 &amp; Popup Modal.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSection('PARTS')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
              section === 'PARTS'
                ? 'bg-[#1F171A] text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <LayoutTemplate className="h-3.5 w-3.5" /> Theme Parts ({allThemeParts.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('GLOBAL_KIT')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
              section === 'GLOBAL_KIT'
                ? 'bg-[#1F171A] text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Palette className="h-3.5 w-3.5" /> Global Style Kit
          </button>
        </div>
      </div>

      {/* Unified Visual Builder Shortcut: Edit Homepage & Pages */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200 bg-gradient-to-r from-[#1F171A] via-[#2D2126] to-[#1F171A] px-5 py-4 text-white shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B76E79] text-white">
            <Home className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold">Visual Homepage &amp; Theme Parts Studio</h2>
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-white/90">
                Active Theme: {activeThemeLabel}
              </span>
              {homePageDoc && !homeHasSections && (
                <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                  Blank — will load {activeThemeLabel} layout on open
                </span>
              )}
              {homePageDoc && homeHasSections && homePageDoc.status === 'PUBLISHED' && (
                <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                  Builder Homepage Live ({homePageDoc.builderData.sections.length} sections)
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-white/75">
              Edit your Homepage, Header, Footer, Popup, and 404 directly in the drag-and-drop Visual Builder. Opening a blank homepage automatically imports your active theme&apos;s sections.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={openingHome}
            onClick={handleOpenHomepageBuilder}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B76E79] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#a25d67] disabled:opacity-60"
          >
            <Wand2 className="h-3.5 w-3.5" />
            {openingHome
              ? 'Opening...'
              : homePageDoc
              ? 'Edit Homepage in Builder'
              : 'Create Builder Homepage'}
          </button>
          <Link
            to="/admin/pages"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            All Website Pages
          </Link>
        </div>
      </div>

      {section === 'PARTS' && (
        <div className="space-y-4">
          {/* Type Filter Pills with Live Counts + View Switcher + New Button */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setTypeFilter('ALL')}
                className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                  typeFilter === 'ALL'
                    ? 'bg-[#1F171A] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                All Parts ({allThemeParts.length})
              </button>
              {THEME_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setTypeFilter(t.value)}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                    typeFilter === t.value
                      ? 'bg-[#1F171A] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {t.label} ({countByType(t.value)})
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('GRID')}
                  className={`rounded-lg p-1.5 ${viewMode === 'GRID' ? 'bg-slate-900 text-white' : 'text-slate-500'}`}
                  title="Gallery View"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('TABLE')}
                  className={`rounded-lg p-1.5 ${viewMode === 'TABLE' ? 'bg-slate-900 text-white' : 'text-slate-500'}`}
                  title="Table View"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  setModal({
                    name: '',
                    type: typeFilter === 'ALL' ? 'POPUP' : typeFilter,
                    category: 'Theme',
                    status: 'ACTIVE',
                    includeCondition: 'ENTIRE_SITE',
                    description: '',
                    popupConfig: {
                      trigger: 'EXIT_INTENT',
                      delaySec: 5,
                      scrollPct: 50,
                      frequencyHours: 24,
                    },
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F171A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B76E79]"
              >
                <Plus className="h-3.5 w-3.5" /> New Design
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
              ))}
            </div>
          ) : themeParts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-xs text-slate-500">
              No designs in this category yet. Click &ldquo;New Design&rdquo; to create one.
            </div>
          ) : viewMode === 'GRID' ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {themeParts.map((tpl) => {
                const dm = tpl.builderData?.pageSettings?.designMeta || {};
                const typeLabel = THEME_TYPES.find((t) => t.value === tpl.type)?.label || tpl.type;
                const isLive = tpl.status === 'ACTIVE';
                return (
                  <div
                    key={tpl._id}
                    className={`group flex flex-col justify-between overflow-hidden rounded-2xl border-2 bg-white p-4 shadow-2xs transition hover:shadow-md ${
                      isLive
                        ? 'border-emerald-500 ring-2 ring-emerald-500/15'
                        : 'border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <div className="space-y-3">
                      <ThemeTemplatePreview template={tpl} />

                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-[#FAF7F5] px-2.5 py-0.5 text-[10px] font-bold text-[#B76E79]">
                              {typeLabel}
                            </span>
                            {dm.tag && (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                {dm.tag}
                              </span>
                            )}
                            {tpl.isSystemPreset && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                                <Sparkles className="h-2.5 w-2.5" /> Preset
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(tpl)}
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                              tpl.status === 'ACTIVE'
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                            }`}
                          >
                            {tpl.status === 'ACTIVE' ? '● LIVE ON SITE' : 'Activate'}
                          </button>
                        </div>

                        <h3 className="mt-2 text-sm font-bold text-slate-900">{tpl.name}</h3>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">
                          {tpl.description}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <span className="truncate font-mono text-[10px] text-slate-400">
                        {(tpl.displayConditions?.include || ['ENTIRE_SITE']).join(', ')}
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Link
                          to={`/admin/theme-builder/builder/${tpl._id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700"
                        >
                          <Wand2 className="h-3 w-3" /> Edit in Builder
                        </Link>
                        <button
                          type="button"
                          onClick={() => setPreviewTpl(tpl)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3 w-3" /> Preview
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setModal({
                              ...tpl,
                              includeCondition: tpl.displayConditions?.include?.[0] || 'ENTIRE_SITE',
                            })
                          }
                          className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-600"
                        >
                          Configure
                        </button>
                        {!tpl.isSystemPreset && (
                          <button
                            type="button"
                            onClick={() => handleDeleteTemplate(tpl)}
                            className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Name</th>
                      <th className="px-5 py-3">Type</th>
                      <th className="px-5 py-3">Display Rule</th>
                      <th className="px-5 py-3">Trigger / Status</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {themeParts.map((tpl) => (
                      <tr key={tpl._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-semibold text-slate-900">{tpl.name}</td>
                        <td className="px-5 py-3">
                          <span className="rounded-full bg-[#FAF7F5] px-2.5 py-0.5 text-[10px] font-bold text-[#B76E79]">
                            {tpl.type}
                          </span>
                        </td>
                        <td className="px-5 py-3 font-mono text-[11px] text-slate-600">
                          {(tpl.displayConditions?.include || ['ENTIRE_SITE']).join(', ')}
                        </td>
                        <td className="px-5 py-3 text-slate-600">
                          {tpl.type === 'POPUP' && (
                            <span className="mr-2 rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                              {tpl.popupConfig?.trigger || 'ON_LOAD'}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(tpl)}
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              tpl.status === 'ACTIVE'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {tpl.status}
                          </button>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              to={`/admin/theme-builder/builder/${tpl._id}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700"
                            >
                              <Wand2 className="h-3 w-3" /> Build
                            </Link>
                            <button
                              type="button"
                              onClick={() => setPreviewTpl(tpl)}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Preview
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setModal({
                                  ...tpl,
                                  includeCondition: tpl.displayConditions?.include?.[0] || 'ENTIRE_SITE',
                                })
                              }
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Configure
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {section === 'GLOBAL_KIT' && kitDraft && (
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Global Design Tokens</h2>
              <p className="text-[11px] text-slate-500">
                Shared color palette, typography, spacing, and global CSS across built pages.
              </p>
            </div>
            <button
              type="button"
              disabled={savingKit}
              onClick={handleSaveKit}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {savingKit ? 'Saving...' : 'Save Global Kit'}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {colorKeys.map(([key, label]) => (
              <div key={key} className="rounded-xl border border-slate-200 p-2.5">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  {label}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={kitDraft.colors?.[key] || '#000000'}
                    onChange={(e) =>
                      setKitDraft((d) => ({
                        ...d,
                        colors: { ...d.colors, [key]: e.target.value },
                      }))
                    }
                    className="h-8 w-10 cursor-pointer rounded border border-slate-200"
                  />
                  <input
                    value={kitDraft.colors?.[key] || ''}
                    onChange={(e) =>
                      setKitDraft((d) => ({
                        ...d,
                        colors: { ...d.colors, [key]: e.target.value },
                      }))
                    }
                    className="min-h-[32px] w-full rounded-lg border border-slate-200 px-2 font-mono text-xs"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Heading Font
              </label>
              <input
                value={kitDraft.typography?.headingFont || ''}
                onChange={(e) =>
                  setKitDraft((d) => ({
                    ...d,
                    typography: { ...d.typography, headingFont: e.target.value },
                  }))
                }
                className="min-h-[36px] w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Body Font
              </label>
              <input
                value={kitDraft.typography?.bodyFont || ''}
                onChange={(e) =>
                  setKitDraft((d) => ({
                    ...d,
                    typography: { ...d.typography, bodyFont: e.target.value },
                  }))
                }
                className="min-h-[36px] w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Container Max Width
              </label>
              <input
                value={kitDraft.layout?.containerMaxWidth || '1280px'}
                onChange={(e) =>
                  setKitDraft((d) => ({
                    ...d,
                    layout: { ...d.layout, containerMaxWidth: e.target.value },
                  }))
                }
                className="min-h-[36px] w-full rounded-lg border border-slate-200 px-3 font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Global Custom CSS
            </label>
            <textarea
              rows={5}
              value={kitDraft.customCss || ''}
              onChange={(e) => setKitDraft((d) => ({ ...d, customCss: e.target.value }))}
              placeholder="/* Applies globally across builder pages */"
              className="w-full rounded-xl border border-slate-200 p-3 font-mono text-xs"
            />
          </div>
        </div>
      )}

      {/* Large Preview Modal */}
      {previewTpl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={() => setPreviewTpl(null)} />
          <div className="relative max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                  {THEME_TYPES.find((t) => t.value === previewTpl.type)?.label || previewTpl.type}
                </span>
                <h3 className="mt-1.5 text-lg font-bold text-slate-900">{previewTpl.name}</h3>
                <p className="text-xs text-slate-500">{previewTpl.description}</p>
              </div>
              <button type="button" onClick={() => setPreviewTpl(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <ThemeTemplatePreview template={previewTpl} large />

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-xs">
              <div className="flex flex-wrap items-center gap-3 text-slate-600">
                <span>
                  <strong className="text-slate-800">Condition:</strong>{' '}
                  {(previewTpl.displayConditions?.include || ['ENTIRE_SITE']).join(', ')}
                </span>
                {previewTpl.type === 'POPUP' && (
                  <span>
                    <strong className="text-slate-800">Trigger:</strong>{' '}
                    {previewTpl.popupConfig?.trigger || 'ON_LOAD'}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleToggleStatus(previewTpl);
                    setPreviewTpl((p) => (p ? { ...p, status: p.status === 'ACTIVE' ? 'DRAFT' : 'ACTIVE' } : null));
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 font-semibold text-slate-800 hover:border-emerald-400"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  {previewTpl.status === 'ACTIVE' ? 'Active (Click to Draft)' : 'Activate Design'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModal({
                      ...previewTpl,
                      includeCondition: previewTpl.displayConditions?.include?.[0] || 'ENTIRE_SITE',
                    });
                    setPreviewTpl(null);
                  }}
                  className="rounded-xl bg-slate-900 px-4 py-1.5 font-semibold text-white hover:bg-indigo-600"
                >
                  Configure
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Configure / Create Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setModal(null)} />
          <form
            onSubmit={handleSaveTemplate}
            className="relative max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl bg-white p-5 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {modal._id ? `Edit: ${modal.name}` : 'Create Theme Part / Popup'}
              </h3>
              <button type="button" onClick={() => setModal(null)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Name *</label>
              <input
                required
                value={modal.name}
                onChange={(e) => setModal((m) => ({ ...m, name: e.target.value }))}
                className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Type</label>
                <CustomSelect
                  value={modal.type}
                  onChange={(v) => setModal((m) => ({ ...m, type: v }))}
                  options={THEME_TYPES}
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Status</label>
                <CustomSelect
                  value={modal.status}
                  onChange={(v) => setModal((m) => ({ ...m, status: v }))}
                  options={[
                    { value: 'ACTIVE', label: 'Active' },
                    { value: 'DRAFT', label: 'Draft' },
                  ]}
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Display Condition</label>
              <CustomSelect
                value={modal.includeCondition || 'ENTIRE_SITE'}
                onChange={(v) => setModal((m) => ({ ...m, includeCondition: v }))}
                options={CONDITION_OPTIONS}
              />
            </div>

            {modal.type === 'POPUP' && (
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Trigger</label>
                  <CustomSelect
                    value={modal.popupConfig?.trigger || 'EXIT_INTENT'}
                    onChange={(v) =>
                      setModal((m) => ({
                        ...m,
                        popupConfig: { ...(m.popupConfig || {}), trigger: v },
                      }))
                    }
                    options={[
                      { value: 'EXIT_INTENT', label: 'Exit Intent' },
                      { value: 'ON_LOAD', label: 'On Page Load' },
                      { value: 'SCROLL_PCT', label: 'Scroll %' },
                      { value: 'CLICK', label: 'Button Click' },
                    ]}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Frequency (hours)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={modal.popupConfig?.frequencyHours ?? 24}
                    onChange={(e) =>
                      setModal((m) => ({
                        ...m,
                        popupConfig: {
                          ...(m.popupConfig || {}),
                          frequencyHours: Number(e.target.value),
                        },
                      }))
                    }
                    className="min-h-[36px] w-full rounded-xl border border-slate-200 bg-white px-3"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingTpl}
                className="rounded-xl bg-[#1F171A] px-5 py-2 font-semibold text-white hover:bg-[#B76E79]"
              >
                {savingTpl ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
