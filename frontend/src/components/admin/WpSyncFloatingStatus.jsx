import { Link, useLocation } from 'react-router-dom';
import { AlertCircle, CheckCircle2, CloudDownload, Loader2, X } from 'lucide-react';
import { useWpSyncStore } from '../../store/wpSyncStore';

export function WpSyncFloatingStatus() {
  const location = useLocation();
  const catalogJob = useWpSyncStore((s) => s.catalogJob);
  const ordersJob = useWpSyncStore((s) => s.ordersJob);
  const dismissedPill = useWpSyncStore((s) => s.dismissedPill);
  const setDismissedPill = useWpSyncStore((s) => s.setDismissedPill);
  const clearCatalogJob = useWpSyncStore((s) => s.clearCatalogJob);
  const clearOrdersJob = useWpSyncStore((s) => s.clearOrdersJob);

  const activeJob =
    ordersJob?.status === 'RUNNING'
      ? { kind: 'Orders', ...ordersJob }
      : catalogJob?.status === 'RUNNING'
      ? { kind: 'Catalog', ...catalogJob }
      : ordersJob && ['COMPLETED', 'FAILED', 'INTERRUPTED'].includes(ordersJob.status)
      ? { kind: 'Orders', ...ordersJob }
      : catalogJob && ['COMPLETED', 'FAILED', 'INTERRUPTED'].includes(catalogJob.status)
      ? { kind: 'Catalog', ...catalogJob }
      : null;

  if (!activeJob) return null;
  if (location.pathname.startsWith('/admin/wp-sync')) return null;
  if (activeJob.status !== 'RUNNING' && dismissedPill) return null;

  const isRunning = activeJob.status === 'RUNNING';
  const isOk = activeJob.status === 'COMPLETED';

  return (
    <div className="fixed right-3 left-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl sm:right-4 sm:left-auto sm:w-[300px] lg:bottom-4">
      <div className="flex items-start justify-between gap-2">
        <Link
          to="/admin/wp-sync"
          className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
        >
          <span
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
              isRunning
                ? 'bg-indigo-50 text-indigo-600'
                : isOk
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-amber-50 text-amber-600'
            }`}
          >
            {isRunning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isOk ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1 text-xs font-bold text-slate-900">
              <CloudDownload className="h-3 w-3 text-slate-400" />
              WP {activeJob.kind} Import {isRunning ? `(${activeJob.percent || 0}%)` : activeJob.status}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-slate-500">{activeJob.phase}</p>
          </div>
        </Link>
        {!isRunning && (
          <button
            type="button"
            onClick={() => {
              setDismissedPill(true);
              if (ordersJob && ordersJob.status !== 'RUNNING') clearOrdersJob();
              if (catalogJob && catalogJob.status !== 'RUNNING') clearCatalogJob();
            }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            title="Dismiss"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {isRunning && (
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${Math.max(5, activeJob.percent || 0)}%` }}
          />
        </div>
      )}
    </div>
  );
}
