import { Palette, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { PRESETS, DEFAULTS } from './defaults';

const SWATCH_KEYS = ["primaryColor","accentColor","tintColor","canvasColor"];
const COLOR_FIELDS = [["primaryColor","Primary Botanical"],["primaryDarkColor","Deep Hover"],["accentColor","Mint Accent"],["tintColor","Soft Mint Tint"],["canvasColor","Page Canvas"],["inkColor","Primary Ink"]];
const TEXT_FIELDS = [["announcementText","Announcement Strip",2,"text"],["heroEyebrow","Hero Eyebrow",1,"text"],["spotlightEyebrow","Spotlight Eyebrow",1,"text"],["heroTitle","Hero Headline",2,"text"],["heroSubtitle","Hero Subtitle",2,"textarea"],["bentoTopTitle","Bento Top Card Title",1,"text"],["bentoBottomTitle","Bento Bottom Card Title",1,"text"],["heroImageUrl","Hero Banner Image URL",2,"text"]];

export default function ThemeCustomizer() {
  const siteThemeConfig = useAdminMockStore((s) => s.siteThemeConfig);
  const updateConfig = useAdminMockStore((s) => s.updateMintConfig);
  const applyPreset = useAdminMockStore((s) => s.applyMintColorPreset);
  const resetConfig = useAdminMockStore((s) => s.resetMintConfig);

  const cfg = { ...DEFAULTS, ...(siteThemeConfig?.mint || {}) };
  const accent = cfg.primaryColor || cfg.accentColor || '#1C5B47';

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <Palette className="h-5 w-5 shrink-0" style={{ color: accent }} />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Botanica Mint Customizer</h2>
            <p className="text-xs text-slate-500">Calm botanical green bento layout for wellness & beauty</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            resetConfig?.();
            toast.success('Botanica Mint restored to defaults');
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {Array.isArray(PRESETS) && PRESETS.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PRESETS.map((preset) => {
            const isSelected = cfg.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  applyPreset?.(preset.id);
                  toast.success(`Applied "${preset.name}"`);
                }}
                className={`rounded-xl border-2 p-3 text-left transition ${
                  isSelected ? 'border-indigo-600 bg-indigo-50/40' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {SWATCH_KEYS.map((k) => preset[k]).filter(Boolean).map((hex, i) => (
                    <span
                      key={`${preset.id}-${i}`}
                      className="h-4 w-4 rounded-full border border-slate-300"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <p className="mt-2 text-xs font-bold text-slate-900">{preset.name}</p>
                {preset.desc && <p className="mt-0.5 text-[10.5px] text-slate-500">{preset.desc}</p>}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {COLOR_FIELDS.map(([key, label]) => (
          <div key={key}>
            <label className="mb-1 block text-[11px] font-semibold text-slate-700">{label}</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={cfg[key] || '#1C5B47'}
                onChange={(e) => updateConfig?.({ [key]: e.target.value })}
                className="h-8 w-10 cursor-pointer rounded border border-slate-200"
              />
              <input
                value={cfg[key] || ''}
                onChange={(e) => updateConfig?.({ [key]: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {TEXT_FIELDS.map(([key, label, span, type]) => (
          <div key={key} className={span === 2 ? 'md:col-span-2' : ''}>
            <label className="mb-1 block text-[11px] font-semibold text-slate-700">{label}</label>
            {type === 'textarea' ? (
              <textarea
                rows={2}
                value={cfg[key] || ''}
                onChange={(e) => updateConfig?.({ [key]: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            ) : (
              <input
                value={cfg[key] || ''}
                onChange={(e) => updateConfig?.({ [key]: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
