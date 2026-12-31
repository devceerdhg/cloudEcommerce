import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Palette,
  Store,
  Sliders,
  LayoutGrid,
  Image as ImageIcon,
  Images,
  Upload,
  RotateCcw,
  ExternalLink,
  Search,
  Tag,
  Plus,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { CustomDateTimePicker, CustomSelect } from '../../../components/common/FormControls';
import { adminApi } from '../../../api/admin.api';
import { MediaPickerModal } from './MediaPickerModal';
import { useAdminMockStore } from '../../../store/adminMockStore';
import {
  CITRUS_COLOR_PRESETS,
  DEFAULT_CITRUS_CONFIG,
  DEFAULT_FASHION_CONFIG,
  DEFAULT_HARVEST_CONFIG,
  DEFAULT_MARKETPLACE_CONFIG,
  DEFAULT_MINT_CONFIG,
  DEFAULT_ORGANIC_CONFIG,
  DEFAULT_THEME_ASSIGNMENTS,
  DEFAULT_THEME_CATEGORIES,
  FASHION_COLOR_PRESETS,
  HARVEST_COLOR_PRESETS,
  MARKETPLACE_COLOR_PRESETS,
  MINT_COLOR_PRESETS,
  ORGANIC_COLOR_PRESETS,
} from '../../../utils/siteThemeDefaults';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import { DedicatedThemeCustomizer, DEDICATED_CUSTOMIZER_IDS } from './DedicatedThemeCustomizers';
import { buildThemeHomepageBuilderData } from '../../cms/builder/themeHomepageBuilder';

const CUSTOMIZER_THEME_PILLS = [
  { id: 'default', label: 'Rose Editorial', dot: '#BA566F' },
  { id: 'marketplace', label: 'Marketplace Pro', dot: '#EA580C' },
  { id: 'megabazaar', label: 'MegaBazaar', dot: '#EE4D2D' },
  { id: 'techmall', label: 'NexTech Mall', dot: '#2563EB' },
  { id: 'velvetmart', label: 'VelvetMart', dot: '#3730A3' },
  { id: 'circuitpro', label: 'CircuitPro Electro', dot: '#FED700' },
  { id: 'kasa', label: 'KASA Atelier', dot: '#B85D3B' },
  { id: 'folio', label: 'Folio & Quill', dot: '#1E3F35' },
  { id: 'fashion', label: 'Atelier Fashion', dot: '#111111' },
  { id: 'organic', label: 'Pure Harvest', dot: '#1B4332' },
  { id: 'mint', label: 'Botanica Mint', dot: '#1C5B47' },
  { id: 'citrus', label: 'Citrus Meadow', dot: '#5F9C3F' },
  { id: 'harvest', label: 'Mango Berry', dot: '#F43F5E' },
];

const CUSTOMIZER_TABS = [
  { id: 'palette', label: 'Colors & Style', icon: Palette },
  { id: 'header', label: 'Header & Search', icon: Search },
  { id: 'layout', label: 'Homepage & Grid', icon: LayoutGrid },
  { id: 'banners', label: 'Promo Banners', icon: ImageIcon },
];

export function SiteThemeCustomizerPanel() {
  const { confirm } = useConfirm();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [openingCitrusBuilder, setOpeningCitrusBuilder] = useState(false);
  const [citrusTab, setCitrusTab] = useState('home');

  const handleOpenCitrusVisualBuilder = async () => {
    setOpeningCitrusBuilder(true);
    try {
      setActiveSiteTheme('citrus');
      const pages = await adminApi.getAdminCmsPages();
      const homeDoc = pages.find((p) => p.isHomepage) || pages.find((p) => p.slug === 'home');
      const seeded = buildThemeHomepageBuilderData('citrus', siteThemeConfig);
      if (homeDoc?._id) {
        const existingSections = homeDoc.builderData?.sections || [];
        const isAlreadyCitrus =
          homeDoc.builderData?.pageSettings?.sourceThemeId === 'citrus' &&
          existingSections.length > 0;
        if (isAlreadyCitrus) {
          navigate(`/admin/pages/builder/${homeDoc._id}`);
          return;
        }
        if (existingSections.length > 0) {
          const ok = await confirm({
            title: 'Load Citrus Meadow design into Homepage?',
            message:
              'Your homepage currently uses a different layout. Replace it with the exact editable Citrus Meadow design? (Previous version stays in Revision History.)',
            confirmLabel: 'Load Citrus Meadow',
            danger: false,
          });
          if (!ok) return;
        }
        await adminApi.updateAdminCmsPage(homeDoc._id, {
          isHomepage: true,
          builderData: seeded,
          status: homeDoc.status || 'PUBLISHED',
          revisionLabel: 'Loaded Citrus Meadow 1:1 design',
        });
        queryClient.invalidateQueries({ queryKey: ['cms'] });
        toast.success('Citrus Meadow homepage loaded into Visual Builder!');
        navigate(`/admin/pages/builder/${homeDoc._id}`);
      } else {
        const created = await adminApi.createAdminCmsPage({
          title: 'Storefront Homepage',
          slug: 'home',
          status: 'DRAFT',
          isHomepage: true,
          layoutMode: 'DEFAULT',
          builderData: seeded,
        });
        queryClient.invalidateQueries({ queryKey: ['cms'] });
        if (created?._id) {
          toast.success('Created Citrus Meadow homepage in Visual Builder!');
          navigate(`/admin/pages/builder/${created._id}`);
        }
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not open Citrus Meadow builder');
    } finally {
      setOpeningCitrusBuilder(false);
    }
  };
  const siteThemeConfig = useAdminMockStore((s) => s.siteThemeConfig);
  const setActiveSiteTheme = useAdminMockStore((s) => s.setActiveSiteTheme);
  const updateMarketplaceConfig = useAdminMockStore((s) => s.updateMarketplaceConfig);
  const applyMarketplaceColorPreset = useAdminMockStore((s) => s.applyMarketplaceColorPreset);
  const updateMarketplaceSidePromo = useAdminMockStore((s) => s.updateMarketplaceSidePromo);
  const updateMarketplaceMidBanner = useAdminMockStore((s) => s.updateMarketplaceMidBanner);
  const updateMarketplaceTrustBadge = useAdminMockStore((s) => s.updateMarketplaceTrustBadge);
  const resetMarketplaceConfig = useAdminMockStore((s) => s.resetMarketplaceConfig);
  const addThemeCategory = useAdminMockStore((s) => s.addThemeCategory);
  const updateThemeCategory = useAdminMockStore((s) => s.updateThemeCategory);
  const deleteThemeCategory = useAdminMockStore((s) => s.deleteThemeCategory);
  const assignThemeCategory = useAdminMockStore((s) => s.assignThemeCategory);
  const updateFashionConfig = useAdminMockStore((s) => s.updateFashionConfig);
  const applyFashionColorPreset = useAdminMockStore((s) => s.applyFashionColorPreset);
  const resetFashionConfig = useAdminMockStore((s) => s.resetFashionConfig);
  const updateOrganicConfig = useAdminMockStore((s) => s.updateOrganicConfig);
  const applyOrganicColorPreset = useAdminMockStore((s) => s.applyOrganicColorPreset);
  const resetOrganicConfig = useAdminMockStore((s) => s.resetOrganicConfig);
  const updateMintConfig = useAdminMockStore((s) => s.updateMintConfig);
  const applyMintColorPreset = useAdminMockStore((s) => s.applyMintColorPreset);
  const resetMintConfig = useAdminMockStore((s) => s.resetMintConfig);
  const updateCitrusConfig = useAdminMockStore((s) => s.updateCitrusConfig);
  const applyCitrusColorPreset = useAdminMockStore((s) => s.applyCitrusColorPreset);
  const resetCitrusConfig = useAdminMockStore((s) => s.resetCitrusConfig);
  const updateHarvestConfig = useAdminMockStore((s) => s.updateHarvestConfig);
  const applyHarvestColorPreset = useAdminMockStore((s) => s.applyHarvestColorPreset);
  const resetHarvestConfig = useAdminMockStore((s) => s.resetHarvestConfig);

  const activeTheme = siteThemeConfig?.activeTheme || 'default';
  const mp = siteThemeConfig?.marketplace || DEFAULT_MARKETPLACE_CONFIG;
  const fsh = siteThemeConfig?.fashion || DEFAULT_FASHION_CONFIG;
  const org = siteThemeConfig?.organic || DEFAULT_ORGANIC_CONFIG;
  const mnt = siteThemeConfig?.mint || DEFAULT_MINT_CONFIG;
  const ctr = siteThemeConfig?.citrus || DEFAULT_CITRUS_CONFIG;
  const hrv = siteThemeConfig?.harvest || DEFAULT_HARVEST_CONFIG;
  const themeCategories =
    Array.isArray(siteThemeConfig?.themeCategories) && siteThemeConfig.themeCategories.length > 0
      ? siteThemeConfig.themeCategories
      : DEFAULT_THEME_CATEGORIES;
  const themeAssignments = {
    ...DEFAULT_THEME_ASSIGNMENTS,
    ...(siteThemeConfig?.themeAssignments || {}),
  };

  const [subTab, setSubTab] = useState('palette');
  const [panelMode, setPanelMode] = useState('gallery'); // 'gallery' | 'customize'
  const [customizeThemeId, setCustomizeThemeId] = useState(null);
  const effectiveCustomizeId = customizeThemeId || activeTheme;
  const openCustomizerFor = (themeId) => {
    setCustomizeThemeId(themeId);
    setPanelMode('customize');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const [uploadingTarget, setUploadingTarget] = useState(null);
  const [promoMediaTarget, setPromoMediaTarget] = useState(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [showManageCategories, setShowManageCategories] = useState(false);
  const [editingCatId, setEditingCatId] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', nameBn: '', desc: '', color: '#C25972' });

  const openCreateCategory = () => {
    setEditingCatId(null);
    setCatForm({ name: '', nameBn: '', desc: '', color: '#C25972' });
    setShowManageCategories(true);
  };

  const openEditCategory = (cat) => {
    setEditingCatId(cat.id);
    setCatForm({
      name: cat.name || '',
      nameBn: cat.nameBn || '',
      desc: cat.desc || '',
      color: cat.color || '#C25972',
    });
    setShowManageCategories(true);
  };

  const handleSaveCategory = (e) => {
    e.preventDefault();
    const name = catForm.name.trim();
    if (!name) {
      toast.error('Category name is required');
      return;
    }
    if (editingCatId) {
      updateThemeCategory(editingCatId, {
        name,
        nameBn: catForm.nameBn.trim(),
        desc: catForm.desc.trim(),
        color: catForm.color || '#C25972',
      });
      toast.success('Theme category updated');
      setEditingCatId(null);
    } else {
      const slug =
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || `cat-${Date.now().toString(36)}`;
      if (themeCategories.some((c) => c.id === slug)) {
        toast.error('A category with this slug already exists');
        return;
      }
      addThemeCategory({
        id: slug,
        name,
        nameBn: catForm.nameBn.trim(),
        desc: catForm.desc.trim(),
        color: catForm.color || '#C25972',
      });
      toast.success('Theme category created');
    }
    setCatForm({ name: '', nameBn: '', desc: '', color: '#C25972' });
  };

  const handleDeleteCategory = async (cat) => {
    if (themeCategories.length <= 1) {
      toast.error('At least one theme category is required');
      return;
    }
    const ok = await confirm({
      title: `Delete "${cat.name}"?`,
      message: 'Any themes assigned to this category will be reassigned to the first available category.',
      confirmText: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    deleteThemeCategory(cat.id);
    if (selectedCategoryId === cat.id) setSelectedCategoryId('all');
    toast.success('Theme category deleted');
  };

  const themeCountByCat = (catId) =>
    Object.values(themeAssignments).filter((cid) => cid === catId).length;
  const visibleDefault =
    selectedCategoryId === 'all' || themeAssignments.default === selectedCategoryId;
  const visibleMarketplace =
    selectedCategoryId === 'all' || themeAssignments.marketplace === selectedCategoryId;
  const visibleFashion =
    selectedCategoryId === 'all' || themeAssignments.fashion === selectedCategoryId;
  const visibleOrganic =
    selectedCategoryId === 'all' || themeAssignments.organic === selectedCategoryId;
  const visibleMint =
    selectedCategoryId === 'all' || themeAssignments.mint === selectedCategoryId;
  const visibleCitrus =
    selectedCategoryId === 'all' || themeAssignments.citrus === selectedCategoryId;
  const visibleHarvest =
    selectedCategoryId === 'all' || themeAssignments.harvest === selectedCategoryId;
  const visibleMegaBazaar =
    selectedCategoryId === 'all' || themeAssignments.megabazaar === selectedCategoryId;
  const visibleTechMall =
    selectedCategoryId === 'all' || themeAssignments.techmall === selectedCategoryId;
  const visibleVelvetMart =
    selectedCategoryId === 'all' || themeAssignments.velvetmart === selectedCategoryId;
  const visibleCircuitPro =
    selectedCategoryId === 'all' || themeAssignments.circuitpro === selectedCategoryId;
  const visibleKasa =
    selectedCategoryId === 'all' || themeAssignments.kasa === selectedCategoryId;
  const visibleFolio =
    selectedCategoryId === 'all' || themeAssignments.folio === selectedCategoryId;
  const activeCatObj = themeCategories.find((c) => c.id === selectedCategoryId) || null;
  const getCatBadge = (themeId) =>
    themeCategories.find((c) => c.id === themeAssignments[themeId]) || null;

  const handleThemeSwitch = (themeId) => {
    setActiveSiteTheme(themeId);
    setCustomizeThemeId(themeId);
    toast.success(
      themeId === 'marketplace'
        ? 'Activated Marketplace Pro Theme across the storefront!'
        : themeId === 'fashion'
        ? 'Activated Atelier Noir & Ivory Theme across the storefront!'
        : themeId === 'organic'
        ? 'Activated Pure Harvest Organic Theme across the storefront!'
        : themeId === 'mint'
        ? 'Activated Botanica Mint Theme across the entire storefront & archive!'
        : themeId === 'citrus'
        ? 'Activated Citrus Meadow Theme across the entire storefront & archive!'
        : themeId === 'harvest'
        ? 'Activated Mango Berry Harvest Theme across the entire storefront & archive!'
        : themeId === 'megabazaar'
        ? 'Activated MegaBazaar Express Theme across all public pages!'
        : themeId === 'techmall'
        ? 'Activated NexTech Mall Theme across all public pages!'
        : themeId === 'velvetmart'
        ? 'Activated VelvetMart Prime Theme across all public pages!'
        : themeId === 'circuitpro'
        ? 'Activated CircuitPro Flagship Tech Theme across all public pages!'
        : themeId === 'kasa'
        ? 'Activated KASA Atelier Home Decor & Furniture Theme across all public pages!'
        : themeId === 'folio'
        ? 'Activated Folio & Quill Books & Stationery Theme across all public pages!'
        : 'Switched back to Default Boutique (Rose Editorial) Theme!'
    );
  };

  const handlePromoUpload = async (e, kind, idx) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const key = `${kind}-${idx}`;
    setUploadingTarget(key);
    try {
      const uploaded = await adminApi.uploadImages([file], { preset: 'banner', quality: 82 });
      if (uploaded?.[0]?.url) {
        if (kind === 'side') {
          updateMarketplaceSidePromo(idx, { imageUrl: uploaded[0].url });
        } else {
          updateMarketplaceMidBanner(idx, { imageUrl: uploaded[0].url });
        }
        toast.success('Banner image uploaded');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploadingTarget(null);
      e.target.value = '';
    }
  };

  const handleResetMarketplace = async () => {
    const ok = await confirm({
      title: 'Reset Marketplace Customizations?',
      message:
        'This will restore Marketplace colors, layout toggles, trust badges, and promo banners to their factory defaults.',
      confirmText: 'Reset Defaults',
      tone: 'danger',
    });
    if (!ok) return;
    resetMarketplaceConfig();
    toast.success('Marketplace theme restored to defaults');
  };

  return (
    <div className="space-y-6">
      {/* Unmissable Top Mode Switcher: Browse Themes vs Customize Colors/Text/Images */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-slate-50 p-3.5 shadow-2xs">
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <button
            type="button"
            onClick={() => setPanelMode('gallery')}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:w-auto ${
              panelMode === 'gallery'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Store className="h-4 w-4 shrink-0" />
            <span>Theme Gallery ({CUSTOMIZER_THEME_PILLS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => openCustomizerFor(effectiveCustomizeId)}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:w-auto ${
              panelMode === 'customize'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-600 hover:text-white'
            }`}
          >
            <Sliders className="h-4 w-4 shrink-0" />
            <span>Customize Theme (Colors · Text · Images)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500">Live:</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 font-bold text-emerald-800">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {CUSTOMIZER_THEME_PILLS.find((p) => p.id === activeTheme)?.label || activeTheme}
          </span>
        </div>
      </div>

      {/* Site-Wide Theme Selector */}
      {panelMode === 'gallery' && (
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Store className="h-5 w-5 text-indigo-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Global Website Theme Selector
              </h2>
              <p className="text-xs text-slate-500">
                Switch the entire storefront between the signature Default Boutique look and the high-density Marketplace Pro theme
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowManageCategories((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                showManageCategories
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700'
              }`}
            >
              <Tag className="h-3.5 w-3.5" />
              <span>Manage Categories ({themeCategories.length})</span>
            </button>

            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              <span>Preview Live Storefront</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Business Category Filter Bar */}
        <div className="no-scrollbar mt-4 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
          <button
            type="button"
            onClick={() => setSelectedCategoryId('all')}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              selectedCategoryId === 'all'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
            }`}
          >
            <span>All Themes</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                selectedCategoryId === 'all'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {CUSTOMIZER_THEME_PILLS.length}
            </span>
          </button>

          {themeCategories.map((cat) => {
            const count = themeCountByCat(cat.id);
            const active = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: cat.color || '#C25972' }}
                />
                <span>{cat.name}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={openCreateCategory}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-indigo-300 bg-indigo-50/50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Category</span>
          </button>
        </div>

        {/* Inline Theme Categories Manager */}
        {showManageCategories && (
          <div className="mt-4 space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Theme Business Categories
                </h3>
                <p className="text-[11px] text-slate-500">
                  Create, edit, or organize business categories for storefront themes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowManageCategories(false);
                  setEditingCatId(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveCategory}
              className="grid gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 md:grid-cols-12"
            >
              <input
                value={catForm.name}
                onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Category name (e.g. Organic Food)"
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500 md:col-span-3"
              />
              <input
                value={catForm.nameBn}
                onChange={(e) => setCatForm((f) => ({ ...f, nameBn: e.target.value }))}
                placeholder="Secondary name (optional)"
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500 md:col-span-3"
              />
              <input
                value={catForm.desc}
                onChange={(e) => setCatForm((f) => ({ ...f, desc: e.target.value }))}
                placeholder="Short description..."
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500 md:col-span-3"
              />
              <div className="flex items-center gap-2 md:col-span-3">
                <input
                  type="color"
                  value={catForm.color}
                  onChange={(e) => setCatForm((f) => ({ ...f, color: e.target.value }))}
                  className="h-9 w-10 shrink-0 cursor-pointer rounded-lg border border-slate-200 p-0.5"
                />
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-indigo-700"
                >
                  {editingCatId ? 'Update' : 'Add Category'}
                </button>
                {editingCatId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCatId(null);
                      setCatForm({ name: '', nameBn: '', desc: '', color: '#C25972' });
                    }}
                    className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {themeCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.color || '#C25972' }}
                      />
                      <span className="truncate text-xs font-bold text-slate-900">{cat.name}</span>
                    </div>
                    {cat.desc && (
                      <p className="mt-0.5 line-clamp-2 text-[10.5px] text-slate-400">
                        {cat.desc}
                      </p>
                    )}
                    <span className="mt-1.5 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {themeCountByCat(cat.id)} theme(s)
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditCategory(cat)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                      title="Edit category"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete category"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {!visibleDefault && !visibleMarketplace && !visibleMegaBazaar && !visibleTechMall && !visibleVelvetMart && !visibleCircuitPro && !visibleKasa && !visibleFolio && !visibleFashion && !visibleOrganic && !visibleMint && !visibleCitrus && !visibleHarvest && activeCatObj && (
            <div className="col-span-full flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center">
              <span
                className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-2xs"
                style={{ backgroundColor: activeCatObj.color || '#4F46E5' }}
              >
                <Tag className="h-5 w-5" />
              </span>
              <h3 className="text-sm font-bold text-slate-900">
                {activeCatObj.name}
              </h3>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                {activeCatObj.desc || 'No themes are assigned to this business category yet.'}
              </p>
              <button
                type="button"
                onClick={() => setSelectedCategoryId('all')}
                className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
              >
                Show All Themes
              </button>
            </div>
          )}

          {/* Card 1: Default Boutique Theme */}
          {visibleDefault && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleThemeSwitch('default')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleThemeSwitch('default');
            }}
            className={`group flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
              activeTheme === 'default'
                ? 'border-indigo-600 bg-indigo-50/35 ring-2 ring-indigo-600/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F9EEF1] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#A44259]">
                      <Palette className="h-3 w-3" /> Default Theme
                    </span>
                    {getCatBadge('default') && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: getCatBadge('default').color || '#C25972' }}
                        />
                        {getCatBadge('default').nameBn || getCatBadge('default').name}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    Rose Editorial Boutique (Current Default)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Refined luxury boutique layout with warm ivory canvas, espresso charcoal anchors, dusty rosewood accents, and Playfair Display serif headings.
                  </p>
                </div>

                {activeTheme === 'default' ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white">
                    <Check className="h-3.5 w-3.5" /> Active
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600 group-hover:border-indigo-400 group-hover:text-indigo-600">
                    Activate
                  </span>
                )}
              </div>

              {/* Boutique Mini Wireframe Preview */}
              <div className="overflow-hidden rounded-xl border border-[#E6DCDF] bg-[#FAF7F5] p-3">
                <div className="mb-2 flex items-center justify-between border-b border-[#E6DCDF] pb-1.5">
                  <span className="font-serif text-[11px] font-bold text-[#1F171A]">Maison Rose</span>
                  <div className="flex gap-1.5">
                    <span className="h-1.5 w-6 rounded bg-[#6B5B61]/40" />
                    <span className="h-1.5 w-6 rounded bg-[#6B5B61]/40" />
                    <span className="h-3 w-8 rounded-full bg-[#C25972]" />
                  </div>
                </div>
                <div className="h-14 rounded-lg bg-gradient-to-r from-[#1F171A] via-[#3A1E27] to-[#C25972]/80 p-2.5">
                  <div className="h-1.5 w-12 rounded bg-[#F9EEF1]/70" />
                  <div className="mt-1.5 h-2.5 w-28 rounded bg-white" />
                </div>
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {[0, 1, 2, 3].map((n) => (
                    <div key={n} className="rounded-md border border-[#E6DCDF] bg-white p-1">
                      <div className="aspect-square rounded bg-[#F9EEF1]" />
                      <div className="mt-1 h-1.5 w-10 rounded bg-[#1F171A]/75" />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
              <div className="flex items-center gap-1.5">
                {['#FAF7F5', '#FFFFFF', '#C25972', '#1F171A'].map((hex) => (
                  <span
                    key={hex}
                    className="h-4 w-4 rounded-full border border-slate-300"
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <span className="ml-1 font-medium text-slate-500">Locked 3-Color System</span>
              </div>
              <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5">
                <select
                  value={themeAssignments.default || 'fashion'}
                  onChange={(e) => {
                    assignThemeCategory('default', e.target.value);
                    toast.success('Theme category updated');
                  }}
                  aria-label="Default theme category"
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-700 outline-none focus:border-indigo-500"
                >
                  {themeCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          )}

          {/* Card 2: Marketplace Pro Theme */}
          {visibleMarketplace && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleThemeSwitch('marketplace')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleThemeSwitch('marketplace');
            }}
            className={`group flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
              activeTheme === 'marketplace'
                ? 'border-indigo-600 bg-indigo-50/35 ring-2 ring-indigo-600/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      style={{ backgroundColor: mp.tintColor, color: mp.primaryColor }}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                    >
                      <Store className="h-3 w-3" /> Marketplace Theme
                    </span>
                    {getCatBadge('marketplace') && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: getCatBadge('marketplace').color || '#EA580C' }}
                        />
                        {getCatBadge('marketplace').nameBn || getCatBadge('marketplace').name}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    Marketplace Pro (Fully Customizable)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Wide integrated search header, all-categories flyout, 3-column hero + side promo matrix, flash deals progress bars, and 4–6 column dense product grids.
                  </p>
                </div>

                {activeTheme === 'marketplace' ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white">
                    <Check className="h-3.5 w-3.5" /> Active
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600 group-hover:border-indigo-400 group-hover:text-indigo-600">
                    Activate
                  </span>
                )}
              </div>

              {/* Marketplace Mini Wireframe Preview */}
              <div
                style={{ backgroundColor: mp.canvasColor }}
                className="overflow-hidden rounded-xl border border-slate-200 p-3"
              >
                <div className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-white px-2 py-1.5 shadow-2xs">
                  <span
                    style={{ backgroundColor: mp.primaryColor }}
                    className="h-3 w-3 shrink-0 rounded"
                  />
                  <div
                    style={{ borderColor: mp.primaryColor }}
                    className="flex h-3.5 flex-1 items-center justify-end rounded border bg-slate-50 pr-0.5"
                  >
                    <span
                      style={{ backgroundColor: mp.primaryColor }}
                      className="h-2.5 w-5 rounded-xs"
                    />
                  </div>
                  <span
                    style={{ backgroundColor: mp.primaryColor }}
                    className="h-3.5 w-8 rounded"
                  />
                </div>

                <div className="grid grid-cols-12 gap-1.5">
                  <div className="col-span-3 space-y-1 rounded-md bg-white p-1.5">
                    <div className="h-1 w-full rounded bg-slate-200" />
                    <div className="h-1 w-4/5 rounded bg-slate-200" />
                    <div className="h-1 w-full rounded bg-slate-200" />
                  </div>
                  <div className="col-span-6 rounded-md bg-slate-900 p-2">
                    <div
                      style={{ backgroundColor: mp.primaryColor }}
                      className="h-1.5 w-8 rounded"
                    />
                    <div className="mt-1.5 h-2 w-20 rounded bg-white" />
                  </div>
                  <div className="col-span-3 space-y-1">
                    <div className="h-6 rounded-md bg-slate-800" />
                    <div className="h-6 rounded-md bg-slate-700" />
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-5 gap-1">
                  {[0, 1, 2, 3, 4].map((n) => (
                    <div key={n} className="rounded bg-white p-1">
                      <div className="aspect-square rounded-xs bg-slate-100" />
                      <div
                        style={{ backgroundColor: mp.primaryColor }}
                        className="mt-1 h-1 w-6 rounded"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
              <div className="flex items-center gap-1.5">
                {[mp.canvasColor, '#FFFFFF', mp.primaryColor, mp.inkColor].map((hex, i) => (
                  <span
                    key={`${hex}-${i}`}
                    className="h-4 w-4 rounded-full border border-slate-300"
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <span className="ml-1 font-medium text-slate-500">{mp.desktopColumns}-Col Dense Grid</span>
              </div>
              <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5">
                <select
                  value={themeAssignments.marketplace || 'marketplace'}
                  onChange={(e) => {
                    assignThemeCategory('marketplace', e.target.value);
                    toast.success('Theme category updated');
                  }}
                  aria-label="Marketplace theme category"
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-700 outline-none focus:border-indigo-500"
                >
                  {themeCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          )}

          {/* Card 3: Atelier Fashion & Lifestyle Theme */}
          {visibleFashion && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleThemeSwitch('fashion')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleThemeSwitch('fashion');
            }}
            className={`group flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
              activeTheme === 'fashion'
                ? 'border-indigo-600 bg-indigo-50/35 ring-2 ring-indigo-600/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      style={{ backgroundColor: fsh.tintColor, color: fsh.accentDarkColor }}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                    >
                      <Palette className="h-3 w-3" /> Fashion Theme
                    </span>
                    {getCatBadge('fashion') && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: getCatBadge('fashion').color || '#9C7A54' }}
                        />
                        {getCatBadge('fashion').nameBn || getCatBadge('fashion').name}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    Atelier Noir &amp; Ivory (Fashion &amp; Lifestyle)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Editorial split hero, scrolling style ticker, curated portrait categories, filterable seasonal tabs, dual lookbook banners &amp; brand story split.
                  </p>
                </div>

                {activeTheme === 'fashion' ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white">
                    <Check className="h-3.5 w-3.5" /> Active
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600 group-hover:border-indigo-400 group-hover:text-indigo-600">
                    Activate
                  </span>
                )}
              </div>

              {/* Fashion Mini Wireframe Preview */}
              <div
                style={{ backgroundColor: fsh.canvasColor, borderColor: fsh.lineColor }}
                className="overflow-hidden rounded-xl border p-3"
              >
                <div className="mb-2 grid grid-cols-12 gap-1.5">
                  <div className="col-span-8 flex h-16 flex-col justify-end rounded bg-[#141414] p-2">
                    <div
                      style={{ backgroundColor: fsh.accentColor }}
                      className="h-1 w-8"
                    />
                    <div className="mt-1 h-2 w-24 bg-white" />
                    <div className="mt-1 h-2.5 w-12" style={{ backgroundColor: fsh.accentColor }} />
                  </div>
                  <div className="col-span-4 space-y-1">
                    <div className="h-10 rounded bg-stone-700" />
                    <div className="h-5 rounded" style={{ backgroundColor: fsh.tintColor }} />
                  </div>
                </div>
                <div className="mb-2 h-2.5 rounded-xs" style={{ backgroundColor: fsh.inkColor }} />
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 1, 2, 3].map((n) => (
                    <div key={n} className="border bg-white p-0.5" style={{ borderColor: fsh.lineColor }}>
                      <div className="aspect-[3/4]" style={{ backgroundColor: fsh.tintColor }} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
              <div className="flex items-center gap-1.5">
                {[fsh.canvasColor, fsh.tintColor, fsh.accentColor, fsh.inkColor].map((hex, i) => (
                  <span
                    key={`${hex}-${i}`}
                    className="h-4 w-4 rounded-full border border-slate-300"
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <span className="ml-1 font-medium text-slate-500">4 Editorial Palettes</span>
              </div>
              <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5">
                <select
                  value={themeAssignments.fashion || 'fashion'}
                  onChange={(e) => {
                    assignThemeCategory('fashion', e.target.value);
                    toast.success('Theme category updated');
                  }}
                  aria-label="Fashion theme category"
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-700 outline-none focus:border-indigo-500"
                >
                  {themeCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          )}

          {/* Card 4: Pure Harvest Organic Food & Grocery Theme */}
          {visibleOrganic && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleThemeSwitch('organic')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleThemeSwitch('organic');
            }}
            className={`group flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
              activeTheme === 'organic'
                ? 'border-indigo-600 bg-indigo-50/35 ring-2 ring-indigo-600/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      style={{ backgroundColor: org.tintColor, color: org.primaryColor }}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                    >
                      <Store className="h-3 w-3" /> Organic Theme
                    </span>
                    {getCatBadge('organic') && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: getCatBadge('organic').color || '#059669' }}
                        />
                        {getCatBadge('organic').name}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    Pure Harvest (Organic Food &amp; Grocery)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Forest green &amp; honey gold trust theme inspired by leading organic stores: pill search header, live category strip, purity badges, combo banners &amp; farm story.
                  </p>
                </div>

                {activeTheme === 'organic' ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white">
                    <Check className="h-3.5 w-3.5" /> Active
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600 group-hover:border-indigo-400 group-hover:text-indigo-600">
                    Activate
                  </span>
                )}
              </div>

              {/* Organic Mini Wireframe Preview */}
              <div
                style={{ backgroundColor: org.canvasColor, borderColor: org.lineColor }}
                className="overflow-hidden rounded-xl border p-3"
              >
                <div className="mb-2 flex items-center justify-between gap-2 rounded-full bg-white px-2.5 py-1 shadow-2xs">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: org.primaryColor }} />
                  <div className="h-2.5 flex-1 rounded-full bg-slate-100" />
                  <span className="h-3 w-7 rounded-full" style={{ backgroundColor: org.accentColor }} />
                </div>
                <div
                  className="mb-2 rounded-xl p-2.5"
                  style={{ backgroundColor: org.primaryColor }}
                >
                  <div className="h-1.5 w-10 rounded-full bg-amber-300/80" />
                  <div className="mt-1.5 h-2.5 w-28 rounded bg-white" />
                  <div className="mt-1.5 h-2.5 w-14 rounded-full" style={{ backgroundColor: org.accentColor }} />
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 1, 2, 3].map((n) => (
                    <div key={n} className="rounded-lg bg-white p-1" style={{ border: `1px solid ${org.lineColor}` }}>
                      <div className="aspect-square rounded" style={{ backgroundColor: org.tintColor }} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
              <div className="flex items-center gap-1.5">
                {[org.canvasColor, org.tintColor, org.primaryColor, org.accentColor].map((hex, i) => (
                  <span
                    key={`${hex}-${i}`}
                    className="h-4 w-4 rounded-full border border-slate-300"
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <span className="ml-1 font-medium text-slate-500">4 Organic Palettes</span>
              </div>
              <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5">
                <select
                  value={themeAssignments.organic || 'organic'}
                  onChange={(e) => {
                    assignThemeCategory('organic', e.target.value);
                    toast.success('Theme category updated');
                  }}
                  aria-label="Organic theme category"
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-700 outline-none focus:border-indigo-500"
                >
                  {themeCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          )}

          {/* Card 5: Botanica Mint (Greenish Tint) Theme */}
          {visibleMint && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleThemeSwitch('mint')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleThemeSwitch('mint');
            }}
            className={`group flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
              activeTheme === 'mint'
                ? 'border-indigo-600 bg-indigo-50/35 ring-2 ring-indigo-600/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      style={{ backgroundColor: mnt.tintColor, color: mnt.primaryColor }}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                    >
                      <Palette className="h-3 w-3" /> Mint Theme
                    </span>
                    {getCatBadge('mint') && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: getCatBadge('mint').color || '#2B9D77' }}
                        />
                        {getCatBadge('mint').name}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    Botanica Mint (Greenish Tint)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Fresh airy mint-tinted theme with floating pill navbar, bento hero, circular categories, sage-tinted footer &amp; redesigned archive/category pages.
                  </p>
                </div>

                {activeTheme === 'mint' ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white">
                    <Check className="h-3.5 w-3.5" /> Active
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600 group-hover:border-indigo-400 group-hover:text-indigo-600">
                    Activate
                  </span>
                )}
              </div>

              {/* Mint Mini Wireframe Preview */}
              <div
                style={{ backgroundColor: mnt.canvasColor, borderColor: mnt.lineColor }}
                className="overflow-hidden rounded-xl border p-3"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: mnt.accentColor }} />
                  <div className="flex gap-1 rounded-full bg-white px-2 py-1 shadow-2xs">
                    <span className="h-1.5 w-5 rounded-full" style={{ backgroundColor: mnt.primaryColor }} />
                    <span className="h-1.5 w-5 rounded-full bg-slate-200" />
                    <span className="h-1.5 w-5 rounded-full bg-slate-200" />
                  </div>
                  <span className="h-3 w-7 rounded-full" style={{ backgroundColor: mnt.primaryColor }} />
                </div>
                <div className="mb-2 grid grid-cols-12 gap-1.5">
                  <div
                    className="col-span-9 rounded-lg p-2.5"
                    style={{ backgroundColor: mnt.tintColor, border: `1px solid ${mnt.lineColor}` }}
                  >
                    <div className="h-1.5 w-10 rounded-full bg-white" />
                    <div className="mt-1.5 h-2.5 w-24 rounded" style={{ backgroundColor: mnt.inkColor }} />
                    <div className="mt-1.5 h-2.5 w-12 rounded-full" style={{ backgroundColor: mnt.primaryColor }} />
                  </div>
                  <div className="col-span-3 space-y-1.5">
                    <div className="h-6 rounded-lg bg-white" style={{ border: `1px solid ${mnt.lineColor}` }} />
                    <div className="h-6 rounded-lg" style={{ backgroundColor: mnt.primaryColor }} />
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 1, 2, 3].map((n) => (
                    <div key={n} className="rounded-lg bg-white p-1" style={{ border: `1px solid ${mnt.lineColor}` }}>
                      <div className="mx-auto aspect-square w-3/4 rounded-full" style={{ backgroundColor: mnt.tintColor }} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
              <div className="flex items-center gap-1.5">
                {[mnt.canvasColor, mnt.tintColor, mnt.accentColor, mnt.primaryColor].map((hex, i) => (
                  <span
                    key={`${hex}-${i}`}
                    className="h-4 w-4 rounded-full border border-slate-300"
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <span className="ml-1 font-medium text-slate-500">4 Greenish-Tint Palettes</span>
              </div>
              <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5">
                <select
                  value={themeAssignments.mint || 'beauty'}
                  onChange={(e) => {
                    assignThemeCategory('mint', e.target.value);
                    toast.success('Theme category updated');
                  }}
                  aria-label="Mint theme category"
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-700 outline-none focus:border-indigo-500"
                >
                  {themeCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          )}

          {/* Card 6: Citrus Meadow (#5F9C3F · #7BB662 · #F5BD1E · #FFE134 · #FFF347) */}
          {visibleCitrus && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleThemeSwitch('citrus')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleThemeSwitch('citrus');
            }}
            className={`group flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
              activeTheme === 'citrus'
                ? 'border-indigo-600 bg-indigo-50/35 ring-2 ring-indigo-600/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      style={{ backgroundColor: ctr.sunColor, color: ctr.inkColor }}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
                    >
                      <Palette className="h-3 w-3" /> Organic Palette
                    </span>
                    {getCatBadge('citrus') && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: ctr.primaryColor || '#5F9C3F' }}
                        />
                        {getCatBadge('citrus').name}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    Citrus Meadow (Leaf Green &amp; Honey Gold)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Built with your exact 5-color palette: vibrant leaf-green hero &amp; footer, sunlit honey CTAs, ticker strip, redesigned archive &amp; inner pages.
                  </p>
                </div>

                {activeTheme === 'citrus' ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white">
                    <Check className="h-3.5 w-3.5" /> Active
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600 group-hover:border-indigo-400 group-hover:text-indigo-600">
                    Activate
                  </span>
                )}
              </div>

              {/* Exact 5-color strip mini preview */}
              <div
                style={{ backgroundColor: ctr.canvasColor, borderColor: ctr.lineColor }}
                className="overflow-hidden rounded-xl border p-3"
              >
                <div className="mb-2 flex h-2.5 overflow-hidden rounded-full">
                  <span className="flex-1" style={{ backgroundColor: ctr.primaryColor }} />
                  <span className="flex-1" style={{ backgroundColor: ctr.secondaryColor }} />
                  <span className="flex-1" style={{ backgroundColor: ctr.accentColor }} />
                  <span className="flex-1" style={{ backgroundColor: ctr.sunColor }} />
                  <span className="flex-1" style={{ backgroundColor: ctr.glowColor }} />
                </div>
                <div
                  className="mb-2 rounded-xl p-2.5"
                  style={{ background: `linear-gradient(120deg, ${ctr.primaryColor}, ${ctr.secondaryColor})` }}
                >
                  <div className="h-1.5 w-10 rounded-full" style={{ backgroundColor: ctr.sunColor }} />
                  <div className="mt-1.5 h-2.5 w-28 rounded bg-white" />
                  <div className="mt-1.5 h-2.5 w-14 rounded-full" style={{ backgroundColor: ctr.accentColor }} />
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 1, 2, 3].map((n) => (
                    <div key={n} className="rounded-lg bg-white p-1" style={{ border: `1px solid ${ctr.lineColor}` }}>
                      <div className="aspect-square rounded" style={{ backgroundColor: ctr.tintColor }} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
              <div className="flex items-center gap-1">
                {['#5F9C3F', '#7BB662', '#F5BD1E', '#FFE134', '#FFF347'].map((hex) => (
                  <span
                    key={hex}
                    className="h-4 w-4 rounded-full border border-slate-300"
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
                <span className="ml-1 font-medium text-slate-500">Exact Palette</span>
              </div>
              <div onClick={(e) => e.stopPropagation()} className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={openingCitrusBuilder}
                  onClick={handleOpenCitrusVisualBuilder}
                  className="rounded-lg bg-[#5F9C3F] px-2.5 py-1 text-[10.5px] font-bold text-white transition hover:bg-[#45782B] disabled:opacity-60"
                >
                  {openingCitrusBuilder ? 'Opening...' : 'Design in Builder'}
                </button>
                <select
                  value={themeAssignments.citrus || 'organic'}
                  onChange={(e) => {
                    assignThemeCategory('citrus', e.target.value);
                    toast.success('Theme category updated');
                  }}
                  aria-label="Citrus theme category"
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-700 outline-none focus:border-indigo-500"
                >
                  {themeCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          )}

          {/* Card 7: Mango Berry Harvest (Colorful Gradient Organic) */}
          {visibleHarvest && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleThemeSwitch('harvest')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleThemeSwitch('harvest');
            }}
            className={`group flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
              activeTheme === 'harvest'
                ? 'border-indigo-600 bg-indigo-50/35 ring-2 ring-indigo-600/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      style={{ background: `linear-gradient(90deg, ${hrv.primaryColor}, ${hrv.accentColor}, ${hrv.coralColor})` }}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white"
                    >
                      <Palette className="h-3 w-3" /> Gradient Organic
                    </span>
                    {getCatBadge('harvest') && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: hrv.coralColor || '#F43F5E' }}
                        />
                        {getCatBadge('harvest').name}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    Mango Berry Harvest (Colorful Gradient)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Joyful emerald, teal, mango-amber &amp; berry-coral gradients with glowing orbs, gradient-ring category cards, promo trio &amp; styled archive/inner pages.
                  </p>
                </div>

                {activeTheme === 'harvest' ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white">
                    <Check className="h-3.5 w-3.5" /> Active
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600 group-hover:border-indigo-400 group-hover:text-indigo-600">
                    Activate
                  </span>
                )}
              </div>

              {/* Colorful Gradient Mini Preview */}
              <div
                style={{ backgroundColor: hrv.canvasColor, borderColor: hrv.lineColor }}
                className="overflow-hidden rounded-xl border p-3"
              >
                <div
                  className="mb-2 h-2 rounded-full"
                  style={{ background: `linear-gradient(90deg, ${hrv.primaryColor}, ${hrv.secondaryColor}, ${hrv.accentColor}, ${hrv.coralColor})` }}
                />
                <div
                  className="mb-2 rounded-xl p-2.5"
                  style={{ background: `linear-gradient(125deg, ${hrv.primaryColor}, ${hrv.secondaryColor}, ${hrv.accentColor}, ${hrv.coralColor})` }}
                >
                  <div className="h-1.5 w-12 rounded-full bg-white/70" />
                  <div className="mt-1.5 h-2.5 w-28 rounded bg-white" />
                  <div className="mt-1.5 h-2.5 w-14 rounded-full bg-white" />
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    `linear-gradient(135deg, ${hrv.primaryColor}, ${hrv.secondaryColor})`,
                    `linear-gradient(135deg, ${hrv.accentColor}, #F97316)`,
                    `linear-gradient(135deg, ${hrv.coralColor}, #EC4899)`,
                    'linear-gradient(135deg, #10B981, #84CC16)',
                  ].map((g, i) => (
                    <div key={i} className="rounded-lg p-[2px]" style={{ background: g }}>
                      <div className="aspect-square rounded-[6px] bg-white" />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
              <div className="flex items-center gap-1">
                {[hrv.primaryColor, hrv.secondaryColor, hrv.accentColor, hrv.coralColor].map((hex) => (
                  <span
                    key={hex}
                    className="h-4 w-4 rounded-full border border-slate-300"
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <span className="ml-1 font-medium text-slate-500">2 Gradient Presets</span>
              </div>
              <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1.5">
                <select
                  value={themeAssignments.harvest || 'organic'}
                  onChange={(e) => {
                    assignThemeCategory('harvest', e.target.value);
                    toast.success('Theme category updated');
                  }}
                  aria-label="Harvest theme category"
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-700 outline-none focus:border-indigo-500"
                >
                  {themeCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          )}

          {/* Card 8: MegaBazaar Express (Crimson-Orange Flash Marketplace) */}
          {visibleMegaBazaar && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleThemeSwitch('megabazaar')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleThemeSwitch('megabazaar');
            }}
            className={`group flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
              activeTheme === 'megabazaar'
                ? 'border-indigo-600 bg-indigo-50/35 ring-2 ring-indigo-600/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#EE4D2D] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                      Flash Marketplace
                    </span>
                    {getCatBadge('megabazaar') && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#EE4D2D]" />
                        {getCatBadge('megabazaar').name}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    MegaBazaar Express (Daraz / Shopee Style)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    High-velocity crimson-orange flash megastore with amber vouchers, dense 5-col grid, flash cart drawer &amp; distinct archive/single/checkout/login pages.
                  </p>
                </div>
                {activeTheme === 'megabazaar' ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white">
                    <Check className="h-3.5 w-3.5" /> Active
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600 group-hover:border-indigo-400 group-hover:text-indigo-600">
                    Activate
                  </span>
                )}
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-[#F5F5F5] p-3">
                <div className="mb-2 h-2.5 rounded bg-gradient-to-r from-[#EE4D2D] to-[#F97316]" />
                <div className="mb-2 grid grid-cols-3 gap-1.5">
                  <div className="h-10 rounded bg-[#1F2937]" />
                  <div className="h-10 rounded bg-[#EE4D2D]" />
                  <div className="h-10 rounded bg-[#FDE047]" />
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div key={i} className="aspect-square rounded border border-slate-200 bg-white" />
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
              <div className="flex items-center gap-1">
                {['#EE4D2D', '#F97316', '#FDE047', '#1F2937'].map((hex) => (
                  <span key={hex} className="h-4 w-4 rounded-full border border-slate-300" style={{ backgroundColor: hex }} />
                ))}
              </div>
              <div onClick={(e) => e.stopPropagation()}>
                <select
                  value={themeAssignments.megabazaar || 'marketplace'}
                  onChange={(e) => { assignThemeCategory('megabazaar', e.target.value); toast.success('Theme category updated'); }}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-700 outline-none focus:border-indigo-500"
                >
                  {themeCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
          </div>
          )}




          {/* Card 9: NexTech Mall (Dark Cyber Navy + Cobalt/Cyan Tech Mall) */}
          {visibleTechMall && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleThemeSwitch('techmall')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleThemeSwitch('techmall');
            }}
            className={`group flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
              activeTheme === 'techmall'
                ? 'border-indigo-600 bg-indigo-50/35 ring-2 ring-indigo-600/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#0F172A] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                      Tech Marketplace
                    </span>
                    {getCatBadge('techmall') && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
                        {getCatBadge('techmall').name}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    NexTech Mall (Dark Command &amp; Cobalt)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Sleek obsidian navy header &amp; hero, electric cobalt buttons, cyan badges, dark login &amp; tech-styled archive/single/cart/checkout/profile pages.
                  </p>
                </div>
                {activeTheme === 'techmall' ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white">
                    <Check className="h-3.5 w-3.5" /> Active
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600 group-hover:border-indigo-400 group-hover:text-indigo-600">
                    Activate
                  </span>
                )}
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0F172A] p-3">
                <div className="mb-2 h-2.5 rounded bg-gradient-to-r from-[#2563EB] to-[#06B6D4]" />
                <div className="mb-2 grid grid-cols-12 gap-1.5">
                  <div className="col-span-8 h-10 rounded bg-slate-800" />
                  <div className="col-span-4 h-10 rounded bg-[#2563EB]" />
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="aspect-square rounded border border-slate-700 bg-slate-900" />
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
              <div className="flex items-center gap-1">
                {['#0F172A', '#2563EB', '#06B6D4', '#CBD5E1'].map((hex) => (
                  <span key={hex} className="h-4 w-4 rounded-full border border-slate-300" style={{ backgroundColor: hex }} />
                ))}
              </div>
              <div onClick={(e) => e.stopPropagation()}>
                <select
                  value={themeAssignments.techmall || 'marketplace'}
                  onChange={(e) => { assignThemeCategory('techmall', e.target.value); toast.success('Theme category updated'); }}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-700 outline-none focus:border-indigo-500"
                >
                  {themeCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
          </div>
          )}




          {/* Card 10: VelvetMart Prime (Royal Indigo & Gold Department Store) */}
          {visibleVelvetMart && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleThemeSwitch('velvetmart')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleThemeSwitch('velvetmart');
            }}
            className={`group flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
              activeTheme === 'velvetmart'
                ? 'border-indigo-600 bg-indigo-50/35 ring-2 ring-indigo-600/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#3730A3] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FCD34D]">
                      Prime Department Mall
                    </span>
                    {getCatBadge('velvetmart') && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#3730A3]" />
                        {getCatBadge('velvetmart').name}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    VelvetMart Prime (Royal Indigo &amp; Gold)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Elevated department-store mall with Prime membership perks, pill navigation, gold accents &amp; cohesive luxury-retail inner pages.
                  </p>
                </div>
                {activeTheme === 'velvetmart' ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white">
                    <Check className="h-3.5 w-3.5" /> Active
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600 group-hover:border-indigo-400 group-hover:text-indigo-600">
                    Activate
                  </span>
                )}
              </div>
              <div className="overflow-hidden rounded-xl border border-indigo-100 bg-[#F8F9FC] p-3">
                <div className="mb-2 h-2.5 rounded-full bg-gradient-to-r from-[#312E81] via-[#6366F1] to-[#D97706]" />
                <div className="mb-2 grid grid-cols-12 gap-1.5">
                  <div className="col-span-8 h-10 rounded-xl bg-gradient-to-br from-[#3730A3] to-[#6366F1]" />
                  <div className="col-span-4 h-10 rounded-xl border border-[#FDE68A] bg-[#FFFBEB]" />
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="aspect-square rounded-full border border-indigo-100 bg-white" />
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
              <div className="flex items-center gap-1">
                {['#3730A3', '#6366F1', '#D97706', '#EEF2FF'].map((hex) => (
                  <span key={hex} className="h-4 w-4 rounded-full border border-slate-300" style={{ backgroundColor: hex }} />
                ))}
              </div>
              <div onClick={(e) => e.stopPropagation()}>
                <select
                  value={themeAssignments.velvetmart || 'marketplace'}
                  onChange={(e) => { assignThemeCategory('velvetmart', e.target.value); toast.success('Theme category updated'); }}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-700 outline-none focus:border-indigo-500"
                >
                  {themeCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
          </div>
          )}




          {/* Card 11: CircuitPro Studio (WordPress Electro-Inspired Electronics Store) */}
          {visibleCircuitPro && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleThemeSwitch('circuitpro')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleThemeSwitch('circuitpro');
            }}
            className={`group flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
              activeTheme === 'circuitpro'
                ? 'border-[#FED700] bg-[#FFFBEB]/60 ring-2 ring-[#FED700]/40'
                : 'border-slate-200 bg-white hover:border-[#FED700]'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FED700] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#333E48]">
                      ● Electro Inspired
                    </span>
                    {getCatBadge('circuitpro') && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#0062BD]" />
                        {getCatBadge('circuitpro').name}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    CircuitPro Electro (Bright Yellow &amp; White Tech Store)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Inspired by WordPress Electro — crisp white canvas, iconic #FED700 yellow pill search &amp; All Departments sidebar, Special Offer countdown box, tabbed showcase, newsletter strip &amp; matching bright inner pages.
                  </p>
                </div>
                {activeTheme === 'circuitpro' ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#333E48] px-3 py-1 text-[11px] font-bold text-[#FED700]">
                    <Check className="h-3.5 w-3.5" /> Active
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600 group-hover:border-[#FED700] group-hover:bg-[#FED700] group-hover:text-[#333E48]">
                    Activate
                  </span>
                )}
              </div>
              <div className="overflow-hidden rounded-xl border border-[#EAEAEA] bg-white p-3">
                <div className="mb-2 flex items-center gap-1.5">
                  <div className="h-3 w-10 rounded bg-[#333E48]" />
                  <div className="h-3 flex-1 rounded-full border-2 border-[#FED700] bg-white" />
                  <div className="h-3 w-5 rounded-full bg-[#FED700]" />
                </div>
                <div className="mb-2 grid grid-cols-12 gap-1.5">
                  <div className="col-span-4 space-y-1 rounded border border-[#EAEAEA] bg-white p-1">
                    <div className="h-2 w-full rounded bg-[#FED700]" />
                    <div className="h-1 w-4/5 rounded bg-slate-200" />
                    <div className="h-1 w-3/5 rounded bg-slate-200" />
                    <div className="h-1 w-4/5 rounded bg-slate-200" />
                  </div>
                  <div className="col-span-8 flex items-center justify-between rounded bg-[#F5F5F5] p-2">
                    <div className="space-y-1">
                      <div className="h-1.5 w-10 rounded bg-[#FED700]" />
                      <div className="h-2 w-16 rounded bg-[#333E48]" />
                      <div className="h-2 w-9 rounded bg-[#FED700]" />
                    </div>
                    <div className="h-9 w-9 rounded-lg border border-[#EAEAEA] bg-white" />
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  <div className="h-5 rounded border-2 border-[#FED700] bg-white" />
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-5 rounded border border-[#EAEAEA] bg-[#FAFAFA]" />
                  ))}
                </div>
                <div className="mt-2 h-2 w-full rounded bg-[#FED700]" />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
              <div className="flex items-center gap-1">
                {['#FED700', '#FFFFFF', '#333E48', '#0062BD'].map((hex) => (
                  <span key={hex} className="h-4 w-4 rounded-full border border-slate-300" style={{ backgroundColor: hex }} />
                ))}
              </div>
              <div onClick={(e) => e.stopPropagation()}>
                <select
                  value={themeAssignments.circuitpro || 'electronics'}
                  onChange={(e) => { assignThemeCategory('circuitpro', e.target.value); toast.success('Theme category updated'); }}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-700 outline-none focus:border-[#FED700]"
                >
                  {themeCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
          </div>
          )}

          {/* Card 12: KASA Atelier (Home Decor & Furniture) */}
          {visibleKasa && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleThemeSwitch('kasa')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleThemeSwitch('kasa');
            }}
            className={`group flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
              activeTheme === 'kasa'
                ? 'border-[#B85D3B] bg-[#F7F3ED] ring-2 ring-[#B85D3B]/30'
                : 'border-slate-200 bg-white hover:border-[#B85D3B]'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-[3px] bg-[#231F1B] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-[#C49B63]">
                      ● Architectural Living
                    </span>
                    {getCatBadge('kasa') && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#E5DDD2] bg-[#FFFDF9] px-2 py-0.5 text-[10px] font-semibold text-[#2A241E]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#B85D3B]" />
                        {getCatBadge('kasa').name}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    KASA Atelier (Home Decor &amp; Furniture)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Scandi-Japandi warm travertine &amp; terracotta editorial house — parallax Ken Burns hero, arch room gallery, interactive Shop-the-Room hotspot pins, welcome popup modal, gallery-first PDP, charred-timber footer &amp; bespoke inner pages.
                  </p>
                </div>
                {activeTheme === 'kasa' ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-[3px] bg-[#B85D3B] px-3 py-1 text-[11px] font-bold text-[#FFFDF9]">
                    <Check className="h-3.5 w-3.5" /> Active
                  </span>
                ) : (
                  <span className="shrink-0 rounded-[3px] border border-[#E5DDD2] bg-[#F7F3ED] px-3 py-1 text-[11px] font-semibold text-[#2A241E] group-hover:border-[#B85D3B] group-hover:bg-[#B85D3B] group-hover:text-white">
                    Activate
                  </span>
                )}
              </div>
              <div className="overflow-hidden rounded-xl border border-[#E5DDD2] bg-[#F7F3ED] p-3">
                <div className="mb-2 flex items-center justify-between border-b border-[#E5DDD2] pb-1.5">
                  <div className="h-1.5 w-8 rounded bg-[#766A5E]/50" />
                  <div className="h-2.5 w-12 rounded bg-[#2A241E]" />
                  <div className="h-1.5 w-8 rounded bg-[#766A5E]/50" />
                </div>
                <div className="mb-2 grid grid-cols-12 gap-2">
                  <div className="col-span-7 h-12 rounded-[3px] bg-[#DDD1C1]" />
                  <div className="col-span-5 flex flex-col justify-center space-y-1">
                    <div className="h-1.5 w-10 rounded bg-[#B85D3B]" />
                    <div className="h-2.5 w-16 rounded bg-[#2A241E]" />
                    <div className="h-2 w-10 rounded bg-[#231F1B]" />
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-6 rounded-t-full border border-[#DDD1C1] bg-[#EFE9DF]" />
                  ))}
                </div>
                <div className="mt-2 h-2.5 w-full rounded bg-[#231F1B]" />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
              <div className="flex items-center gap-1">
                {['#F7F3ED', '#B85D3B', '#5F6F5E', '#231F1B'].map((hex) => (
                  <span key={hex} className="h-4 w-4 rounded-full border border-slate-300" style={{ backgroundColor: hex }} />
                ))}
              </div>
              <div onClick={(e) => e.stopPropagation()}>
                <select
                  value={themeAssignments.kasa || 'home'}
                  onChange={(e) => { assignThemeCategory('kasa', e.target.value); toast.success('Theme category updated'); }}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-700 outline-none focus:border-[#B85D3B]"
                >
                  {themeCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
          </div>
          )}

          {/* Card 13: Folio & Quill (Books & Stationery) */}
          {visibleFolio && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleThemeSwitch('folio')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleThemeSwitch('folio');
            }}
            className={`group flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
              activeTheme === 'folio'
                ? 'border-[#1E3F35] bg-[#F6F1E5] ring-2 ring-[#1E3F35]/25'
                : 'border-slate-200 bg-white hover:border-[#1E3F35]'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-[2px] bg-[#1E3F35] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#E6C380]">
                      ● Literary Classic
                    </span>
                    {getCatBadge('folio') && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#DFD9CC] bg-[#FBF9F4] px-2 py-0.5 text-[10px] font-semibold text-[#1E3F35]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#9B2C2C]" />
                        {getCatBadge('folio').name}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    Folio &amp; Quill (Books &amp; Fine Stationery)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Oxford bookcloth forest &amp; cream rag-paper bookshop — 3D tilted hardcover cards, notched burgundy bookmark ribbons, Look Inside chapter modal, Ledger catalog archive, ruled-paper desk section, Reading Club quotes &amp; Ex-Libris popup.
                  </p>
                </div>
                {activeTheme === 'folio' ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-[2px] bg-[#1E3F35] px-3 py-1 text-[11px] font-bold text-[#E6C380]">
                    <Check className="h-3.5 w-3.5" /> Active
                  </span>
                ) : (
                  <span className="shrink-0 rounded-[2px] border border-[#DFD9CC] bg-[#FBF9F4] px-3 py-1 text-[11px] font-semibold text-[#1E3F35] group-hover:border-[#1E3F35] group-hover:bg-[#1E3F35] group-hover:text-[#E6C380]">
                    Activate
                  </span>
                )}
              </div>
              <div className="overflow-hidden rounded-xl border border-[#B8863B]/60 bg-[#FBF9F4] p-3">
                <div className="mb-2 h-2 w-full rounded-[2px] bg-[#1E3F35]" />
                <div className="mb-2 grid grid-cols-12 gap-2">
                  <div className="col-span-6 space-y-1 p-1">
                    <div className="h-1 w-10 bg-[#9B2C2C]" />
                    <div className="h-2.5 w-20 bg-[#1E3F35]" />
                    <div className="h-2 w-12 bg-[#1E3F35]" />
                  </div>
                  <div className="col-span-6 flex items-end justify-center gap-1 rounded-[2px] border border-[#B8863B]/50 bg-[#F6F1E5] p-1.5">
                    <div className="h-8 w-5 rounded-[1px] bg-[#1E3F35]" />
                    <div className="h-10 w-6 rounded-[1px] bg-[#9B2C2C]" />
                    <div className="h-8 w-5 rounded-[1px] bg-[#B8863B]" />
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-5 rounded-[1px] border border-[#DFD9CC] bg-white" />
                  ))}
                </div>
                <div className="mt-2 h-2 w-full rounded-[2px] bg-[#142B24]" />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px]">
              <div className="flex items-center gap-1">
                {['#1E3F35', '#FBF9F4', '#9B2C2C', '#B8863B'].map((hex) => (
                  <span key={hex} className="h-4 w-4 rounded-full border border-slate-300" style={{ backgroundColor: hex }} />
                ))}
              </div>
              <div onClick={(e) => e.stopPropagation()}>
                <select
                  value={themeAssignments.folio || 'books'}
                  onChange={(e) => { assignThemeCategory('folio', e.target.value); toast.success('Theme category updated'); }}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-700 outline-none focus:border-[#1E3F35]"
                >
                  {themeCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
          </div>
          )}
        </div>
      </div>
      )}

      {/* Dedicated Customizer Switcher Bar — All 13 Storefront Themes */}
      {panelMode === 'customize' && (
      <>
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-indigo-600" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Dedicated Theme Customizer Panels (13 / 13 Ready)
            </h2>
          </div>
          {effectiveCustomizeId !== activeTheme && (
            <button
              type="button"
              onClick={() => handleThemeSwitch(effectiveCustomizeId)}
              className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-indigo-700"
            >
              Activate &ldquo;{CUSTOMIZER_THEME_PILLS.find((p) => p.id === effectiveCustomizeId)?.label}&rdquo;
            </button>
          )}
        </div>
        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
          {CUSTOMIZER_THEME_PILLS.map((pill) => {
            const isSelected = effectiveCustomizeId === pill.id;
            const isLive = activeTheme === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setCustomizeThemeId(pill.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-2xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-white'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full border border-white/60"
                  style={{ backgroundColor: pill.dot }}
                />
                <span>{pill.label}</span>
                {isLive && (
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[9px] font-extrabold uppercase ${
                      isSelected ? 'bg-white/25 text-white' : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    Live
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dedicated Customizer Panels for Default, MegaBazaar, NexTech, VelvetMart, CircuitPro, KASA & Folio */}
      {DEDICATED_CUSTOMIZER_IDS.includes(effectiveCustomizeId) && (
        <DedicatedThemeCustomizer key={effectiveCustomizeId} themeId={effectiveCustomizeId} />
      )}

      {/* Mango Berry Harvest Theme Customizer */}
      {effectiveCustomizeId === 'harvest' && (
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <Palette className="h-5 w-5" style={{ color: hrv.coralColor }} />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Mango Berry Harvest Customizer
                </h2>
                <p className="text-xs text-slate-500">
                  Switch colorful organic gradient presets and edit hero text or sections.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                resetHarvestConfig();
                toast.success('Harvest theme restored to defaults');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Harvest Defaults</span>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {HARVEST_COLOR_PRESETS.map((preset) => {
              const isSelected = hrv.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    applyHarvestColorPreset(preset.id);
                    toast.success(`Applied "${preset.name}"`);
                  }}
                  className={`rounded-xl border-2 p-3 text-left transition ${
                    isSelected ? 'border-indigo-600 bg-indigo-50/40' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div
                    className="h-4 w-full rounded-full"
                    style={{
                      background: `linear-gradient(90deg, ${preset.primaryColor}, ${preset.secondaryColor}, ${preset.accentColor}, ${preset.coralColor})`,
                    }}
                  />
                  <p className="mt-2 text-xs font-bold text-slate-900">{preset.name}</p>
                  <p className="mt-0.5 text-[10.5px] text-slate-500">{preset.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Announcement Bar</label>
              <input
                value={hrv.announcementText || ''}
                onChange={(e) => updateHarvestConfig({ announcementText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Hotline</label>
              <input
                value={hrv.hotlineText || ''}
                onChange={(e) => updateHarvestConfig({ hotlineText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Hero Headline</label>
              <input
                value={hrv.heroTitle || ''}
                onChange={(e) => updateHarvestConfig({ heroTitle: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            {[
              ['showCategories', 'Gradient Categories'],
              ['showPromoTrio', 'Triple Gradient Cards'],
              ['showBenefits', 'Benefits Row'],
            ].map(([key, label]) => (
              <label
                key={key}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <input
                  type="checkbox"
                  checked={hrv[key] !== false}
                  onChange={(e) => updateHarvestConfig({ [key]: e.target.checked })}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Citrus Meadow Dedicated Studio Customizer */}
      {effectiveCustomizeId === 'citrus' && (
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <Palette className="h-5 w-5 shrink-0" style={{ color: ctr.primaryColor }} />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Citrus Meadow Studio Customizer
                </h2>
                <p className="text-xs text-slate-500">
                  Header, Footer, Archive Page, Single Product &amp; Homepage — edit every part from one panel.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={openingCitrusBuilder}
                onClick={handleOpenCitrusVisualBuilder}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#5F9C3F] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#45782B] disabled:opacity-60"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>{openingCitrusBuilder ? 'Opening...' : 'Homepage Builder'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  resetCitrusConfig();
                  toast.success('Citrus Meadow restored to defaults');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Dedicated Section Tabs */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {[
              { id: 'home', label: 'Colors & Home' },
              { id: 'header', label: 'Header' },
              { id: 'footer', label: 'Footer' },
              { id: 'archive', label: 'Archive / Shop' },
              { id: 'product', label: 'Single Product' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCitrusTab(tab.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  citrusTab === tab.id
                    ? 'text-white shadow-xs'
                    : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
                style={
                  citrusTab === tab.id
                    ? { backgroundColor: ctr.primaryColor || '#5F9C3F' }
                    : undefined
                }
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab 1: Colors & Homepage */}
          {citrusTab === 'home' && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {CITRUS_COLOR_PRESETS.map((preset) => {
                  const isSelected = ctr.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        applyCitrusColorPreset(preset.id);
                        toast.success(`Applied "${preset.name}"`);
                      }}
                      className={`rounded-xl border-2 p-3 text-left transition ${
                        isSelected ? 'border-indigo-600 bg-indigo-50/40' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        {[preset.primaryColor, preset.secondaryColor, preset.accentColor, preset.sunColor, preset.glowColor].map(
                          (hex) => (
                            <span
                              key={hex}
                              className="h-4 w-4 rounded-full border border-slate-300"
                              style={{ backgroundColor: hex }}
                            />
                          )
                        )}
                      </div>
                      <p className="mt-2 text-xs font-bold text-slate-900">{preset.name}</p>
                      <p className="mt-0.5 text-[10.5px] text-slate-500">{preset.desc}</p>
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Hero Eyebrow</label>
                  <input
                    value={ctr.heroEyebrow || ''}
                    onChange={(e) => updateCitrusConfig({ heroEyebrow: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Hero Badge Text</label>
                  <input
                    value={ctr.heroBadgeText || ''}
                    onChange={(e) => updateCitrusConfig({ heroBadgeText: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Hero Headline</label>
                  <input
                    value={ctr.heroTitle || ''}
                    onChange={(e) => updateCitrusConfig({ heroTitle: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Hero Subtitle</label>
                  <textarea
                    rows={2}
                    value={ctr.heroSubtitle || ''}
                    onChange={(e) => updateCitrusConfig({ heroSubtitle: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Ticker Strip Text</label>
                  <input
                    value={ctr.tickerText || ''}
                    onChange={(e) => updateCitrusConfig({ tickerText: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                {[
                  ['showTicker', 'Honey-Gold Ticker'],
                  ['showCategories', 'Market Categories'],
                  ['showPromoCards', 'Dual Promo Cards'],
                  ['showGuarantees', 'Guarantee Strip'],
                ].map(([key, label]) => (
                  <label
                    key={key}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={ctr[key] !== false}
                      onChange={(e) => updateCitrusConfig({ [key]: e.target.checked })}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Tab 2: Header */}
          {citrusTab === 'header' && (
            <div className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Announcement Strip Text</label>
                  <input
                    value={ctr.announcementText || ''}
                    onChange={(e) => updateCitrusConfig({ announcementText: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Hotline Number</label>
                  <input
                    value={ctr.hotlineText || ''}
                    onChange={(e) => updateCitrusConfig({ hotlineText: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Brand Subtitle</label>
                  <input
                    value={ctr.brandSubtitle ?? ''}
                    onChange={(e) => updateCitrusConfig({ brandSubtitle: e.target.value })}
                    placeholder="Fresh Organic Market"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Search Placeholder</label>
                  <input
                    value={ctr.searchPlaceholder || ''}
                    onChange={(e) => updateCitrusConfig({ searchPlaceholder: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Header CTA Button Label</label>
                  <input
                    value={ctr.headerCtaLabel ?? ''}
                    onChange={(e) => updateCitrusConfig({ headerCtaLabel: e.target.value })}
                    placeholder="Honey Deals"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Header CTA Link URL</label>
                  <input
                    value={ctr.headerCtaUrl || ''}
                    onChange={(e) => updateCitrusConfig({ headerCtaUrl: e.target.value })}
                    placeholder="/campaigns"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Logo Height ({Number(ctr.logoMaxHeight) || 36}px)
                  </label>
                  <input
                    type="range"
                    min={24}
                    max={64}
                    step={2}
                    value={Number(ctr.logoMaxHeight) || 36}
                    onChange={(e) => updateCitrusConfig({ logoMaxHeight: Number(e.target.value) })}
                    className="w-full accent-[#5F9C3F]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                {[
                  ['showAnnouncementBar', 'Show Announcement Bar'],
                  ['showHotline', 'Show Hotline Number'],
                  ['showCategoryStrip', 'Show Category Strip'],
                  ['showBrandTextWithLogo', 'Show Store Name Next to Logo'],
                ].map(([key, label]) => (
                  <label
                    key={key}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={ctr[key] !== false}
                      onChange={(e) => updateCitrusConfig({ [key]: e.target.checked })}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Tab 3: Footer */}
          {citrusTab === 'footer' && (
            <div className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Footer Description</label>
                  <textarea
                    rows={2}
                    value={ctr.footerDescription ?? ''}
                    onChange={(e) => updateCitrusConfig({ footerDescription: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Column 1 Title</label>
                  <input
                    value={ctr.footerCol1Title || ''}
                    onChange={(e) => updateCitrusConfig({ footerCol1Title: e.target.value })}
                    placeholder="Market"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Column 2 Title</label>
                  <input
                    value={ctr.footerCol2Title || ''}
                    onChange={(e) => updateCitrusConfig({ footerCol2Title: e.target.value })}
                    placeholder="Account"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Column 3 Title</label>
                  <input
                    value={ctr.footerCol3Title || ''}
                    onChange={(e) => updateCitrusConfig({ footerCol3Title: e.target.value })}
                    placeholder="Guarantee"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Bottom Tagline</label>
                  <input
                    value={ctr.footerTagline ?? ''}
                    onChange={(e) => updateCitrusConfig({ footerTagline: e.target.value })}
                    placeholder="Fresh · Natural · Joyfully Pure"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Guarantee Line 1</label>
                  <input
                    value={ctr.footerGuarantee1 || ''}
                    onChange={(e) => updateCitrusConfig({ footerGuarantee1: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Guarantee Line 2</label>
                  <input
                    value={ctr.footerGuarantee2 || ''}
                    onChange={(e) => updateCitrusConfig({ footerGuarantee2: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                {[
                  ['showFooterLogo', 'Show Site Logo in Footer'],
                  ['showFooterHotline', 'Show Hotline in Footer'],
                ].map(([key, label]) => (
                  <label
                    key={key}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={ctr[key] !== false}
                      onChange={(e) => updateCitrusConfig({ [key]: e.target.checked })}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Tab 4: Archive / Shop Page */}
          {citrusTab === 'archive' && (
            <div className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Archive Heading</label>
                  <input
                    value={ctr.archiveTitle || ''}
                    onChange={(e) => updateCitrusConfig({ archiveTitle: e.target.value })}
                    placeholder="All Fresh Items"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Archive Subtitle</label>
                  <input
                    value={ctr.archiveSubtitle || ''}
                    onChange={(e) => updateCitrusConfig({ archiveSubtitle: e.target.value })}
                    placeholder="ready for fast delivery"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">&ldquo;All&rdquo; Category Chip Label</label>
                  <input
                    value={ctr.archiveAllChipLabel || ''}
                    onChange={(e) => updateCitrusConfig({ archiveAllChipLabel: e.target.value })}
                    placeholder="All Fresh"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Desktop Product Grid Columns</label>
                  <div className="flex gap-2">
                    {[2, 3, 4, 5].map((cols) => (
                      <button
                        key={cols}
                        type="button"
                        onClick={() => updateCitrusConfig({ archiveColumns: cols })}
                        className={`flex-1 rounded-lg border py-2 text-xs font-bold transition ${
                          (Number(ctr.archiveColumns) || 4) === cols
                            ? 'border-[#5F9C3F] bg-[#EFF5E8] text-[#1F3314]'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {cols} Col
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={ctr.archiveShowCategoryChips !== false}
                  onChange={(e) => updateCitrusConfig({ archiveShowCategoryChips: e.target.checked })}
                />
                <span>Show Category Filter Chips Strip</span>
              </label>
            </div>
          )}

          {/* Tab 5: Single Product Page */}
          {citrusTab === 'product' && (
            <div className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Optional Top Promo Note (above product)</label>
                  <input
                    value={ctr.productBannerNote || ''}
                    onChange={(e) => updateCitrusConfig({ productBannerNote: e.target.value })}
                    placeholder="e.g., Free delivery on orders over ৳1,500 today!"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Delivery Trust Badge</label>
                  <input
                    value={ctr.productDeliveryBadge || ''}
                    onChange={(e) => updateCitrusConfig({ productDeliveryBadge: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Purity / Quality Badge</label>
                  <input
                    value={ctr.productPurityBadge || ''}
                    onChange={(e) => updateCitrusConfig({ productPurityBadge: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">Payment / COD Badge</label>
                  <input
                    value={ctr.productCodBadge || ''}
                    onChange={(e) => updateCitrusConfig({ productCodBadge: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={ctr.productShowTrustStrip !== false}
                  onChange={(e) => updateCitrusConfig({ productShowTrustStrip: e.target.checked })}
                />
                <span>Show Citrus Trust &amp; Guarantee Strip on Product Page</span>
              </label>
            </div>
          )}
        </div>
      )}

      {/* Botanica Mint Theme Customizer */}
      {effectiveCustomizeId === 'mint' && (
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <Palette className="h-5 w-5" style={{ color: mnt.accentColor }} />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Botanica Mint Theme Customizer
                </h2>
                <p className="text-xs text-slate-500">
                  Choose a greenish-tint palette and customize hero copy, announcement bar, and sections.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                resetMintConfig();
                toast.success('Botanica Mint theme restored to defaults');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Mint Defaults</span>
            </button>
          </div>

          <div>
            <p className="mb-2.5 text-xs font-bold text-slate-700">Greenish-Tint Palette</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {MINT_COLOR_PRESETS.map((preset) => {
                const isSelected = mnt.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      applyMintColorPreset(preset.id);
                      toast.success(`Applied "${preset.name}" palette`);
                    }}
                    className={`rounded-xl border-2 p-3 text-left transition ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/40'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {[preset.canvasColor, preset.tintColor, preset.accentColor, preset.primaryColor].map(
                        (hex, i) => (
                          <span
                            key={`${hex}-${i}`}
                            className="h-4 w-4 rounded-full border border-slate-300"
                            style={{ backgroundColor: hex }}
                          />
                        )
                      )}
                    </div>
                    <p className="mt-2 text-xs font-bold text-slate-900">{preset.name}</p>
                    <p className="mt-0.5 text-[10.5px] text-slate-500">{preset.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Announcement Strip
              </label>
              <input
                value={mnt.announcementText || ''}
                onChange={(e) => updateMintConfig({ announcementText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Hero Eyebrow
              </label>
              <input
                value={mnt.heroEyebrow || ''}
                onChange={(e) => updateMintConfig({ heroEyebrow: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Hero Headline
              </label>
              <input
                value={mnt.heroTitle || ''}
                onChange={(e) => updateMintConfig({ heroTitle: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Hero Subtitle
              </label>
              <textarea
                rows={2}
                value={mnt.heroSubtitle || ''}
                onChange={(e) => updateMintConfig({ heroSubtitle: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            {[
              ['showCategories', 'Circular Categories'],
              ['showSpotlight', 'Botanical Spotlight'],
              ['showBenefits', 'Benefits Row'],
            ].map(([key, label]) => (
              <label
                key={key}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <input
                  type="checkbox"
                  checked={mnt[key] !== false}
                  onChange={(e) => updateMintConfig({ [key]: e.target.checked })}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Pure Harvest Organic Theme Customizer */}
      {effectiveCustomizeId === 'organic' && (
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <Palette className="h-5 w-5" style={{ color: org.primaryColor }} />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Pure Harvest Organic Theme Customizer
                </h2>
                <p className="text-xs text-slate-500">
                  Pick an earthy color palette, update hotline, announcement bar, hero copy, and toggle homepage sections.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                resetOrganicConfig();
                toast.success('Organic theme restored to defaults');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Organic Defaults</span>
            </button>
          </div>

          <div>
            <p className="mb-2.5 text-xs font-bold text-slate-700">Organic Color Palette</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {ORGANIC_COLOR_PRESETS.map((preset) => {
                const isSelected = org.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      applyOrganicColorPreset(preset.id);
                      toast.success(`Applied "${preset.name}" palette`);
                    }}
                    className={`rounded-xl border-2 p-3 text-left transition ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/40'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {[preset.canvasColor, preset.tintColor, preset.primaryColor, preset.accentColor].map(
                        (hex, i) => (
                          <span
                            key={`${hex}-${i}`}
                            className="h-4 w-4 rounded-full border border-slate-300"
                            style={{ backgroundColor: hex }}
                          />
                        )
                      )}
                    </div>
                    <p className="mt-2 text-xs font-bold text-slate-900">{preset.name}</p>
                    <p className="mt-0.5 text-[10.5px] text-slate-500">{preset.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Top Announcement Text
              </label>
              <input
                value={org.announcementText || ''}
                onChange={(e) => updateOrganicConfig({ announcementText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Hotline Number
              </label>
              <input
                value={org.hotlineText || ''}
                onChange={(e) => updateOrganicConfig({ hotlineText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Hero Eyebrow Badge
              </label>
              <input
                value={org.heroEyebrow || ''}
                onChange={(e) => updateOrganicConfig({ heroEyebrow: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Hero Button Text
              </label>
              <input
                value={org.heroPrimaryCta || ''}
                onChange={(e) => updateOrganicConfig({ heroPrimaryCta: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Hero Headline
              </label>
              <input
                value={org.heroTitle || ''}
                onChange={(e) => updateOrganicConfig({ heroTitle: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Hero Subtitle
              </label>
              <textarea
                rows={2}
                value={org.heroSubtitle || ''}
                onChange={(e) => updateOrganicConfig({ heroSubtitle: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            {[
              ['showTrustBar', '4-Pillar Trust Bar'],
              ['showCategories', 'Shop by Category'],
              ['showCombos', 'Family Combo Banners'],
              ['showPurityStory', 'Purity Promise Story'],
            ].map(([key, label]) => (
              <label
                key={key}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <input
                  type="checkbox"
                  checked={org[key] !== false}
                  onChange={(e) => updateOrganicConfig({ [key]: e.target.checked })}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Atelier Fashion Theme Customizer */}
      {effectiveCustomizeId === 'fashion' && (
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <Palette className="h-5 w-5" style={{ color: fsh.accentColor }} />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Atelier Fashion &amp; Lifestyle Customizer
                </h2>
                <p className="text-xs text-slate-500">
                  Choose an editorial palette, customize hero headlines, ticker text, and section visibility.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                resetFashionConfig();
                toast.success('Fashion theme restored to defaults');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Fashion Defaults</span>
            </button>
          </div>

          {/* 4 Editorial Color Presets */}
          <div>
            <p className="mb-2.5 text-xs font-bold text-slate-700">Editorial Color Palette</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {FASHION_COLOR_PRESETS.map((preset) => {
                const isSelected = fsh.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      applyFashionColorPreset(preset.id);
                      toast.success(`Applied "${preset.name}" palette`);
                    }}
                    className={`rounded-xl border-2 p-3 text-left transition ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/40'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {[preset.canvasColor, preset.tintColor, preset.accentColor, preset.inkColor].map(
                        (hex, i) => (
                          <span
                            key={`${hex}-${i}`}
                            className="h-4 w-4 rounded-full border border-slate-300"
                            style={{ backgroundColor: hex }}
                          />
                        )
                      )}
                    </div>
                    <p className="mt-2 text-xs font-bold text-slate-900">{preset.name}</p>
                    <p className="mt-0.5 text-[10.5px] text-slate-500">{preset.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hero Copy & Ticker */}
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Hero Eyebrow
              </label>
              <input
                value={fsh.heroEyebrow || ''}
                onChange={(e) => updateFashionConfig({ heroEyebrow: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Hero Primary Button Text
              </label>
              <input
                value={fsh.heroPrimaryCta || ''}
                onChange={(e) => updateFashionConfig({ heroPrimaryCta: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Hero Headline
              </label>
              <input
                value={fsh.heroTitle || ''}
                onChange={(e) => updateFashionConfig({ heroTitle: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Hero Subtitle
              </label>
              <textarea
                rows={2}
                value={fsh.heroSubtitle || ''}
                onChange={(e) => updateFashionConfig({ heroSubtitle: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Scrolling Style Ticker Text
              </label>
              <input
                value={fsh.marqueeText || ''}
                onChange={(e) => updateFashionConfig({ marqueeText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Section Visibility Toggles */}
          <div className="flex flex-wrap gap-3 pt-1">
            {[
              ['showMarquee', 'Style Ticker'],
              ['showCategories', 'Curated Categories'],
              ['showLookbook', 'Dual Lookbook'],
              ['showStoryBanner', 'Brand Story Split'],
              ['showTrustBar', 'Craftsmanship Trust Bar'],
            ].map(([key, label]) => (
              <label
                key={key}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <input
                  type="checkbox"
                  checked={fsh[key] !== false}
                  onChange={(e) => updateFashionConfig({ [key]: e.target.checked })}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Marketplace Theme Customizer Studio */}
      {effectiveCustomizeId === 'marketplace' && (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-5 w-5 text-indigo-600" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Marketplace Theme Customizer Studio
                </h2>
                {activeTheme !== 'marketplace' && (
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200">
                    Currently Inactive (Click &ldquo;Marketplace Pro&rdquo; above to go live)
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Customize colors, header style, search bar, homepage sections, product density, and promotional banners
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetMarketplace}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Marketplace Defaults</span>
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
          {CUSTOMIZER_TABS.map((t) => {
            const Icon = t.icon;
            const isAct = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:flex-none ${
                  isAct
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* SUB-TAB 1: COLORS & STYLE */}
        {subTab === 'palette' && (
          <div className="space-y-6">
            <div>
              <label className="mb-2 block text-xs font-bold text-slate-800">
                1-Click Marketplace Color Presets
              </label>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {MARKETPLACE_COLOR_PRESETS.map((preset) => {
                  const selected = mp.presetId === preset.id && mp.primaryColor === preset.primaryColor;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        applyMarketplaceColorPreset(preset.id);
                        toast.success(`Applied "${preset.name}" palette`);
                      }}
                      className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-600'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                            style={{ backgroundColor: preset.primaryColor }}
                          />
                          <span className="truncate text-xs font-bold text-slate-900">
                            {preset.name}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500">{preset.desc}</p>
                      </div>
                      {selected && <Check className="h-4 w-4 shrink-0 text-indigo-600" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Color Pickers */}
            <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { key: 'primaryColor', label: 'Primary Accent Color' },
                { key: 'primaryDarkColor', label: 'Hover / Deep Accent' },
                { key: 'tintColor', label: 'Soft Highlight Tint' },
                { key: 'canvasColor', label: 'Page Background' },
              ].map((c) => (
                <div key={c.key}>
                  <label className="mb-1 block text-[11px] font-bold text-slate-700">
                    {c.label}
                  </label>
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5">
                    <input
                      type="color"
                      value={mp[c.key] || '#EA580C'}
                      onChange={(e) =>
                        updateMarketplaceConfig({ [c.key]: e.target.value, presetId: 'custom' })
                      }
                      className="h-7 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <input
                      type="text"
                      value={mp[c.key] || ''}
                      onChange={(e) =>
                        updateMarketplaceConfig({ [c.key]: e.target.value, presetId: 'custom' })
                      }
                      className="w-full font-mono text-xs uppercase text-slate-800 outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Header Style, Typography, Container & Corners */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Header Color Style
                </label>
                <CustomSelect
                  value={mp.headerStyle}
                  onChange={(val) => updateMarketplaceConfig({ headerStyle: val })}
                  options={[
                    { value: 'white', label: 'Clean White Header' },
                    { value: 'brand', label: 'Full Brand Accent Header' },
                    { value: 'dark', label: 'Sleek Dark Navy Header' },
                  ]}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Heading Font Style
                </label>
                <CustomSelect
                  value={mp.headingFont}
                  onChange={(val) => updateMarketplaceConfig({ headingFont: val })}
                  options={[
                    { value: 'sans', label: 'Modern Sans-Serif (Plus Jakarta)' },
                    { value: 'serif', label: 'Editorial Serif (Playfair)' },
                  ]}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Page Container Width
                </label>
                <CustomSelect
                  value={mp.containerWidth}
                  onChange={(val) => updateMarketplaceConfig({ containerWidth: val })}
                  options={[
                    { value: 'wide', label: 'Wide Marketplace (1400px)' },
                    { value: 'standard', label: 'Standard (1280px)' },
                  ]}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Product Card Corners
                </label>
                <CustomSelect
                  value={mp.cardRadius}
                  onChange={(val) => updateMarketplaceConfig({ cardRadius: val })}
                  options={[
                    { value: 'compact', label: 'Compact (8px)' },
                    { value: 'modern', label: 'Modern (12px)' },
                    { value: 'soft', label: 'Soft Rounded (16px)' },
                  ]}
                />
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 2: HEADER & SEARCH */}
        {subTab === 'header' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={mp.showTopUtilityBar !== false}
                  onChange={(e) =>
                    updateMarketplaceConfig({ showTopUtilityBar: e.target.checked })
                  }
                />
                Show Top Dark Utility Bar (Hotline &amp; Quick Links)
              </label>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={mp.showSearchCategorySelect !== false}
                  onChange={(e) =>
                    updateMarketplaceConfig({ showSearchCategorySelect: e.target.checked })
                  }
                />
                Show Category Dropdown inside Search Bar
              </label>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={mp.showAllCategoriesMenu !== false}
                  onChange={(e) =>
                    updateMarketplaceConfig({ showAllCategoriesMenu: e.target.checked })
                  }
                />
                Show &ldquo;All Categories&rdquo; Flyout Menu Button
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Customer Care Hotline Text
                </label>
                <input
                  type="text"
                  value={mp.hotlineText || ''}
                  onChange={(e) => updateMarketplaceConfig({ hotlineText: e.target.value })}
                  placeholder="+880 1700-000000"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Right Navigation Promo Pill
                </label>
                <input
                  type="text"
                  value={mp.navRightBadgeText || ''}
                  onChange={(e) => updateMarketplaceConfig({ navRightBadgeText: e.target.value })}
                  placeholder="Free Delivery Over ৳2,500"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Top Utility Bar Announcement Text
                </label>
                <input
                  type="text"
                  value={mp.utilityPromoText || ''}
                  onChange={(e) => updateMarketplaceConfig({ utilityPromoText: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Search Input Placeholder
                </label>
                <input
                  type="text"
                  value={mp.searchPlaceholder || ''}
                  onChange={(e) => updateMarketplaceConfig({ searchPlaceholder: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Popular Search Keywords (Comma separated)
                </label>
                <input
                  type="text"
                  value={mp.popularKeywords || ''}
                  onChange={(e) => updateMarketplaceConfig({ popularKeywords: e.target.value })}
                  placeholder="Headphones, Smart Watch, Hoodie, Sneakers"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 3: HOMEPAGE SECTIONS & PRODUCT GRID */}
        {subTab === 'layout' && (
          <div className="space-y-6">
            <div>
              <p className="mb-2.5 text-xs font-bold text-slate-800">
                Marketplace Homepage Sections Visibility
              </p>
              <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { key: 'showHeroCategorySidebar', label: 'Hero Left Department Menu' },
                  { key: 'showHeroSidePromos', label: 'Hero Right Promo Cards (2x)' },
                  { key: 'showTrustBar', label: '4-Badge Service Guarantees Bar' },
                  { key: 'showFlashDealsSection', label: 'Flash Deals & Countdown Strip' },
                  { key: 'showCategoryGrid', label: 'Dense Category Tiles Grid' },
                  { key: 'showMidPromoBanners', label: 'Mid-Page Dual Wide Banners' },
                  { key: 'showBestSellersSection', label: 'Best Selling Products Shelf' },
                  { key: 'showNewArrivalsSection', label: 'Just For You Filtered Catalog' },
                ].map((sec) => (
                  <label
                    key={sec.key}
                    className="flex items-center gap-2 rounded-lg bg-white p-2.5 text-xs font-semibold text-slate-700 border border-slate-200/80"
                  >
                    <input
                      type="checkbox"
                      checked={mp[sec.key] !== false}
                      onChange={(e) => updateMarketplaceConfig({ [sec.key]: e.target.checked })}
                    />
                    <span>{sec.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Product Grid & Card Controls */}
            <div className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Desktop Product Columns
                </label>
                <CustomSelect
                  value={mp.desktopColumns || 5}
                  onChange={(val) => updateMarketplaceConfig({ desktopColumns: Number(val) })}
                  options={[
                    { value: 4, label: '4 Columns per Row' },
                    { value: 5, label: '5 Columns per Row (Recommended)' },
                    { value: 6, label: '6 Columns Ultra-Dense' },
                  ]}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Card Action Buttons
                </label>
                <CustomSelect
                  value={mp.cardActionStyle || 'dual'}
                  onChange={(val) => updateMarketplaceConfig({ cardActionStyle: val })}
                  options={[
                    { value: 'dual', label: 'Dual: Cart + Buy Now' },
                    { value: 'add-only', label: 'Full-Width Add to Cart' },
                    { value: 'icon', label: 'Compact Stock + Cart Icon' },
                  ]}
                />
              </div>

              <div className="flex flex-col justify-center gap-2 sm:col-span-2">
                <span className="text-xs font-bold text-slate-700">Card Metadata Badges</span>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={mp.showDiscountBadge !== false}
                      onChange={(e) =>
                        updateMarketplaceConfig({ showDiscountBadge: e.target.checked })
                      }
                    />
                    Discount % Ribbon
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={mp.showRatingStars !== false}
                      onChange={(e) =>
                        updateMarketplaceConfig({ showRatingStars: e.target.checked })
                      }
                    />
                    Star Ratings
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={mp.showSoldCount !== false}
                      onChange={(e) =>
                        updateMarketplaceConfig({ showSoldCount: e.target.checked })
                      }
                    />
                    Sold Count
                  </label>
                </div>
              </div>
            </div>

            {/* Flash Deals Shelf Text & Fallback Timer */}
            <div className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Flash Deals Shelf Title
                </label>
                <input
                  type="text"
                  value={mp.flashDealsTitle || ''}
                  onChange={(e) => updateMarketplaceConfig({ flashDealsTitle: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Flash Deals Subtitle
                </label>
                <input
                  type="text"
                  value={mp.flashDealsSubtitle || ''}
                  onChange={(e) =>
                    updateMarketplaceConfig({ flashDealsSubtitle: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Fallback Flash Countdown End
                </label>
                <CustomDateTimePicker
                  value={mp.flashDealsEndsAt || ''}
                  onChange={(val) => updateMarketplaceConfig({ flashDealsEndsAt: val })}
                />
              </div>
            </div>

            {/* 4 Trust Badges Editor */}
            <div>
              <p className="mb-2 text-xs font-bold text-slate-800">
                Service &amp; Trust Badges (4 Items)
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {(mp.trustBadges || []).slice(0, 4).map((badge, idx) => (
                  <div
                    key={badge.id || idx}
                    className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
                  >
                    <input
                      type="text"
                      value={badge.title || ''}
                      onChange={(e) =>
                        updateMarketplaceTrustBadge(idx, { title: e.target.value })
                      }
                      placeholder="Badge Title"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold outline-none"
                    />
                    <input
                      type="text"
                      value={badge.subtitle || ''}
                      onChange={(e) =>
                        updateMarketplaceTrustBadge(idx, { subtitle: e.target.value })
                      }
                      placeholder="Badge Subtitle"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 4: PROMO BANNERS */}
        {subTab === 'banners' && (
          <div className="space-y-6">
            <div>
              <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                Hero Right-Side Promo Cards (2 Stacked Cards Next to Main Slider)
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                {(mp.sidePromos || []).slice(0, 2).map((promo, idx) => (
                  <div
                    key={promo.id || idx}
                    className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        Hero Side Card #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPromoMediaTarget({ type: 'side', idx })}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Images className="h-3 w-3" />
                          <span>Gallery</span>
                        </button>
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-600">
                          <Upload className="h-3 w-3" />
                          <span>
                            {uploadingTarget === `side-${idx}` ? 'Uploading...' : 'Upload Image'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handlePromoUpload(e, 'side', idx)}
                          />
                        </label>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={promo.imageUrl || ''}
                      onChange={(e) =>
                        updateMarketplaceSidePromo(idx, { imageUrl: e.target.value })
                      }
                      placeholder="Image URL"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={promo.badge || ''}
                        onChange={(e) =>
                          updateMarketplaceSidePromo(idx, { badge: e.target.value })
                        }
                        placeholder="Badge (e.g. MEGA DEAL)"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                      <input
                        type="text"
                        value={promo.ctaText || ''}
                        onChange={(e) =>
                          updateMarketplaceSidePromo(idx, { ctaText: e.target.value })
                        }
                        placeholder="CTA (Shop Now)"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                    </div>
                    <input
                      type="text"
                      value={promo.title || ''}
                      onChange={(e) =>
                        updateMarketplaceSidePromo(idx, { title: e.target.value })
                      }
                      placeholder="Card Title"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={promo.subtitle || ''}
                        onChange={(e) =>
                          updateMarketplaceSidePromo(idx, { subtitle: e.target.value })
                        }
                        placeholder="Short Subtitle"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                      <input
                        type="text"
                        value={promo.linkUrl || ''}
                        onChange={(e) =>
                          updateMarketplaceSidePromo(idx, { linkUrl: e.target.value })
                        }
                        placeholder="Link (/category/...)"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                Mid-Page Dual Wide Promotional Banners
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                {(mp.midBanners || []).slice(0, 2).map((banner, idx) => (
                  <div
                    key={banner.id || idx}
                    className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        Mid-Page Banner #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPromoMediaTarget({ type: 'mid', idx })}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Images className="h-3 w-3" />
                          <span>Gallery</span>
                        </button>
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-600">
                          <Upload className="h-3 w-3" />
                          <span>
                            {uploadingTarget === `mid-${idx}` ? 'Uploading...' : 'Upload Image'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handlePromoUpload(e, 'mid', idx)}
                          />
                        </label>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={banner.imageUrl || ''}
                      onChange={(e) =>
                        updateMarketplaceMidBanner(idx, { imageUrl: e.target.value })
                      }
                      placeholder="Banner Image URL"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={banner.eyebrow || ''}
                        onChange={(e) =>
                          updateMarketplaceMidBanner(idx, { eyebrow: e.target.value })
                        }
                        placeholder="Eyebrow Tag"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                      <input
                        type="text"
                        value={banner.ctaText || ''}
                        onChange={(e) =>
                          updateMarketplaceMidBanner(idx, { ctaText: e.target.value })
                        }
                        placeholder="CTA Label"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                    </div>
                    <input
                      type="text"
                      value={banner.title || ''}
                      onChange={(e) =>
                        updateMarketplaceMidBanner(idx, { title: e.target.value })
                      }
                      placeholder="Banner Headline"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={banner.subtitle || ''}
                        onChange={(e) =>
                          updateMarketplaceMidBanner(idx, { subtitle: e.target.value })
                        }
                        placeholder="Subtitle"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                      <input
                        type="text"
                        value={banner.linkUrl || ''}
                        onChange={(e) =>
                          updateMarketplaceMidBanner(idx, { linkUrl: e.target.value })
                        }
                        placeholder="Target URL (/campaigns)"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
      )}
      </>
      )}

      <MediaPickerModal
        open={Boolean(promoMediaTarget)}
        onClose={() => setPromoMediaTarget(null)}
        title="Select Banner Image from Gallery"
        onSelect={(url) => {
          if (promoMediaTarget?.type === 'side') {
            updateMarketplaceSidePromo(promoMediaTarget.idx, { imageUrl: url });
          } else if (promoMediaTarget?.type === 'mid') {
            updateMarketplaceMidBanner(promoMediaTarget.idx, { imageUrl: url });
          }
          setPromoMediaTarget(null);
        }}
      />
    </div>
  );
}
