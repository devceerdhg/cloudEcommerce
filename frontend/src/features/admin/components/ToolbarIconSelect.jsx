import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';

export function ToolbarIconSelect({
  icon: Icon,
  value = '',
  options = [],
  onChange,
  title = 'Filter',
  defaultValue = '',
}) {
  const btnRef = useRef(null);
  const menuRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);

  const isFiltered = value !== defaultValue && value !== '';
  const selectedOpt = options.find((o) => o.value === value);

  const toggle = () => {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const width = 188;
      const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));
      setPos({
        position: 'fixed',
        top: rect.bottom + 6,
        left,
        width,
        zIndex: 120,
      });
    }
    setOpen((v) => !v);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (btnRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative shrink-0">
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={isFiltered ? `${title}: ${selectedOpt?.label || value}` : title}
        title={isFiltered ? `${title}: ${selectedOpt?.label || value}` : title}
        className={`relative inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
          isFiltered
            ? 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
            : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white'
        }`}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" />
        {isFiltered && (
          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-indigo-600 ring-2 ring-white" />
        )}
      </button>

      {open &&
        pos &&
        createPortal(
          <div
            ref={menuRef}
            style={pos}
            data-admin-mode={document.querySelector('.admin-shell')?.getAttribute('data-admin-mode') || 'light'}
            data-admin-glass={document.querySelector('.admin-shell')?.getAttribute('data-admin-glass') || 'on'}
            className="admin-portal-popover animate-dropdown-down overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-[0_14px_34px_rgba(15,23,42,0.14)]"
          >
            <p className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {title}
            </p>
            <div className="max-h-60 overflow-y-auto">
              {options.map((opt) => {
                const active = opt.value === value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => {
                      onChange?.(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition ${
                      active
                        ? 'bg-indigo-50 font-semibold text-indigo-700'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {active && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" />}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
