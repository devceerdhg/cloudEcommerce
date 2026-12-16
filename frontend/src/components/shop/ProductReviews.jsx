import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Star, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { reviewApi } from '../../api/review.api';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';

export function ProductReviews({ productId, ratingsAvg = 0, ratingsCount = 0 }) {
  const { isAuthenticated, user } = useAuthStore();
  const queryClient = useQueryClient();

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['reviews', productId],
    queryFn: () => reviewApi.getProductReviews(productId),
    enabled: Boolean(productId),
  });

  const reviews = data?.reviews || [];
  const breakdown = data?.ratingBreakdown || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  const totalReviews = data?.pagination?.total ?? ratingsCount;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (comment.trim().length < 5) {
      toast.error('Please write at least 5 characters');
      return;
    }
    setSubmitting(true);
    try {
      await reviewApi.submitReview(productId, { rating, title, comment });
      toast.success('Review published');
      setTitle('');
      setComment('');
      queryClient.invalidateQueries({ queryKey: ['reviews', productId] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId) => {
    try {
      await reviewApi.deleteReview(reviewId);
      toast.success('Review deleted');
      queryClient.invalidateQueries({ queryKey: ['reviews', productId] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to delete review');
    }
  };

  return (
    <section className="space-y-8 border-t border-line pt-10">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-rose-brand">
          Feedback
        </p>
        <h2 className="mt-1 font-serif text-2xl font-semibold text-ink">Customer Reviews</h2>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Rating Summary + Form */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-line bg-white p-6">
            <div className="flex items-center gap-4">
              <div className="text-4xl font-bold text-ink">{ratingsAvg.toFixed(1)}</div>
              <div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-4 w-4 ${
                        star <= Math.round(ratingsAvg)
                          ? 'fill-rose-brand text-rose-brand'
                          : 'text-line'
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-1 text-xs text-ink-muted">
                  Based on {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = breakdown[star] || 0;
                const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
                return (
                  <div key={star} className="flex items-center gap-3 text-xs">
                    <span className="w-8 font-semibold text-ink">{star} ★</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-rose-tint">
                      <div
                        className="h-full rounded-full bg-rose-brand transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-ink-muted">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Write a review */}
          <div className="rounded-2xl border border-line bg-white p-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-ink">Write a Review</h3>

            {!isAuthenticated ? (
              <p className="mt-3 text-sm text-ink-muted">
                Please{' '}
                <Link to="/login" className="font-semibold text-rose-brand hover:underline">
                  sign in
                </Link>{' '}
                to share your review.
              </p>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink-muted">
                    Rating
                  </label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1"
                      >
                        <Star
                          className={`h-5 w-5 transition ${
                            star <= rating
                              ? 'fill-rose-brand text-rose-brand'
                              : 'text-line hover:text-rose-brand/50'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Headline (optional)"
                    className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink outline-none focus:border-rose-brand"
                  />
                </div>

                <div>
                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your thoughts on quality, fit, or performance..."
                    className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink outline-none focus:border-rose-brand"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="h-11 w-full rounded-full bg-ink text-xs font-semibold uppercase tracking-[0.14em] text-canvas transition hover:bg-rose-brand disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Publish Review'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Review List */}
        <div className="space-y-4 lg:col-span-7">
          {isLoading ? (
            <div className="h-32 animate-pulse rounded-2xl bg-line/50" />
          ) : reviews.length === 0 ? (
            <div className="rounded-2xl border border-line bg-white p-10 text-center text-sm text-ink-muted">
              No reviews yet. Be the first to review this piece!
            </div>
          ) : (
            reviews.map((rev) => {
              const canDelete =
                user && (String(rev.user?._id) === String(user.id) || hasPermission(user, 'reviews.manage'));
              return (
                <div key={rev._id} className="rounded-2xl border border-line bg-white p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-3.5 w-3.5 ${
                              star <= rev.rating
                                ? 'fill-rose-brand text-rose-brand'
                                : 'text-line'
                            }`}
                          />
                        ))}
                      </div>
                      {rev.title && (
                        <h4 className="mt-2 font-semibold text-ink">{rev.title}</h4>
                      )}
                    </div>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(rev._id)}
                        className="text-ink-muted transition hover:text-rose-brand"
                        title="Delete review"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{rev.comment}</p>

                  <div className="mt-3 flex items-center gap-2 text-xs text-ink-muted">
                    <span className="font-semibold text-ink">{rev.user?.name || 'Customer'}</span>
                    <span>·</span>
                    <span>{new Date(rev.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
