import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  EyeOff,
  Lock,
  Search,
  Shield,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { CustomSelect } from '../../../components/common/FormControls';

const DEFAULT_POLICIES = {
  scopes: {
    orders: 'ALL',
    abandonedCarts: 'ALL',
    inbox: 'ALL',
    warehouses: ['ALL'],
    orderHistoryDays: null,
  },
  masking: {
    hideProductCostAndProfit: false,
    maskCustomerPhoneAfterDispatch: false,
    hideGatewayAndApiSecrets: true,
    hideStaffSalaries: true,
  },
  limits: {
    maxManualDiscountPercent: null,
    maxManualDiscountAmount: null,
    allowFreeShippingOverride: true,
    maxRefundApprovalAmount: null,
    maxExpenseApprovalAmount: null,
    maxPoApprovalAmount: null,
  },
  accessRules: {
    require2FA: false,
    allowedIpRanges: [],
    shiftWindow: { enabled: false, start: '09:00', end: '22:00' },
  },
};

export const normalizeRolePolicies = (raw) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    scopes: { ...DEFAULT_POLICIES.scopes, ...(src.scopes || {}) },
    masking: { ...DEFAULT_POLICIES.masking, ...(src.masking || {}) },
    limits: { ...DEFAULT_POLICIES.limits, ...(src.limits || {}) },
    accessRules: {
      ...DEFAULT_POLICIES.accessRules,
      ...(src.accessRules || {}),
      shiftWindow: {
        ...DEFAULT_POLICIES.accessRules.shiftWindow,
        ...(src.accessRules?.shiftWindow || {}),
      },
    },
  };
};

export function RoleEditorDrawer({
  open,
  onClose,
  editingRole,
  roleForm,
  setRoleForm,
  groups,
  roleDotStyles,
  canManageSuperAdmins,
  myPermissions,
  totalPermissionCount,
  permissionLabelMap,
  savingRole,
  onSubmit,
}) {
  const [drawerTab, setDrawerTab] = useState('permissions');
  const [permQuery, setPermQuery] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState({});

  const policies = useMemo(
    () => normalizeRolePolicies(roleForm.policies),
    [roleForm.policies]
  );

  const updatePolicy = (section, field, value) => {
    setRoleForm((prev) => {
      const cur = normalizeRolePolicies(prev.policies);
      return {
        ...prev,
        policies: {
          ...cur,
          [section]: {
            ...cur[section],
            [field]: value,
          },
        },
      };
    });
  };

  const updateShift = (field, value) => {
    setRoleForm((prev) => {
      const cur = normalizeRolePolicies(prev.policies);
      return {
        ...prev,
        policies: {
          ...cur,
          accessRules: {
            ...cur.accessRules,
            shiftWindow: {
              ...cur.accessRules.shiftWindow,
              [field]: value,
            },
          },
        },
      };
    });
  };

  const filteredGroups = useMemo(() => {
    const q = permQuery.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((g) => {
        const groupMatch =
          g.label.toLowerCase().includes(q) ||
          (g.description || '').toLowerCase().includes(q);
        const matchedPerms = groupMatch
          ? g.permissions
          : g.permissions.filter(
              (p) =>
                p.label.toLowerCase().includes(q) || p.key.toLowerCase().includes(q)
            );
        if (matchedPerms.length === 0) return null;
        return { ...g, permissions: matchedPerms };
      })
      .filter(Boolean);
  }, [groups, permQuery]);

  if (!open) return null;

  const togglePerm = (permKey) => {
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

  const setGroupSelection = (group, mode) => {
    const allowed = group.permissions.filter(
      (p) => canManageSuperAdmins || myPermissions.has(p.key)
    );
    const allAllowedKeys = allowed.map((p) => p.key);
    const viewKeys = allowed
      .filter(
        (p) =>
          p.key.endsWith('.view') ||
          p.key.includes('_view') ||
          p.key.includes('view_') ||
          p.key.includes('check_score') ||
          p.key.includes('own')
      )
      .map((p) => p.key);

    setRoleForm((prev) => {
      const withoutGroup = prev.permissions.filter((k) => !allAllowedKeys.includes(k));
      if (mode === 'clear') return { ...prev, permissions: withoutGroup };
      if (mode === 'view') return { ...prev, permissions: [...new Set([...withoutGroup, ...viewKeys])] };
      return { ...prev, permissions: [...new Set([...withoutGroup, ...allAllowedKeys])] };
    });
  };

  const toggleAllPermissions = () => {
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

  const toggleCollapseGroup = (key) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const numberOrNull = (val) => {
    if (val === '' || val === null || val === undefined) return null;
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/45"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 flex h-[100dvh] w-full max-w-3xl flex-col bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {editingRole ? `Edit Role — ${editingRole.name}` : 'Create New User Role'}
            </h2>
            <p className="text-[11px] text-slate-500">
              RBAC 2.0 · Configure granular module permissions, data scopes, masking & limits
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Tab Switcher */}
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50/70 px-4 pt-2 sm:px-6">
          <button
            type="button"
            onClick={() => setDrawerTab('permissions')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-xs font-semibold transition ${
              drawerTab === 'permissions'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            Permissions Matrix ({roleForm.permissions.length}/{totalPermissionCount})
          </button>
          <button
            type="button"
            onClick={() => setDrawerTab('policies')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-xs font-semibold transition ${
              drawerTab === 'policies'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Scopes, Masking & Limits
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto p-4 text-xs sm:p-6">
            {editingRole && editingRole.memberCount > 0 && (
              <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Saving changes will immediately sync permissions & policies to{' '}
                  <strong>{editingRole.memberCount}</strong> assigned staff member(s) (preserving
                  their individual overrides).
                </span>
              </div>
            )}

            {/* Role Identity */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Role Name *</label>
                <input
                  required
                  minLength={2}
                  maxLength={60}
                  value={roleForm.name}
                  onChange={(e) => setRoleForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Call Center Agent"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Badge Color</label>
                <div className="flex items-center gap-2 pt-1.5">
                  {Object.keys(roleDotStyles).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setRoleForm((p) => ({ ...p, color: c }))}
                      className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition ${
                        roleForm.color === c ? 'scale-110 border-slate-900' : 'border-transparent'
                      }`}
                      title={c}
                    >
                      <span className={`h-4 w-4 rounded-full ${roleDotStyles[c]}`} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold text-slate-700">
                  Description (Optional)
                </label>
                <input
                  maxLength={240}
                  value={roleForm.description}
                  onChange={(e) => setRoleForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Short summary of what this role handles..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {drawerTab === 'permissions' ? (
              <div className="space-y-3">
                {/* Search + Global toggle */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="relative min-w-[220px] flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      value={permQuery}
                      onChange={(e) => setPermQuery(e.target.value)}
                      placeholder="Filter segments or permission keys..."
                      className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={toggleAllPermissions}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50"
                  >
                    {roleForm.permissions.length >= totalPermissionCount
                      ? 'Clear All'
                      : 'Select All Permissions'}
                  </button>
                </div>

                {/* 16 Segment Accordion */}
                <div className="space-y-2.5">
                  {filteredGroups.map((group) => {
                    const selectedCount = group.permissions.filter((p) =>
                      roleForm.permissions.includes(p.key)
                    ).length;
                    const isCollapsed = Boolean(collapsedGroups[group.key]) && !permQuery.trim();

                    return (
                      <div
                        key={group.key}
                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() => toggleCollapseGroup(group.key)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left"
                          >
                            {isCollapsed ? (
                              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-800">{group.label}</span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    selectedCount > 0
                                      ? 'bg-indigo-100 text-indigo-700'
                                      : 'bg-slate-200/70 text-slate-500'
                                  }`}
                                >
                                  {selectedCount} / {group.permissions.length}
                                </span>
                              </div>
                              {group.description && (
                                <p className="truncate text-[10px] text-slate-500">
                                  {group.description}
                                </p>
                              )}
                            </div>
                          </button>

                          <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                            <button
                              type="button"
                              onClick={() => setGroupSelection(group, 'view')}
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-slate-600 hover:border-indigo-200 hover:text-indigo-700"
                            >
                              View Only
                            </button>
                            <button
                              type="button"
                              onClick={() => setGroupSelection(group, 'all')}
                              className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-indigo-700 hover:bg-indigo-100"
                            >
                              Full
                            </button>
                            <button
                              type="button"
                              onClick={() => setGroupSelection(group, 'clear')}
                              className="rounded-md px-1.5 py-1 text-slate-400 hover:text-rose-600"
                            >
                              Clear
                            </button>
                          </div>
                        </div>

                        {!isCollapsed && (
                          <div className="grid gap-1.5 border-t border-slate-100 p-3 sm:grid-cols-2">
                            {group.permissions.map((perm) => {
                              const checked = roleForm.permissions.includes(perm.key);
                              const disabled =
                                !canManageSuperAdmins && !myPermissions.has(perm.key);
                              return (
                                <label
                                  key={perm.key}
                                  className={`flex cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] transition ${
                                    checked
                                      ? 'border-indigo-200 bg-indigo-50/50'
                                      : 'border-transparent hover:bg-slate-50'
                                  } ${disabled ? 'cursor-not-allowed opacity-45' : ''}`}
                                >
                                  <input
                                    type="checkbox"
                                    disabled={disabled}
                                    checked={checked}
                                    onChange={() => togglePerm(perm.key)}
                                    className="mt-0.5 h-3.5 w-3.5 accent-indigo-600"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="font-medium text-slate-800">
                                        {perm.label}
                                      </span>
                                      {perm.sensitive && (
                                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-800">
                                          Sensitive
                                        </span>
                                      )}
                                    </div>
                                    <span className="block font-mono text-[10px] text-slate-400">
                                      {perm.key}
                                    </span>
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* POLICIES & GUARDRAILS TAB */
              <div className="space-y-4">
                {/* 1. Data Scopes */}
                <section className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Shield className="h-4 w-4 text-indigo-600" />
                    <h3 className="font-bold text-slate-900">Data Scope & Visibility</h3>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        Orders Scope
                      </label>
                      <CustomSelect
                        value={policies.scopes.orders}
                        onChange={(v) => updatePolicy('scopes', 'orders', v)}
                        options={[
                          { value: 'ALL', label: 'All Store Orders' },
                          { value: 'ASSIGNED_ONLY', label: 'Assigned Orders Only' },
                          { value: 'OWN_CREATED', label: 'Own Created / Assigned' },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        Abandoned Carts Scope
                      </label>
                      <CustomSelect
                        value={policies.scopes.abandonedCarts}
                        onChange={(v) => updatePolicy('scopes', 'abandonedCarts', v)}
                        options={[
                          { value: 'ALL', label: 'All Abandoned Carts' },
                          { value: 'ASSIGNED_ONLY', label: 'Assigned Leads Only' },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        Unified Inbox Scope
                      </label>
                      <CustomSelect
                        value={policies.scopes.inbox}
                        onChange={(v) => updatePolicy('scopes', 'inbox', v)}
                        options={[
                          { value: 'ALL', label: 'All Conversations' },
                          { value: 'ASSIGNED_OR_UNASSIGNED', label: 'Assigned & Unassigned Queue' },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        Order History Window (Days)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={3650}
                        value={policies.scopes.orderHistoryDays ?? ''}
                        onChange={(e) =>
                          updatePolicy('scopes', 'orderHistoryDays', numberOrNull(e.target.value))
                        }
                        placeholder="Empty = Unlimited (e.g. 14 or 30)"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                </section>

                {/* 2. Field Masking */}
                <section className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <EyeOff className="h-4 w-4 text-amber-600" />
                    <h3 className="font-bold text-slate-900">Field-Level Privacy & Masking</h3>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {[
                      ['hideProductCostAndProfit', 'Hide Product Cost (COGS) & Profit Margin'],
                      ['maskCustomerPhoneAfterDispatch', 'Mask Customer Phone after Dispatch (Shipped/Delivered)'],
                      ['hideGatewayAndApiSecrets', 'Hide Payment / Courier API Secrets'],
                      ['hideStaffSalaries', 'Hide Staff Salary & Payroll Data'],
                    ].map(([key, label]) => (
                      <label
                        key={key}
                        className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(policies.masking[key])}
                          onChange={(e) => updatePolicy('masking', key, e.target.checked)}
                          className="h-4 w-4 accent-indigo-600"
                        />
                        <span className="font-medium text-slate-700">{label}</span>
                      </label>
                    ))}
                  </div>
                </section>

                {/* 3. Operational Limits */}
                <section className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Lock className="h-4 w-4 text-rose-600" />
                    <h3 className="font-bold text-slate-900">Operational Limits & Approvals</h3>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        Max Manual Discount (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={policies.limits.maxManualDiscountPercent ?? ''}
                        onChange={(e) =>
                          updatePolicy(
                            'limits',
                            'maxManualDiscountPercent',
                            numberOrNull(e.target.value)
                          )
                        }
                        placeholder="Empty = Unlimited (e.g. 10)"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        Max Manual Discount (৳)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={policies.limits.maxManualDiscountAmount ?? ''}
                        onChange={(e) =>
                          updatePolicy(
                            'limits',
                            'maxManualDiscountAmount',
                            numberOrNull(e.target.value)
                          )
                        }
                        placeholder="Empty = Unlimited (e.g. 200)"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        Max Refund Approval (৳)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={policies.limits.maxRefundApprovalAmount ?? ''}
                        onChange={(e) =>
                          updatePolicy(
                            'limits',
                            'maxRefundApprovalAmount',
                            numberOrNull(e.target.value)
                          )
                        }
                        placeholder="Empty = Unlimited (0 = Blocked)"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">
                        Max Expense Approval (৳)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={policies.limits.maxExpenseApprovalAmount ?? ''}
                        onChange={(e) =>
                          updatePolicy(
                            'limits',
                            'maxExpenseApprovalAmount',
                            numberOrNull(e.target.value)
                          )
                        }
                        placeholder="Empty = Unlimited"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={Boolean(policies.limits.allowFreeShippingOverride)}
                        onChange={(e) =>
                          updatePolicy('limits', 'allowFreeShippingOverride', e.target.checked)
                        }
                        className="h-4 w-4 accent-indigo-600"
                      />
                      <span className="font-medium text-slate-700">
                        Allow waiving delivery charge (Free Shipping override)
                      </span>
                    </label>
                  </div>
                </section>

                {/* 4. Access Rules & Shift Window */}
                <section className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-sky-600" />
                    <h3 className="font-bold text-slate-900">Shift Hours & 2FA Access Rules</h3>
                  </div>
                  <div className="space-y-3">
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={Boolean(policies.accessRules.require2FA)}
                        onChange={(e) => updatePolicy('accessRules', 'require2FA', e.target.checked)}
                        className="h-4 w-4 accent-indigo-600"
                      />
                      <span className="font-medium text-slate-700">
                        Require Two-Factor Authentication (2FA) for this role
                      </span>
                    </label>

                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <label className="flex cursor-pointer items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={Boolean(policies.accessRules.shiftWindow?.enabled)}
                          onChange={(e) => updateShift('enabled', e.target.checked)}
                          className="h-4 w-4 accent-indigo-600"
                        />
                        <span className="font-medium text-slate-700">
                          Restrict Admin access to assigned shift hours (Asia/Dhaka)
                        </span>
                      </label>
                      {policies.accessRules.shiftWindow?.enabled && (
                        <div className="mt-3 grid grid-cols-2 gap-3">
                          <div>
                            <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                              Shift Start
                            </label>
                            <input
                              type="time"
                              value={policies.accessRules.shiftWindow?.start || '09:00'}
                              onChange={(e) => updateShift('start', e.target.value)}
                              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                              Shift End
                            </label>
                            <input
                              type="time"
                              value={policies.accessRules.shiftWindow?.end || '22:00'}
                              onChange={(e) => updateShift('end', e.target.value)}
                              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              </div>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-white px-4 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingRole}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              {savingRole ? 'Saving...' : editingRole ? 'Save Role & Policies' : 'Create Role'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

