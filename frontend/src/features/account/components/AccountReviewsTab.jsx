import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Star, Trash2, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import { reviewApi } from '../../../api/review.api';
import { DEFAULT_PRODUCT_IMAGE } from '../../../utils/defaultImages';

export function AccountReviewsTab() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['my-reviews'],
    queryFn: () => reviewApi.getMyReviews(),
  });

  const deleteMutation = useMutation({
    mutationFn: (reviewId) => reviewApi.deleteReview(reviewId),
    onSuccess: () => {
      toast.success('Review deleted');
      queryClient.invalidateQueries({ queryKey: ['my-reviews'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Unable to delete review');
    },
  });

  const reviews = data?.reviews || [];

  return (
    <div className="rounded-2xl border border-line bg-white p-5 sm:rounded-3xl sm:p-7">
      <div className="flex items-center gap-2.5 border-b border-line pb-4">
        <MessageSquare className="h-5 w-5 text-rose-brand" />
        <div>
          <h3 className="font-serif text-xl font-semibold text-ink sm:text-2xl">My Reviews</h3>
          <p className="text-xs text-ink-muted">
            Feedback you&apos;ve shared on purchased or browsed products.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="mt-5 space-y-3">
          <div className="h-24 animate-pulse rounded-2xl bg-line/50" />
          <div className="h-24 animate-pulse rounded-2xl bg-line/50" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm text-ink-muted">You haven&apos;t written any product reviews yet.</p>
          <Link
            to="/shop"
            className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand"
          >
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {reviews.map((review) => (
            <div
              key={review._id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-canvas p-4 sm:flex-row sm:items-start sm:p-5"
            >
              <div className="flex min-w-0 flex-1 gap-3.5">
                {review.product && (
                  <Link
                    to={`/product/${review.product.slug}`}
                    className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-white"
                  >
                    <img loading="lazy" decoding="async"
                      src={review.product.images?.[0]?.url || DEFAULT_PRODUCT_IMAGE}
                      alt={review.product.title}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                )}

                <div className="min-w-0 flex-1 space-y-1">
                  {review.product ? (
                    <Link
                      to={`/product/${review.product.slug}`}
                      className="font-semibold text-ink hover:text-rose-brand"
                    >
                      {review.product.title}
                    </Link>
                  ) : (
                    <p className="font-semibold text-ink">Product</p>
                  )}

                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`h-3.5 w-3.5 ${
                          idx < review.rating
                            ? 'fill-rose-brand text-rose-brand'
                            : 'text-line'
                        }`}
                      />
                    ))}
                    <span className="ml-2 text-xs text-ink-muted">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  {review.title && <p className="text-sm font-semibold text-ink">{review.title}</p>}
                  {review.comment && <p className="text-sm text-ink-muted">{review.comment}</p>}
                </div>
              </div>

              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(review._id)}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 self-start rounded-full border border-line bg-white px-4 py-1.5 text-xs font-semibold text-rose-deep transition hover:bg-rose-tint disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
