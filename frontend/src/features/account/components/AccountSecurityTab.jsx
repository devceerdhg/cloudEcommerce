import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Lock, Bell, Eye, EyeOff, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { userApi } from '../../../api/user.api';
import { useAuthStore } from '../../../store/authStore';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  phone: z.string().trim().max(30).optional(),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters').max(100),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New passwords do not match',
    path: ['confirmPassword'],
  });

export function AccountSecurityTab() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [prefs, setPrefs] = useState({
    orderEmails: user?.preferences?.orderEmails ?? true,
    orderSms: user?.preferences?.orderSms ?? true,
    newsletter: user?.preferences?.newsletter ?? false,
  });

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors, isSubmitting: savingProfile },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      phone: user?.phone || '',
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors, isSubmitting: savingPassword },
  } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSaveProfile = async (values) => {
    try {
      const data = await userApi.updateProfile(values);
      setUser(data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update profile');
    }
  };

  const onAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const data = await userApi.uploadAvatar(file);
      setUser(data.user);
      toast.success('Profile photo updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload photo');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const onSavePassword = async (values) => {
    try {
      await userApi.changePassword(values);
      toast.success('Password changed successfully');
      resetPasswordForm();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to change password');
    }
  };

  const onTogglePref = async (key) => {
    const nextPrefs = { ...prefs, [key]: !prefs[key] };
    setPrefs(nextPrefs);
    setSavingPrefs(true);
    try {
      const data = await userApi.updateProfile({ preferences: nextPrefs });
      setUser(data.user);
      toast.success('Notification preferences saved');
    } catch (err) {
      setPrefs(prefs);
      toast.error(err.response?.data?.message || 'Unable to save preferences');
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Personal Details */}
      <section className="rounded-2xl border border-line bg-white p-5 sm:rounded-3xl sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
          <div className="flex items-center gap-2.5">
            <User className="h-5 w-5 text-rose-brand" />
            <div>
              <h3 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
                Personal Information
              </h3>
              <p className="text-xs text-ink-muted">Update your name, phone number, and photo.</p>
            </div>
          </div>

          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-line bg-canvas px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ink transition hover:border-rose-brand hover:text-rose-brand">
            <Upload className="h-3.5 w-3.5" />
            {uploadingAvatar ? 'Uploading...' : 'Change Photo'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={onAvatarChange}
              disabled={uploadingAvatar}
              className="hidden"
            />
          </label>
        </div>

        <form onSubmit={handleProfileSubmit(onSaveProfile)} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                Full Name
              </label>
              <input
                type="text"
                {...registerProfile('name')}
                className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-4 py-2 text-sm text-ink outline-none focus:border-rose-brand"
              />
              {profileErrors.name && (
                <p className="mt-1 text-xs text-rose-brand">{profileErrors.name.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                Phone Number
              </label>
              <input
                type="tel"
                {...registerProfile('phone')}
                placeholder="017XXXXXXXX"
                className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-4 py-2 text-sm text-ink outline-none focus:border-rose-brand"
              />
              {profileErrors.phone && (
                <p className="mt-1 text-xs text-rose-brand">{profileErrors.phone.message}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                Email Address
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="min-h-[44px] w-full cursor-not-allowed rounded-xl border border-line bg-canvas/60 px-4 py-2 text-sm text-ink-muted"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex min-h-[44px] items-center rounded-full bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </section>

      {/* Password & Security */}
      <section className="rounded-2xl border border-line bg-white p-5 sm:rounded-3xl sm:p-7">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-2.5">
            <Lock className="h-5 w-5 text-rose-brand" />
            <div>
              <h3 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
                Password & Security
              </h3>
              <p className="text-xs text-ink-muted">Keep your account protected with a strong password.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line bg-canvas px-3.5 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
          >
            {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showPasswords ? 'Hide' : 'Show'}
          </button>
        </div>

        <form onSubmit={handlePasswordSubmit(onSavePassword)} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                Current Password
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                {...registerPassword('currentPassword')}
                className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-4 py-2 text-sm text-ink outline-none focus:border-rose-brand"
              />
              {passwordErrors.currentPassword && (
                <p className="mt-1 text-xs text-rose-brand">
                  {passwordErrors.currentPassword.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                New Password
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                {...registerPassword('newPassword')}
                className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-4 py-2 text-sm text-ink outline-none focus:border-rose-brand"
              />
              {passwordErrors.newPassword && (
                <p className="mt-1 text-xs text-rose-brand">
                  {passwordErrors.newPassword.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                Confirm New Password
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                {...registerPassword('confirmPassword')}
                className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-4 py-2 text-sm text-ink outline-none focus:border-rose-brand"
              />
              {passwordErrors.confirmPassword && (
                <p className="mt-1 text-xs text-rose-brand">
                  {passwordErrors.confirmPassword.message}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex min-h-[44px] items-center rounded-full bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-canvas transition hover:bg-rose-brand disabled:opacity-60"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </section>

      {/* Communication Preferences */}
      <section className="rounded-2xl border border-line bg-white p-5 sm:rounded-3xl sm:p-7">
        <div className="flex items-center gap-2.5 border-b border-line pb-4">
          <Bell className="h-5 w-5 text-rose-brand" />
          <div>
            <h3 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
              Notification Preferences
            </h3>
            <p className="text-xs text-ink-muted">Choose how we keep you updated on your orders.</p>
          </div>
        </div>

        <div className="mt-4 divide-y divide-line">
          {[
            {
              key: 'orderEmails',
              title: 'Order & Shipment Emails',
              desc: 'Receive order confirmations, invoices, and delivery tracking links.',
            },
            {
              key: 'orderSms',
              title: 'SMS Delivery Alerts',
              desc: 'Get instant SMS notifications when your parcel is out for delivery.',
            },
            {
              key: 'newsletter',
              title: 'Editorial & Seasonal Offers',
              desc: 'Early access to new arrivals, limited drops, and member coupons.',
            },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between gap-4 py-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">{item.title}</p>
                <p className="text-xs text-ink-muted">{item.desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs[item.key]}
                disabled={savingPrefs}
                onClick={() => onTogglePref(item.key)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
                  prefs[item.key] ? 'bg-rose-brand' : 'bg-line'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition ${
                    prefs[item.key] ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
