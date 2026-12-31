import { ShieldCheck, Webhook, History } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { TwoFactorSetupCard } from '../auth/TwoFactorSetupCard';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';

const ROLES_MATRIX = [
  { role: 'Admin', perms: 'Full System Access, Finance, RBAC, Settings' },
  { role: 'Operations Manager', perms: 'Orders, Fulfillment, Warehouses, Returns' },
  { role: 'Inventory Staff', perms: 'Products, Variants, Stock Sync, Restock POs' },
  { role: 'Support Agent', perms: 'Customers CRM, Order Lookup, Reviews' },
];

export function AdminSecurityPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canManageSecurity = hasPermission(currentUser, 'security.manage');
  const { automationRules, auditLogs, toggleAutomationRule } = useAdminMockStore();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Security, Audit Logs &amp; Automation
        </h1>
        <p className="text-xs text-slate-500">
          RBAC permission matrix, activity audit trail, and event-driven store automation rules
        </p>
      </div>

      {canManageSecurity && <TwoFactorSetupCard />}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Automation Rules */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Webhook className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">Event-Based Automation Rules</h2>
          </div>

          <div className="mt-4 space-y-3">
            {automationRules.map((rule) => (
              <div
                key={rule.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">{rule.name}</span>
                    <StatusBadge status={rule.enabled ? 'ACTIVE' : 'INACTIVE'} />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    When <strong>{rule.trigger}</strong> &rarr; {rule.action}
                  </p>
                </div>
                {canManageSecurity && (
                  <button
                    type="button"
                    onClick={() => {
                      toggleAutomationRule(rule.id);
                      toast.success(`Rule "${rule.name}" updated`);
                    }}
                    className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {rule.enabled ? 'Disable' : 'Enable'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* RBAC Roles */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-900">Role-Based Access Control (RBAC)</h2>
          </div>

          <div className="mt-4 divide-y divide-slate-100 text-xs">
            {ROLES_MATRIX.map((item) => (
              <div key={item.role} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <span className="font-bold text-slate-900">{item.role}</span>
                <span className="text-slate-500 sm:text-right">{item.perms}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Audit Log */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-4 sm:px-6">
          <History className="h-4 w-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900">Audit Log / Activity Trail</h2>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          {auditLogs.map((log) => (
            <div key={log.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
              <div>
                <p className="font-medium text-slate-900">{log.action}</p>
                <p className="text-[11px] text-slate-400">
                  Actor: {log.actor} ({log.role})
                </p>
              </div>
              <span className="text-[11px] text-slate-400">{log.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
