import { useState } from 'react';
import { History, RotateCcw, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';

export function RevisionsDrawer({ open, onClose, pageId, revisions = [], onRestored }) {
  const [restoringId, setRestoringId] = useState(null);

  if (!open) return null;

  const list = [...(Array.isArray(revisions) ? revisions : [])].reverse();

  const handleRestore = async (rev) => {
    setRestoringId(rev._id);
    try {
      const updated = await adminApi.restoreCmsPageRevision(pageId, rev._id);
      toast.success('Revision restored');
      onRestored?.(updated);
      onClose?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to restore revision');
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-900/40" onClick={onClose} />
      <aside className="relative flex h-full w-full max-w-sm flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#B76E79]" />
            <h2 className="text-sm font-bold text-slate-900">Revision History</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {list.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-400">
              No snapshots saved yet. Snapshots are created automatically when you save or apply a template.
            </p>
          ) : (
            list.map((rev, idx) => {
              const secCount = rev.builderData?.sections?.length || 0;
              const dateLabel = rev.savedAt
                ? new Date(rev.savedAt).toLocaleString()
                : 'Unknown time';
              return (
                <div
                  key={rev._id || idx}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {rev.label || 'Auto snapshot'}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        {rev.savedBy || 'Admin'} • {dateLabel}
                      </p>
                      <p className="mt-1 text-[10px] font-medium text-[#B76E79]">
                        {secCount} section{secCount === 1 ? '' : 's'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(restoringId)}
                      onClick={() => handleRestore(rev)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1F171A] px-2.5 py-1.5 text-[10px] font-semibold text-white hover:bg-[#B76E79] disabled:opacity-50"
                    >
                      <RotateCcw className="h-3 w-3" />
                      {restoringId === rev._id ? '...' : 'Restore'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
