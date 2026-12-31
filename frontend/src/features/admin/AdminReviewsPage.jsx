import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Star, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { PaginationBar } from '../../components/common/PaginationBar';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';

export function AdminReviewsPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canDelete = hasPermission(currentUser, 'reviews.delete');
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const { data: reviews = [], isLoading } = useQuery({
    queryKey: ['admin', 'reviews'],
    queryFn: () => adminApi.getReviews(),
  });
  const totalPages = Math.max(1, Math.ceil(reviews.length / pageSize));
  const curPage = Math.min(page, totalPages);
  const pagedReviews = reviews.slice((curPage - 1) * pageSize, curPage * pageSize);

  const handleDelete = async (id) => {
    if (!canDelete) return;
    const ok = await confirm({
      title: 'Delete Review?',
      message: 'Are you sure you want to permanently delete this customer review?',
      confirmText: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await adminApi.deleteReview(id);
      toast.success('Review removed');
      queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] });
    } catch {
      toast.error('Failed to delete review');
    }
  };

  return (
    <div className="min-w-0 space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Reviews Moderation</h1>
        <p className="text-xs text-slate-500">Monitor customer ratings and moderate product feedback</p>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {isLoading ? (
          <div className="p-10 text-center text-xs text-slate-400">Loading reviews...</div>
        ) : reviews.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">No customer reviews submitted yet.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pagedReviews.map((rev) => (
              <div key={rev._id} className="flex items-start justify-between gap-3 p-4 text-xs sm:gap-4 sm:p-5">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">{rev.product?.title || 'Product'}</span>
                    <span className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-800">
                      {rev.rating} <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    </span>
                  </div>
                  {rev.title && <p className="break-words font-medium text-slate-800">{rev.title}</p>}
                  <p className="break-words text-slate-600">{rev.comment}</p>
                  <p className="break-words text-[11px] text-slate-400">
                    By {rev.user?.name} ({rev.user?.email}) · {new Date(rev.createdAt).toLocaleDateString()}
                  </p>
                </div>

                {canDelete && (
                  <button
                    type="button"
                    onClick={() => handleDelete(rev._id)}
                    aria-label="Delete review"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <PaginationBar
        page={curPage}
        pageSize={pageSize}
        total={reviews.length}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[10, 20, 50, 100]}
      />
    </div>
  );
}
