import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { Search, UserCog } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { useAuthStore } from '../../store/authStore';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { formatPrice } from '../../utils/formatPrice';
import { ROLE_PRESET_LABELS, hasPermission } from '../../utils/permissions';

export function AdminUsersPage() {
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin', 'users', debouncedSearch],
    queryFn: () => adminApi.getUsers({ q: debouncedSearch }),
    placeholderData: keepPreviousData,
  });

  const handleToggleActive = async (target) => {
    try {
      await adminApi.updateUser(target._id, { isActive: !target.isActive });
      toast.success(`User ${!target.isActive ? 'activated' : 'suspended'}`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update user');
    }
  };

  const canManageCustomers = hasPermission(currentUser, 'customers.manage');
  const canManageStaff = hasPermission(currentUser, 'users.manage');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Customers</h1>
          <p className="text-xs text-slate-500">Customer lifetime spend, order count, and account status</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs outline-none focus:border-slate-400"
            />
          </div>
          {canManageStaff && (
            <Link
              to="/admin/staff"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
            >
              <UserCog className="h-3.5 w-3.5" />
              Manage Team &amp; Staff &rarr;
            </Link>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Orders</th>
                <th className="px-5 py-3">Lifetime Spend</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    Loading users...
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = String(u._id) === String(currentUser?.id);
                  return (
                    <tr key={u._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{u.name}</p>
                        <p className="text-[11px] text-slate-400">{u.email}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        {u.role === 'CUSTOMER' ? (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                            CUSTOMER
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                              {u.role === 'ADMIN'
                                ? 'Super Admin'
                                : u.staffRoleName || ROLE_PRESET_LABELS[u.staffRole] || 'STAFF'}
                            </span>
                            {canManageStaff && (
                              <Link
                                to="/admin/staff"
                                className="text-[11px] font-semibold text-indigo-600 hover:underline"
                              >
                                Manage
                              </Link>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-700 tabular-nums">
                        {u.orderCount}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-900 tabular-nums">
                        {formatPrice(u.totalSpent)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={u.isActive ? 'ACTIVE' : 'INACTIVE'} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={isSelf || !canManageCustomers || u.role !== 'CUSTOMER'}
                          onClick={() => handleToggleActive(u)}
                          className="rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                        >
                          {u.isActive ? 'Suspend' : 'Activate'}
                        </button>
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
  );
}
