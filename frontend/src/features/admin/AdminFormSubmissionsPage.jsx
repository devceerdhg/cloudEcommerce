import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Inbox, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { PaginationBar } from '../../components/common/PaginationBar';

const STATUS_OPTIONS = ['ALL', 'NEW', 'CONTACTED', 'ARCHIVED'];

export function AdminFormSubmissionsPage() {
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, q]);

  const { data: submissions = [], isLoading } = useQuery({
    queryKey: ['cms', 'admin', 'form-submissions', statusFilter, q],
    queryFn: () =>
      adminApi.getAdminCmsFormSubmissions({
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
        ...(q.trim() ? { q: q.trim() } : {}),
      }),
  });

  const totalPages = Math.max(1, Math.ceil(submissions.length / pageSize));
  const curPage = Math.min(page, totalPages);
  const pagedSubmissions = submissions.slice((curPage - 1) * pageSize, curPage * pageSize);

  const handleStatusChange = async (id, status) => {
    try {
      await adminApi.updateAdminCmsFormSubmission(id, { status });
      toast.success(`Marked as ${status}`);
      queryClient.invalidateQueries({ queryKey: ['cms', 'admin', 'form-submissions'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDelete = async (sub) => {
    const ok = await confirm({
      title: 'Delete Submission?',
      message: `Remove submission from ${sub.customerName || sub.customerPhone || 'lead'}?`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await adminApi.deleteAdminCmsFormSubmission(sub._id);
      toast.success('Submission deleted');
      queryClient.invalidateQueries({ queryKey: ['cms', 'admin', 'form-submissions'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  return (
    <div className="min-w-0 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Form Submissions</h1>
        <p className="text-xs text-slate-500">
          Leads and inquiries submitted through Page Builder Form widgets.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto pb-0.5">
          {STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold sm:min-h-0 ${
                statusFilter === st
                  ? 'bg-[#1F171A] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, phone, form..."
            className="min-h-[36px] w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs outline-none focus:border-[#B76E79]"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {/* Mobile card view */}
        <div className="divide-y divide-slate-100 md:hidden">
          {isLoading ? (
            <div className="px-4 py-10 text-center text-xs text-slate-400">Loading submissions...</div>
          ) : submissions.length === 0 ? (
            <div className="px-4 py-14 text-center text-xs text-slate-400">
              <Inbox className="mx-auto mb-2 h-6 w-6 opacity-50" />
              No form submissions yet.
            </div>
          ) : (
            pagedSubmissions.map((sub) => (
              <div key={sub._id} className="space-y-2.5 p-4 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">{sub.customerName || 'Anonymous'}</p>
                    <p className="break-all text-[11px] text-slate-500">
                      {sub.customerPhone || sub.customerEmail || '—'}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {sub.createdAt ? new Date(sub.createdAt).toLocaleString() : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(sub)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Delete submission"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-medium text-slate-800">{sub.formName || 'Form'}</span>
                    {sub.pageSlug && (
                      <span className="ml-1.5 break-all font-mono text-[10px] text-slate-400">/page/{sub.pageSlug}</span>
                    )}
                  </div>
                  <select
                    value={sub.status}
                    onChange={(e) => handleStatusChange(sub._id, e.target.value)}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700"
                  >
                    <option value="NEW">NEW</option>
                    <option value="CONTACTED">CONTACTED</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </div>
                {Object.keys(sub.fields || {}).length > 0 && (
                  <div className="space-y-0.5 rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-600">
                    {Object.entries(sub.fields || {}).map(([k, v]) => (
                      <p key={k} className="break-words">
                        <span className="font-semibold capitalize text-slate-800">{k}:</span>{' '}
                        {String(v)}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Lead</th>
                <th className="px-5 py-3">Form / Page</th>
                <th className="px-5 py-3">Submitted Fields</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    Loading submissions...
                  </td>
                </tr>
              ) : submissions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-14 text-center text-slate-400">
                    <Inbox className="mx-auto mb-2 h-6 w-6 opacity-50" />
                    No form submissions yet.
                  </td>
                </tr>
              ) : (
                pagedSubmissions.map((sub) => (
                  <tr key={sub._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">
                        {sub.customerName || 'Anonymous'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {sub.customerPhone || sub.customerEmail || '—'}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {sub.createdAt ? new Date(sub.createdAt).toLocaleString() : ''}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-800">{sub.formName || 'Form'}</p>
                      {sub.pageSlug && (
                        <p className="font-mono text-[10px] text-slate-400">/page/{sub.pageSlug}</p>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="max-w-xs space-y-0.5 text-[11px] text-slate-600">
                        {Object.entries(sub.fields || {}).map(([k, v]) => (
                          <p key={k} className="truncate">
                            <span className="font-semibold capitalize text-slate-800">{k}:</span>{' '}
                            {String(v)}
                          </p>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <select
                        value={sub.status}
                        onChange={(e) => handleStatusChange(sub._id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                      >
                        <option value="NEW">NEW</option>
                        <option value="CONTACTED">CONTACTED</option>
                        <option value="ARCHIVED">ARCHIVED</option>
                      </select>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(sub)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <PaginationBar
        page={curPage}
        pageSize={pageSize}
        total={submissions.length}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[10, 20, 50, 100]}
      />
    </div>
  );
}
