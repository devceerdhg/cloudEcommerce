import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MapPin, Plus, Pencil, Trash2, CheckCircle2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { userApi } from '../../../api/user.api';
import { useAuthStore } from '../../../store/authStore';

const addressSchema = z.object({
  label: z.string().trim().min(1, 'Label is required').max(30),
  fullName: z.string().trim().min(2, 'Full name is required').max(80),
  phone: z.string().trim().min(6, 'Valid phone number is required').max(30),
  street: z.string().trim().min(4, 'Street address is required').max(200),
  city: z.string().trim().min(2, 'City is required').max(60),
  postalCode: z.string().trim().max(20).optional(),
  country: z.string().trim().max(60).optional(),
  isDefault: z.boolean().optional(),
});

export function AccountAddressesTab() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const addresses = user?.addresses || [];

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      label: 'Home',
      fullName: user?.name || '',
      phone: user?.phone || '',
      street: '',
      city: 'Dhaka',
      postalCode: '',
      country: 'Bangladesh',
      isDefault: false,
    },
  });

  const openAddForm = () => {
    setEditingId(null);
    reset({
      label: 'Home',
      fullName: user?.name || '',
      phone: user?.phone || '',
      street: '',
      city: 'Dhaka',
      postalCode: '',
      country: 'Bangladesh',
      isDefault: addresses.length === 0,
    });
    setFormOpen(true);
  };

  const openEditForm = (addr) => {
    setEditingId(addr._id);
    reset({
      label: addr.label || 'Home',
      fullName: addr.fullName || '',
      phone: addr.phone || '',
      street: addr.street || '',
      city: addr.city || 'Dhaka',
      postalCode: addr.postalCode || '',
      country: addr.country || 'Bangladesh',
      isDefault: Boolean(addr.isDefault),
    });
    setFormOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      const data = editingId
        ? await userApi.updateAddress(editingId, values)
        : await userApi.addAddress(values);
      setUser(data.user);
      toast.success(editingId ? 'Address updated' : 'Address saved');
      setFormOpen(false);
      setEditingId(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save address');
    }
  };

  const handleSetDefault = async (addressId) => {
    setBusyId(addressId);
    try {
      const data = await userApi.setDefaultAddress(addressId);
      setUser(data.user);
      toast.success('Default address updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update default address');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (addressId) => {
    setBusyId(addressId);
    try {
      const data = await userApi.deleteAddress(addressId);
      setUser(data.user);
      toast.success('Address removed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to delete address');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-line bg-white p-5 sm:rounded-3xl sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-2.5">
            <MapPin className="h-5 w-5 text-rose-brand" />
            <div>
              <h3 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
                Address Book
              </h3>
              <p className="text-xs text-ink-muted">
                Saved delivery addresses auto-fill during checkout.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand"
          >
            <Plus className="h-4 w-4" /> Add New Address
          </button>
        </div>

        {formOpen && (
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="mt-5 rounded-2xl border border-rose-brand/40 bg-canvas p-4 sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h4 className="font-serif text-lg font-semibold text-ink">
                {editingId ? 'Edit Address' : 'New Shipping Address'}
              </h4>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-white hover:text-ink"
                aria-label="Close address form"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                  Label (Home / Office)
                </label>
                <input
                  type="text"
                  {...register('label')}
                  className="min-h-[44px] w-full rounded-xl border border-line bg-white px-4 py-2 text-sm text-ink outline-none focus:border-rose-brand"
                />
                {errors.label && (
                  <p className="mt-1 text-xs text-rose-brand">{errors.label.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                  Recipient Name
                </label>
                <input
                  type="text"
                  {...register('fullName')}
                  className="min-h-[44px] w-full rounded-xl border border-line bg-white px-4 py-2 text-sm text-ink outline-none focus:border-rose-brand"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-rose-brand">{errors.fullName.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                  Phone Number
                </label>
                <input
                  type="tel"
                  {...register('phone')}
                  placeholder="017XXXXXXXX"
                  className="min-h-[44px] w-full rounded-xl border border-line bg-white px-4 py-2 text-sm text-ink outline-none focus:border-rose-brand"
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-rose-brand">{errors.phone.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                  City
                </label>
                <input
                  type="text"
                  {...register('city')}
                  className="min-h-[44px] w-full rounded-xl border border-line bg-white px-4 py-2 text-sm text-ink outline-none focus:border-rose-brand"
                />
                {errors.city && (
                  <p className="mt-1 text-xs text-rose-brand">{errors.city.message}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                  Street Address
                </label>
                <input
                  type="text"
                  {...register('street')}
                  placeholder="House, Road, Block / Area"
                  className="min-h-[44px] w-full rounded-xl border border-line bg-white px-4 py-2 text-sm text-ink outline-none focus:border-rose-brand"
                />
                {errors.street && (
                  <p className="mt-1 text-xs text-rose-brand">{errors.street.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                  Postal Code (Optional)
                </label>
                <input
                  type="text"
                  {...register('postalCode')}
                  className="min-h-[44px] w-full rounded-xl border border-line bg-white px-4 py-2 text-sm text-ink outline-none focus:border-rose-brand"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                  Country
                </label>
                <input
                  type="text"
                  {...register('country')}
                  className="min-h-[44px] w-full rounded-xl border border-line bg-white px-4 py-2 text-sm text-ink outline-none focus:border-rose-brand"
                />
              </div>
            </div>

            <label className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-ink">
              <input
                type="checkbox"
                {...register('isDefault')}
                className="h-4 w-4 accent-rose-brand"
              />
              Set as default shipping address
            </label>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex min-h-[44px] items-center rounded-full bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand disabled:opacity-60"
              >
                {isSubmitting ? 'Saving...' : editingId ? 'Update Address' : 'Save Address'}
              </button>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink-muted hover:text-ink"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {addresses.length === 0 ? (
          <div className="py-10 text-center text-sm text-ink-muted">
            No saved addresses yet. Add your home or office address for faster checkout.
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {addresses.map((addr) => (
              <div
                key={addr._id}
                className={`flex flex-col justify-between rounded-2xl border p-4 sm:p-5 ${
                  addr.isDefault ? 'border-rose-brand bg-rose-tint/30' : 'border-line bg-canvas'
                }`}
              >
                <div className="space-y-1.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-white px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ink border border-line">
                      {addr.label || 'Home'}
                    </span>
                    {addr.isDefault && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-tint px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-deep">
                        <CheckCircle2 className="h-3 w-3" /> Default
                      </span>
                    )}
                  </div>
                  <p className="pt-1 font-semibold text-ink">{addr.fullName}</p>
                  <p className="text-ink-muted">{addr.street}</p>
                  <p className="text-ink-muted">
                    {addr.city}
                    {addr.postalCode ? ` - ${addr.postalCode}` : ''}, {addr.country || 'Bangladesh'}
                  </p>
                  <p className="text-xs font-medium text-ink">Phone: {addr.phone}</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/70 pt-3">
                  {!addr.isDefault && (
                    <button
                      type="button"
                      disabled={busyId === addr._id}
                      onClick={() => handleSetDefault(addr._id)}
                      className="min-h-[38px] rounded-full border border-line bg-white px-3.5 py-1 text-xs font-semibold text-ink transition hover:border-rose-brand hover:text-rose-brand disabled:opacity-50"
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditForm(addr)}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-line bg-white px-3.5 py-1 text-xs font-semibold text-ink transition hover:border-rose-brand"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyId === addr._id}
                    onClick={() => handleDelete(addr._id)}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-line bg-white px-3.5 py-1 text-xs font-semibold text-rose-deep transition hover:bg-rose-tint disabled:opacity-50"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
