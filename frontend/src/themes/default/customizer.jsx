import { RotateCcw, Palette } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { PRESETS, DEFAULTS } from './defaults';

export default function RoseEditorialCustomizer() {
  const { confirm } = useConfirm();
  const siteThemeConfig = useAdminMockStore((s) => s.siteThemeConfig);
  const updateRoseConfig = useAdminMockStore((s) => s.updateRoseConfig);
  const applyRoseColorPreset = useAdminMockStore((s) => s.applyRoseColorPreset);
  const resetRoseConfig = useAdminMockStore((s) => s.resetRoseConfig);

  const cfg = { ...DEFAULTS, ...(siteThemeConfig?.default || {}) };

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <Palette className="h-5 w-5 shrink-0" style={{ color: cfg.primaryColor }} />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Rose Editorial Boutique Customizer</h2>
            <p className="text-xs text-slate-500">
              Palette presets, announcement bar, hotline, and heading typography.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            const ok = await confirm({
              title: 'Reset Rose Editorial to default?',
              message:
                'All customized colors, announcement text, hotline, and typography settings for Rose Editorial will be restored to default.',
              confirmLabel: 'Reset to Default',
              danger: true,
            });
            if (!ok) return;
            resetRoseConfig();
            toast.success('Rose Editorial restored to defaults');
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {PRESETS.map((preset) => {
          const isSelected = cfg.presetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                applyRoseColorPreset(preset.id);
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

      <div className="grid gap-3 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="mb-1 block text-[11px] font-semibold text-slate-700">Announcement Strip</label>
          <input
            value={cfg.announcementText || ''}
            onChange={(e) => updateRoseConfig({ announcementText: e.target.value })}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-700">Hotline Number</label>
          <input
            value={cfg.hotlineText || ''}
            onChange={(e) => updateRoseConfig({ hotlineText: e.target.value })}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-700">Heading Typography</label>
          <div className="flex gap-2">
            {[
              { id: 'serif', label: 'Editorial Serif' },
              { id: 'sans', label: 'Modern Sans' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateRoseConfig({ headingFont: opt.id })}
                className={`flex-1 rounded-lg border py-2 text-xs font-bold transition ${
                  (cfg.headingFont || 'serif') === opt.id
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-700">Primary Color</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={cfg.primaryColor || '#BA566F'}
              onChange={(e) => updateRoseConfig({ primaryColor: e.target.value })}
              className="h-8 w-10 cursor-pointer rounded border border-slate-200"
            />
            <input
              value={cfg.primaryColor || ''}
              onChange={(e) => updateRoseConfig({ primaryColor: e.target.value })}
              className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-700">Canvas Background</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={cfg.canvasColor || '#FAF8F6'}
              onChange={(e) => updateRoseConfig({ canvasColor: e.target.value })}
              className="h-8 w-10 cursor-pointer rounded border border-slate-200"
            />
            <input
              value={cfg.canvasColor || ''}
              onChange={(e) => updateRoseConfig({ canvasColor: e.target.value })}
              className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
