import { ChevronLeft, ChevronRight } from 'lucide-react';

export function PaginationBar({
  page = 1,
  pageSize = 24,
  total = 0,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [12, 24, 48, 96],
  compact = false,
  className = '',
}) {
  const safeTotal = Math.max(0, Number(total) || 0);
  const safePageSize = Math.max(1, Number(pageSize) || 24);
  const totalPages = Math.max(1, Math.ceil(safeTotal / safePageSize));
  const safePage = Math.min(totalPages, Math.max(1, Number(page) || 1));

  if (safeTotal === 0) return null;
  const start = (safePage - 1) * safePageSize + 1;
  const end = Math.min(safeTotal, safePage * safePageSize);

  const go = (next) => {
    const clamped = Math.min(totalPages, Math.max(1, next));
    if (clamped !== safePage && onPageChange) onPageChange(clamped);
  };

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 ${className}`}
    >
      <div className="flex items-center gap-2">
        {onPageSizeChange && !compact && (
          <select
            value={safePageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange?.(1);
            }}
            aria-label="Items per page"
            className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-500"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt} / page
              </option>
            ))}
          </select>
        )}
        <span className="tabular-nums text-[11px] font-medium text-slate-500">
          {start}–{end} of <strong className="text-slate-800">{safeTotal}</strong>
        </span>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => go(safePage - 1)}
          aria-label="Previous page"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="min-w-[52px] text-center text-[11px] font-bold tabular-nums text-slate-700">
          {safePage} / {totalPages}
        </span>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => go(safePage + 1)}
          aria-label="Next page"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:opacity-35"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
