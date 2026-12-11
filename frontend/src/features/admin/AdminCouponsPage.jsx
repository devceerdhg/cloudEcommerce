import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { formatPrice } from '../../utils/formatPrice';
import { CustomDatePicker, CustomSelect } from '../../components/common/FormControls';
import { useConfirm } from '../../components/common/ConfirmDialog';

const EMPTY_COUPON = {
  code: '',
  description: '',
  discountType: 'PERCENTAGE',
  discountValue: '',
  minOrderAmount: '0',
  maxDiscount: '',
  usageLimit: '',
  expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
};

export function AdminCouponsPage() {
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_COUPON);
  const [saving, setSaving] = useState(false);

  const { data: coupons = [], isLoading } = useQuery({
    queryKey: ['admin', 'coupons'],
    queryFn: () => adminApi.getCoupons(),
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.expiresAt) {
      toast.error('Please select an expiry date');
      return;
    }
    setSaving(true);
    try {
      await adminApi.createCoupon({
        code: form.code.trim().toUpperCase(),
        description: form.description,
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount || 0),
        maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        expiresAt: new Date(form.expiresAt).toISOString(),
        isActive: true,
      });
      toast.success('Coupon created');
      setModalOpen(false);
      setForm(EMPTY_COUPON);
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to create coupon');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (coupon) => {
    try {
      await adminApi.updateCoupon(coupon._id, { isActive: !coupon.isActive });
      toast.success(`Coupon ${!coupon.isActive ? 'activated' : 'paused'}`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
    } catch {
      toast.error('Failed to update coupon');
    }
  };

  const handleDelete = async (coupon) => {
    const ok = await confirm({
      title: 'Delete Coupon?',
      message: `Are you sure you want to delete coupon ${coupon.code}?`,
      confirmText: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await adminApi.deleteCoupon(coupon._id);
      toast.success('Coupon deleted');
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
    } catch {
      toast.error('Failed to delete coupon');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Coupons</h1>
          <p className="text-xs text-slate-500">Manage discount codes, redemption caps, and validity</p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" /> New Coupon
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3">Code</th>
              <th className="px-5 py-3">Discount</th>
              <th className="px-5 py-3">Min Spend</th>
              <th className="px-5 py-3">Redemptions</th>
              <th className="px-5 py-3">Expires</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                  Loading coupons...
                </td>
              </tr>
            ) : (
              coupons.map((c) => (
                <tr key={c._id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <p className="font-mono font-semibold text-slate-900">{c.code}</p>
                    <p className="text-[11px] text-slate-400">{c.description}</p>
                  </td>
                  <td className="px-5 py-3.5 font-medium text-slate-900 tabular-nums">
                    {c.discountType === 'PERCENTAGE'
                      ? `${c.discountValue}%`
                      : formatPrice(c.discountValue)}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 tabular-nums">
                    {formatPrice(c.minOrderAmount)}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 tabular-nums">
                    {c.usedCount} / {c.usageLimit ?? '∞'}
                  </td>
                  <td className="px-5 py-3.5 text-slate-500">
                    {new Date(c.expiresAt).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3.5">
                    <button type="button" onClick={() => toggleActive(c)}>
                      <StatusBadge status={c.isActive ? 'ACTIVE' : 'INACTIVE'} />
                    </button>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(c)}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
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

      {modalOpen && (
        <div className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="animate-modal-pop w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-semibold text-slate-900">Create Coupon</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Code</label>
                  <input
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder="SUMMER20"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono uppercase outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Type</label>
                  <CustomSelect
                    value={form.discountType}
                    onChange={(discountType) => setForm({ ...form, discountType })}
                    options={[
                      { value: 'PERCENTAGE', label: 'Percentage (%)' },
                      { value: 'FIXED', label: 'Fixed Amount (৳)' },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Value</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.discountValue}
                    onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Min Spend (৳)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.minOrderAmount}
                    onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Max Discount (৳)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.maxDiscount}
                    onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Expiry Date</label>
                  <CustomDatePicker
                    value={form.expiresAt}
                    onChange={(expiresAt) => setForm({ ...form, expiresAt })}
                    placeholder="Select expiry date"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-medium text-slate-700">Description</label>
                <input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Optional promo note"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 font-medium text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800"
                >
                  {saving ? 'Creating...' : 'Create Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
