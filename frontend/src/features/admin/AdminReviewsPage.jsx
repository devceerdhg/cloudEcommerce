import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BadgeCheck,
  ChevronDown,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { PaginationBar } from '../../components/common/PaginationBar';
import { useAuthStore } from '../../store/authStore';
import { formatPrice } from '../../utils/formatPrice';
import { hasPermission } from '../../utils/permissions';

function getProductThumb(product) {
  const imgs = Array.isArray(product?.images) ? product.images : [];
  const primary = imgs.find((i) => i?.isPrimary) || imgs[0];
  return typeof primary === 'string' ? primary : primary?.url || '';
}

function AddReviewModal({ open, onClose, onCreated }) {
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [productQuery, setProductQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [isVerifiedPurchase, setIsVerifiedPurchase] = useState(true);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const pickerRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(productQuery.trim()), 250);
    return () => clearTimeout(t);
  }, [productQuery]);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (pickerOpen) setPickerOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, pickerOpen, onClose]);

  useEffect(() => {
    if (!pickerOpen) return undefined;
    const onDown = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [pickerOpen]);

  const { data: productsData, isFetching: loadingProducts } = useQuery({
    queryKey: ['admin', 'review-product-picker', debouncedQuery],
    queryFn: () => adminApi.getProducts({ q: debouncedQuery, limit: 25 }),
    enabled: open,
    staleTime: 30_000,
  });

  const products = Array.isArray(productsData)
    ? productsData
    : productsData?.products || [];

  const resetForm = () => {
    setSelectedProduct(null);
    setPickerOpen(false);
    setProductQuery('');
    setDebouncedQuery('');
    setCustomerName('');
    setRating(5);
    setHoverRating(0);
    setIsVerifiedPurchase(true);
    setTitle('');
    setComment('');
  };

  const handleClose = () => {
    if (submitting) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProduct?._id) {
      toast.error('Please select a product');
      return;
    }
    const name = customerName.trim();
    if (name.length < 2) {
      toast.error('Please enter customer name (at least 2 characters)');
      return;
    }
    const body = comment.trim();
    if (body.length < 2) {
      toast.error('Please write a review comment');
      return;
    }

    setSubmitting(true);
    try {
      await adminApi.createReview({
        productId: selectedProduct._id,
        customerName: name,
        rating,
        title: title.trim(),
        comment: body,
        isVerifiedPurchase,
      });
      toast.success('Review added successfully');
      resetForm();
      onCreated();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to add review');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open || typeof document === 'undefined') return null;

  const displayRating = hoverRating || rating;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-review-modal-title"
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 id="add-review-modal-title" className="text-base font-semibold text-slate-900">
              Add Customer Review
            </h2>
            <p className="text-[11px] text-slate-500">
              Publish a review manually with custom name and verified badge
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {/* Searchable Product Picker */}
            <div ref={pickerRef} className="relative space-y-1.5">
              <label htmlFor="review-product-trigger" className="block text-xs font-semibold text-slate-700">
                Product <span className="text-rose-500">*</span>
              </label>

              {selectedProduct ? (
                <div className="flex items-center justify-between gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/50 p-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {getProductThumb(selectedProduct) ? (
                      <img
                        src={getProductThumb(selectedProduct)}
                        alt={selectedProduct.title}
                        className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                      />
                    ) : (
                      <div className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-white" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {selectedProduct.title}
                      </p>
                      <p className="text-[11px] font-medium text-indigo-700 tabular-nums">
                        {formatPrice(selectedProduct.discountPrice ?? selectedProduct.basePrice ?? 0)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProduct(null);
                      setPickerOpen(true);
                    }}
                    className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <button
                  id="review-product-trigger"
                  type="button"
                  onClick={() => setPickerOpen((v) => !v)}
                  className="flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 text-left text-xs text-slate-500 transition hover:border-slate-300 focus-visible:border-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/20"
                >
                  <span className="truncate">Select a product...</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition ${pickerOpen ? 'rotate-180' : ''}`} />
                </button>
              )}

              {pickerOpen && (
                <div className="absolute inset-x-0 z-20 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                  <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2">
                    <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <input
                      type="text"
                      value={productQuery}
                      onChange={(e) => setProductQuery(e.target.value)}
                      placeholder="Search product name or SKU..."
                      aria-label="Search products"
                      autoFocus
                      className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                    {loadingProducts && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-indigo-500" />}
                  </div>
                  <div className="max-h-56 overflow-y-auto divide-y divide-slate-50">
                    {products.length === 0 ? (
                      <p className="px-3 py-6 text-center text-xs text-slate-400">
                        {loadingProducts ? 'Searching...' : 'No products found.'}
                      </p>
                    ) : (
                      products.map((p) => {
                        const thumb = getProductThumb(p);
                        return (
                          <button
                            key={p._id}
                            type="button"
                            onClick={() => {
                              setSelectedProduct(p);
                              setPickerOpen(false);
                              setProductQuery('');
                            }}
                            className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition hover:bg-slate-50"
                          >
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={p.title}
                                className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                              />
                            ) : (
                              <div className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 bg-slate-100" />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-medium text-slate-900">{p.title}</p>
                              <p className="text-[11px] text-slate-500 tabular-nums">
                                {formatPrice(p.discountPrice ?? p.basePrice ?? 0)}
                                {p.sku ? ` · ${p.sku}` : ''}
                              </p>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Customer Name */}
            <div className="space-y-1.5">
              <label htmlFor="review-customer-name" className="block text-xs font-semibold text-slate-700">
                Customer Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="review-customer-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                maxLength={80}
                placeholder="e.g. Nusrat Jahan"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {/* Rating + Verified Toggle */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-700">
                  Rating <span className="text-rose-500">*</span>
                </span>
                <div className="flex h-10 items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3">
                  <div className="flex items-center gap-1" onMouseLeave={() => setHoverRating(0)}>
                    {[1, 2, 3, 4, 5].map((n) => {
                      const active = n <= displayRating;
                      return (
                        <button
                          key={n}
                          type="button"
                          onMouseEnter={() => setHoverRating(n)}
                          onClick={() => setRating(n)}
                          aria-label={`${n} star${n > 1 ? 's' : ''}`}
                          className="rounded p-0.5 transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                          <Star
                            className={`h-5 w-5 transition ${
                              active
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-xs font-bold text-slate-700 tabular-nums">{rating} / 5</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-700">Purchase Verification</span>
                <button
                  type="button"
                  onClick={() => setIsVerifiedPurchase((v) => !v)}
                  aria-pressed={isVerifiedPurchase}
                  className={`flex h-10 w-full items-center justify-between gap-2 rounded-xl border px-3 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    isVerifiedPurchase
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <BadgeCheck
                      className={`h-4 w-4 ${isVerifiedPurchase ? 'text-emerald-600' : 'text-slate-400'}`}
                    />
                    {isVerifiedPurchase ? 'Verified Purchase' : 'Unverified'}
                  </span>
                  <span
                    className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${
                      isVerifiedPurchase ? 'justify-end bg-emerald-600' : 'justify-start bg-slate-300'
                    }`}
                  >
                    <span className="h-4 w-4 rounded-full bg-white shadow-xs" />
                  </span>
                </button>
              </div>
            </div>

            {/* Review Title */}
            <div className="space-y-1.5">
              <label htmlFor="review-title" className="block text-xs font-semibold text-slate-700">
                Review Title <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="review-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
                placeholder="e.g. Gorgeous quality!"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {/* Comment */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="review-comment" className="block text-xs font-semibold text-slate-700">
                  Review Comment <span className="text-rose-500">*</span>
                </label>
                <span className="text-[10px] text-slate-400 tabular-nums">{comment.length} / 1000</span>
              </div>
              <textarea
                id="review-comment"
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={1000}
                placeholder="Write the customer review..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-5 text-xs font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {submitting ? 'Saving...' : 'Add Review'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

export function AdminReviewsPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canCreate = hasPermission(currentUser, 'reviews.moderate');
  const canDelete = hasPermission(currentUser, 'reviews.delete');
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [addOpen, setAddOpen] = useState(false);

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
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    } catch {
      toast.error('Failed to delete review');
    }
  };

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Reviews Moderation</h1>
          <p className="text-xs text-slate-500">Monitor customer ratings and add or moderate product feedback</p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-indigo-600"
          >
            <Plus className="h-4 w-4" />
            Add Review
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {isLoading ? (
          <div className="p-10 text-center text-xs text-slate-400">Loading reviews...</div>
        ) : reviews.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">No customer reviews submitted yet.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pagedReviews.map((rev) => {
              const authorName = rev.customerName || rev.user?.name || 'Customer';
              const isAdminAdded = !rev.user;
              return (
                <div key={rev._id} className="flex items-start justify-between gap-3 p-4 text-xs sm:gap-4 sm:p-5">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">{rev.product?.title || 'Product'}</span>
                      <span className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-800">
                        {rev.rating} <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      </span>
                      {rev.isVerifiedPurchase && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          <BadgeCheck className="h-3 w-3" /> Verified Purchase
                        </span>
                      )}
                      {isAdminAdded && (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                          Added by Admin
                        </span>
                      )}
                    </div>
                    {rev.title && <p className="break-words font-medium text-slate-800">{rev.title}</p>}
                    <p className="break-words text-slate-600">{rev.comment}</p>
                    <p className="break-words text-[11px] text-slate-400">
                      By {authorName}
                      {rev.user?.email ? ` (${rev.user.email})` : ''} · {new Date(rev.createdAt).toLocaleDateString()}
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
              );
            })}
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

      <AddReviewModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreated={() => {
          setAddOpen(false);
          setPage(1);
          queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] });
          queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
        }}
      />
    </div>
  );
}
