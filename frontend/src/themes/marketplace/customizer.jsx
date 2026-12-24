import { useState } from 'react';
import { Palette, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { PRESETS, DEFAULTS } from './defaults';
import { ReviewShowcaseCustomizerSection } from '../../features/admin/components/ReviewShowcaseCustomizerSection';

export default function MarketplaceProCustomizer() {
  const { confirm } = useConfirm();
  const [tab, setTab] = useState('colors');
  const siteThemeConfig = useAdminMockStore((s) => s.siteThemeConfig);
  const updateMarketplaceConfig = useAdminMockStore((s) => s.updateMarketplaceConfig);
  const applyMarketplaceColorPreset = useAdminMockStore((s) => s.applyMarketplaceColorPreset);
  const resetMarketplaceConfig = useAdminMockStore((s) => s.resetMarketplaceConfig);

  const cfg = { ...DEFAULTS, ...(siteThemeConfig?.marketplace || {}) };

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <Palette className="h-5 w-5 shrink-0" style={{ color: cfg.primaryColor }} />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Marketplace Pro Customizer</h2>
            <p className="text-xs text-slate-500">
              Colors, header style, search options, flash deals, and product grid density.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            const ok = await confirm({
              title: 'Reset Marketplace Pro to default?',
              message:
                'All customized colors, header styles, search settings, and grid options for Marketplace Pro will be restored to default.',
              confirmLabel: 'Reset to Default',
              danger: true,
            });
            if (!ok) return;
            resetMarketplaceConfig();
            toast.success('Marketplace Pro restored to defaults');
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {[
          { id: 'colors', label: 'Colors & Style' },
          { id: 'header', label: 'Header & Search' },
          { id: 'home', label: 'Homepage & Grid' },
          { id: 'product', label: 'Product' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              tab === t.id
                ? 'text-white shadow-xs'
                : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
            style={tab === t.id ? { backgroundColor: cfg.primaryColor || '#EA580C' } : undefined}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'colors' && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PRESETS.map((preset) => {
              const isSelected = cfg.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    applyMarketplaceColorPreset(preset.id);
                    toast.success(`Applied "${preset.name}"`);
                  }}
                  className={`rounded-xl border-2 p-3 text-left transition ${
                    isSelected ? 'border-indigo-600 bg-indigo-50/40' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    {[preset.primaryColor, preset.primaryDarkColor, preset.tintColor, preset.canvasColor, preset.inkColor].map((hex) => (
                      <span
                        key={hex}
                        className="h-4 w-4 rounded-full border border-slate-300"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <p className="mt-2 text-xs font-bold text-slate-900">{preset.name}</p>
                  <p className="mt-0.5 text-[10.5px] text-slate-500">{preset.desc}</p>
                </button>
              );
            })}
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Header Style</label>
              <div className="flex gap-1.5">
                {['white', 'brand', 'dark'].map((hs) => (
                  <button
                    key={hs}
                    type="button"
                    onClick={() => updateMarketplaceConfig({ headerStyle: hs })}
                    className={`flex-1 rounded-lg border py-1.5 text-xs font-bold capitalize ${
                      (cfg.headerStyle || 'white') === hs
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {hs}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Container Width</label>
              <div className="flex gap-1.5">
                {['standard', 'wide'].map((cw) => (
                  <button
                    key={cw}
                    type="button"
                    onClick={() => updateMarketplaceConfig({ containerWidth: cw })}
                    className={`flex-1 rounded-lg border py-1.5 text-xs font-bold capitalize ${
                      (cfg.containerWidth || 'wide') === cw
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {cw}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Desktop Columns</label>
              <div className="flex gap-1.5">
                {[4, 5, 6].map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => updateMarketplaceConfig({ desktopColumns: col })}
                    className={`flex-1 rounded-lg border py-1.5 text-xs font-bold ${
                      Number(cfg.desktopColumns || 5) === col
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {col} Col
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'header' && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Utility Promo Text</label>
              <input
                value={cfg.utilityPromoText || ''}
                onChange={(e) => updateMarketplaceConfig({ utilityPromoText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Hotline Number</label>
              <input
                value={cfg.hotlineText || ''}
                onChange={(e) => updateMarketplaceConfig({ hotlineText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Search Placeholder</label>
              <input
                value={cfg.searchPlaceholder || ''}
                onChange={(e) => updateMarketplaceConfig({ searchPlaceholder: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Popular Keywords</label>
              <input
                value={cfg.popularKeywords || ''}
                onChange={(e) => updateMarketplaceConfig({ popularKeywords: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Nav Right Badge</label>
              <input
                value={cfg.navRightBadgeText || ''}
                onChange={(e) => updateMarketplaceConfig({ navRightBadgeText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {[
              ['showTopUtilityBar', 'Top Utility Bar'],
              ['showSearchCategorySelect', 'Search Category Dropdown'],
              ['showAllCategoriesMenu', 'All Categories Menu'],
            ].map(([key, label]) => (
              <label key={key} className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={cfg[key] !== false}
                  onChange={(e) => updateMarketplaceConfig({ [key]: e.target.checked })}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {tab === 'home' && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Flash Deals Title</label>
              <input
                value={cfg.flashDealsTitle || ''}
                onChange={(e) => updateMarketplaceConfig({ flashDealsTitle: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Flash Deals End Time</label>
              <input
                type="datetime-local"
                value={cfg.flashDealsEndsAt || ''}
                onChange={(e) => updateMarketplaceConfig({ flashDealsEndsAt: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {[
              ['showHeroCategorySidebar', 'Hero Category Sidebar'],
              ['showHeroSidePromos', 'Hero Side Promos'],
              ['showTrustBar', 'Trust Bar'],
              ['showFlashDealsSection', 'Flash Deals Section'],
              ['showCategoryGrid', 'Category Grid'],
              ['showMidPromoBanners', 'Mid Promo Banners'],
              ['showBestSellersSection', 'Best Sellers'],
              ['showNewArrivalsSection', 'New Arrivals'],
              ['showSoldCount', 'Sold Count'],
              ['showRatingStars', 'Rating Stars'],
              ['showDiscountBadge', 'Discount Badge'],
            ].map(([key, label]) => (
              <label key={key} className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={cfg[key] !== false}
                  onChange={(e) => updateMarketplaceConfig({ [key]: e.target.checked })}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {tab === 'product' && (
        <div className="space-y-4">
          <ReviewShowcaseCustomizerSection
            cfg={cfg}
            onUpdate={updateMarketplaceConfig}
            defaultOpen
          />
        </div>
      )}
    </div>
  );
}
