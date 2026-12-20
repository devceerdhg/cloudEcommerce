// Compact live wireframe mockup preview for all 40 Theme Builder designs (8 types × 5 variants)

export function ThemeTemplatePreview({ template, large = false }) {
  const meta = template?.builderData?.pageSettings?.designMeta || {};
  const variant = meta.variant || 'classic';
  const accent = meta.accent || '#C25972';
  const surface = meta.surface || '#FAF7F5';
  const ink = meta.ink || '#1F171A';
  const hClass = large ? 'h-56 sm:h-64 p-5' : 'h-36 p-3';

  if (template.type === 'HEADER') {
    const isDark = variant === 'obsidian';
    const isPill = variant === 'glass-pill';
    const isMega = variant === 'megamart';
    const isSplit = variant === 'split-nav';
    return (
      <div className={`flex flex-col justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 ${hClass}`}>
        <div
          style={{ backgroundColor: surface, color: ink }}
          className={`w-full overflow-hidden border border-black/10 shadow-sm ${isPill ? 'rounded-full px-4 py-2.5' : 'rounded-lg px-3 py-2'}`}
        >
          {isMega ? (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 rounded bg-white text-center text-[8px] font-black leading-4 text-[#EE4D2D]">M</div>
                <div className="h-4 flex-1 rounded bg-white" />
                <div className="h-4 w-10 rounded bg-[#FDE047]" />
              </div>
              <div className="flex gap-2">
                {[1, 2, 3, 4].map((i) => <div key={i} className="h-1.5 w-8 rounded-full bg-white/50" />)}
              </div>
            </div>
          ) : isSplit ? (
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                {[1, 2, 3].map((i) => <div key={i} className="h-1.5 w-6 rounded bg-black/30" />)}
              </div>
              <div className="h-3.5 w-12 rounded-sm" style={{ backgroundColor: accent }} />
              <div className="flex gap-1.5">
                <div className="h-3 w-3 rounded-full bg-black/20" />
                <div className="h-3 w-3 rounded-full bg-black/35" />
              </div>
            </div>
          ) : isDark ? (
            <div className="flex items-center gap-2">
              <div className="h-4 w-4 rounded" style={{ backgroundColor: accent }} />
              <div className="h-4 flex-1 rounded border border-slate-700 bg-slate-900" />
              <div className="h-4 w-9 rounded bg-[#2563EB]" />
            </div>
          ) : isPill ? (
            <div className="flex items-center justify-between gap-2">
              <div className="h-3 w-12 rounded-full" style={{ backgroundColor: accent }} />
              <div className="flex gap-1.5">
                {[1, 2, 3].map((i) => <div key={i} className="h-1.5 w-7 rounded-full bg-black/20" />)}
              </div>
              <div className="h-4 w-8 rounded-full" style={{ backgroundColor: accent }} />
            </div>
          ) : (
            <div className="space-y-2 text-center">
              <div className="mx-auto h-3 w-16 rounded-sm" style={{ backgroundColor: accent }} />
              <div className="flex justify-center gap-3">
                {[1, 2, 3, 4].map((i) => <div key={i} className="h-1.5 w-7 rounded-full bg-black/25" />)}
              </div>
            </div>
          )}
        </div>
        <div className="mt-2.5 space-y-1.5 opacity-35">
          <div className="h-2.5 w-2/3 rounded bg-slate-400" />
          <div className="h-2 w-1/2 rounded bg-slate-300" />
        </div>
      </div>
    );
  }

  if (template.type === 'FOOTER') {
    const isLight = variant === 'minimal-center';
    return (
      <div className={`flex flex-col justify-end overflow-hidden rounded-xl border border-slate-200 bg-slate-50 ${hClass}`}>
        <div
          style={{ backgroundColor: surface, color: ink }}
          className="w-full rounded-lg p-3 shadow-xs"
        >
          {variant === 'megastore' && (
            <div className="mb-2 h-3 w-full rounded-sm" style={{ backgroundColor: accent }} />
          )}
          {isLight ? (
            <div className="space-y-2 py-2 text-center">
              <div className="mx-auto h-3 w-14 rounded-sm bg-black/70" />
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4].map((i) => <div key={i} className="h-1.5 w-6 rounded bg-black/25" />)}
              </div>
              <div className="mx-auto h-1.5 w-24 rounded bg-black/15" />
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              <div className="col-span-2 space-y-1.5">
                <div className="h-2.5 w-12 rounded-sm" style={{ backgroundColor: accent }} />
                <div className="h-1.5 w-full rounded bg-current opacity-30" />
                <div className="h-1.5 w-3/4 rounded bg-current opacity-20" />
              </div>
              {[0, 1].map((col) => (
                <div key={col} className="space-y-1">
                  <div className="h-2 w-8 rounded bg-current opacity-50" />
                  <div className="h-1 w-10 rounded bg-current opacity-25" />
                  <div className="h-1 w-7 rounded bg-current opacity-25" />
                  <div className="h-1 w-9 rounded bg-current opacity-25" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (template.type === 'SINGLE_PRODUCT') {
    return (
      <div
        style={{ backgroundColor: surface }}
        className={`flex items-center justify-center overflow-hidden rounded-xl border border-slate-200 ${hClass}`}
      >
        {variant === '3col-market' ? (
          <div className="grid h-full w-full grid-cols-12 gap-1.5">
            <div className="col-span-4 rounded-md bg-white p-1.5 shadow-2xs">
              <div className="h-full rounded bg-slate-200" />
            </div>
            <div className="col-span-5 space-y-1.5 rounded-md bg-white p-2 shadow-2xs">
              <div className="h-2 w-12 rounded" style={{ backgroundColor: accent }} />
              <div className="h-2.5 w-full rounded bg-slate-800" />
              <div className="h-3 w-14 rounded" style={{ backgroundColor: accent }} />
              <div className="h-1.5 w-3/4 rounded bg-slate-300" />
            </div>
            <div className="col-span-3 flex flex-col justify-between rounded-md border border-slate-200 bg-white p-1.5">
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded bg-slate-200" />
                <div className="h-1.5 w-3/4 rounded bg-slate-200" />
              </div>
              <div className="h-4 w-full rounded" style={{ backgroundColor: accent }} />
            </div>
          </div>
        ) : variant === 'dark-stage' ? (
          <div className="grid h-full w-full grid-cols-12 gap-2 rounded-lg bg-[#0F172A] p-2">
            <div className="col-span-1 flex flex-col gap-1">
              {[1, 2, 3].map((i) => <div key={i} className="flex-1 rounded-sm border border-cyan-500/40 bg-slate-800" />)}
            </div>
            <div className="col-span-6 rounded-md bg-slate-800" />
            <div className="col-span-5 flex flex-col justify-center space-y-1.5">
              <div className="h-2 w-12 rounded bg-cyan-400" />
              <div className="h-2.5 w-full rounded bg-white" />
              <div className="h-3 w-14 rounded bg-[#2563EB]" />
              <div className="h-4 w-full rounded bg-[#2563EB]" />
            </div>
          </div>
        ) : variant === 'mosaic-prime' ? (
          <div className="grid h-full w-full grid-cols-12 gap-2">
            <div className="col-span-7 grid grid-cols-2 gap-1.5">
              {[1, 2, 3, 4].map((i) => <div key={i} className="rounded-lg bg-white border border-indigo-100 shadow-2xs" />)}
            </div>
            <div className="col-span-5 flex flex-col justify-between rounded-xl bg-white p-2 shadow-xs">
              <div className="space-y-1.5">
                <div className="h-2 w-10 rounded-full" style={{ backgroundColor: accent }} />
                <div className="h-2.5 w-full rounded bg-slate-800" />
                <div className="h-1.5 w-2/3 rounded bg-slate-300" />
              </div>
              <div className="h-4 w-full rounded-full" style={{ backgroundColor: accent }} />
            </div>
          </div>
        ) : (
          <div className="grid h-full w-full grid-cols-12 gap-2">
            <div className="col-span-6 rounded-lg bg-white p-1.5 shadow-2xs">
              <div className="h-full rounded bg-slate-200" />
            </div>
            <div className="col-span-6 flex flex-col justify-center space-y-1.5">
              <div className="h-2 w-12 rounded-full" style={{ backgroundColor: accent }} />
              <div className="h-2.5 w-full rounded bg-slate-800" />
              <div className="h-2 w-3/4 rounded bg-slate-300" />
              <div className="h-4 w-20 rounded-full" style={{ backgroundColor: accent }} />
            </div>
          </div>
        )}
      </div>
    );
  }

  if (template.type === 'PRODUCT_ARCHIVE') {
    return (
      <div style={{ backgroundColor: surface }} className={`overflow-hidden rounded-xl border border-slate-200 ${hClass}`}>
        {variant === 'flash-5col' ? (
          <div className="flex h-full flex-col gap-1.5">
            <div className="h-4 w-full rounded" style={{ backgroundColor: accent }} />
            <div className="grid flex-1 grid-cols-5 gap-1">
              {[...Array(10)].map((_, i) => <div key={i} className="rounded bg-white border border-slate-200" />)}
            </div>
          </div>
        ) : variant === 'spec-list' ? (
          <div className="grid h-full grid-cols-12 gap-2">
            <div className="col-span-3 rounded bg-slate-800 p-1.5 space-y-1">
              {[1, 2, 3, 4].map((i) => <div key={i} className="h-1.5 rounded bg-slate-600" />)}
            </div>
            <div className="col-span-9 flex flex-col gap-1.5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex flex-1 items-center gap-1.5 rounded bg-white/95 px-2">
                  <div className="h-4 w-4 rounded-sm bg-slate-300" />
                  <div className="h-1.5 flex-1 rounded bg-slate-400" />
                  <div className="h-3 w-8 rounded-sm" style={{ backgroundColor: accent }} />
                </div>
              ))}
            </div>
          </div>
        ) : variant === 'spotlight-mix' ? (
          <div className="flex h-full flex-col gap-1.5">
            <div className="grid h-1/2 grid-cols-2 gap-1.5">
              <div className="rounded-lg bg-white border border-indigo-100 p-1.5 flex gap-1"><div className="w-1/2 rounded bg-indigo-100" /><div className="w-1/2 space-y-1 pt-1"><div className="h-1.5 rounded bg-slate-700" /><div className="h-2.5 w-8 rounded-full" style={{ backgroundColor: accent }} /></div></div>
              <div className="rounded-lg bg-white border border-indigo-100 p-1.5 flex gap-1"><div className="w-1/2 rounded bg-amber-100" /><div className="w-1/2 space-y-1 pt-1"><div className="h-1.5 rounded bg-slate-700" /><div className="h-2.5 w-8 rounded-full" style={{ backgroundColor: accent }} /></div></div>
            </div>
            <div className="grid h-1/2 grid-cols-4 gap-1">
              {[1, 2, 3, 4].map((i) => <div key={i} className="rounded-md bg-white border border-indigo-100" />)}
            </div>
          </div>
        ) : variant === 'lookbook' ? (
          <div className="grid h-full grid-cols-3 gap-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col gap-1">
                <div className="flex-1 bg-slate-200" />
                <div className="h-1.5 w-2/3 bg-slate-700" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid h-full grid-cols-12 gap-2">
            <div className="col-span-3 rounded bg-white border border-slate-200 p-1.5 space-y-1">
              {[1, 2, 3, 4].map((i) => <div key={i} className="h-1.5 rounded bg-slate-200" />)}
            </div>
            <div className="col-span-9 grid grid-cols-3 gap-1.5">
              {[...Array(6)].map((_, i) => <div key={i} className="rounded bg-white border border-slate-200" />)}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (template.type === 'CART_PAGE' || template.type === 'CHECKOUT_PAGE') {
    const isDarkRight = variant === 'dark-express' || variant === 'split-dark';
    const isSingle = variant === 'single-page';
    return (
      <div style={{ backgroundColor: surface }} className={`flex items-center justify-center overflow-hidden rounded-xl border border-slate-200 ${hClass}`}>
        {isSingle ? (
          <div className="w-3/4 space-y-1.5 rounded-xl bg-white p-3 shadow-xs border border-amber-200">
            <div className="mx-auto h-2 w-16 rounded" style={{ backgroundColor: accent }} />
            <div className="h-3 w-full rounded bg-slate-100" />
            <div className="h-3 w-full rounded bg-slate-100" />
            <div className="h-4 w-full rounded-full" style={{ backgroundColor: accent }} />
          </div>
        ) : (
          <div className="grid h-full w-full grid-cols-12 gap-2">
            <div className="col-span-7 flex flex-col gap-1.5">
              {variant === '3step' && (
                <div className="flex gap-1">
                  <div className="h-2 flex-1 rounded-full" style={{ backgroundColor: accent }} />
                  <div className="h-2 flex-1 rounded-full bg-slate-300" />
                  <div className="h-2 flex-1 rounded-full bg-slate-300" />
                </div>
              )}
              {variant === 'progress-bar' && (
                <div className="h-2 w-full rounded-full bg-emerald-200 overflow-hidden"><div className="h-full w-2/3" style={{ backgroundColor: accent }} /></div>
              )}
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex-1 rounded-md border border-slate-200 bg-white px-2 flex items-center gap-1.5">
                  <div className="h-3.5 w-3.5 rounded bg-slate-200" />
                  <div className="h-1.5 flex-1 rounded bg-slate-300" />
                </div>
              ))}
            </div>
            <div className={`col-span-5 flex flex-col justify-between rounded-lg p-2 ${isDarkRight ? 'bg-[#0F172A] text-white' : 'bg-white border border-slate-200'}`}>
              <div className="space-y-1">
                <div className="h-2 w-12 rounded" style={{ backgroundColor: accent }} />
                <div className="h-1.5 w-full rounded bg-current opacity-20" />
                <div className="h-1.5 w-3/4 rounded bg-current opacity-20" />
              </div>
              <div className="h-4 w-full rounded-full" style={{ backgroundColor: accent }} />
            </div>
          </div>
        )}
      </div>
    );
  }

  if (template.type === 'NOT_FOUND_404') {
    return (
      <div style={{ backgroundColor: surface, color: ink }} className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-center ${hClass}`}>
        <span className="font-serif text-3xl font-black tracking-tight" style={{ color: accent }}>
          404
        </span>
        <div className="h-2 w-28 rounded-full bg-current opacity-30" />
        {variant === 'bestsellers' && (
          <div className="mt-1 flex gap-1">
            {[1, 2, 3, 4].map((i) => <div key={i} className="h-5 w-6 rounded bg-white border border-black/10" />)}
          </div>
        )}
        <div className="mt-1 h-4 w-16 rounded-full" style={{ backgroundColor: accent }} />
      </div>
    );
  }

  // POPUP
  return (
    <div className={`relative flex items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-900/25 ${hClass}`}>
      <div
        style={{ backgroundColor: surface, color: ink }}
        className="flex w-4/5 flex-col items-center gap-1.5 rounded-xl p-3 text-center shadow-lg border border-black/10"
      >
        <div className="h-1.5 w-10 rounded-full" style={{ backgroundColor: accent }} />
        <div className="h-2.5 w-24 rounded bg-current opacity-80" />
        <div className="h-1.5 w-28 rounded bg-current opacity-30" />
        <div className="mt-1 h-4 w-20 rounded-full" style={{ backgroundColor: accent }} />
      </div>
    </div>
  );
}
