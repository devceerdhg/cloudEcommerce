import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: '7d', label: '7d' },
  { id: '30d', label: '30d' },
  { id: '90d', label: '90d' },
  { id: '1y', label: '1Y' },
  { id: 'month', label: 'This Month' },
];

function pad(n) {
  return String(n).padStart(2, '0');
}

function toDateStr(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toDateTimeStr(d) {
  return `${toDateStr(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function parseParts(val) {
  if (!val) return { date: '', time: '' };
  const [date = '', time = ''] = String(val).split('T');
  return { date, time: time.slice(0, 5) };
}

function formatShort(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function computePresetRange(presetId) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59);
  if (presetId === 'today') {
    return { from: toDateTimeStr(startOfToday), to: toDateTimeStr(endOfToday) };
  }
  if (presetId === 'yesterday') {
    const s = new Date(startOfToday);
    s.setDate(s.getDate() - 1);
    const e = new Date(endOfToday);
    e.setDate(e.getDate() - 1);
    return { from: toDateTimeStr(s), to: toDateTimeStr(e) };
  }
  if (presetId === '7d') {
    const s = new Date(startOfToday);
    s.setDate(s.getDate() - 6);
    return { from: toDateTimeStr(s), to: toDateTimeStr(endOfToday) };
  }
  if (presetId === '30d') {
    const s = new Date(startOfToday);
    s.setDate(s.getDate() - 29);
    return { from: toDateTimeStr(s), to: toDateTimeStr(endOfToday) };
  }
  if (presetId === '90d') {
    const s = new Date(startOfToday);
    s.setDate(s.getDate() - 89);
    return { from: toDateTimeStr(s), to: toDateTimeStr(endOfToday) };
  }
  if (presetId === '1y') {
    const s = new Date(startOfToday);
    s.setDate(s.getDate() - 364);
    return { from: toDateTimeStr(s), to: toDateTimeStr(endOfToday) };
  }
  if (presetId === 'month') {
    const s = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0);
    return { from: toDateTimeStr(s), to: toDateTimeStr(endOfToday) };
  }
  return { from: '', to: '' };
}

function detectActivePreset(from, to) {
  if (!from && !to) return '';
  for (const p of PRESETS) {
    const r = computePresetRange(p.id);
    if (r.from === from && r.to === to) return p.id;
  }
  return '';
}

export function DateTimeRangePicker({
  dateFrom = '',
  dateTo = '',
  onChange,
  className = '',
  embedded = false,
}) {
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);

  const [draftFrom, setDraftFrom] = useState(dateFrom);
  const [draftTo, setDraftTo] = useState(dateTo);
  const [pickingEnd, setPickingEnd] = useState(false);

  const baseDate = dateFrom ? new Date(dateFrom) : new Date();
  const [viewYear, setViewYear] = useState(
    Number.isNaN(baseDate.getTime()) ? new Date().getFullYear() : baseDate.getFullYear()
  );
  const [viewMonth, setViewMonth] = useState(
    Number.isNaN(baseDate.getTime()) ? new Date().getMonth() : baseDate.getMonth()
  );

  const activePreset = detectActivePreset(dateFrom, dateTo);
  const hasValue = Boolean(dateFrom || dateTo);

  const openPopover = () => {
    setDraftFrom(dateFrom);
    setDraftTo(dateTo);
    setPickingEnd(false);
    const b = dateFrom ? new Date(dateFrom) : new Date();
    if (!Number.isNaN(b.getTime())) {
      setViewYear(b.getFullYear());
      setViewMonth(b.getMonth());
    }
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const width = Math.min(320, window.innerWidth - 24);
      const left = Math.max(12, Math.min(rect.left + rect.width / 2 - width / 2, window.innerWidth - width - 12));
      const estHeight = 420;
      const openUp = window.innerHeight - rect.bottom < estHeight && rect.top > estHeight;
      setPos({
        position: 'fixed',
        width,
        left,
        top: openUp ? undefined : rect.bottom + 8,
        bottom: openUp ? window.innerHeight - rect.top + 8 : undefined,
        zIndex: 120,
      });
    }
    setOpen((v) => !v);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        popoverRef.current?.contains(e.target)
      ) {
        return;
      }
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

  const stepMonth = (delta) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const fromParts = parseParts(draftFrom);
  const toParts = parseParts(draftTo);

  const handleDayClick = (isoDate) => {
    if (!pickingEnd) {
      const t = fromParts.time || '00:00';
      setDraftFrom(`${isoDate}T${t}`);
      if (draftTo && toParts.date < isoDate) {
        setDraftTo('');
      }
      setPickingEnd(true);
    } else {
      const t = toParts.time || '23:59';
      if (fromParts.date && isoDate < fromParts.date) {
        setDraftTo(`${fromParts.date}T${t}`);
        setDraftFrom(`${isoDate}T${fromParts.time || '00:00'}`);
      } else {
        setDraftTo(`${isoDate}T${t}`);
      }
      setPickingEnd(false);
    }
  };

  const handleTimeChange = (which, nextTime) => {
    const clean = nextTime || (which === 'from' ? '00:00' : '23:59');
    const fallbackDate = toDateStr(new Date());
    if (which === 'from') {
      setDraftFrom(`${fromParts.date || fallbackDate}T${clean}`);
    } else {
      setDraftTo(`${toParts.date || fromParts.date || fallbackDate}T${clean}`);
    }
  };

  const handlePreset = (presetId) => {
    const r = computePresetRange(presetId);
    setDraftFrom(r.from);
    setDraftTo(r.to);
    onChange?.(r.from, r.to);
    setOpen(false);
  };

  const handleApply = () => {
    onChange?.(draftFrom, draftTo);
    setOpen(false);
  };

  const handleClear = (e) => {
    e?.stopPropagation?.();
    setDraftFrom('');
    setDraftTo('');
    onChange?.('', '');
    setOpen(false);
  };

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const cells = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const todayIso = toDateStr(new Date());

  const triggerLabel = hasValue
    ? activePreset
      ? PRESETS.find((p) => p.id === activePreset)?.label
      : dateFrom && dateTo
      ? `${formatShort(dateFrom)} – ${formatShort(dateTo)}`
      : dateFrom
      ? `From ${formatShort(dateFrom)}`
      : `Until ${formatShort(dateTo)}`
    : 'Date & time';

  return (
    <div ref={triggerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={openPopover}
        aria-expanded={open}
        aria-label={hasValue ? triggerLabel : 'Filter orders by date & time'}
        title={
          hasValue
            ? `${dateFrom ? formatShort(dateFrom) : 'Start'} → ${dateTo ? formatShort(dateTo) : 'End'}`
            : 'Filter orders by date & time'
        }
        className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg text-[11px] font-semibold transition ${
          embedded
            ? hasValue
              ? 'h-7 bg-indigo-600 px-2.5 text-white hover:bg-indigo-700'
              : 'h-7 w-7 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            : hasValue
              ? 'admin-date-trigger h-8 border border-indigo-300 bg-indigo-50 px-2.5 text-indigo-700 hover:bg-indigo-100'
              : 'h-8 w-8 border border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white'
        }`}
      >
        <Calendar className="h-3.5 w-3.5 shrink-0" />
        {hasValue && <span className="max-w-[180px] truncate">{triggerLabel}</span>}
        {hasValue && (
          <span
            role="button"
            tabIndex={0}
            aria-label="Clear date filter"
            onClick={handleClear}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleClear(e);
            }}
            className="ml-0.5 rounded p-0.5 hover:bg-indigo-200/70"
          >
            <X className="h-3 w-3" />
          </span>
        )}
      </button>

      {open &&
        pos &&
        createPortal(
          <div
            ref={popoverRef}
            style={pos}
            data-admin-mode={document.querySelector('.admin-shell')?.getAttribute('data-admin-mode') || 'light'}
            data-admin-glass={document.querySelector('.admin-shell')?.getAttribute('data-admin-glass') || 'on'}
            className="admin-portal-popover animate-dropdown-down rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_16px_40px_rgba(15,23,42,0.16)]"
          >
            {/* Quick Presets inside picker */}
            <div className="mb-3 flex flex-wrap items-center gap-1 border-b border-slate-100 pb-2.5">
              {PRESETS.map((p) => {
                const isAct = detectActivePreset(draftFrom, draftTo) === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handlePreset(p.id)}
                    className={`h-7 flex-1 whitespace-nowrap rounded-lg px-2 text-[10.5px] font-semibold transition ${
                      isAct
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* Active range step hint */}
            <div className="mb-2 flex items-center justify-between text-[10.5px]">
              <button
                type="button"
                onClick={() => setPickingEnd(false)}
                className={`rounded-md px-2 py-0.5 font-semibold transition ${
                  !pickingEnd ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                From: {fromParts.date || 'Pick date'}
              </button>
              <button
                type="button"
                onClick={() => setPickingEnd(true)}
                className={`rounded-md px-2 py-0.5 font-semibold transition ${
                  pickingEnd ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                To: {toParts.date || 'Pick date'}
              </button>
            </div>

            {/* Month Header */}
            <div className="mb-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => stepMonth(-1)}
                aria-label="Previous month"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:bg-slate-100"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="text-xs font-bold text-slate-900">
                {MONTH_NAMES[viewMonth]} {viewYear}
              </span>
              <button
                type="button"
                onClick={() => stepMonth(1)}
                aria-label="Next month"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:bg-slate-100"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Weekdays */}
            <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-bold uppercase text-slate-400">
              {WEEKDAYS.map((w) => (
                <span key={w} className="py-0.5">{w}</span>
              ))}
            </div>

            {/* Calendar Days */}
            <div className="grid grid-cols-7 gap-y-0.5 text-center text-[11px]">
              {cells.map((day, idx) => {
                if (!day) return <span key={`e-${idx}`} />;
                const iso = toDateStr(new Date(viewYear, viewMonth, day));
                const isStart = fromParts.date === iso;
                const isEnd = toParts.date === iso;
                const inRange =
                  fromParts.date && toParts.date && iso > fromParts.date && iso < toParts.date;
                const isToday = iso === todayIso;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => handleDayClick(iso)}
                    className={`mx-auto flex h-8 w-8 items-center justify-center rounded-lg font-medium transition ${
                      isStart || isEnd
                        ? 'bg-indigo-600 font-bold text-white shadow-xs'
                        : inRange
                        ? 'bg-indigo-50 text-indigo-700'
                        : isToday
                        ? 'border border-indigo-300 font-semibold text-indigo-700 hover:bg-indigo-50'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            {/* Time Inputs inside picker */}
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-2.5">
              <label className="space-y-1">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-slate-400">
                  <Clock className="h-3 w-3" /> Start Time
                </span>
                <input
                  type="time"
                  value={fromParts.time || '00:00'}
                  onChange={(e) => handleTimeChange('from', e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-[11px] font-medium text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
                />
              </label>
              <label className="space-y-1">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-slate-400">
                  <Clock className="h-3 w-3" /> End Time
                </span>
                <input
                  type="time"
                  value={toParts.time || '23:59'}
                  onChange={(e) => handleTimeChange('to', e.target.value)}
                  className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-[11px] font-medium text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
                />
              </label>
            </div>

            {/* Footer actions */}
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
              <button
                type="button"
                onClick={handleClear}
                className="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="rounded-lg bg-indigo-600 px-4 py-1.5 text-[11px] font-bold text-white transition hover:bg-indigo-700"
              >
                Apply
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
