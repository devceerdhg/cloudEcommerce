import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Banknote,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  LogIn,
  LogOut,
  Plus,
  Printer,
  Settings2,
  Upload,
  User,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { CustomDatePicker, CustomSelect } from '../../../components/common/FormControls';
import { formatPrice } from '../../../utils/formatPrice';
import { useAuthStore } from '../../../store/authStore';
import { hasAnyPermission, hasPermission } from '../../../utils/permissions';
import { StaffProfile360Modal } from './StaffProfile360Modal';
import { HrAdvancesSection } from './HrAdvancesSection';

function getCurrentMonth() {
  return new Date().toISOString().slice(0, 7);
}

function formatTime(dt) {
  if (!dt) return '—';
  return new Date(dt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function StaffHrPanel({ mode }) {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const canAttendanceOwn = hasAnyPermission(currentUser, [
    'hr.attendance_own',
    'hr.attendance_manage',
  ]);
  const canAttendanceManage = hasPermission(currentUser, 'hr.attendance_manage');
  const canPayrollViewOwn = hasAnyPermission(currentUser, [
    'hr.payroll_view_own',
    'hr.payroll_manage',
  ]);
  const canPayrollManage = hasPermission(currentUser, 'hr.payroll_manage');

  const defaultMonth = useMemo(() => getCurrentMonth(), []);
  const [monthKey, setMonthKey] = useState(defaultMonth);

  // Attendance manual modal
  const [markModalOpen, setMarkModalOpen] = useState(false);
  const [markForm, setMarkForm] = useState(() => ({
    staffId: '',
    dateKey: new Date().toISOString().slice(0, 10),
    status: 'PRESENT',
    notes: '',
  }));
  const [savingMark, setSavingMark] = useState(false);

  // Leave request modal
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState(() => ({
    leaveType: 'CASUAL',
    fromDate: new Date().toISOString().slice(0, 10),
    toDate: new Date().toISOString().slice(0, 10),
    reason: '',
  }));
  const [savingLeave, setSavingLeave] = useState(false);

  // Salary Profile modal
  const [profileModalStaff, setProfileModalStaff] = useState(null);
  const [viewProfileStaffId, setViewProfileStaffId] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [profileTab, setProfileTab] = useState('job'); // 'job' | 'salary' | 'schedule' | 'payout'
  const [profileForm, setProfileForm] = useState({
    designation: 'Staff',
    avatarUrl: '',
    nidFrontUrl: '',
    nidBackUrl: '',
    employeeCode: '',
    department: 'Operations',
    employmentType: 'FULL_TIME',
    joiningDate: '',
    probationEndDate: '',
    dateOfBirth: '',
    gender: '',
    bloodGroup: '',
    nidNumber: '',
    presentAddress: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelation: '',
    payFrequency: 'MONTHLY',
    baseSalary: 0,
    allowances: 0,
    houseRentAllowance: 0,
    medicalAllowance: 0,
    transportAllowance: 0,
    foodAllowance: 0,
    festivalBonusRate: 0,
    overtimeHourlyRate: 0,
    perOrderBonus: 0,
    autoPullOrderCommission: true,
    taxDeductionMonthly: 0,
    absentDeductionPerDay: 0,
    autoDeductAbsent: false,
    lateDaysPerDeduction: 3,
    autoDeductLate: false,
    casualLeaveQuota: 10,
    sickLeaveQuota: 14,
    annualLeaveQuota: 15,
    shiftStart: '10:00',
    shiftEnd: '18:00',
    shiftHours: 8,
    weeklyOffDay: 'Friday',
    preferredPaymentMethod: 'BANK',
    bankName: '',
    bankAccountNumber: '',
    mfsProvider: 'bKash',
    mfsNumber: '',
    payoutAccountInfo: '',
    hrNotes: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Pay Salary modal
  const [payModalPayroll, setPayModalPayroll] = useState(null);
  const [payForm, setPayForm] = useState({ accountId: '', paymentMethod: 'BANK', notes: '' });
  const [paying, setPaying] = useState(false);

  // Edit Payroll bonus/deduction modal
  const [editPayroll, setEditPayroll] = useState(null);
  const [editForm, setEditForm] = useState({
    festivalBonus: 0,
    commissionBonus: 0,
    absentDeduction: 0,
    lateDeduction: 0,
    taxDeduction: 0,
    deductions: 0,
    advanceAdjusted: 0,
    notes: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const { data: myToday } = useQuery({
    queryKey: ['hr', 'my-today'],
    queryFn: () => adminApi.getMyTodayAttendance(),
    enabled: canAttendanceOwn,
  });

  const { data: staffProfiles = [] } = useQuery({
    queryKey: ['hr', 'salary-profiles'],
    queryFn: () => adminApi.getHrSalaryProfiles(),
    enabled: canPayrollManage || (mode === 'attendance' && canAttendanceManage),
  });

  const { data: attData, isLoading: loadingAtt } = useQuery({
    queryKey: ['hr', 'attendance', monthKey],
    queryFn: () => adminApi.getHrAttendance({ monthKey }),
    enabled: mode === 'attendance' && canAttendanceOwn,
  });

  const { data: leaves = [], isLoading: loadingLeaves } = useQuery({
    queryKey: ['hr', 'leaves'],
    queryFn: () => adminApi.getHrLeaves(),
    enabled: mode === 'leaves' && canAttendanceOwn,
  });

  const { data: payrolls = [], isLoading: loadingPayrolls } = useQuery({
    queryKey: ['hr', 'payrolls', monthKey],
    queryFn: () => adminApi.getHrPayrolls({ monthKey }),
    enabled: mode === 'payroll' && canPayrollViewOwn,
  });

  const { data: financeAccounts = [] } = useQuery({
    queryKey: ['finance', 'accounts'],
    queryFn: () => adminApi.getFinanceAccounts(),
    enabled: mode === 'payroll' && canPayrollManage,
  });

  const invalidateHr = () => {
    queryClient.invalidateQueries({ queryKey: ['hr'] });
    queryClient.invalidateQueries({ queryKey: ['finance'] });
  };

  const handleCheckIn = async () => {
    try {
      await adminApi.hrCheckIn({});
      toast.success('Checked in for today');
      invalidateHr();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-in failed');
    }
  };

  const handleCheckOut = async () => {
    try {
      await adminApi.hrCheckOut({});
      toast.success('Checked out for today');
      invalidateHr();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-out failed');
    }
  };

  const handleMarkAttendance = async (e) => {
    e.preventDefault();
    if (!markForm.staffId) {
      toast.error('Select a staff member');
      return;
    }
    setSavingMark(true);
    try {
      await adminApi.markHrAttendance(markForm);
      toast.success('Attendance saved');
      setMarkModalOpen(false);
      invalidateHr();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save attendance');
    } finally {
      setSavingMark(false);
    }
  };

  const handleSubmitLeave = async (e) => {
    e.preventDefault();
    if (!leaveForm.reason.trim()) {
      toast.error('Reason is required');
      return;
    }
    setSavingLeave(true);
    try {
      await adminApi.createHrLeave(leaveForm);
      toast.success('Leave request submitted');
      setLeaveModalOpen(false);
      invalidateHr();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit leave');
    } finally {
      setSavingLeave(false);
    }
  };

  const handleReviewLeave = async (id, status) => {
    try {
      await adminApi.reviewHrLeave(id, { status });
      toast.success(`Leave ${status.toLowerCase()}`);
      invalidateHr();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to review leave');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profileModalStaff) return;
    setSavingProfile(true);
    try {
      await adminApi.upsertHrSalaryProfile(profileModalStaff._id, profileForm);
      toast.success('Salary profile updated');
      setProfileModalStaff(null);
      invalidateHr();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUploadProfilePhoto = async (file) => {
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const res = await adminApi.uploadImages([file], { preset: 'square' });
      const url = res?.images?.[0]?.url || res?.[0]?.url || '';
      if (url) {
        setProfileForm((p) => ({ ...p, avatarUrl: url }));
        toast.success('Profile photo uploaded!');
      } else {
        toast.error('Upload succeeded but no image URL returned');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to upload photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const openEditProfileFor = (s) => {
    const sp = s.salaryProfile || {};
    setProfileModalStaff(s);
    setProfileTab('job');
    setProfileForm({
      designation: sp.designation || 'Staff',
      avatarUrl: sp.avatarUrl || s.avatar || '',
      nidFrontUrl: sp.nidFrontUrl || '',
      nidBackUrl: sp.nidBackUrl || '',
      employeeCode: sp.employeeCode || '',
      department: sp.department || 'Operations',
      employmentType: sp.employmentType || 'FULL_TIME',
      joiningDate: sp.joiningDate || '',
      probationEndDate: sp.probationEndDate || '',
      dateOfBirth: sp.dateOfBirth || '',
      gender: sp.gender || '',
      bloodGroup: sp.bloodGroup || '',
      nidNumber: sp.nidNumber || '',
      presentAddress: sp.presentAddress || '',
      emergencyContactName: sp.emergencyContactName || '',
      emergencyContactPhone: sp.emergencyContactPhone || '',
      emergencyContactRelation: sp.emergencyContactRelation || '',
      payFrequency: sp.payFrequency || 'MONTHLY',
      baseSalary: sp.baseSalary || 0,
      allowances: sp.allowances || 0,
      houseRentAllowance: sp.houseRentAllowance || 0,
      medicalAllowance: sp.medicalAllowance || 0,
      transportAllowance: sp.transportAllowance || 0,
      foodAllowance: sp.foodAllowance || 0,
      festivalBonusRate: sp.festivalBonusRate || 0,
      overtimeHourlyRate: sp.overtimeHourlyRate || 0,
      perOrderBonus: sp.perOrderBonus || 0,
      autoPullOrderCommission: sp.autoPullOrderCommission !== false,
      taxDeductionMonthly: sp.taxDeductionMonthly || 0,
      absentDeductionPerDay: sp.absentDeductionPerDay || 0,
      autoDeductAbsent: Boolean(sp.autoDeductAbsent),
      lateDaysPerDeduction: sp.lateDaysPerDeduction ?? 3,
      autoDeductLate: Boolean(sp.autoDeductLate),
      casualLeaveQuota: sp.casualLeaveQuota ?? 10,
      sickLeaveQuota: sp.sickLeaveQuota ?? 14,
      annualLeaveQuota: sp.annualLeaveQuota ?? 15,
      shiftStart: sp.shiftStart || '10:00',
      shiftEnd: sp.shiftEnd || '18:00',
      shiftHours: sp.shiftHours || 8,
      weeklyOffDay: sp.weeklyOffDay || 'Friday',
      preferredPaymentMethod: sp.preferredPaymentMethod || 'BANK',
      bankName: sp.bankName || '',
      bankAccountNumber: sp.bankAccountNumber || '',
      mfsProvider: sp.mfsProvider || 'bKash',
      mfsNumber: sp.mfsNumber || '',
      payoutAccountInfo: sp.payoutAccountInfo || '',
      hrNotes: sp.hrNotes || '',
    });
  };

  const handleGeneratePayroll = async () => {
    try {
      const res = await adminApi.generateHrPayrolls({ monthKey });
      toast.success(`Generated ${res.payrolls?.length || 0} payroll sheet(s) for ${monthKey}`);
      invalidateHr();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate payroll');
    }
  };

  const handleSavePayrollEdit = async (e) => {
    e.preventDefault();
    if (!editPayroll) return;
    setSavingEdit(true);
    try {
      await adminApi.updateHrPayroll(editPayroll._id, editForm);
      toast.success('Payroll updated');
      setEditPayroll(null);
      invalidateHr();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update payroll');
    } finally {
      setSavingEdit(false);
    }
  };

  const handlePayPayroll = async (e) => {
    e.preventDefault();
    if (!payModalPayroll) return;
    setPaying(true);
    try {
      await adminApi.payHrPayroll(payModalPayroll._id, payForm);
      toast.success('Salary paid & posted to Finance Cashbook!');
      setPayModalPayroll(null);
      invalidateHr();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process salary payment');
    } finally {
      setPaying(false);
    }
  };

  const handlePrintPayslip = (p) => {
    const w = window.open('', '_blank', 'width=700,height=650');
    if (!w) return;
    w.document.write(`
      <html><head><title>Payslip - ${p.staffId?.name} (${p.monthKey})</title>
      <style>
        body { font-family: system-ui, sans-serif; padding: 32px; color: #1e293b; }
        .box { max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; }
        h2 { margin: 0 0 4px; }
        table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px; }
        td { padding: 8px 0; border-bottom: 1px solid #f1f5f9; }
        .right { text-align: right; font-weight: 600; }
        .total { font-size: 16px; font-weight: 800; border-top: 2px solid #0f172a; border-bottom: none; }
      </style></head><body>
      <div class="box">
        <h2>Salary Payslip (${p.monthKey})</h2>
        <p style="margin:0;color:#64748b;font-size:13px;">${p.staffId?.name || 'Staff'} · ${p.designation || 'Staff'} · Status: ${p.status}</p>
        <table>
          <tr><td>Base Salary</td><td class="right">৳${p.baseSalary}</td></tr>
          <tr><td>Allowances</td><td class="right">৳${p.allowances}</td></tr>
          <tr><td>Overtime Pay (${p.overtimeHours} hrs)</td><td class="right">৳${p.overtimePay}</td></tr>
          <tr><td>Commission / Bonus</td><td class="right">৳${p.commissionBonus}</td></tr>
          <tr><td>Deductions</td><td class="right">-৳${p.deductions}</td></tr>
          <tr><td>Advance Adjusted</td><td class="right">-৳${p.advanceAdjusted}</td></tr>
          <tr class="total"><td>Net Payable</td><td class="right">৳${p.netPayable}</td></tr>
        </table>
        <p style="margin-top:16px;font-size:11px;color:#64748b;">Attendance: ${p.presentDays} Present, ${p.lateDays} Late, ${p.leaveDays} Leave, ${p.absentDays} Absent</p>
      </div></body></html>
    `);
    w.document.close();
    w.print();
  };

  const todayRec = myToday?.record;

  return (
    <div className="space-y-5">
      {/* Self-Service Daily Check-In / Check-Out Banner */}
      {canAttendanceOwn && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">
                My Today&apos;s Attendance ({myToday?.dateKey || new Date().toISOString().slice(0, 10)})
              </p>
              <p className="text-[11px] text-slate-500">
                {todayRec?.checkInAt
                  ? `In: ${formatTime(todayRec.checkInAt)} · Out: ${formatTime(todayRec.checkOutAt)} · Status: ${todayRec.status}`
                  : 'Not checked in yet today'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!todayRec?.checkInAt ? (
              <button
                type="button"
                onClick={handleCheckIn}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <LogIn className="h-3.5 w-3.5" /> Check In Now
              </button>
            ) : !todayRec?.checkOutAt ? (
              <button
                type="button"
                onClick={handleCheckOut}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" /> Check Out Now
              </button>
            ) : (
              <span className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                Shift Completed ({todayRec.workedMinutes} mins)
              </span>
            )}
          </div>
        </div>
      )}

      {/* MODE: ATTENDANCE */}
      {mode === 'attendance' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-600">Month:</label>
              <input
                type="month"
                value={monthKey}
                onChange={(e) => setMonthKey(e.target.value)}
                className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold"
              />
            </div>
            {canAttendanceManage && (
              <button
                type="button"
                onClick={() => {
                  setMarkForm({
                    staffId: staffProfiles[0]?._id || '',
                    dateKey: new Date().toISOString().slice(0, 10),
                    status: 'PRESENT',
                    notes: '',
                  });
                  setMarkModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
              >
                <Plus className="h-3.5 w-3.5" /> Mark Manual Attendance
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { label: 'Present', val: attData?.summary?.present || 0, cls: 'text-emerald-700' },
              { label: 'Late', val: attData?.summary?.late || 0, cls: 'text-amber-600' },
              { label: 'Half Day', val: attData?.summary?.halfDay || 0, cls: 'text-sky-600' },
              { label: 'On Leave', val: attData?.summary?.leave || 0, cls: 'text-indigo-600' },
              { label: 'Absent', val: attData?.summary?.absent || 0, cls: 'text-rose-600' },
            ].map((k) => (
              <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-3.5">
                <p className="text-[11px] font-medium text-slate-500">{k.label}</p>
                <p className={`mt-1 text-xl font-bold tabular-nums ${k.cls}`}>{k.val}</p>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Staff</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Check In / Out</th>
                    <th className="px-5 py-3">Worked / OT</th>
                    <th className="px-5 py-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingAtt ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                        Loading attendance...
                      </td>
                    </tr>
                  ) : !(attData?.records || []).length ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                        No attendance records for {monthKey}.
                      </td>
                    </tr>
                  ) : (
                    attData.records.map((r) => (
                      <tr key={r._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-mono text-slate-700">{r.dateKey}</td>
                        <td className="px-5 py-3 font-semibold text-slate-900">
                          {r.staffId?.name || 'Staff'}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              r.status === 'PRESENT'
                                ? 'bg-emerald-50 text-emerald-700'
                                : r.status === 'LATE'
                                  ? 'bg-amber-50 text-amber-700'
                                  : r.status === 'LEAVE'
                                    ? 'bg-indigo-50 text-indigo-700'
                                    : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-slate-600 tabular-nums">
                          {formatTime(r.checkInAt)} → {formatTime(r.checkOutAt)}
                        </td>
                        <td className="px-5 py-3 text-slate-600 tabular-nums">
                          {r.workedMinutes || 0}m
                          {r.overtimeMinutes > 0 && (
                            <span className="ml-1 text-emerald-600">(+{r.overtimeMinutes}m OT)</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-slate-500">{r.notes || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODE: LEAVES */}
      {mode === 'leaves' && (
        <div className="space-y-4">
          {canAttendanceOwn && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setLeaveModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
              >
                <Calendar className="h-3.5 w-3.5" /> Request Leave
              </button>
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Staff</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Dates (Days)</th>
                    <th className="px-5 py-3">Reason</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingLeaves ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                        Loading leave requests...
                      </td>
                    </tr>
                  ) : leaves.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                        No leave requests submitted.
                      </td>
                    </tr>
                  ) : (
                    leaves.map((lv) => (
                      <tr key={lv._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-semibold text-slate-900">
                          {lv.staffId?.name || 'Staff'}
                        </td>
                        <td className="px-5 py-3 font-medium text-slate-600">{lv.leaveType}</td>
                        <td className="px-5 py-3 font-mono text-slate-600">
                          {lv.fromDate} → {lv.toDate} ({lv.days}d)
                        </td>
                        <td className="px-5 py-3 text-slate-700">{lv.reason}</td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              lv.status === 'APPROVED'
                                ? 'bg-emerald-50 text-emerald-700'
                                : lv.status === 'PENDING'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {lv.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          {lv.status === 'PENDING' ? (
                            canAttendanceManage ? (
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleReviewLeave(lv._id, 'APPROVED')}
                                  className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                                  title="Approve"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleReviewLeave(lv._id, 'REJECTED')}
                                  className="rounded-lg bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                                  title="Reject"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-400">Pending</span>
                            )
                          ) : (
                            <span className="text-[10px] text-slate-400">
                              {lv.reviewedBy?.name || 'Reviewed'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODE: PAYROLL */}
      {mode === 'payroll' && canPayrollViewOwn && (
        <div className="space-y-6">
          {/* Salary Profiles */}
          {canPayrollManage && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-bold text-slate-900">Staff Salary Profiles &amp; Shifts</h3>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="month"
                  value={monthKey}
                  onChange={(e) => setMonthKey(e.target.value)}
                  className="min-h-[34px] rounded-xl border border-slate-200 px-2.5 text-xs font-semibold"
                />
                <button
                  type="button"
                  onClick={handleGeneratePayroll}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Banknote className="h-3.5 w-3.5" /> Generate {monthKey} Payroll
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[660px] text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Staff / ID</th>
                    <th className="px-5 py-3">Role / Dept</th>
                    <th className="px-5 py-3">Base Salary</th>
                    <th className="px-5 py-3">Total Allowances</th>
                    <th className="px-5 py-3">Shift &amp; Off</th>
                    <th className="px-5 py-3 text-right">Configure</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staffProfiles.map((s) => {
                    const sp = s.salaryProfile || {};
                    const totalAllow =
                      Number(sp.allowances || 0) +
                      Number(sp.houseRentAllowance || 0) +
                      Number(sp.medicalAllowance || 0) +
                      Number(sp.transportAllowance || 0) +
                      Number(sp.foodAllowance || 0);
                    return (
                    <tr key={s._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-indigo-50">
                            {(sp.avatarUrl || s.avatar) ? (
                              <img
                                src={sp.avatarUrl || s.avatar}
                                alt={s.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-indigo-400">
                                <User className="h-4 w-4" />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{s.name}</p>
                            <p className="text-[10px] text-slate-400 font-mono">
                              {sp.employeeCode || s.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-700">{sp.designation || 'Staff'}</p>
                        <p className="text-[10px] text-slate-400">
                          {sp.department || 'Operations'} · {(sp.employmentType || 'FULL_TIME').replace('_', ' ')}
                        </p>
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-bold text-slate-900 tabular-nums">
                          {formatPrice(sp.baseSalary || 0)}
                        </p>
                        <p className="text-[10px] text-slate-400 uppercase">
                          {sp.payFrequency || 'MONTHLY'}
                        </p>
                      </td>
                      <td className="px-5 py-3 text-slate-600 tabular-nums">
                        {formatPrice(totalAllow)}
                      </td>
                      <td className="px-5 py-3 font-mono text-[11px] text-slate-500">
                        {sp.shiftStart || '10:00'}–{sp.shiftEnd || '18:00'} · {sp.weeklyOffDay || 'Fri'}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewProfileStaffId(s._id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            <Eye className="h-3 w-3" /> Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditProfileFor(s)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Settings2 className="h-3 w-3" /> Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          )}

          {/* Salary Advances & Loans */}
          {canPayrollManage && <HrAdvancesSection staffList={staffProfiles} />}

          {/* Monthly Payroll Sheets */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-bold text-slate-900">Monthly Payroll &amp; Payslips ({monthKey})</h3>
              {!canPayrollManage && (
                <input
                  type="month"
                  value={monthKey}
                  onChange={(e) => setMonthKey(e.target.value)}
                  className="min-h-[34px] rounded-xl border border-slate-200 px-2.5 text-xs font-semibold"
                />
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Staff</th>
                    <th className="px-5 py-3">Attendance</th>
                    <th className="px-5 py-3">Base + Allow</th>
                    <th className="px-5 py-3">Bonus / Deduct</th>
                    <th className="px-5 py-3">Net Payable</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingPayrolls ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                        Loading payrolls...
                      </td>
                    </tr>
                  ) : payrolls.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                        Click &ldquo;Generate {monthKey} Payroll&rdquo; above to calculate salaries.
                      </td>
                    </tr>
                  ) : (
                    payrolls.map((p) => (
                      <tr key={p._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-900">{p.staffId?.name || 'Staff'}</p>
                          <p className="text-[10px] text-slate-400">{p.designation}</p>
                        </td>
                        <td className="px-5 py-3 text-[11px] text-slate-600">
                          {p.presentDays}P · {p.lateDays}L · {p.leaveDays}Lv · {p.absentDays}A
                        </td>
                        <td className="px-5 py-3 tabular-nums">
                          {formatPrice((p.baseSalary || 0) + (p.allowances || 0))}
                        </td>
                        <td className="px-5 py-3 tabular-nums">
                          <span className="text-emerald-700">+{formatPrice((p.commissionBonus || 0) + (p.overtimePay || 0))}</span>
                          {' / '}
                          <span className="text-rose-600">-{formatPrice((p.deductions || 0) + (p.advanceAdjusted || 0))}</span>
                        </td>
                        <td className="px-5 py-3 font-bold text-slate-900 tabular-nums">
                          {formatPrice(p.netPayable)}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              p.status === 'PAID'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {canPayrollManage && p.status !== 'PAID' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditPayroll(p);
                                    setEditForm({
                                      commissionBonus: p.commissionBonus || 0,
                                      deductions: p.deductions || 0,
                                      advanceAdjusted: p.advanceAdjusted || 0,
                                      notes: p.notes || '',
                                    });
                                  }}
                                  className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                                >
                                  Adjust
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPayModalPayroll(p);
                                    setPayForm({
                                      accountId: financeAccounts[0]?._id || '',
                                      paymentMethod: 'BANK',
                                      notes: '',
                                    });
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                                >
                                  <Wallet className="h-3 w-3" /> Pay
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => handlePrintPayslip(p)}
                              title="Print Payslip"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: MANUAL ATTENDANCE */}
      {markModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMarkModalOpen(false)} />
          <form onSubmit={handleMarkAttendance} className="relative max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Mark Staff Attendance</h3>
              <button type="button" onClick={() => setMarkModalOpen(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Staff Member</label>
                <CustomSelect
                  value={markForm.staffId}
                  onChange={(v) => setMarkForm((p) => ({ ...p, staffId: v }))}
                  options={staffProfiles.map((s) => ({ value: s._id, label: s.name }))}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Date</label>
                  <CustomDatePicker
                    value={markForm.dateKey}
                    onChange={(v) => setMarkForm((p) => ({ ...p, dateKey: v }))}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Status</label>
                  <CustomSelect
                    value={markForm.status}
                    onChange={(v) => setMarkForm((p) => ({ ...p, status: v }))}
                    options={[
                      { value: 'PRESENT', label: 'Present' },
                      { value: 'LATE', label: 'Late' },
                      { value: 'HALF_DAY', label: 'Half Day' },
                      { value: 'LEAVE', label: 'Leave' },
                      { value: 'ABSENT', label: 'Absent' },
                    ]}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Notes</label>
                <input
                  value={markForm.notes}
                  onChange={(e) => setMarkForm((p) => ({ ...p, notes: e.target.value }))}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setMarkModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={savingMark} className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
                {savingMark ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: REQUEST LEAVE */}
      {leaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setLeaveModalOpen(false)} />
          <form onSubmit={handleSubmitLeave} className="relative max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Submit Leave Request</h3>
              <button type="button" onClick={() => setLeaveModalOpen(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Leave Type</label>
                <CustomSelect
                  value={leaveForm.leaveType}
                  onChange={(v) => setLeaveForm((p) => ({ ...p, leaveType: v }))}
                  options={[
                    { value: 'CASUAL', label: 'Casual Leave' },
                    { value: 'SICK', label: 'Sick Leave' },
                    { value: 'ANNUAL', label: 'Annual Leave' },
                    { value: 'UNPAID', label: 'Unpaid Leave' },
                  ]}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">From</label>
                  <CustomDatePicker
                    value={leaveForm.fromDate}
                    onChange={(v) => setLeaveForm((p) => ({ ...p, fromDate: v }))}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">To</label>
                  <CustomDatePicker
                    value={leaveForm.toDate}
                    onChange={(v) => setLeaveForm((p) => ({ ...p, toDate: v }))}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Reason *</label>
                <textarea
                  required
                  rows={2}
                  value={leaveForm.reason}
                  onChange={(e) => setLeaveForm((p) => ({ ...p, reason: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setLeaveModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={savingLeave} className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
                {savingLeave ? 'Submitting...' : 'Submit'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: FULL STAFF HR & SALARY PROFILE */}
      {profileModalStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setProfileModalStaff(null)} />
          <form onSubmit={handleSaveProfile} className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  HR &amp; Salary Profile · {profileModalStaff.name}
                </h3>
                <p className="text-[11px] text-slate-500">{profileModalStaff.email}</p>
              </div>
              <button type="button" onClick={() => setProfileModalStaff(null)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>

            {/* Profile Tabs */}
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50 px-4 py-2 sm:px-5">
              {[
                { id: 'job', label: 'Identity & Job' },
                { id: 'salary', label: 'Salary & Deductions' },
                { id: 'schedule', label: 'Shift & Leave Quota' },
                { id: 'payout', label: 'Bank / MFS Payout' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setProfileTab(t.id)}
                  className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-[11px] font-semibold transition ${
                    profileTab === t.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5 text-xs">
              {profileTab === 'job' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Profile Photo Upload */}
                  <div className="sm:col-span-2 flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-white bg-indigo-50 shadow-sm">
                      {profileForm.avatarUrl ? (
                        <img src={profileForm.avatarUrl} alt="Staff avatar" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-indigo-400">
                          <User className="h-7 w-7" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 space-y-1.5">
                      <p className="font-bold text-slate-800">Staff Profile Photo</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700">
                          <Upload className="h-3.5 w-3.5" />
                          {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={uploadingPhoto}
                            onChange={(e) => handleUploadProfilePhoto(e.target.files?.[0])}
                          />
                        </label>
                        {profileForm.avatarUrl && (
                          <button
                            type="button"
                            onClick={() => setProfileForm((p) => ({ ...p, avatarUrl: '' }))}
                            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-rose-600"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Employee ID / Code</label>
                    <input
                      value={profileForm.employeeCode}
                      onChange={(e) => setProfileForm((p) => ({ ...p, employeeCode: e.target.value }))}
                      placeholder="e.g. EMP-001"
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Designation</label>
                    <input
                      value={profileForm.designation}
                      onChange={(e) => setProfileForm((p) => ({ ...p, designation: e.target.value }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Department</label>
                    <input
                      value={profileForm.department}
                      onChange={(e) => setProfileForm((p) => ({ ...p, department: e.target.value }))}
                      placeholder="Operations, Sales, Support..."
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Employment Type</label>
                    <select
                      value={profileForm.employmentType}
                      onChange={(e) => setProfileForm((p) => ({ ...p, employmentType: e.target.value }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 bg-white px-3"
                    >
                      <option value="FULL_TIME">Full Time</option>
                      <option value="PART_TIME">Part Time</option>
                      <option value="CONTRACT">Contract</option>
                      <option value="INTERN">Intern</option>
                      <option value="FREELANCE">Freelance</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Joining Date</label>
                    <input
                      type="date"
                      value={profileForm.joiningDate}
                      onChange={(e) => setProfileForm((p) => ({ ...p, joiningDate: e.target.value }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Blood Group</label>
                    <select
                      value={profileForm.bloodGroup}
                      onChange={(e) => setProfileForm((p) => ({ ...p, bloodGroup: e.target.value }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 bg-white px-3"
                    >
                      <option value="">Select</option>
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">NID / National ID</label>
                    <input
                      value={profileForm.nidNumber}
                      onChange={(e) => setProfileForm((p) => ({ ...p, nidNumber: e.target.value }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Date of Birth</label>
                    <input
                      type="date"
                      value={profileForm.dateOfBirth}
                      onChange={(e) => setProfileForm((p) => ({ ...p, dateOfBirth: e.target.value }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-semibold text-slate-700">Present Address</label>
                    <input
                      value={profileForm.presentAddress}
                      onChange={(e) => setProfileForm((p) => ({ ...p, presentAddress: e.target.value }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Emergency Contact Name</label>
                    <input
                      value={profileForm.emergencyContactName}
                      onChange={(e) => setProfileForm((p) => ({ ...p, emergencyContactName: e.target.value }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Emergency Phone</label>
                    <input
                      value={profileForm.emergencyContactPhone}
                      onChange={(e) => setProfileForm((p) => ({ ...p, emergencyContactPhone: e.target.value }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-semibold text-slate-700">HR Notes</label>
                    <textarea
                      rows={2}
                      value={profileForm.hrNotes}
                      onChange={(e) => setProfileForm((p) => ({ ...p, hrNotes: e.target.value }))}
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                </div>
              )}

              {profileTab === 'salary' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Pay Frequency</label>
                    <select
                      value={profileForm.payFrequency}
                      onChange={(e) => setProfileForm((p) => ({ ...p, payFrequency: e.target.value }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 bg-white px-3"
                    >
                      <option value="MONTHLY">Monthly Fixed Salary</option>
                      <option value="DAILY">Daily Wage (× Payable Days)</option>
                      <option value="HOURLY">Hourly Rate (× Worked Hours)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Base {profileForm.payFrequency === 'DAILY' ? 'Daily Rate' : profileForm.payFrequency === 'HOURLY' ? 'Hourly Rate' : 'Salary'} (BDT)
                    </label>
                    <input
                      type="number"
                      value={profileForm.baseSalary}
                      onChange={(e) => setProfileForm((p) => ({ ...p, baseSalary: Number(e.target.value) }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">House Rent Allowance</label>
                    <input
                      type="number"
                      value={profileForm.houseRentAllowance}
                      onChange={(e) => setProfileForm((p) => ({ ...p, houseRentAllowance: Number(e.target.value) }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Medical Allowance</label>
                    <input
                      type="number"
                      value={profileForm.medicalAllowance}
                      onChange={(e) => setProfileForm((p) => ({ ...p, medicalAllowance: Number(e.target.value) }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Transport / Conveyance</label>
                    <input
                      type="number"
                      value={profileForm.transportAllowance}
                      onChange={(e) => setProfileForm((p) => ({ ...p, transportAllowance: Number(e.target.value) }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Food Allowance</label>
                    <input
                      type="number"
                      value={profileForm.foodAllowance}
                      onChange={(e) => setProfileForm((p) => ({ ...p, foodAllowance: Number(e.target.value) }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Other Allowance</label>
                    <input
                      type="number"
                      value={profileForm.allowances}
                      onChange={(e) => setProfileForm((p) => ({ ...p, allowances: Number(e.target.value) }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">OT Hourly Rate</label>
                    <input
                      type="number"
                      value={profileForm.overtimeHourlyRate}
                      onChange={(e) => setProfileForm((p) => ({ ...p, overtimeHourlyRate: Number(e.target.value) }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Per-Order Bonus (BDT)</label>
                    <input
                      type="number"
                      value={profileForm.perOrderBonus}
                      onChange={(e) => setProfileForm((p) => ({ ...p, perOrderBonus: Number(e.target.value) }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Monthly Tax Deduction</label>
                    <input
                      type="number"
                      value={profileForm.taxDeductionMonthly}
                      onChange={(e) => setProfileForm((p) => ({ ...p, taxDeductionMonthly: Number(e.target.value) }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2 grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
                    <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(profileForm.autoPullOrderCommission)}
                        onChange={(e) => setProfileForm((p) => ({ ...p, autoPullOrderCommission: e.target.checked }))}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      Auto-include Order Commissions
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(profileForm.autoDeductAbsent)}
                        onChange={(e) => setProfileForm((p) => ({ ...p, autoDeductAbsent: e.target.checked }))}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      Auto-deduct Absent Days
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(profileForm.autoDeductLate)}
                        onChange={(e) => setProfileForm((p) => ({ ...p, autoDeductLate: e.target.checked }))}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      Auto-deduct Late Penalty
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-600">Lates = 1 day:</span>
                      <input
                        type="number"
                        min={1}
                        value={profileForm.lateDaysPerDeduction}
                        onChange={(e) => setProfileForm((p) => ({ ...p, lateDaysPerDeduction: Number(e.target.value) || 3 }))}
                        className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {profileTab === 'schedule' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Shift Start (HH:mm)</label>
                    <input
                      value={profileForm.shiftStart}
                      onChange={(e) => setProfileForm((p) => ({ ...p, shiftStart: e.target.value }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Shift End (HH:mm)</label>
                    <input
                      value={profileForm.shiftEnd}
                      onChange={(e) => setProfileForm((p) => ({ ...p, shiftEnd: e.target.value }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Daily Working Hours</label>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      value={profileForm.shiftHours}
                      onChange={(e) => setProfileForm((p) => ({ ...p, shiftHours: Number(e.target.value) }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Weekly Off Day</label>
                    <select
                      value={profileForm.weeklyOffDay}
                      onChange={(e) => setProfileForm((p) => ({ ...p, weeklyOffDay: e.target.value }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 bg-white px-3"
                    >
                      {['Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'].map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Casual Leave Quota / Yr</label>
                    <input
                      type="number"
                      value={profileForm.casualLeaveQuota}
                      onChange={(e) => setProfileForm((p) => ({ ...p, casualLeaveQuota: Number(e.target.value) }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Sick Leave Quota / Yr</label>
                    <input
                      type="number"
                      value={profileForm.sickLeaveQuota}
                      onChange={(e) => setProfileForm((p) => ({ ...p, sickLeaveQuota: Number(e.target.value) }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Annual Leave Quota / Yr</label>
                    <input
                      type="number"
                      value={profileForm.annualLeaveQuota}
                      onChange={(e) => setProfileForm((p) => ({ ...p, annualLeaveQuota: Number(e.target.value) }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                </div>
              )}

              {profileTab === 'payout' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Preferred Payout Method</label>
                    <select
                      value={profileForm.preferredPaymentMethod}
                      onChange={(e) => setProfileForm((p) => ({ ...p, preferredPaymentMethod: e.target.value }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 bg-white px-3"
                    >
                      <option value="BANK">Bank Transfer</option>
                      <option value="MFS">Mobile Banking (bKash/Nagad)</option>
                      <option value="CASH">Cash</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Bank Name</label>
                    <input
                      value={profileForm.bankName}
                      onChange={(e) => setProfileForm((p) => ({ ...p, bankName: e.target.value }))}
                      placeholder="e.g. City Bank / DBBL"
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-semibold text-slate-700">Bank Account Number</label>
                    <input
                      value={profileForm.bankAccountNumber}
                      onChange={(e) => setProfileForm((p) => ({ ...p, bankAccountNumber: e.target.value }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">MFS Provider</label>
                    <select
                      value={profileForm.mfsProvider}
                      onChange={(e) => setProfileForm((p) => ({ ...p, mfsProvider: e.target.value }))}
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 bg-white px-3"
                    >
                      <option value="bKash">bKash</option>
                      <option value="Nagad">Nagad</option>
                      <option value="Rocket">Rocket</option>
                      <option value="Upay">Upay</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">MFS Number</label>
                    <input
                      value={profileForm.mfsNumber}
                      onChange={(e) => setProfileForm((p) => ({ ...p, mfsNumber: e.target.value }))}
                      placeholder="017XXXXXXXX"
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-semibold text-slate-700">Additional Payout Info</label>
                    <input
                      value={profileForm.payoutAccountInfo}
                      onChange={(e) => setProfileForm((p) => ({ ...p, payoutAccountInfo: e.target.value }))}
                      placeholder="Branch name, routing number, etc."
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <button type="button" onClick={() => setProfileModalStaff(null)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={savingProfile} className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ADJUST PAYROLL */}
      {editPayroll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setEditPayroll(null)} />
          <form onSubmit={handleSavePayrollEdit} className="relative max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Adjust Payroll · {editPayroll.staffId?.name}</h3>
              <button type="button" onClick={() => setEditPayroll(null)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Commission / Bonus (BDT)</label>
                <input
                  type="number"
                  value={editForm.commissionBonus}
                  onChange={(e) => setEditForm((p) => ({ ...p, commissionBonus: Number(e.target.value) }))}
                  className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Deductions (BDT)</label>
                  <input
                    type="number"
                    value={editForm.deductions}
                    onChange={(e) => setEditForm((p) => ({ ...p, deductions: Number(e.target.value) }))}
                    className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Advance Adjusted</label>
                  <input
                    type="number"
                    value={editForm.advanceAdjusted}
                    onChange={(e) => setEditForm((p) => ({ ...p, advanceAdjusted: Number(e.target.value) }))}
                    className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Notes</label>
                <input
                  value={editForm.notes}
                  onChange={(e) => setEditForm((p) => ({ ...p, notes: e.target.value }))}
                  className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setEditPayroll(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={savingEdit} className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
                {savingEdit ? 'Saving...' : 'Update Payroll'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: PAY SALARY */}
      {payModalPayroll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setPayModalPayroll(null)} />
          <form onSubmit={handlePayPayroll} className="relative max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Pay Salary · {payModalPayroll.staffId?.name} ({formatPrice(payModalPayroll.netPayable)})
              </h3>
              <button type="button" onClick={() => setPayModalPayroll(null)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Pay From Finance Account</label>
                <CustomSelect
                  value={payForm.accountId}
                  onChange={(v) => setPayForm((p) => ({ ...p, accountId: v }))}
                  options={financeAccounts.map((a) => ({
                    value: a._id,
                    label: `${a.name} (${formatPrice(a.currentBalance)})`,
                  }))}
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Payment Method</label>
                <CustomSelect
                  value={payForm.paymentMethod}
                  onChange={(v) => setPayForm((p) => ({ ...p, paymentMethod: v }))}
                  options={[
                    { value: 'BANK', label: 'Bank Transfer' },
                    { value: 'CASH', label: 'Cash' },
                    { value: 'MFS', label: 'bKash / Nagad' },
                    { value: 'OTHER', label: 'Other' },
                  ]}
                />
              </div>
              <p className="rounded-xl bg-emerald-50 p-2.5 text-[11px] text-emerald-800">
                This will automatically record a &ldquo;Staff Salary &amp; Bonus&rdquo; expense in Finance &amp; Cashbook.
              </p>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setPayModalPayroll(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={paying} className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">
                {paying ? 'Processing...' : 'Confirm & Pay'}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* 360° STAFF PROFILE DRAWER */}
      {viewProfileStaffId && (
        <StaffProfile360Modal
          staffId={viewProfileStaffId}
          onClose={() => setViewProfileStaffId(null)}
          onEditProfile={openEditProfileFor}
        />
      )}
    </div>
  );
}
