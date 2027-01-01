import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Eye,
  History,
  KeyRound,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  UserCheck,
  UserCog,
  UserMinus,
  Users,
  UserX,
  Wallet,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { useAuthStore } from '../../store/authStore';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useUrlTab } from '../../hooks/useUrlTab';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { CustomSelect } from '../../components/common/FormControls';
import { ROLE_PRESET_LABELS, hasAnyPermission, hasPermission } from '../../utils/permissions';
import { StaffHrPanel } from './components/StaffHrPanel';
import { StaffProfile360Modal } from './components/StaffProfile360Modal';
import { TeamTasksPanel } from './components/TeamTasksPanel';
import { RoleEditorDrawer, normalizeRolePolicies } from './components/RoleEditorDrawer';

const ROLE_COLOR_STYLES = {
  indigo: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  amber: 'border-amber-200 bg-amber-50 text-amber-800',
  rose: 'border-rose-200 bg-rose-50 text-rose-700',
  sky: 'border-sky-200 bg-sky-50 text-sky-700',
  purple: 'border-purple-200 bg-purple-50 text-purple-700',
  slate: 'border-slate-200 bg-slate-100 text-slate-700',
};

const ROLE_DOT_STYLES = {
  indigo: 'bg-indigo-600',
  emerald: 'bg-emerald-600',
  amber: 'bg-amber-500',
  rose: 'bg-rose-600',
  sky: 'bg-sky-600',
  purple: 'bg-purple-600',
  slate: 'bg-slate-600',
};

const EMPTY_STAFF_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
  role: 'STAFF',
  staffRoleId: '',
  adminNotes: '',
};

const EMPTY_ROLE_FORM = {
  name: '',
  description: '',
  color: 'indigo',
  permissions: [],
  policies: normalizeRolePolicies({}),
};

const generateStrongPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';
  let out = '';
  for (let i = 0; i < 12; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
};

const STAFF_TAB_IDS = ['members', 'roles', 'attendance', 'leaves', 'payroll', 'tasks'];

export function AdminStaffPage() {
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();

  const canViewActivity = hasPermission(currentUser, 'activity.view');
  const canViewStaff = hasAnyPermission(currentUser, [
    'staff.view',
    'staff.create_edit',
    'staff.suspend_security',
    'staff.delete',
  ]);
  const canCreateEditStaff = hasPermission(currentUser, 'staff.create_edit');
  const canSuspendStaff = hasPermission(currentUser, 'staff.suspend_security');
  const canDeleteStaff = hasPermission(currentUser, 'staff.delete');
  const canViewRoles = hasAnyPermission(currentUser, ['roles.view', 'roles.manage']);
  const canManageRoles = hasPermission(currentUser, 'roles.manage');
  const canAttendance = hasAnyPermission(currentUser, [
    'hr.attendance_own',
    'hr.attendance_manage',
  ]);
  const canPayrollView = hasAnyPermission(currentUser, [
    'hr.payroll_view_own',
    'hr.payroll_manage',
  ]);
  const canManagePayroll = hasPermission(currentUser, 'hr.payroll_manage');
  const canTasks = hasAnyPermission(currentUser, ['tasks.own', 'tasks.manage_all']);

  const allowedTabIds = useMemo(() => {
    const ids = [];
    if (canViewStaff) ids.push('members');
    if (canViewRoles) ids.push('roles');
    if (canAttendance) {
      ids.push('attendance');
      ids.push('leaves');
    }
    if (canPayrollView) ids.push('payroll');
    if (canTasks) ids.push('tasks');
    return ids;
  }, [canViewStaff, canViewRoles, canAttendance, canPayrollView, canTasks]);

  const [urlTab, setActiveTab] = useUrlTab(STAFF_TAB_IDS, allowedTabIds[0] || 'members');
  const activeTab = allowedTabIds.includes(urlTab) ? urlTab : allowedTabIds[0] || '';
  const [viewProfileStaffId, setViewProfileStaffId] = useState(null);

  const { data: hrProfilesList = [] } = useQuery({
    queryKey: ['hr', 'salary-profiles'],
    queryFn: () => adminApi.getHrSalaryProfiles(),
    enabled: canManagePayroll,
  });
  const hrProfileMap = useMemo(
    () => new Map(hrProfilesList.map((s) => [String(s._id), s.salaryProfile || {}])),
    [hrProfilesList]
  );
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Team Member Drawer state (Role assignment only — no raw permissions)
  const [staffDrawerOpen, setStaffDrawerOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [staffForm, setStaffForm] = useState(EMPTY_STAFF_FORM);
  const [staffHrForm, setStaffHrForm] = useState({
    avatarUrl: '',
    employeeCode: '',
    designation: 'Staff',
    department: 'Operations',
    employmentType: 'FULL_TIME',
    joiningDate: '',
    dateOfBirth: '',
    bloodGroup: '',
    nidNumber: '',
    presentAddress: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    payFrequency: 'MONTHLY',
    baseSalary: 0,
    allowances: 0,
    houseRentAllowance: 0,
    medicalAllowance: 0,
    transportAllowance: 0,
    foodAllowance: 0,
    overtimeHourlyRate: 0,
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
  });
  const [uploadingStaffPhoto, setUploadingStaffPhoto] = useState(false);
  const [savingStaff, setSavingStaff] = useState(false);

  // Role Drawer state (Create / Edit / Duplicate User Roles)
  const [roleDrawerOpen, setRoleDrawerOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [roleForm, setRoleForm] = useState(EMPTY_ROLE_FORM);
  const [savingRole, setSavingRole] = useState(false);

  // Delete Role modal (supports reassignment when memberCount > 0)
  const [deleteRoleTarget, setDeleteRoleTarget] = useState(null);
  const [reassignRoleId, setReassignRoleId] = useState('');
  const [deletingRole, setDeletingRole] = useState(false);

  // Password reset modal state
  const [pwModalMember, setPwModalMember] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resettingPw, setResettingPw] = useState(false);

  const { data: rolesMeta, isLoading: loadingRoles } = useQuery({
    queryKey: ['admin', 'roles'],
    queryFn: () => adminApi.getRoles(),
    enabled: canViewRoles || canCreateEditStaff,
  });

  const { data: staffList = [], isLoading: loadingStaff } = useQuery({
    queryKey: ['admin', 'staff', debouncedSearch, roleFilter, statusFilter],
    queryFn: () =>
      adminApi.getStaff({
        q: debouncedSearch,
        role: roleFilter,
        status: statusFilter,
      }),
    placeholderData: keepPreviousData,
    enabled: canViewStaff,
  });

  const roles = useMemo(() => rolesMeta?.roles || [], [rolesMeta]);
  const groups = useMemo(() => rolesMeta?.groups || [], [rolesMeta]);
  const canManageSuperAdmins = Boolean(rolesMeta?.canManageSuperAdmins);
  const myPermissions = useMemo(() => new Set(rolesMeta?.myPermissions || []), [rolesMeta]);

  const permissionLabelMap = useMemo(() => {
    const map = new Map();
    for (const g of groups) {
      for (const p of g.permissions) {
        map.set(p.key, p.label);
      }
    }
    return map;
  }, [groups]);

  const totalPermissionCount = permissionLabelMap.size;

  const roleByIdMap = useMemo(() => new Map(roles.map((r) => [String(r._id), r])), [roles]);
  const roleBySlugMap = useMemo(
    () => new Map(roles.map((r) => [String(r.slug).toUpperCase(), r])),
    [roles]
  );

  const resolveMemberRole = (member) => {
    if (member.staffRoleId && roleByIdMap.has(String(member.staffRoleId))) {
      return roleByIdMap.get(String(member.staffRoleId));
    }
    if (member.staffRole && roleBySlugMap.has(String(member.staffRole).toUpperCase())) {
      return roleBySlugMap.get(String(member.staffRole).toUpperCase());
    }
    return null;
  };

  const stats = useMemo(() => {
    const total = staffList.length;
    const superAdmins = staffList.filter((m) => m.role === 'ADMIN').length;
    const active = staffList.filter((m) => m.isActive).length;
    return { total, superAdmins, active, rolesCount: roles.length };
  }, [staffList, roles.length]);

  const selectedStaffRoleObj = useMemo(
    () => roles.find((r) => String(r._id) === String(staffForm.staffRoleId)) || null,
    [roles, staffForm.staffRoleId]
  );

  // ----- Staff Handlers -----
  const EMPTY_HR_FORM = {
    avatarUrl: '',
    employeeCode: '',
    designation: 'Staff',
    department: 'Operations',
    employmentType: 'FULL_TIME',
    joiningDate: '',
    dateOfBirth: '',
    bloodGroup: '',
    nidNumber: '',
    presentAddress: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    payFrequency: 'MONTHLY',
    baseSalary: 0,
    allowances: 0,
    houseRentAllowance: 0,
    medicalAllowance: 0,
    transportAllowance: 0,
    foodAllowance: 0,
    overtimeHourlyRate: 0,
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
  };

  const handleUploadDrawerPhoto = async (file) => {
    if (!file) return;
    setUploadingStaffPhoto(true);
    try {
      const res = await adminApi.uploadImages([file], { preset: 'square' });
      const url = res?.images?.[0]?.url || res?.[0]?.url || '';
      if (url) {
        setStaffHrForm((p) => ({ ...p, avatarUrl: url }));
        toast.success('Profile photo uploaded!');
      } else {
        toast.error('Upload succeeded but no URL returned');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to upload photo');
    } finally {
      setUploadingStaffPhoto(false);
    }
  };

  const openCreateStaffDrawer = () => {
    const defaultRole =
      roles.find((r) => r.slug === 'ORDER_MANAGER') || roles[0] || null;
    setEditingMember(null);
    setStaffForm({
      ...EMPTY_STAFF_FORM,
      role: 'STAFF',
      staffRoleId: defaultRole ? String(defaultRole._id) : '',
    });
    setStaffHrForm(EMPTY_HR_FORM);
    setStaffDrawerOpen(true);
  };

  const openEditStaffDrawer = (member) => {
    const matchedRole = resolveMemberRole(member);
    const sp = hrProfileMap.get(String(member._id)) || {};
    setEditingMember(member);
    setStaffForm({
      name: member.name || '',
      email: member.email || '',
      phone: member.phone || '',
      password: '',
      role: member.role || 'STAFF',
      staffRoleId: matchedRole ? String(matchedRole._id) : roles[0]?._id || '',
      adminNotes: member.adminNotes || '',
    });
    setStaffHrForm({
      avatarUrl: sp.avatarUrl || member.avatar || '',
      employeeCode: sp.employeeCode || '',
      designation: sp.designation || (member.role === 'ADMIN' ? 'Manager / Admin' : 'Staff'),
      department: sp.department || 'Operations',
      employmentType: sp.employmentType || 'FULL_TIME',
      joiningDate: sp.joiningDate || '',
      dateOfBirth: sp.dateOfBirth || '',
      bloodGroup: sp.bloodGroup || '',
      nidNumber: sp.nidNumber || '',
      presentAddress: sp.presentAddress || '',
      emergencyContactName: sp.emergencyContactName || '',
      emergencyContactPhone: sp.emergencyContactPhone || '',
      payFrequency: sp.payFrequency || 'MONTHLY',
      baseSalary: sp.baseSalary || 0,
      allowances: sp.allowances || 0,
      houseRentAllowance: sp.houseRentAllowance || 0,
      medicalAllowance: sp.medicalAllowance || 0,
      transportAllowance: sp.transportAllowance || 0,
      foodAllowance: sp.foodAllowance || 0,
      overtimeHourlyRate: sp.overtimeHourlyRate || 0,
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
    });
    setStaffDrawerOpen(true);
  };

  const handleSaveStaff = async (e) => {
    e.preventDefault();
    setSavingStaff(true);
    try {
      let targetStaffId = editingMember?._id || null;
      if (editingMember) {
        const isSelf = String(editingMember._id) === String(currentUser?.id);
        const payload = {
          name: staffForm.name,
          phone: staffForm.phone,
          adminNotes: staffForm.adminNotes,
        };
        if (!isSelf) {
          payload.role = staffForm.role;
          if (staffForm.role === 'STAFF') {
            payload.staffRoleId = staffForm.staffRoleId;
          }
        }
        await adminApi.updateStaff(editingMember._id, payload);
        toast.success(`Updated ${staffForm.name}`);
      } else {
        const payload = {
          name: staffForm.name,
          email: staffForm.email,
          phone: staffForm.phone,
          password: staffForm.password,
          role: staffForm.role,
          adminNotes: staffForm.adminNotes,
        };
        if (staffForm.role === 'STAFF') {
          payload.staffRoleId = staffForm.staffRoleId;
        }
        const created = await adminApi.createStaff(payload);
        targetStaffId = created?.staff?._id || created?.user?._id || created?._id || null;
        toast.success(`Added ${staffForm.name} to back-office team`);
      }

      if (targetStaffId && canManagePayroll) {
        await adminApi.upsertHrSalaryProfile(targetStaffId, {
          ...staffHrForm,
          phone: staffForm.phone,
        }).catch(() => {});
      }

      setStaffDrawerOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin', 'staff'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'roles'] });
      queryClient.invalidateQueries({ queryKey: ['hr', 'salary-profiles'] });
      queryClient.invalidateQueries({ queryKey: ['hr', 'staff-profile-360'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save staff account');
    } finally {
      setSavingStaff(false);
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

  const handleLoginAs = async (member) => {
    const ok = await confirm({
      title: `Login as ${member.name}?`,
      message: `You will switch to ${member.name}'s account (${member.staffRoleName || member.role}) to view and test their exact permissions. Click "Return to Admin" in the top banner to switch back anytime.`,
      confirmText: 'Login As User',
      tone: 'primary',
    });
    if (!ok) return;
    try {
      await adminApi.impersonateUser(member._id);
      toast.success(`Now logged in as ${member.name}`);
      window.location.href = '/admin';
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to log in as this user');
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
      queryClient.invalidateQueries({ queryKey: ['admin', 'roles'] });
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

  // ----- Role CRUD Handlers -----
  const openCreateRoleDrawer = () => {
    setEditingRole(null);
    setRoleForm({
      ...EMPTY_ROLE_FORM,
      permissions: ['dashboard.view', 'orders.view'].filter(
        (k) => canManageSuperAdmins || myPermissions.has(k)
      ),
      policies: normalizeRolePolicies({}),
    });
    setRoleDrawerOpen(true);
  };

  const openEditRoleDrawer = (role) => {
    setEditingRole(role);
    setRoleForm({
      name: role.name || '',
      description: role.description || '',
      color: role.color || 'indigo',
      permissions: [...(role.permissions || [])],
      policies: normalizeRolePolicies(role.policies),
    });
    setRoleDrawerOpen(true);
  };

  const openDuplicateRoleDrawer = (role) => {
    setEditingRole(null);
    setRoleForm({
      name: `${role.name} Copy`,
      description: role.description || '',
      color: role.color || 'indigo',
      permissions: [...(role.permissions || [])].filter(
        (k) => canManageSuperAdmins || myPermissions.has(k)
      ),
      policies: normalizeRolePolicies(role.policies),
    });
    setRoleDrawerOpen(true);
  };

  const toggleRolePermission = (permKey) => {
    setRoleForm((prev) => {
      const exists = prev.permissions.includes(permKey);
      return {
        ...prev,
        permissions: exists
          ? prev.permissions.filter((p) => p !== permKey)
          : [...prev.permissions, permKey],
      };
    });
  };

  const toggleRoleGroup = (group) => {
    const allowed = group.permissions
      .map((p) => p.key)
      .filter((k) => canManageSuperAdmins || myPermissions.has(k));
    if (allowed.length === 0) return;

    setRoleForm((prev) => {
      const allSelected = allowed.every((k) => prev.permissions.includes(k));
      return {
        ...prev,
        permissions: allSelected
          ? prev.permissions.filter((k) => !allowed.includes(k))
          : [...new Set([...prev.permissions, ...allowed])],
      };
    });
  };

  const toggleAllRolePermissions = () => {
    const allAllowed = [...permissionLabelMap.keys()].filter(
      (k) => canManageSuperAdmins || myPermissions.has(k)
    );
    const allSelected =
      allAllowed.length > 0 && allAllowed.every((k) => roleForm.permissions.includes(k));
    setRoleForm((prev) => ({
      ...prev,
      permissions: allSelected ? [] : allAllowed,
    }));
  };

  const handleSaveRole = async (e) => {
    e.preventDefault();
    if (roleForm.permissions.length === 0) {
      toast.error('Select at least one permission for this role');
      return;
    }
    setSavingRole(true);
    try {
      if (editingRole) {
        const res = await adminApi.updateRole(editingRole._id, roleForm);
        const synced = res?.affectedStaffCount || 0;
        toast.success(
          synced > 0
            ? `Updated "${roleForm.name}" and synced ${synced} staff member(s)`
            : `Updated role "${roleForm.name}"`
        );
      } else {
        await adminApi.createRole(roleForm);
        toast.success(`Created role "${roleForm.name}"`);
      }
      setRoleDrawerOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin', 'roles'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'staff'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save role');
    } finally {
      setSavingRole(false);
    }
  };

  const openDeleteRoleModal = (role) => {
    const others = roles.filter((r) => String(r._id) !== String(role._id));
    setDeleteRoleTarget(role);
    setReassignRoleId(others[0] ? String(others[0]._id) : '');
  };

  const handleConfirmDeleteRole = async (e) => {
    e.preventDefault();
    if (!deleteRoleTarget) return;
    if (deleteRoleTarget.memberCount > 0 && !reassignRoleId) {
      toast.error('Please select a replacement role for assigned staff');
      return;
    }
    setDeletingRole(true);
    try {
      const res = await adminApi.deleteRole(
        deleteRoleTarget._id,
        deleteRoleTarget.memberCount > 0 ? reassignRoleId : ''
      );
      toast.success(res?.message || `Deleted role "${deleteRoleTarget.name}"`);
      setDeleteRoleTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'roles'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'staff'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to delete role');
    } finally {
      setDeletingRole(false);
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
              Team, Roles &amp; Access Control
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Configure custom User Roles &amp; Permissions in one place, then simply assign a Role when adding or editing team members
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canViewActivity && (
            <Link
              to="/admin/activity"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <History className="h-3.5 w-3.5 text-indigo-600" />
              Activity Log
            </Link>
          )}
          {activeTab === 'roles' ? (
            canManageRoles && (
              <button
                type="button"
                onClick={openCreateRoleDrawer}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-600"
              >
                <Plus className="h-4 w-4" />
                Create New Role
              </button>
            )
          ) : (
            canCreateEditStaff && (
              <button
                type="button"
                onClick={openCreateStaffDrawer}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-600"
              >
                <Plus className="h-4 w-4" />
                Add Team Member
              </button>
            )
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Team Members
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
            User Roles
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{stats.rolesCount}</p>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto border-b border-slate-200 px-4 pb-3 sm:mx-0 sm:px-0">
        {canViewStaff && (
          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'members'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Team Members ({stats.total})
          </button>
        )}

        {canViewRoles && (
          <button
            type="button"
            onClick={() => setActiveTab('roles')}
            className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'roles'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            User Roles &amp; Permissions ({roles.length})
          </button>
        )}

        {[
          ...(canAttendance
            ? [
                { id: 'attendance', label: 'Attendance & Shifts' },
                { id: 'leaves', label: 'Leave Requests' },
              ]
            : []),
          ...(canPayrollView ? [{ id: 'payroll', label: 'Payroll & Salary' }] : []),
          ...(canTasks ? [{ id: 'tasks', label: 'Team Tasks' }] : []),
        ].map((hrTab) => (
          <button
            key={hrTab.id}
            type="button"
            onClick={() => setActiveTab(hrTab.id)}
            className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === hrTab.id
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {hrTab.label}
          </button>
        ))}
      </div>

      {(activeTab === 'attendance' || activeTab === 'leaves' || activeTab === 'payroll') && (
        <StaffHrPanel mode={activeTab} />
      )}

      {activeTab === 'tasks' && <TeamTasksPanel />}

      {/* ===================================================================== */}
      {/* TAB 1: TEAM MEMBERS                                                   */}
      {/* ===================================================================== */}
      {activeTab === 'members' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:min-w-[220px] sm:max-w-xs sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email or phone..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs outline-none focus:border-indigo-400"
              />
            </div>

            <div className="grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:items-center sm:gap-3">
              <CustomSelect
                value={roleFilter}
                onChange={setRoleFilter}
                className="w-full sm:w-40"
                options={[
                  { value: '', label: 'All Accounts' },
                  { value: 'ADMIN', label: 'Super Admin' },
                  { value: 'STAFF', label: 'Staff Only' },
                ]}
              />

              <CustomSelect
                value={statusFilter}
                onChange={setStatusFilter}
                className="w-full sm:w-40"
                options={[
                  { value: '', label: 'All Status' },
                  { value: 'active', label: 'Active' },
                  { value: 'suspended', label: 'Suspended' },
                ]}
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {/* Mobile card view */}
            <div className="divide-y divide-slate-100 md:hidden">
              {loadingStaff ? (
                <div className="px-4 py-12 text-center text-xs text-slate-400">
                  Loading team members...
                </div>
              ) : staffList.length === 0 ? (
                <div className="px-4 py-12 text-center text-xs text-slate-400">
                  No matching staff accounts found.
                </div>
              ) : (
                staffList.map((member) => {
                  const isSelf = String(member._id) === String(currentUser?.id);
                  const isSuper = member.role === 'ADMIN';
                  const lockedTarget = isSuper && !canManageSuperAdmins;
                  const roleObj = resolveMemberRole(member);
                  const roleLabel =
                    roleObj?.name ||
                    member.staffRoleName ||
                    ROLE_PRESET_LABELS[member.staffRole] ||
                    'Custom Role';
                  const roleColorClass =
                    ROLE_COLOR_STYLES[roleObj?.color || 'slate'] || ROLE_COLOR_STYLES.slate;
                  const initials = (member.name || 'ST')
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();
                  const memberHr = hrProfileMap.get(String(member._id)) || {};
                  const memberPhoto = memberHr.avatarUrl || member.avatar || '';

                  return (
                    <div key={member._id} className="space-y-3 p-4 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          {memberPhoto ? (
                            <img
                              src={memberPhoto}
                              alt={member.name}
                              className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover"
                            />
                          ) : (
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${
                                isSuper ? 'bg-indigo-600' : 'bg-slate-800'
                              }`}
                            >
                              {initials}
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-semibold text-slate-900">{member.name}</p>
                              {isSelf && (
                                <span className="rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="truncate text-[11px] text-slate-500">{member.email}</p>
                            {member.phone && (
                              <p className="font-mono text-[10px] text-slate-400">{member.phone}</p>
                            )}
                          </div>
                        </div>
                        <div className="shrink-0">
                          <StatusBadge status={member.isActive ? 'ACTIVE' : 'INACTIVE'} />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        {isSuper ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 font-bold text-indigo-700">
                            <ShieldCheck className="h-3 w-3" /> Super Admin
                          </span>
                        ) : (
                          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold ${roleColorClass}`}>
                            <Shield className="h-3 w-3" /> {roleLabel}
                          </span>
                        )}
                        <span className="text-slate-500">
                          · <strong className="tabular-nums text-slate-700">{member.actions30d || 0}</strong> edits (30d)
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setViewProfileStaffId(member._id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700"
                        >
                          <Eye className="h-3 w-3" /> Profile
                        </button>
                        {canPayrollView && (
                          <button
                            type="button"
                            onClick={() => setActiveTab('payroll')}
                            title="Salary & HR"
                            className="rounded-lg border border-amber-200 bg-amber-50 p-1.5 text-amber-700"
                          >
                            <Wallet className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {canCreateEditStaff && (
                          <button
                            type="button"
                            disabled={lockedTarget}
                            onClick={() => openEditStaffDrawer(member)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 disabled:opacity-40"
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </button>
                        )}
                        {currentUser?.role === 'ADMIN' && !isSelf && member.role !== 'ADMIN' && member.isActive && (
                          <button
                            type="button"
                            onClick={() => handleLoginAs(member)}
                            title={`Login as ${member.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            <LogIn className="h-3 w-3" /> Login As
                          </button>
                        )}
                        {canSuspendStaff && (
                          <>
                            <button
                              type="button"
                              disabled={lockedTarget}
                              onClick={() => {
                                setPwModalMember(member);
                                setNewPassword(generateStrongPassword());
                              }}
                              title="Reset password"
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 disabled:opacity-40"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={lockedTarget}
                              onClick={() => handleRevokeSessions(member)}
                              title="Force logout"
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 disabled:opacity-40"
                            >
                              <LogOut className="h-3.5 w-3.5" />
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                disabled={lockedTarget}
                                onClick={() => handleToggleActive(member)}
                                title={member.isActive ? 'Suspend account' : 'Activate account'}
                                className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold disabled:opacity-40 ${
                                  member.isActive
                                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                                    : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {member.isActive ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Team Member</th>
                    <th className="px-5 py-3.5">Assigned User Role</th>
                    <th className="px-5 py-3.5">30d Activity</th>
                    <th className="px-5 py-3.5">Last Login</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingStaff ? (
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
                      const roleObj = resolveMemberRole(member);
                      const roleLabel =
                        roleObj?.name ||
                        member.staffRoleName ||
                        ROLE_PRESET_LABELS[member.staffRole] ||
                        'Custom Role';
                      const roleColorClass =
                        ROLE_COLOR_STYLES[roleObj?.color || 'slate'] || ROLE_COLOR_STYLES.slate;

                      const initials = (member.name || 'ST')
                        .split(' ')
                        .map((p) => p[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase();
                      const memberHr = hrProfileMap.get(String(member._id)) || {};
                      const memberPhoto = memberHr.avatarUrl || member.avatar || '';

                      return (
                        <tr key={member._id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              {memberPhoto ? (
                                <img
                                  src={memberPhoto}
                                  alt={member.name}
                                  className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover"
                                />
                              ) : (
                                <span
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${
                                    isSuper ? 'bg-indigo-600' : 'bg-slate-800'
                                  }`}
                                >
                                  {initials}
                                </span>
                              )}
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <p className="font-semibold text-slate-900">{member.name}</p>
                                  {memberHr.employeeCode && (
                                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-600">
                                      {memberHr.employeeCode}
                                    </span>
                                  )}
                                  {isSelf && (
                                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                                      You
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-500">{member.email}</p>
                                {member.phone && (
                                  <p className="font-mono text-[10px] text-slate-400">
                                    {member.phone}
                                  </p>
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
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${roleColorClass}`}
                                >
                                  <Shield className="h-3 w-3" />
                                  {roleLabel}
                                </span>
                                <p className="text-[11px] text-slate-400">
                                  {member.permissions?.length || 0} / {totalPermissionCount || 21}{' '}
                                  permissions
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
                                onClick={() => setViewProfileStaffId(member._id)}
                                title="View full 360° HR profile, photo, attendance & advances"
                                className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                              >
                                <Eye className="h-3 w-3" /> Profile
                              </button>

                              {canPayrollView && (
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('payroll')}
                                  title="Salary, HR profile & advance salary"
                                  className="rounded-lg border border-amber-200 bg-amber-50 p-1.5 text-amber-700 hover:bg-amber-100"
                                >
                                  <Wallet className="h-3.5 w-3.5" />
                                </button>
                              )}

                              {canCreateEditStaff && (
                                <button
                                  type="button"
                                  disabled={lockedTarget}
                                  onClick={() => openEditStaffDrawer(member)}
                                  title="Edit profile & assigned role"
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                                >
                                  <Pencil className="h-3 w-3" /> Edit
                                </button>
                              )}

                              {currentUser?.role === 'ADMIN' && !isSelf && member.role !== 'ADMIN' && member.isActive && (
                                <button
                                  type="button"
                                  onClick={() => handleLoginAs(member)}
                                  title={`Login directly as ${member.name}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                                >
                                  <LogIn className="h-3 w-3" /> Login As
                                </button>
                              )}

                              {canSuspendStaff && (
                                <>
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
                                </>
                              )}

                              {!isSelf && (
                                <>
                                  {canSuspendStaff && (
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
                                  )}

                                  {canDeleteStaff && (
                                    <button
                                      type="button"
                                      disabled={lockedTarget}
                                      onClick={() => handleRemoveAccess(member)}
                                      title="Remove back-office access"
                                      className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                                    >
                                      <UserMinus className="h-3.5 w-3.5" />
                                    </button>
                                  )}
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
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: USER ROLES & PERMISSIONS CRUD                                  */}
      {/* ===================================================================== */}
      {activeTab === 'roles' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/50 px-4 py-3 text-xs text-slate-700">
            <p>
              <strong>Centralized Role Control:</strong> Create, edit, or delete User Roles below. Updating a role&apos;s permissions automatically updates every assigned staff member immediately.
            </p>
            {canManageRoles && (
              <button
                type="button"
                onClick={openCreateRoleDrawer}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" /> New Role
              </button>
            )}
          </div>

          {loadingRoles ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
              Loading user roles...
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {roles.map((role) => {
                const badgeClass = ROLE_COLOR_STYLES[role.color] || ROLE_COLOR_STYLES.slate;
                const dotClass = ROLE_DOT_STYLES[role.color] || ROLE_DOT_STYLES.slate;
                const lockedRole =
                  !canManageSuperAdmins &&
                  (role.permissions || []).some((p) => !myPermissions.has(p));

                return (
                  <div
                    key={role._id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${badgeClass}`}
                            >
                              <span className={`h-2 w-2 rounded-full ${dotClass}`} />
                              {role.name}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 tabular-nums">
                              {role.memberCount || 0} staff
                            </span>
                          </div>
                          {role.description && (
                            <p className="text-xs leading-relaxed text-slate-500">
                              {role.description}
                            </p>
                          )}
                        </div>

                        <span className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-700 tabular-nums">
                          {role.permissions?.length || 0} / {totalPermissionCount}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {role.policies?.scopes?.orders && role.policies.scopes.orders !== 'ALL' && (
                          <span className="rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                            Scope: {role.policies.scopes.orders === 'ASSIGNED_ONLY' ? 'Assigned Only' : 'Own Created'}
                          </span>
                        )}
                        {role.policies?.masking?.hideProductCostAndProfit && (
                          <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                            COGS Hidden
                          </span>
                        )}
                        {role.policies?.masking?.maskCustomerPhoneAfterDispatch && (
                          <span className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                            Phone Masked
                          </span>
                        )}
                        {role.policies?.limits?.maxManualDiscountPercent !== null &&
                          role.policies?.limits?.maxManualDiscountPercent !== undefined && (
                            <span className="rounded-md border border-purple-200 bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-700">
                              Max Disc: {role.policies.limits.maxManualDiscountPercent}%
                            </span>
                          )}
                        {role.policies?.accessRules?.shiftWindow?.enabled && (
                          <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            Shift: {role.policies.accessRules.shiftWindow.start}–{role.policies.accessRules.shiftWindow.end}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(role.permissions || []).slice(0, 7).map((permKey) => (
                          <span
                            key={permKey}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                          >
                            {permissionLabelMap.get(permKey) || permKey}
                          </span>
                        ))}
                        {(role.permissions?.length || 0) > 7 && (
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                            +{role.permissions.length - 7} more
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <span className="font-mono text-[10px] text-slate-400">{role.slug}</span>
                      {canManageRoles && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={lockedRole}
                            onClick={() => openEditRoleDrawer(role)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                          >
                            <Pencil className="h-3 w-3" /> Edit Permissions
                          </button>
                          <button
                            type="button"
                            onClick={() => openDuplicateRoleDrawer(role)}
                            title="Duplicate role"
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={lockedRole || roles.length <= 1}
                            onClick={() => openDeleteRoleModal(role)}
                            title={
                              roles.length <= 1
                                ? 'At least one role must exist'
                                : 'Delete role'
                            }
                            className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* DRAWER 1: ADD / EDIT TEAM MEMBER (Clean Role Picker, NO checkboxes)   */}
      {/* ===================================================================== */}
      {staffDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/45"
            onClick={() => setStaffDrawerOpen(false)}
          />
          <div className="relative z-10 flex h-[100dvh] w-full max-w-xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4 sm:px-6">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {editingMember ? `Edit Team Member — ${editingMember.name}` : 'Add Team Member'}
                </h2>
                <p className="text-[11px] text-slate-500">
                  {editingMember
                    ? 'Update profile details or change their assigned User Role'
                    : 'Assign a User Role directly — permissions are managed centrally in User Roles'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStaffDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStaff} className="flex min-h-0 flex-1 flex-col">
              <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5 text-xs sm:px-6 sm:py-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Full Name *</label>
                  <input
                    required
                    value={staffForm.name}
                    onChange={(e) => setStaffForm((p) => ({ ...p, name: e.target.value }))}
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
                    value={staffForm.email}
                    onChange={(e) => setStaffForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="staff@nakfulhouse.com"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500 disabled:bg-slate-50 disabled:text-slate-400"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Phone Number</label>
                  <input
                    value={staffForm.phone}
                    onChange={(e) => setStaffForm((p) => ({ ...p, phone: e.target.value }))}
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
                          setStaffForm((p) => ({ ...p, password: generateStrongPassword() }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline"
                      >
                        <KeyRound className="h-3 w-3" /> Generate
                      </button>
                    </label>
                    <input
                      type="text"
                      required
                      minLength={8}
                      value={staffForm.password}
                      onChange={(e) => setStaffForm((p) => ({ ...p, password: e.target.value }))}
                      placeholder="Min 8 characters"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono outline-none focus:border-indigo-500"
                    />
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-700">
                    Internal Admin Notes
                  </label>
                  <input
                    value={staffForm.adminNotes}
                    onChange={(e) => setStaffForm((p) => ({ ...p, adminNotes: e.target.value }))}
                    placeholder="Shift timing, department, or responsibilities..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {!isEditingSelf && (
                <>
                  <div className="space-y-2.5">
                    <p className="font-bold text-slate-900">Account Access Level</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setStaffForm((p) => ({ ...p, role: 'STAFF' }))}
                        className={`rounded-2xl border p-4 text-left transition ${
                          staffForm.role === 'STAFF'
                            ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <p className="font-bold text-slate-900">Staff (Role-Based)</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Inherits permissions from the assigned User Role.
                        </p>
                      </button>

                      <button
                        type="button"
                        disabled={!canManageSuperAdmins}
                        onClick={() => setStaffForm((p) => ({ ...p, role: 'ADMIN' }))}
                        className={`rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${
                          staffForm.role === 'ADMIN'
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

                  {staffForm.role === 'STAFF' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-slate-900">Select User Role *</p>
                        <button
                          type="button"
                          onClick={() => {
                            setStaffDrawerOpen(false);
                            setActiveTab('roles');
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline"
                        >
                          Manage / Create Roles <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {roles.map((r) => {
                          const selected = String(staffForm.staffRoleId) === String(r._id);
                          const blocked =
                            !canManageSuperAdmins &&
                            (r.permissions || []).some((p) => !myPermissions.has(p));

                          return (
                            <button
                              key={r._id}
                              type="button"
                              disabled={blocked}
                              onClick={() =>
                                setStaffForm((p) => ({ ...p, staffRoleId: String(r._id) }))
                              }
                              className={`rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${
                                selected
                                  ? 'border-slate-900 bg-slate-900 text-white'
                                  : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold">{r.name}</span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    selected
                                      ? 'bg-white/20 text-white'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {r.permissions?.length || 0} perms
                                </span>
                              </div>
                              {r.description && (
                                <p
                                  className={`mt-1 line-clamp-2 text-[11px] leading-snug ${
                                    selected ? 'text-slate-300' : 'text-slate-500'
                                  }`}
                                >
                                  {r.description}
                                </p>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Read-only preview of permissions included in the selected role */}
                      {selectedStaffRoleObj && (
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-700">
                              Permissions in &ldquo;{selectedStaffRoleObj.name}&rdquo;
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setStaffDrawerOpen(false);
                                setActiveTab('roles');
                                openEditRoleDrawer(selectedStaffRoleObj);
                              }}
                              className="text-[11px] font-semibold text-indigo-600 hover:underline"
                            >
                              Edit Role
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {(selectedStaffRoleObj.permissions || []).map((permKey) => (
                              <span
                                key={permKey}
                                className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-700"
                              >
                                {permissionLabelMap.get(permKey) || permKey}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* FULL HR PROFILE, PHOTO, SALARY & PAYOUT DETAILS */}
              {canManagePayroll && (
                <>
                  <div className="space-y-4 border-t border-slate-200 pt-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  HR Profile, Photo &amp; Personal Details
                </h3>

                {/* Photo Upload */}
                <div className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-white bg-indigo-50 shadow-sm">
                    {staffHrForm.avatarUrl ? (
                      <img src={staffHrForm.avatarUrl} alt="Staff avatar" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-indigo-400">
                        <User className="h-6 w-6" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700">
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingStaffPhoto ? 'Uploading...' : 'Upload Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingStaffPhoto}
                        onChange={(e) => handleUploadDrawerPhoto(e.target.files?.[0])}
                      />
                    </label>
                    {staffHrForm.avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setStaffHrForm((p) => ({ ...p, avatarUrl: '' }))}
                        className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-rose-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Employee ID / Code</label>
                    <input value={staffHrForm.employeeCode} onChange={(e) => setStaffHrForm((p) => ({ ...p, employeeCode: e.target.value }))} placeholder="e.g. EMP-001" className="h-9 w-full rounded-xl border border-slate-200 px-3 font-mono" />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Designation</label>
                    <input value={staffHrForm.designation} onChange={(e) => setStaffHrForm((p) => ({ ...p, designation: e.target.value }))} className="h-9 w-full rounded-xl border border-slate-200 px-3" />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Department</label>
                    <input value={staffHrForm.department} onChange={(e) => setStaffHrForm((p) => ({ ...p, department: e.target.value }))} className="h-9 w-full rounded-xl border border-slate-200 px-3" />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Employment Type</label>
                    <select value={staffHrForm.employmentType} onChange={(e) => setStaffHrForm((p) => ({ ...p, employmentType: e.target.value }))} className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3">
                      <option value="FULL_TIME">Full Time</option>
                      <option value="PART_TIME">Part Time</option>
                      <option value="CONTRACT">Contract</option>
                      <option value="INTERN">Intern</option>
                      <option value="FREELANCE">Freelance</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Joining Date</label>
                    <input type="date" value={staffHrForm.joiningDate} onChange={(e) => setStaffHrForm((p) => ({ ...p, joiningDate: e.target.value }))} className="h-9 w-full rounded-xl border border-slate-200 px-3" />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Date of Birth</label>
                    <input type="date" value={staffHrForm.dateOfBirth} onChange={(e) => setStaffHrForm((p) => ({ ...p, dateOfBirth: e.target.value }))} className="h-9 w-full rounded-xl border border-slate-200 px-3" />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Blood Group</label>
                    <select value={staffHrForm.bloodGroup} onChange={(e) => setStaffHrForm((p) => ({ ...p, bloodGroup: e.target.value }))} className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3">
                      <option value="">Select</option>
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">NID Number</label>
                    <input value={staffHrForm.nidNumber} onChange={(e) => setStaffHrForm((p) => ({ ...p, nidNumber: e.target.value }))} className="h-9 w-full rounded-xl border border-slate-200 px-3 font-mono" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-semibold text-slate-700">Present Address</label>
                    <input value={staffHrForm.presentAddress} onChange={(e) => setStaffHrForm((p) => ({ ...p, presentAddress: e.target.value }))} className="h-9 w-full rounded-xl border border-slate-200 px-3" />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Emergency Contact Name</label>
                    <input value={staffHrForm.emergencyContactName} onChange={(e) => setStaffHrForm((p) => ({ ...p, emergencyContactName: e.target.value }))} className="h-9 w-full rounded-xl border border-slate-200 px-3" />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Emergency Contact Phone</label>
                    <input value={staffHrForm.emergencyContactPhone} onChange={(e) => setStaffHrForm((p) => ({ ...p, emergencyContactPhone: e.target.value }))} className="h-9 w-full rounded-xl border border-slate-200 px-3 font-mono" />
                  </div>
                </div>
              </div>

              {/* SALARY, SHIFT & PAYOUT */}
              <div className="space-y-3 border-t border-slate-200 pt-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Salary, Shift &amp; Payout Details
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Pay Frequency</label>
                    <select value={staffHrForm.payFrequency} onChange={(e) => setStaffHrForm((p) => ({ ...p, payFrequency: e.target.value }))} className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3">
                      <option value="MONTHLY">Monthly Salary</option>
                      <option value="DAILY">Daily Wage</option>
                      <option value="HOURLY">Hourly Rate</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Base Salary / Rate (৳)</label>
                    <input type="number" value={staffHrForm.baseSalary} onChange={(e) => setStaffHrForm((p) => ({ ...p, baseSalary: Number(e.target.value) || 0 }))} className="h-9 w-full rounded-xl border border-slate-200 px-3 font-mono" />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">House Rent Allowance (৳)</label>
                    <input type="number" value={staffHrForm.houseRentAllowance} onChange={(e) => setStaffHrForm((p) => ({ ...p, houseRentAllowance: Number(e.target.value) || 0 }))} className="h-9 w-full rounded-xl border border-slate-200 px-3 font-mono" />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Medical + Transport (৳)</label>
                    <input type="number" value={staffHrForm.medicalAllowance} onChange={(e) => setStaffHrForm((p) => ({ ...p, medicalAllowance: Number(e.target.value) || 0 }))} className="h-9 w-full rounded-xl border border-slate-200 px-3 font-mono" />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Shift Start / End</label>
                    <div className="flex gap-2">
                      <input value={staffHrForm.shiftStart} onChange={(e) => setStaffHrForm((p) => ({ ...p, shiftStart: e.target.value }))} className="h-9 w-full rounded-xl border border-slate-200 px-2 font-mono" />
                      <input value={staffHrForm.shiftEnd} onChange={(e) => setStaffHrForm((p) => ({ ...p, shiftEnd: e.target.value }))} className="h-9 w-full rounded-xl border border-slate-200 px-2 font-mono" />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Weekly Off Day</label>
                    <select value={staffHrForm.weeklyOffDay} onChange={(e) => setStaffHrForm((p) => ({ ...p, weeklyOffDay: e.target.value }))} className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3">
                      {['Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'].map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Preferred Payout</label>
                    <select value={staffHrForm.preferredPaymentMethod} onChange={(e) => setStaffHrForm((p) => ({ ...p, preferredPaymentMethod: e.target.value }))} className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3">
                      <option value="BANK">Bank Transfer</option>
                      <option value="MFS">bKash / Nagad (MFS)</option>
                      <option value="CASH">Cash</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">MFS / Bank A/C Number</label>
                    <input value={staffHrForm.mfsNumber} onChange={(e) => setStaffHrForm((p) => ({ ...p, mfsNumber: e.target.value, bankAccountNumber: e.target.value }))} placeholder="bKash / Nagad / Account #" className="h-9 w-full rounded-xl border border-slate-200 px-3 font-mono" />
                  </div>
                </div>
              </div>
                </>
              )}

              </div>

              <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 bg-white px-4 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] text-xs sm:px-6">
                <button
                  type="button"
                  onClick={() => setStaffDrawerOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStaff}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 font-semibold text-white hover:bg-indigo-600 disabled:opacity-60"
                >
                  <Check className="h-4 w-4" />
                  {savingStaff ? 'Saving...' : editingMember ? 'Save Member' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* DRAWER 2: CREATE / EDIT USER ROLE & PERMISSION MATRIX                 */}
      {/* ===================================================================== */}
      <RoleEditorDrawer
        open={roleDrawerOpen}
        onClose={() => setRoleDrawerOpen(false)}
        editingRole={editingRole}
        roleForm={roleForm}
        setRoleForm={setRoleForm}
        groups={groups}
        roleDotStyles={ROLE_DOT_STYLES}
        canManageSuperAdmins={canManageSuperAdmins}
        myPermissions={myPermissions}
        totalPermissionCount={totalPermissionCount}
        permissionLabelMap={permissionLabelMap}
        savingRole={savingRole}
        onSubmit={handleSaveRole}
      />

      {/* ===================================================================== */}
      {/* MODAL 1: DELETE ROLE (with safe staff reassignment)                   */}
      {/* ===================================================================== */}
      {deleteRoleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/45"
            onClick={() => setDeleteRoleTarget(null)}
          />
          <form
            onSubmit={handleConfirmDeleteRole}
            className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Delete Role &ldquo;{deleteRoleTarget.name}&rdquo;?
              </h3>
              <button
                type="button"
                onClick={() => setDeleteRoleTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {deleteRoleTarget.memberCount > 0 ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
                  <strong>{deleteRoleTarget.memberCount}</strong> staff member(s) currently have
                  this role. Select a replacement role to automatically reassign them before deleting:
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Reassign Assigned Staff To *
                  </label>
                  <select
                    required
                    value={reassignRoleId}
                    onChange={(e) => setReassignRoleId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-indigo-500"
                  >
                    {roles
                      .filter((r) => String(r._id) !== String(deleteRoleTarget._id))
                      .map((r) => (
                        <option key={r._id} value={String(r._id)}>
                          {r.name} ({r.permissions?.length || 0} perms)
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            ) : (
              <p className="text-slate-600">
                No team members are currently assigned to this role. It will be permanently deleted.
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteRoleTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deletingRole}
                className="rounded-xl bg-rose-600 px-4 py-2 font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deletingRole
                  ? 'Deleting...'
                  : deleteRoleTarget.memberCount > 0
                    ? 'Reassign & Delete Role'
                    : 'Delete Role'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: PASSWORD RESET                                               */}
      {/* ===================================================================== */}
      {pwModalMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/45"
            onClick={() => setPwModalMember(null)}
          />
          <form
            onSubmit={handleResetPassword}
            className="relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-2xl sm:p-6"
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
                  <RefreshCw className="h-3 w-3" /> Regenerate
                </button>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono outline-none focus:border-indigo-500"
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

      {/* 360° STAFF HR PROFILE DRAWER */}
      {viewProfileStaffId && (
        <StaffProfile360Modal
          staffId={viewProfileStaffId}
          onClose={() => setViewProfileStaffId(null)}
          onEditProfile={() => setActiveTab('payroll')}
        />
      )}
    </div>
  );
}
