import { useState } from 'react';
import {
  Check,
  Palette,
  Store,
  Sparkles,
  Sliders,
  LayoutGrid,
  Image as ImageIcon,
  Upload,
  RotateCcw,
  ExternalLink,
  Search,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { useAdminMockStore } from '../../../store/adminMockStore';
import {
  DEFAULT_MARKETPLACE_CONFIG,
  MARKETPLACE_COLOR_PRESETS,
} from '../../../utils/siteThemeDefaults';
import { useConfirm } from '../../../components/common/ConfirmDialog';

const CUSTOMIZER_TABS = [
  { id: 'palette', label: 'Colors & Style', icon: Palette },
  { id: 'header', label: 'Header & Search', icon: Search },
  { id: 'layout', label: 'Homepage & Grid', icon: LayoutGrid },
  { id: 'banners', label: 'Promo Banners', icon: ImageIcon },
];

export function SiteThemeCustomizerPanel() {
  const { confirm } = useConfirm();
  const siteThemeConfig = useAdminMockStore((s) => s.siteThemeConfig);
  const setActiveSiteTheme = useAdminMockStore((s) => s.setActiveSiteTheme);
  const updateMarketplaceConfig = useAdminMockStore((s) => s.updateMarketplaceConfig);
  const applyMarketplaceColorPreset = useAdminMockStore((s) => s.applyMarketplaceColorPreset);
  const updateMarketplaceSidePromo = useAdminMockStore((s) => s.updateMarketplaceSidePromo);
  const updateMarketplaceMidBanner = useAdminMockStore((s) => s.updateMarketplaceMidBanner);
  const updateMarketplaceTrustBadge = useAdminMockStore((s) => s.updateMarketplaceTrustBadge);
  const resetMarketplaceConfig = useAdminMockStore((s) => s.resetMarketplaceConfig);

  const activeTheme = siteThemeConfig?.activeTheme || 'default';
  const mp = siteThemeConfig?.marketplace || DEFAULT_MARKETPLACE_CONFIG;

  const [subTab, setSubTab] = useState('palette');
  const [uploadingTarget, setUploadingTarget] = useState(null);

  const handleThemeSwitch = (themeId) => {
    setActiveSiteTheme(themeId);
    toast.success(
      themeId === 'marketplace'
        ? 'Activated Marketplace Pro Theme across the storefront!'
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
      {/* Site-Wide Theme Selector */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Store className="h-5 w-5 text-indigo-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Global Website Theme Selector (সাইট থিম নির্বাচন)
              </h2>
              <p className="text-xs text-slate-500">
                Switch the entire storefront between the signature Default Boutique look and the high-density Marketplace Pro theme
              </p>
            </div>
          </div>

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

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {/* Card 1: Default Boutique Theme */}
          <button
            type="button"
            onClick={() => handleThemeSwitch('default')}
            className={`group flex flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
              activeTheme === 'default'
                ? 'border-indigo-600 bg-indigo-50/35 ring-2 ring-indigo-600/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F9EEF1] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#A44259]">
                    <Sparkles className="h-3 w-3" /> Default Theme
                  </span>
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

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px]">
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
              <span className="font-semibold text-slate-600">Boutique Layout</span>
            </div>
          </button>

          {/* Card 2: Marketplace Pro Theme */}
          <button
            type="button"
            onClick={() => handleThemeSwitch('marketplace')}
            className={`group flex flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
              activeTheme === 'marketplace'
                ? 'border-indigo-600 bg-indigo-50/35 ring-2 ring-indigo-600/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span
                    style={{ backgroundColor: mp.tintColor, color: mp.primaryColor }}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                  >
                    <Store className="h-3 w-3" /> Marketplace Theme
                  </span>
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

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px]">
              <div className="flex items-center gap-1.5">
                {[mp.canvasColor, '#FFFFFF', mp.primaryColor, mp.inkColor].map((hex, i) => (
                  <span
                    key={`${hex}-${i}`}
                    className="h-4 w-4 rounded-full border border-slate-300"
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <span className="ml-1 font-medium text-slate-500">Custom Palette &amp; Presets</span>
              </div>
              <span className="font-semibold text-indigo-600">{mp.desktopColumns}-Col Dense Grid</span>
            </div>
          </button>
        </div>
      </div>

      {/* Marketplace Theme Customizer Studio */}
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
                <select
                  value={mp.headerStyle}
                  onChange={(e) => updateMarketplaceConfig({ headerStyle: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none"
                >
                  <option value="white">Clean White Header</option>
                  <option value="brand">Full Brand Accent Header</option>
                  <option value="dark">Sleek Dark Navy Header</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Heading Font Style
                </label>
                <select
                  value={mp.headingFont}
                  onChange={(e) => updateMarketplaceConfig({ headingFont: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none"
                >
                  <option value="sans">Modern Sans-Serif (Plus Jakarta)</option>
                  <option value="serif">Editorial Serif (Playfair)</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Page Container Width
                </label>
                <select
                  value={mp.containerWidth}
                  onChange={(e) => updateMarketplaceConfig({ containerWidth: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none"
                >
                  <option value="wide">Wide Marketplace (1400px)</option>
                  <option value="standard">Standard (1280px)</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Product Card Corners
                </label>
                <select
                  value={mp.cardRadius}
                  onChange={(e) => updateMarketplaceConfig({ cardRadius: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none"
                >
                  <option value="compact">Compact (8px)</option>
                  <option value="modern">Modern (12px)</option>
                  <option value="soft">Soft Rounded (16px)</option>
                </select>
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
                <select
                  value={mp.desktopColumns || 5}
                  onChange={(e) =>
                    updateMarketplaceConfig({ desktopColumns: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold outline-none"
                >
                  <option value={4}>4 Columns per Row</option>
                  <option value={5}>5 Columns per Row (Recommended)</option>
                  <option value={6}>6 Columns Ultra-Dense</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Card Action Buttons
                </label>
                <select
                  value={mp.cardActionStyle || 'dual'}
                  onChange={(e) => updateMarketplaceConfig({ cardActionStyle: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold outline-none"
                >
                  <option value="dual">Dual: Cart + Buy Now</option>
                  <option value="add-only">Full-Width Add to Cart</option>
                  <option value="icon">Compact Stock + Cart Icon</option>
                </select>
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
                <input
                  type="datetime-local"
                  value={mp.flashDealsEndsAt || ''}
                  onChange={(e) => updateMarketplaceConfig({ flashDealsEndsAt: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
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
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">
                        Hero Side Card #{idx + 1}
                      </span>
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
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">
                        Mid-Page Banner #{idx + 1}
                      </span>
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
    </div>
  );
}
