import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Copy,
  History,
  KeyRound,
  LogOut,
  Pencil,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserCog,
  UserMinus,
  UserX,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { useAuthStore } from '../../store/authStore';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { CustomSelect } from '../../components/common/FormControls';
import { ROLE_PRESET_LABELS, hasPermission } from '../../utils/permissions';

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
  role: 'STAFF',
  staffRole: 'ORDER_MANAGER',
  permissions: [],
  adminNotes: '',
};

const generateStrongPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';
  let out = '';
  for (let i = 0; i < 12; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
};

export function AdminStaffPage() {
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Drawer state (create or edit)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Password reset modal state
  const [pwModalMember, setPwModalMember] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resettingPw, setResettingPw] = useState(false);

  const canViewActivity = hasPermission(currentUser, 'activity.view');

  const { data: meta } = useQuery({
    queryKey: ['admin', 'staff', 'meta'],
    queryFn: () => adminApi.getStaffMeta(),
  });

  const { data: staffList = [], isLoading } = useQuery({
    queryKey: ['admin', 'staff', debouncedSearch, roleFilter, statusFilter],
    queryFn: () =>
      adminApi.getStaff({
        q: debouncedSearch,
        role: roleFilter,
        status: statusFilter,
      }),
    placeholderData: keepPreviousData,
  });

  const groups = meta?.groups || [];
  const presets = meta?.presets || [];
  const canManageSuperAdmins = Boolean(meta?.canManageSuperAdmins);
  const myPermissions = useMemo(() => new Set(meta?.myPermissions || []), [meta]);
  const totalPermissionCount = useMemo(
    () => groups.reduce((sum, g) => sum + g.permissions.length, 0),
    [groups]
  );

  const stats = useMemo(() => {
    const total = staffList.length;
    const superAdmins = staffList.filter((m) => m.role === 'ADMIN').length;
    const active = staffList.filter((m) => m.isActive).length;
    const suspended = total - active;
    return { total, superAdmins, active, suspended };
  }, [staffList]);

  const openCreateDrawer = () => {
    const defaultPreset = presets.find((p) => p.key === 'ORDER_MANAGER') || presets[0];
    setEditingMember(null);
    setForm({
      ...EMPTY_FORM,
      role: 'STAFF',
      staffRole: defaultPreset?.key || 'CUSTOM',
      permissions: defaultPreset ? [...defaultPreset.permissions] : [],
    });
    setDrawerOpen(true);
  };

  const openEditDrawer = (member) => {
    setEditingMember(member);
    setForm({
      name: member.name || '',
      email: member.email || '',
      phone: member.phone || '',
      password: '',
      role: member.role || 'STAFF',
      staffRole: member.staffRole || 'CUSTOM',
      permissions: member.role === 'ADMIN' ? [] : [...(member.permissions || [])],
      adminNotes: member.adminNotes || '',
    });
    setDrawerOpen(true);
  };

  const applyPreset = (preset) => {
    const allowed = preset.permissions.filter(
      (p) => canManageSuperAdmins || myPermissions.has(p)
    );
    setForm((prev) => ({
      ...prev,
      role: 'STAFF',
      staffRole: preset.key,
      permissions: allowed,
    }));
  };

  const togglePermission = (permKey) => {
    setForm((prev) => {
      const exists = prev.permissions.includes(permKey);
      const nextPerms = exists
        ? prev.permissions.filter((p) => p !== permKey)
        : [...prev.permissions, permKey];
      return {
        ...prev,
        staffRole: 'CUSTOM',
        permissions: nextPerms,
      };
    });
  };

  const toggleGroupPermissions = (group) => {
    const groupKeys = group.permissions
      .map((p) => p.key)
      .filter((k) => canManageSuperAdmins || myPermissions.has(k));
    if (groupKeys.length === 0) return;

    setForm((prev) => {
      const allSelected = groupKeys.every((k) => prev.permissions.includes(k));
      const nextPerms = allSelected
        ? prev.permissions.filter((k) => !groupKeys.includes(k))
        : [...new Set([...prev.permissions, ...groupKeys])];
      return {
        ...prev,
        staffRole: 'CUSTOM',
        permissions: nextPerms,
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingMember) {
        const isSelf = String(editingMember._id) === String(currentUser?.id);
        const payload = {
          name: form.name,
          phone: form.phone,
          adminNotes: form.adminNotes,
        };
        if (!isSelf) {
          payload.role = form.role;
          if (form.role === 'STAFF') {
            payload.staffRole = form.staffRole;
            payload.permissions = form.permissions;
          }
        }
        await adminApi.updateStaff(editingMember._id, payload);
        toast.success(`Updated ${form.name}`);
      } else {
        const payload = {
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
          role: form.role,
          adminNotes: form.adminNotes,
        };
        if (form.role === 'STAFF') {
          payload.staffRole = form.staffRole;
          payload.permissions = form.permissions;
        }
        await adminApi.createStaff(payload);
        toast.success(`Added ${form.name} to back-office team`);
      }
      setDrawerOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin', 'staff'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save staff account');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (member) => {
    try {
      await adminApi.updateStaff(member._id, { isActive: !member.isActive });
      toast.success(`${member.name} ${member.isActive ? 'suspended' : 'activated'}`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'staff'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update status');
    }
  };

  const handleRevokeSessions = async (member) => {
    const ok = await confirm({
      title: `Sign out ${member.name}?`,
      message: 'This revokes all active login tokens immediately. They will need to log in again.',
      confirmText: 'Revoke Sessions',
      tone: 'primary',
    });
    if (!ok) return;
    try {
      await adminApi.revokeStaffSessions(member._id);
      toast.success('All active sessions revoked');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to revoke sessions');
    }
  };

  const handleRemoveAccess = async (member) => {
    const ok = await confirm({
      title: `Remove back-office access for ${member.name}?`,
      message:
        'Their account will be converted to a regular customer account and all admin/staff permissions will be removed.',
      confirmText: 'Remove Access',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await adminApi.removeStaffAccess(member._id);
      toast.success(`Removed back-office access for ${member.name}`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'staff'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove access');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!pwModalMember) return;
    setResettingPw(true);
    try {
      await adminApi.resetStaffPassword(pwModalMember._id, newPassword);
      toast.success(`Password reset for ${pwModalMember.name}`);
      setPwModalMember(null);
      setNewPassword('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password reset failed');
    } finally {
      setResettingPw(false);
    }
  };

  const isEditingSelf =
    Boolean(editingMember) && String(editingMember._id) === String(currentUser?.id);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <UserCog className="h-5 w-5 text-indigo-600" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Team &amp; Staff Management
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Create staff accounts, assign WordPress-style role presets or granular permissions, manage sessions, and track team activity
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canViewActivity && (
            <Link
              to="/admin/activity"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <History className="h-3.5 w-3.5 text-indigo-600" />
              View Activity Log
            </Link>
          )}
          <button
            type="button"
            onClick={openCreateDrawer}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-600"
          >
            <Plus className="h-4 w-4" />
            Add Team Member
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Total Team Members
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Super Admins
          </p>
          <p className="mt-1 text-2xl font-bold text-indigo-600 tabular-nums">
            {stats.superAdmins}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Active Accounts
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums">{stats.active}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Suspended
          </p>
          <p className="mt-1 text-2xl font-bold text-rose-600 tabular-nums">{stats.suspended}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email or phone..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs outline-none focus:border-indigo-400"
          />
        </div>

        <CustomSelect
          value={roleFilter}
          onChange={setRoleFilter}
          className="w-40"
          options={[
            { value: '', label: 'All Roles' },
            { value: 'ADMIN', label: 'Super Admin' },
            { value: 'STAFF', label: 'Staff Only' },
          ]}
        />

        <CustomSelect
          value={statusFilter}
          onChange={setStatusFilter}
          className="w-40"
          options={[
            { value: '', label: 'All Status' },
            { value: 'active', label: 'Active' },
            { value: 'suspended', label: 'Suspended' },
          ]}
        />
      </div>

      {/* Staff Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Team Member</th>
                <th className="px-5 py-3.5">Role &amp; Permissions</th>
                <th className="px-5 py-3.5">30d Activity</th>
                <th className="px-5 py-3.5">Last Login</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                    Loading team members...
                  </td>
                </tr>
              ) : staffList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                    No matching staff accounts found.
                  </td>
                </tr>
              ) : (
                staffList.map((member) => {
                  const isSelf = String(member._id) === String(currentUser?.id);
                  const isSuper = member.role === 'ADMIN';
                  const lockedTarget = isSuper && !canManageSuperAdmins;
                  const initials = (member.name || 'ST')
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <tr key={member._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${
                              isSuper ? 'bg-indigo-600' : 'bg-slate-800'
                            }`}
                          >
                            {initials}
                          </span>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-slate-900">{member.name}</p>
                              {isSelf && (
                                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500">{member.email}</p>
                            {member.phone && (
                              <p className="font-mono text-[10px] text-slate-400">{member.phone}</p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        {isSuper ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Super Admin (All access)
                          </span>
                        ) : (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800">
                              <Shield className="h-3 w-3 text-slate-500" />
                              {ROLE_PRESET_LABELS[member.staffRole] || 'Custom Role'}
                            </span>
                            <p className="text-[11px] text-slate-400">
                              {member.permissions?.length || 0} / {totalPermissionCount || 21} permissions
                            </p>
                          </div>
                        )}
                      </td>

                      <td className="px-5 py-3.5">
                        {canViewActivity ? (
                          <Link
                            to={`/admin/activity?actorId=${member._id}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            <History className="h-3 w-3" />
                            <span className="tabular-nums">{member.actions30d || 0} edits</span>
                          </Link>
                        ) : (
                          <span className="font-medium text-slate-600 tabular-nums">
                            {member.actions30d || 0} edits
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-3.5 text-[11px] text-slate-500">
                        {member.lastLoginAt ? (
                          <div>
                            <p className="font-medium text-slate-700">
                              {new Date(member.lastLoginAt).toLocaleString()}
                            </p>
                            {member.lastLoginIp && (
                              <p className="font-mono text-[10px] text-slate-400">
                                IP: {member.lastLoginIp} · {member.loginCount || 1} logins
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">Never signed in</span>
                        )}
                      </td>

                      <td className="px-5 py-3.5">
                        <StatusBadge status={member.isActive ? 'ACTIVE' : 'INACTIVE'} />
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={lockedTarget}
                            onClick={() => openEditDrawer(member)}
                            title="Edit profile & permissions"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </button>

                          <button
                            type="button"
                            disabled={lockedTarget}
                            onClick={() => {
                              setPwModalMember(member);
                              setNewPassword(generateStrongPassword());
                            }}
                            title="Reset password"
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={lockedTarget}
                            onClick={() => handleRevokeSessions(member)}
                            title="Force logout / revoke sessions"
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                          >
                            <LogOut className="h-3.5 w-3.5" />
                          </button>

                          {!isSelf && (
                            <>
                              <button
                                type="button"
                                disabled={lockedTarget}
                                onClick={() => handleToggleActive(member)}
                                title={member.isActive ? 'Suspend account' : 'Activate account'}
                                className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold disabled:opacity-40 ${
                                  member.isActive
                                    ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                    : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                {member.isActive ? (
                                  <UserX className="h-3.5 w-3.5" />
                                ) : (
                                  <UserCheck className="h-3.5 w-3.5" />
                                )}
                              </button>

                              <button
                                type="button"
                                disabled={lockedTarget}
                                onClick={() => handleRemoveAccess(member)}
                                title="Remove back-office access"
                                className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                              >
                                <UserMinus className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Staff Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {editingMember ? `Edit Team Member — ${editingMember.name}` : 'Add New Team Member'}
                </h2>
                <p className="text-[11px] text-slate-500">
                  {editingMember
                    ? 'Update role presets, individual permissions, or internal notes'
                    : 'Enter a new email or an existing customer email to promote them to back-office staff'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 space-y-6 overflow-y-auto p-6 text-xs">
              {/* Basic Profile */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Full Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Rafiqul Islam"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Email Address *</label>
                  <input
                    type="email"
                    required
                    disabled={Boolean(editingMember)}
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="staff@nakfulhouse.com"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500 disabled:bg-slate-50 disabled:text-slate-400"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Phone Number</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="017XXXXXXXX"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono outline-none focus:border-indigo-500"
                  />
                </div>

                {!editingMember && (
                  <div>
                    <label className="mb-1 flex items-center justify-between font-semibold text-slate-700">
                      <span>Initial Password *</span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({ ...p, password: generateStrongPassword() }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline"
                      >
                        <Sparkles className="h-3 w-3" /> Generate
                      </button>
                    </label>
                    <input
                      type="text"
                      required
                      minLength={8}
                      value={form.password}
                      onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                      placeholder="Min 8 characters"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono outline-none focus:border-indigo-500"
                    />
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-700">Internal Admin Notes</label>
                  <input
                    value={form.adminNotes}
                    onChange={(e) => setForm((p) => ({ ...p, adminNotes: e.target.value }))}
                    placeholder="Shift timing, department, or responsibilities..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Account Type */}
              {!isEditingSelf && (
                <>
                  <div className="space-y-2.5">
                    <p className="font-bold text-slate-900">Account Access Level</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, role: 'STAFF' }))}
                        className={`rounded-2xl border p-4 text-left transition ${
                          form.role === 'STAFF'
                            ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <p className="font-bold text-slate-900">Staff (Granular RBAC)</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Choose a WordPress-style role preset or pick exact permissions.
                        </p>
                      </button>

                      <button
                        type="button"
                        disabled={!canManageSuperAdmins}
                        onClick={() => setForm((p) => ({ ...p, role: 'ADMIN' }))}
                        className={`rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${
                          form.role === 'ADMIN'
                            ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold text-slate-900">
                          <ShieldCheck className="h-4 w-4 text-indigo-600" />
                          Super Admin (Full Control)
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Unrestricted access to every module, setting, and staff account.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Presets & Permission Matrix */}
                  {form.role === 'STAFF' && (
                    <div className="space-y-5">
                      <div>
                        <p className="mb-2 font-bold text-slate-900">Quick Role Presets</p>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {presets.map((preset) => {
                            const selected = form.staffRole === preset.key;
                            return (
                              <button
                                key={preset.key}
                                type="button"
                                onClick={() => applyPreset(preset)}
                                className={`rounded-xl border p-3 text-left transition ${
                                  selected
                                    ? 'border-slate-900 bg-slate-900 text-white'
                                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-bold">{preset.label}</span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      selected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {preset.permissions.length} perms
                                  </span>
                                </div>
                                <p
                                  className={`mt-1 text-[11px] leading-snug ${
                                    selected ? 'text-slate-300' : 'text-slate-500'
                                  }`}
                                >
                                  {preset.description}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="mb-2.5 flex items-center justify-between">
                          <p className="font-bold text-slate-900">
                            Fine-Grained Permissions ({form.permissions.length} selected)
                          </p>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                            {ROLE_PRESET_LABELS[form.staffRole] || 'Custom Role'}
                          </span>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          {groups.map((group) => {
                            const allowedInGroup = group.permissions.filter(
                              (p) => canManageSuperAdmins || myPermissions.has(p.key)
                            );
                            const allChecked =
                              allowedInGroup.length > 0 &&
                              allowedInGroup.every((p) => form.permissions.includes(p.key));

                            return (
                              <div
                                key={group.key}
                                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5"
                              >
                                <div className="mb-2 flex items-center justify-between border-b border-slate-200/80 pb-2">
                                  <span className="font-bold text-slate-800">{group.label}</span>
                                  <button
                                    type="button"
                                    onClick={() => toggleGroupPermissions(group)}
                                    className="text-[11px] font-semibold text-indigo-600 hover:underline"
                                  >
                                    {allChecked ? 'Clear' : 'Select All'}
                                  </button>
                                </div>

                                <div className="space-y-1.5">
                                  {group.permissions.map((perm) => {
                                    const checked = form.permissions.includes(perm.key);
                                    const disabled =
                                      !canManageSuperAdmins && !myPermissions.has(perm.key);
                                    return (
                                      <label
                                        key={perm.key}
                                        className={`flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1 text-[11px] transition hover:bg-white ${
                                          disabled ? 'cursor-not-allowed opacity-45' : ''
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          disabled={disabled}
                                          checked={checked}
                                          onChange={() => togglePermission(perm.key)}
                                          className="mt-0.5 h-3.5 w-3.5 accent-indigo-600"
                                        />
                                        <span className="text-slate-700">{perm.label}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 font-semibold text-white hover:bg-indigo-600 disabled:opacity-60"
                >
                  <Check className="h-4 w-4" />
                  {saving ? 'Saving...' : editingMember ? 'Save Changes' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password Reset Modal */}
      {pwModalMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setPwModalMember(null)}
          />
          <form
            onSubmit={handleResetPassword}
            className="relative z-10 w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Reset Password — {pwModalMember.name}
              </h3>
              <button
                type="button"
                onClick={() => setPwModalMember(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-slate-500">
              Setting a new password will immediately sign out all active sessions for{' '}
              <span className="font-semibold text-slate-700">{pwModalMember.email}</span>.
            </p>
            <div>
              <label className="mb-1 flex items-center justify-between font-semibold text-slate-700">
                <span>New Password (min 8 chars)</span>
                <button
                  type="button"
                  onClick={() => setNewPassword(generateStrongPassword())}
                  className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                >
                  <Sparkles className="h-3 w-3" /> Regenerate
                </button>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(newPassword);
                    toast.success('Password copied');
                  }}
                  className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50"
                  title="Copy password"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPwModalMember(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resettingPw}
                className="rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-indigo-600 disabled:opacity-60"
              >
                {resettingPw ? 'Updating...' : 'Set Password & Sign Out'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
