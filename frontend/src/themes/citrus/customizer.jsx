import { useState } from 'react';
import { Palette, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { PRESETS, DEFAULTS } from './defaults';

export default function CitrusMeadowCustomizer() {
  const [tab, setTab] = useState('home');
  const siteThemeConfig = useAdminMockStore((s) => s.siteThemeConfig);
  const updateCitrusConfig = useAdminMockStore((s) => s.updateCitrusConfig);
  const applyCitrusColorPreset = useAdminMockStore((s) => s.applyCitrusColorPreset);
  const resetCitrusConfig = useAdminMockStore((s) => s.resetCitrusConfig);

  const ctr = { ...DEFAULTS, ...(siteThemeConfig?.citrus || {}) };

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <Palette className="h-5 w-5 shrink-0" style={{ color: ctr.primaryColor }} />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Citrus Meadow Customizer</h2>
            <p className="text-xs text-slate-500">
              Dedicated controls for Colors &amp; Home, Header, Footer, Archive Page, and Single Product.
            </p>
          </div>
        </div>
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

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {[
          { id: 'home', label: 'Colors & Home' },
          { id: 'header', label: 'Header' },
          { id: 'footer', label: 'Footer' },
          { id: 'archive', label: 'Archive / Shop' },
          { id: 'product', label: 'Single Product' },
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
            style={tab === t.id ? { backgroundColor: ctr.primaryColor || '#5F9C3F' } : undefined}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'home' && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {PRESETS.map((preset) => {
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
                    {[preset.primaryColor, preset.secondaryColor, preset.accentColor, preset.sunColor, preset.glowColor].map((hex) => (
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
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Hero Eyebrow</label>
              <input value={ctr.heroEyebrow || ''} onChange={(e) => updateCitrusConfig({ heroEyebrow: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Hero Badge Text</label>
              <input value={ctr.heroBadgeText || ''} onChange={(e) => updateCitrusConfig({ heroBadgeText: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Hero Headline</label>
              <input value={ctr.heroTitle || ''} onChange={(e) => updateCitrusConfig({ heroTitle: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Hero Subtitle</label>
              <textarea rows={2} value={ctr.heroSubtitle || ''} onChange={(e) => updateCitrusConfig({ heroSubtitle: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Ticker Strip Text</label>
              <input value={ctr.tickerText || ''} onChange={(e) => updateCitrusConfig({ tickerText: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {[
              ['showTicker', 'Honey-Gold Ticker'],
              ['showCategories', 'Market Categories'],
              ['showPromoCards', 'Dual Promo Cards'],
              ['showGuarantees', 'Guarantee Strip'],
            ].map(([key, label]) => (
              <label key={key} className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={ctr[key] !== false} onChange={(e) => updateCitrusConfig({ [key]: e.target.checked })} />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {tab === 'header' && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Announcement Strip</label>
              <input value={ctr.announcementText || ''} onChange={(e) => updateCitrusConfig({ announcementText: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Hotline Number</label>
              <input value={ctr.hotlineText || ''} onChange={(e) => updateCitrusConfig({ hotlineText: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Brand Subtitle</label>
              <input value={ctr.brandSubtitle ?? ''} onChange={(e) => updateCitrusConfig({ brandSubtitle: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Search Placeholder</label>
              <input value={ctr.searchPlaceholder || ''} onChange={(e) => updateCitrusConfig({ searchPlaceholder: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">CTA Button Label</label>
              <input value={ctr.headerCtaLabel ?? ''} onChange={(e) => updateCitrusConfig({ headerCtaLabel: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">CTA Button URL</label>
              <input value={ctr.headerCtaUrl || ''} onChange={(e) => updateCitrusConfig({ headerCtaUrl: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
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
          <div className="flex flex-wrap gap-2.5">
            {[
              ['showAnnouncementBar', 'Show Announcement Bar'],
              ['showHotline', 'Show Hotline'],
              ['showCategoryStrip', 'Show Category Strip'],
              ['showBrandTextWithLogo', 'Show Store Name Next to Logo'],
            ].map(([key, label]) => (
              <label key={key} className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={ctr[key] !== false} onChange={(e) => updateCitrusConfig({ [key]: e.target.checked })} />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {tab === 'footer' && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Footer Description</label>
              <textarea rows={2} value={ctr.footerDescription ?? ''} onChange={(e) => updateCitrusConfig({ footerDescription: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Column 1 Title</label>
              <input value={ctr.footerCol1Title || ''} onChange={(e) => updateCitrusConfig({ footerCol1Title: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Column 2 Title</label>
              <input value={ctr.footerCol2Title || ''} onChange={(e) => updateCitrusConfig({ footerCol2Title: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Column 3 Title</label>
              <input value={ctr.footerCol3Title || ''} onChange={(e) => updateCitrusConfig({ footerCol3Title: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Bottom Tagline</label>
              <input value={ctr.footerTagline ?? ''} onChange={(e) => updateCitrusConfig({ footerTagline: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Guarantee Line 1</label>
              <input value={ctr.footerGuarantee1 || ''} onChange={(e) => updateCitrusConfig({ footerGuarantee1: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Guarantee Line 2</label>
              <input value={ctr.footerGuarantee2 || ''} onChange={(e) => updateCitrusConfig({ footerGuarantee2: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {[
              ['showFooterLogo', 'Show Site Logo in Footer'],
              ['showFooterHotline', 'Show Hotline in Footer'],
            ].map(([key, label]) => (
              <label key={key} className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={ctr[key] !== false} onChange={(e) => updateCitrusConfig({ [key]: e.target.checked })} />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {tab === 'archive' && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Archive Heading</label>
              <input value={ctr.archiveTitle || ''} onChange={(e) => updateCitrusConfig({ archiveTitle: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Archive Subtitle</label>
              <input value={ctr.archiveSubtitle || ''} onChange={(e) => updateCitrusConfig({ archiveSubtitle: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">&ldquo;All&rdquo; Chip Label</label>
              <input value={ctr.archiveAllChipLabel || ''} onChange={(e) => updateCitrusConfig({ archiveAllChipLabel: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Desktop Grid Columns</label>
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
            <input type="checkbox" checked={ctr.archiveShowCategoryChips !== false} onChange={(e) => updateCitrusConfig({ archiveShowCategoryChips: e.target.checked })} />
            <span>Show Category Filter Chips Strip</span>
          </label>
        </div>
      )}

      {tab === 'product' && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Optional Top Promo Note</label>
              <input value={ctr.productBannerNote || ''} onChange={(e) => updateCitrusConfig({ productBannerNote: e.target.value })} placeholder="e.g., Free delivery on orders over ৳1,500 today!" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Delivery Trust Badge</label>
              <input value={ctr.productDeliveryBadge || ''} onChange={(e) => updateCitrusConfig({ productDeliveryBadge: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Purity / Quality Badge</label>
              <input value={ctr.productPurityBadge || ''} onChange={(e) => updateCitrusConfig({ productPurityBadge: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">Payment / COD Badge</label>
              <input value={ctr.productCodBadge || ''} onChange={(e) => updateCitrusConfig({ productCodBadge: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
            </div>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
            <input type="checkbox" checked={ctr.productShowTrustStrip !== false} onChange={(e) => updateCitrusConfig({ productShowTrustStrip: e.target.checked })} />
            <span>Show Trust &amp; Guarantee Strip on Product Page</span>
          </label>
        </div>
      )}
    </div>
  );
}
