import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useFloatingDropdown } from '../../hooks/useFloatingDropdown';

/**
 * Custom Rose Editorial Dropdown Select
 */
export function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select option',
  className = '',
  triggerClassName = '',
  variant = 'field',
  align = 'left',
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const menuRef = useRef(null);
  const { style: menuStyle, portalTarget } = useFloatingDropdown({
    open,
    rootRef,
    menuRef,
    minWidth: 170,
    estimatedHeight: 245,
    maxHeight: 245,
    align,
  });

  const normalized = options.map((opt) =>
    typeof opt === 'object' && opt !== null ? opt : { value: opt, label: String(opt) }
  );
  const selected = normalized.find((o) => String(o.value) === String(value));

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (
        rootRef.current &&
        !rootRef.current.contains(e.target) &&
        (!menuRef.current || !menuRef.current.contains(e.target))
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const baseTrigger =
    variant === 'pill'
      ? 'h-10 rounded-full border border-line bg-white px-4 text-xs font-semibold text-ink hover:border-rose-brand/60'
      : 'h-10 w-full rounded-xl border border-line bg-white px-3.5 text-xs font-medium text-ink hover:border-rose-brand/60';

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        aria-expanded={open}
        className={`inline-flex w-full items-center justify-between gap-2 text-left outline-none transition focus:border-rose-brand focus:ring-2 focus:ring-rose-brand/15 disabled:cursor-not-allowed disabled:opacity-50 ${baseTrigger} ${triggerClassName}`}
      >
        <span className={`truncate ${selected ? 'text-ink' : 'text-ink-muted'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-rose-brand transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open &&
        portalTarget &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={menuStyle}
            className="animate-dropdown-down space-y-1 overflow-y-auto rounded-2xl border border-line bg-white p-1.5 shadow-[0_14px_34px_rgba(31,23,26,0.12)]"
          >
            {normalized.map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange?.(opt.value);
                    setOpen(false);
                  }}
                  className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                    isSelected
                      ? 'bg-rose-tint font-semibold text-rose-deep'
                      : 'font-medium text-ink hover:bg-canvas'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-rose-brand" />}
                </button>
              );
            })}
          </div>,
          portalTarget
        )}
    </div>
  );
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseISODate(str) {
  if (!str) return null;
  const parts = String(str).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Custom Rose Editorial Date Picker
 */
export function CustomDatePicker({
  value = '',
  onChange,
  placeholder = 'Select date',
  minDate = '',
  className = '',
  clearable = false,
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const calendarRef = useRef(null);
  const { style: calendarStyle, portalTarget: calendarPortal } = useFloatingDropdown({
    open,
    rootRef,
    menuRef: calendarRef,
    fixedWidth: 296,
    estimatedHeight: 350,
    maxHeight: 380,
  });

  const selectedDate = parseISODate(value);
  const minDateObj = parseISODate(minDate);

  const [todayIso] = useState(() => toISODate(new Date()));
  const [viewYear, setViewYear] = useState(() => (parseISODate(value) || new Date()).getFullYear());
  const [viewMonth, setViewMonth] = useState(() => (parseISODate(value) || new Date()).getMonth());

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (
        rootRef.current &&
        !rootRef.current.contains(e.target) &&
        (!calendarRef.current || !calendarRef.current.contains(e.target))
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const openCalendar = () => {
    const base = parseISODate(value) || new Date();
    setViewYear(base.getFullYear());
    setViewMonth(base.getMonth());
    setOpen((o) => !o);
  };

  const stepMonth = (delta) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const cells = [
    ...Array(firstDayOfWeek).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const formattedLabel = selectedDate
    ? selectedDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : placeholder;

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={openCalendar}
        aria-expanded={open}
        className="inline-flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-line bg-white px-3.5 text-left text-xs font-medium text-ink outline-none transition hover:border-rose-brand/60 focus:border-rose-brand focus:ring-2 focus:ring-rose-brand/15"
      >
        <span className="flex items-center gap-2 truncate">
          <Calendar className="h-4 w-4 shrink-0 text-rose-brand" />
          <span className={selectedDate ? 'text-ink' : 'text-ink-muted'}>{formattedLabel}</span>
        </span>
        {clearable && value && (
          <span
            role="button"
            tabIndex={0}
            aria-label="Clear date"
            onClick={(e) => {
              e.stopPropagation();
              onChange?.('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.stopPropagation();
                onChange?.('');
              }
            }}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-rose-tint hover:text-rose-brand"
          >
            <X className="h-3.5 w-3.5" />
          </span>
        )}
      </button>

      {open &&
        calendarPortal &&
        calendarStyle &&
        createPortal(
          <div
            ref={calendarRef}
            role="listbox"
            style={calendarStyle}
            className="animate-dropdown-down overflow-y-auto rounded-2xl border border-line bg-white p-3.5 shadow-[0_14px_34px_rgba(31,23,26,0.14)]"
          >
          {/* Header: Month / Year navigation */}
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              aria-label="Previous month"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink transition hover:border-rose-brand hover:bg-rose-tint hover:text-rose-brand"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-serif text-sm font-semibold text-ink">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="Next month"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink transition hover:border-rose-brand hover:bg-rose-tint hover:text-rose-brand"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Weekday labels */}
          <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-bold uppercase tracking-wider text-ink-muted">
            {WEEKDAYS.map((day) => (
              <span key={day} className="py-1">
                {day}
              </span>
            ))}
          </div>

          {/* Day grid */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {cells.map((day, idx) => {
              if (!day) return <span key={`empty-${idx}`} />;
              const cellDate = new Date(viewYear, viewMonth, day);
              const iso = toISODate(cellDate);
              const isSelected = value === iso;
              const isToday = todayIso === iso;
              const isDisabled = Boolean(
                minDateObj && cellDate < new Date(minDateObj.setHours(0, 0, 0, 0))
              );

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    onChange?.(iso);
                    setOpen(false);
                  }}
                  className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full font-medium transition ${
                    isSelected
                      ? 'bg-rose-brand font-bold text-white shadow-sm'
                      : isToday
                        ? 'border border-rose-brand/50 bg-rose-tint/60 text-rose-deep'
                        : 'text-ink hover:bg-rose-tint'
                  } disabled:cursor-not-allowed disabled:opacity-30`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* Footer quick actions */}
          <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => {
                onChange?.(todayIso);
                setOpen(false);
              }}
              className="min-h-[36px] rounded-full px-3 py-1.5 text-rose-brand hover:bg-rose-tint"
            >
              Today
            </button>
            {clearable && (
              <button
                type="button"
                onClick={() => {
                  onChange?.('');
                  setOpen(false);
                }}
                className="min-h-[36px] rounded-full px-3 py-1.5 text-ink-muted hover:bg-canvas hover:text-ink"
              >
                Clear
              </button>
            )}
          </div>
          </div>,
          calendarPortal
        )}
    </div>
  );
}

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, h) => {
  const val = String(h).padStart(2, '0');
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const ampm = h < 12 ? 'AM' : 'PM';
  return { value: val, label: `${String(h12).padStart(2, '0')} ${ampm}` };
});

const MINUTE_OPTIONS = ['00', '15', '30', '45'].map((m) => ({ value: m, label: `:${m}` }));

/**
 * Custom Date + Time Picker (value format: "YYYY-MM-DDTHH:mm")
 */
export function CustomDateTimePicker({
  value = '',
  onChange,
  placeholder = 'Select date & time',
  className = '',
  clearable = true,
}) {
  const [datePart, timePart] = String(value || '').split('T');
  const [hh = '00', mm = '00'] = (timePart || '').split(':');

  const minuteOpts = MINUTE_OPTIONS.some((o) => o.value === mm)
    ? MINUTE_OPTIONS
    : [{ value: mm, label: `:${mm}` }, ...MINUTE_OPTIONS];

  const handleDateChange = (nextDate) => {
    if (!nextDate) {
      onChange?.('');
      return;
    }
    onChange?.(`${nextDate}T${hh || '00'}:${mm || '00'}`);
  };

  const handleHourChange = (nextH) => {
    const baseDate = datePart || new Date().toISOString().slice(0, 10);
    onChange?.(`${baseDate}T${nextH}:${mm || '00'}`);
  };

  const handleMinChange = (nextM) => {
    const baseDate = datePart || new Date().toISOString().slice(0, 10);
    onChange?.(`${baseDate}T${hh || '00'}:${nextM}`);
  };

  return (
    <div className={`grid grid-cols-2 items-center gap-1.5 sm:flex ${className}`}>
      <div className="col-span-2 sm:min-w-[140px] sm:flex-1">
        <CustomDatePicker
          value={datePart || ''}
          onChange={handleDateChange}
          placeholder={placeholder}
          clearable={clearable}
        />
      </div>
      <div className="col-span-1 sm:w-[88px] sm:shrink-0">
        <CustomSelect
          value={hh || '00'}
          onChange={handleHourChange}
          options={HOUR_OPTIONS}
          disabled={!datePart}
        />
      </div>
      <div className="col-span-1 sm:w-[70px] sm:shrink-0">
        <CustomSelect
          value={mm || '00'}
          onChange={handleMinChange}
          options={minuteOpts}
          disabled={!datePart}
          align="right"
        />
      </div>
    </div>
  );
}
