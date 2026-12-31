import { useQuery } from '@tanstack/react-query';
import {
  X,
  Phone,
  Mail,
  MapPin,
  Shield,
  Calendar,
  Droplets,
  CreditCard,
  AlertCircle,
  Wallet,
  Edit3,
  User,
} from 'lucide-react';
import { apiClient } from '../../../api/axios';
import { formatPrice } from '../../../utils/formatPrice';

export function StaffProfile360Modal({ staffId, onClose, onEditProfile }) {
  const { data, isLoading } = useQuery({
    queryKey: ['hr', 'staff-profile-360', staffId],
    queryFn: async () => {
      const { data: res } = await apiClient.get(`/hr/staff/${staffId}/profile`);
      return res.data;
    },
    enabled: Boolean(staffId),
  });

  if (!staffId) return null;

  const user = data?.user || {};
  const prof = data?.profile || {};
  const att = data?.attendanceSummary || {};
  const advSum = data?.advanceSummary || {};
  const payrolls = data?.payrolls || [];
  const advances = data?.advances || [];
  const photo = prof.avatarUrl || user.avatar || '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/60"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[100dvh] w-full max-w-xl flex-col overflow-hidden bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50 p-4 sm:gap-4 sm:p-5">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border-2 border-white bg-indigo-50 shadow-sm sm:h-16 sm:w-16">
              {photo ? (
                <img src={photo} alt={user.name || 'Staff'} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-indigo-400">
                  <User className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-slate-900">{user.name || 'Loading...'}</h2>
              <p className="text-xs font-medium text-indigo-700">
                {prof.designation || user.role || 'Staff'} · {prof.department || 'Operations'}
              </p>
              <div className="mt-1 flex flex-wrap gap-1.5 text-[10px]">
                {prof.employeeCode && (
                  <span className="rounded bg-white px-1.5 py-0.5 font-mono font-bold text-slate-600 border border-slate-200">
                    {prof.employeeCode}
                  </span>
                )}
                <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-bold text-indigo-700">
                  {(prof.employmentType || 'FULL_TIME').replace('_', ' ')}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 font-bold ${
                    user.isActive !== false
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {user.isActive !== false ? 'ACTIVE' : 'INACTIVE'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {onEditProfile && !isLoading && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditProfile({ ...user, salaryProfile: prof });
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 text-xs sm:p-5">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-24 animate-pulse rounded-2xl bg-slate-100" />
              ))}
            </div>
          ) : (
            <>
              {/* Quick KPIs */}
              <div className="grid grid-cols-1 gap-2.5 min-[400px]:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Base Salary</p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900">
                    {formatPrice(prof.baseSalary || 0)}
                  </p>
                  <p className="text-[10px] text-slate-500">{prof.payFrequency || 'MONTHLY'}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[10px] font-semibold uppercase text-slate-400">This Month</p>
                  <p className="mt-0.5 text-sm font-bold text-emerald-700">
                    {att.present || 0}P / {att.late || 0}L / {att.absent || 0}A
                  </p>
                  <p className="text-[10px] text-slate-500">OT: {att.overtimeHours || 0}h</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-rose-50/60 p-3">
                  <p className="text-[10px] font-semibold uppercase text-rose-500">Open Advance</p>
                  <p className="mt-0.5 text-sm font-bold text-rose-700">
                    {formatPrice(advSum.totalRemaining || 0)}
                  </p>
                  <p className="text-[10px] text-rose-600">{advSum.openCount || 0} active</p>
                </div>
              </div>

              {/* Personal & Contact */}
              <div className="rounded-2xl border border-slate-200 p-4 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Personal &amp; Contact Information
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  <p className="flex items-center gap-2 break-all text-slate-700">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" /> {user.email || '—'}
                  </p>
                  <p className="flex items-center gap-2 text-slate-700">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" /> {user.phone || '—'}
                  </p>
                  <p className="flex items-center gap-2 text-slate-700">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" /> Joined: {prof.joiningDate || '—'}
                  </p>
                  <p className="flex items-center gap-2 text-slate-700">
                    <Droplets className="h-3.5 w-3.5 shrink-0 text-rose-400" /> Blood: {prof.bloodGroup || '—'}
                  </p>
                  <p className="flex items-center gap-2 break-all text-slate-700">
                    <Shield className="h-3.5 w-3.5 shrink-0 text-slate-400" /> NID: {prof.nidNumber || '—'}
                  </p>
                  <p className="flex items-center gap-2 text-slate-700">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" /> DOB: {prof.dateOfBirth || '—'}
                  </p>
                  {prof.presentAddress && (
                    <p className="sm:col-span-2 flex items-start gap-2 text-slate-700">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      {prof.presentAddress}
                    </p>
                  )}
                  {(prof.emergencyContactName || prof.emergencyContactPhone) && (
                    <p className="sm:col-span-2 flex items-center gap-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-amber-800">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      Emergency: <strong>{prof.emergencyContactName}</strong> ({prof.emergencyContactPhone})
                    </p>
                  )}
                </div>
              </div>

              {/* Bank / MFS Payout */}
              <div className="rounded-2xl border border-slate-200 p-4 space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <CreditCard className="h-3.5 w-3.5" /> Payout &amp; Shift Details
                </h3>
                <div className="grid gap-1.5 sm:grid-cols-2 text-slate-700">
                  <p>Method: <strong>{prof.preferredPaymentMethod || 'BANK'}</strong></p>
                  <p>Shift: <strong>{prof.shiftStart || '10:00'}–{prof.shiftEnd || '18:00'}</strong> ({prof.weeklyOffDay || 'Fri'} off)</p>
                  {prof.bankName && <p>Bank: <strong>{prof.bankName}</strong></p>}
                  {prof.bankAccountNumber && <p>A/C: <strong className="font-mono">{prof.bankAccountNumber}</strong></p>}
                  {prof.mfsNumber && (
                    <p className="sm:col-span-2">
                      {prof.mfsProvider || 'bKash'}: <strong className="font-mono">{prof.mfsNumber}</strong>
                    </p>
                  )}
                </div>
              </div>

              {/* Advances History */}
              <div className="rounded-2xl border border-slate-200 p-4 space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Wallet className="h-3.5 w-3.5" /> Salary Advances ({advances.length})
                </h3>
                {advances.length === 0 ? (
                  <p className="text-slate-400">No salary advances issued to this employee.</p>
                ) : (
                  <div className="space-y-1.5">
                    {advances.map((a) => (
                      <div key={a._id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                        <div>
                          <p className="font-semibold text-slate-800">{a.reason || 'Salary Advance'}</p>
                          <p className="text-[10px] text-slate-500">
                            {new Date(a.givenAt).toLocaleDateString()} · Status: {a.status}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-slate-900">{formatPrice(a.amount)}</p>
                          <p className="text-[10px] text-rose-600">Due: {formatPrice(a.remainingAmount)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Payrolls */}
              <div className="rounded-2xl border border-slate-200 p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Recent Payslips ({payrolls.length})
                </h3>
                {payrolls.length === 0 ? (
                  <p className="text-slate-400">No payrolls generated yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {payrolls.slice(0, 6).map((p) => (
                      <div key={p._id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                        <span className="font-mono font-bold text-slate-800">{p.monthKey}</span>
                        <span className="font-semibold text-slate-900">{formatPrice(p.netPayable)}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            p.status === 'PAID'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
