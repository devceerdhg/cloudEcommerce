import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { useFloatingDropdown } from '../../hooks/useFloatingDropdown';

/**
 * Reusable styled dropdown with built-in live search, optional image thumbnails,
 * sublabels, Escape/outside-click dismissal, and optional server-side search callback.
 */
export function SearchableSelect({
  value = '',
  onChange,
  options = [],
  placeholder = 'Select an option...',
  searchPlaceholder = 'Search...',
  emptyText = 'No matching options',
  className = '',
  buttonClassName = '',
  onSearchChange,
  disabled = false,
  clearable = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef(null);
  const menuRef = useRef(null);
  const inputRef = useRef(null);

  const { style: menuStyle, portalTarget } = useFloatingDropdown({
    open,
    rootRef: wrapRef,
    menuRef,
    minWidth: 220,
    estimatedHeight: 280,
    maxHeight: 300,
  });

  const selectedOption = useMemo(
    () => options.find((opt) => String(opt.value) === String(value)) || null,
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || onSearchChange) return options;
    return options.filter((opt) => {
      const hay = `${opt.label || ''} ${opt.sublabel || ''} ${opt.keywords || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, query, onSearchChange]);

  useEffect(() => {
    if (!open) return undefined;
    const isCoarsePointer =
      typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    const timer = isCoarsePointer ? null : setTimeout(() => inputRef.current?.focus(), 20);
    const onOutside = (e) => {
      if (
        wrapRef.current &&
        !wrapRef.current.contains(e.target) &&
        (!menuRef.current || !menuRef.current.contains(e.target))
      ) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleQueryChange = (val) => {
    setQuery(val);
    onSearchChange?.(val);
  };

  const handleSelect = (optValue) => {
    onChange?.(optValue);
    setOpen(false);
    setQuery('');
    onSearchChange?.('');
  };

  return (
    <div ref={wrapRef} className={`relative min-w-0 ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 text-left text-xs font-medium text-slate-800 shadow-2xs transition hover:border-rose-brand/60 focus:border-rose-brand focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${buttonClassName}`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {selectedOption?.image && (
            <img
              src={selectedOption.image}
              alt=""
              className="h-5 w-5 shrink-0 rounded object-cover"
            />
          )}
          <span className={`truncate ${selectedOption ? 'text-slate-800' : 'text-slate-400'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {clearable && selectedOption && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear selection"
              onClick={(e) => {
                e.stopPropagation();
                handleSelect('');
              }}
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown
            className={`h-3.5 w-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      {open &&
        portalTarget &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={menuStyle}
            className="animate-dropdown-down flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex shrink-0 items-center gap-2 border-b border-slate-100 bg-slate-50/70 px-2.5 py-2">
              <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                data-bare-input="true"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="min-h-[30px] w-full bg-transparent text-xs text-slate-800 outline-none placeholder:text-slate-400"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => handleQueryChange('')}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-1">
              {filtered.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-slate-400">{emptyText}</div>
              ) : (
                filtered.map((opt) => {
                  const isAct = String(opt.value) === String(value);
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      role="option"
                      aria-selected={isAct}
                      onClick={() => handleSelect(opt.value)}
                      className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                        isAct
                          ? 'bg-rose-tint font-bold text-rose-deep'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-2">
                        {opt.image && (
                          <img
                            src={opt.image}
                            alt=""
                            className="h-7 w-7 shrink-0 rounded-md border border-slate-100 object-cover"
                          />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{opt.label}</span>
                          {opt.sublabel && (
                            <span className="block truncate text-[10.5px] font-normal text-slate-400">
                              {opt.sublabel}
                            </span>
                          )}
                        </span>
                      </span>
                      {isAct && <Check className="h-3.5 w-3.5 shrink-0 text-rose-brand" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          portalTarget
        )}
    </div>
  );
}
