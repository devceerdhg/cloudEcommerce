import { ChevronDown, Columns3, LayoutGrid, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { CustomSelect } from '../../../components/common/FormControls';

const STYLE_OPTIONS = [
  { id: 'carousel', label: 'Slider Carousel', desc: 'Auto-slide horizontal', icon: SlidersHorizontal },
  { id: 'grid', label: 'Clean Grid', desc: 'Uniform card grid', icon: LayoutGrid },
  { id: 'masonry', label: 'Masonry', desc: 'Natural screenshot height', icon: Columns3 },
];

export function ReviewShowcaseCustomizerSection({ cfg = {}, onUpdate, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const style = cfg.reviewShowcaseStyle || 'carousel';
  const enabled = cfg.reviewShowcaseEnabled !== false;
  const autoplay = cfg.reviewShowcaseAutoplay !== false;
  const interval = Number(cfg.reviewShowcaseInterval) || 3.5;
  const cols = Number(cfg.reviewShowcaseCols) || 4;
  const mobileCols = Number(cfg.reviewShowcaseMobileCols) || 1.5;
  const desktopHeight = Number(cfg.reviewShowcaseDesktopHeight) || 0;
  const mobileHeight = Number(cfg.reviewShowcaseMobileHeight) || 0;
  const infinite = cfg.reviewShowcaseInfinite !== false;
  const imageFit = cfg.reviewShowcaseImageFit || 'contain';
  const aspect = cfg.reviewShowcaseAspect || '4/5';
  const align = cfg.reviewShowcaseTextAlign || 'left';

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 bg-slate-50/70 px-3 py-2.5 text-left transition hover:bg-slate-100/80"
      >
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
            Customer Review Showcase
          </p>
          <p className="truncate text-[10px] text-slate-500">
            “Great Reviews From Our Customers” · Style, slider &amp; text
          </p>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="space-y-3.5 border-t border-slate-200 p-3 text-xs">
          {/* Enable Toggle */}
          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-2 text-[11px] font-semibold text-slate-800">
            <span>Show Customer Review Showcase</span>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => onUpdate({ reviewShowcaseEnabled: e.target.checked })}
              className="h-4 w-4 accent-indigo-600"
            />
          </label>

          {/* 3 Display Styles */}
          <div>
            <p className="mb-1.5 text-[10.5px] font-semibold text-slate-600">Display Style</p>
            <div className="grid grid-cols-3 gap-1.5">
              {STYLE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = style === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdate({ reviewShowcaseStyle: opt.id })}
                    className={`flex min-w-0 flex-col items-center gap-1 rounded-lg border px-1 py-2 text-center transition sm:px-1.5 ${
                      active
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="text-[10.5px] font-bold leading-tight">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Heading & Texts */}
          <div className="space-y-2 rounded-lg border border-slate-200/80 bg-slate-50/50 p-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Heading &amp; Text
            </p>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                Eyebrow / Badge Text
              </label>
              <input
                type="text"
                value={cfg.reviewShowcaseEyebrow ?? ''}
                onChange={(e) => onUpdate({ reviewShowcaseEyebrow: e.target.value })}
                placeholder="Verified Customer Photos"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                Section Heading
              </label>
              <input
                type="text"
                value={cfg.reviewShowcaseTitle ?? ''}
                onChange={(e) => onUpdate({ reviewShowcaseTitle: e.target.value })}
                placeholder="Great Reviews From Our Customers"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                Subtitle (Optional)
              </label>
              <input
                type="text"
                value={cfg.reviewShowcaseSubtitle ?? ''}
                onChange={(e) => onUpdate({ reviewShowcaseSubtitle: e.target.value })}
                placeholder="Real screenshots shared by happy buyers"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] outline-none focus:border-indigo-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => onUpdate({ reviewShowcaseTextAlign: 'left' })}
                className={`rounded-lg border px-2 py-1.5 text-[10.5px] font-semibold transition ${
                  align === 'left'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                Align Left
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ reviewShowcaseTextAlign: 'center' })}
                className={`rounded-lg border px-2 py-1.5 text-[10.5px] font-semibold transition ${
                  align === 'center'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                Align Center
              </button>
            </div>
            <label className="flex min-h-[36px] cursor-pointer items-center justify-between py-1.5 text-[11px] font-semibold text-slate-700">
              <span>Show Eyebrow Icon</span>
              <input
                type="checkbox"
                checked={cfg.reviewShowcaseShowIcon !== false}
                onChange={(e) => onUpdate({ reviewShowcaseShowIcon: e.target.checked })}
                className="h-4 w-4 accent-indigo-600"
              />
            </label>
            <label className="flex min-h-[36px] cursor-pointer items-center justify-between py-1.5 text-[11px] font-semibold text-slate-700">
              <span>Show Name &amp; Caption Below Image</span>
              <input
                type="checkbox"
                checked={cfg.reviewShowcaseShowCaption !== false}
                onChange={(e) => onUpdate({ reviewShowcaseShowCaption: e.target.checked })}
                className="h-4 w-4 accent-indigo-600"
              />
            </label>
          </div>

          {/* Layout & Image Fit */}
          <div className="space-y-2.5 rounded-lg border border-slate-200/80 bg-slate-50/50 p-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Layout &amp; Image Display
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                  Desktop Count
                </label>
                <CustomSelect
                  value={String(cols)}
                  onChange={(v) => onUpdate({ reviewShowcaseCols: Number(v) })}
                  options={[
                    { value: '2', label: '2 Cards' },
                    { value: '3', label: '3 Cards' },
                    { value: '4', label: '4 Cards' },
                    { value: '5', label: '5 Cards' },
                    { value: '6', label: '6 Cards' },
                  ]}
                />
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                  Mobile Count
                </label>
                <CustomSelect
                  value={String(mobileCols)}
                  onChange={(v) => onUpdate({ reviewShowcaseMobileCols: Number(v) })}
                  options={[
                    { value: '1', label: '1 Card' },
                    { value: '1.5', label: '1.5 Cards (Peek)' },
                    { value: '2', label: '2 Cards' },
                    { value: '3', label: '3 Cards' },
                  ]}
                />
              </div>
            </div>

            {style !== 'masonry' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                    Card Ratio
                  </label>
                  <CustomSelect
                    value={aspect}
                    onChange={(v) => onUpdate({ reviewShowcaseAspect: v })}
                    options={[
                      { value: '4/5', label: 'Portrait (4:5)' },
                      { value: '9/16', label: 'Tall (9:16)' },
                      { value: '1/1', label: 'Square (1:1)' },
                      { value: '4/3', label: 'Wide (4:3)' },
                      { value: 'auto', label: 'Auto Height' },
                    ]}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                    Custom Height
                  </label>
                  <CustomSelect
                    value={desktopHeight || mobileHeight ? 'custom' : 'ratio'}
                    onChange={(v) => {
                      if (v === 'ratio') {
                        onUpdate({ reviewShowcaseDesktopHeight: 0, reviewShowcaseMobileHeight: 0 });
                      } else {
                        onUpdate({
                          reviewShowcaseDesktopHeight: desktopHeight || 340,
                          reviewShowcaseMobileHeight: mobileHeight || 280,
                        });
                      }
                    }}
                    options={[
                      { value: 'ratio', label: 'Use Ratio' },
                      { value: 'custom', label: 'Fixed px Height' },
                    ]}
                  />
                </div>
              </div>
            )}

            {style !== 'masonry' && (desktopHeight > 0 || mobileHeight > 0) && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 flex justify-between text-[10px] font-semibold text-slate-600">
                    <span>Desktop Height</span>
                    <span>{desktopHeight || 340}px</span>
                  </label>
                  <input
                    type="range"
                    min={160}
                    max={600}
                    step={10}
                    value={desktopHeight || 340}
                    onChange={(e) => onUpdate({ reviewShowcaseDesktopHeight: Number(e.target.value) })}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <label className="mb-1 flex justify-between text-[10px] font-semibold text-slate-600">
                    <span>Mobile Height</span>
                    <span>{mobileHeight || 280}px</span>
                  </label>
                  <input
                    type="range"
                    min={140}
                    max={480}
                    step={10}
                    value={mobileHeight || 280}
                    onChange={(e) => onUpdate({ reviewShowcaseMobileHeight: Number(e.target.value) })}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                Image Fit Mode
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdate({ reviewShowcaseImageFit: 'contain' })}
                  className={`rounded-lg border px-2 py-1.5 text-[10.5px] font-semibold transition ${
                    imageFit === 'contain'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Contain (No Crop)
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate({ reviewShowcaseImageFit: 'cover' })}
                  className={`rounded-lg border px-2 py-1.5 text-[10.5px] font-semibold transition ${
                    imageFit === 'cover'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Cover (Fill Card)
                </button>
              </div>
            </div>
          </div>

          {/* Slider Controls (only for Carousel style) */}
          {style === 'carousel' && (
            <div className="space-y-2.5 rounded-lg border border-slate-200/80 bg-slate-50/50 p-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Slider Controls
              </p>
              <label className="flex min-h-[36px] cursor-pointer items-center justify-between py-1.5 text-[11px] font-semibold text-slate-700">
                <span>Infinite Loop (Seamless Repeat)</span>
                <input
                  type="checkbox"
                  checked={infinite}
                  onChange={(e) => onUpdate({ reviewShowcaseInfinite: e.target.checked })}
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
              <label className="flex min-h-[36px] cursor-pointer items-center justify-between py-1.5 text-[11px] font-semibold text-slate-700">
                <span>Auto Slide</span>
                <input
                  type="checkbox"
                  checked={autoplay}
                  onChange={(e) => onUpdate({ reviewShowcaseAutoplay: e.target.checked })}
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
              {autoplay && (
                <div>
                  <label className="mb-1 flex justify-between text-[10.5px] font-semibold text-slate-600">
                    <span>Slide Interval</span>
                    <span>{interval.toFixed(1)}s</span>
                  </label>
                  <input
                    type="range"
                    min={2}
                    max={10}
                    step={0.5}
                    value={interval}
                    onChange={(e) => onUpdate({ reviewShowcaseInterval: Number(e.target.value) })}
                    className="w-full accent-indigo-600"
                  />
                </div>
              )}
              <label className="flex min-h-[36px] cursor-pointer items-center justify-between py-1.5 text-[11px] font-semibold text-slate-700">
                <span>Show Prev / Next Arrows</span>
                <input
                  type="checkbox"
                  checked={cfg.reviewShowcaseShowArrows !== false}
                  onChange={(e) => onUpdate({ reviewShowcaseShowArrows: e.target.checked })}
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
              <label className="flex min-h-[36px] cursor-pointer items-center justify-between py-1.5 text-[11px] font-semibold text-slate-700">
                <span>Show Pagination Dots</span>
                <input
                  type="checkbox"
                  checked={Boolean(cfg.reviewShowcaseShowDots)}
                  onChange={(e) => onUpdate({ reviewShowcaseShowDots: e.target.checked })}
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
