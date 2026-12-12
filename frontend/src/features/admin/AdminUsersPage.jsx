import { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { useAuthStore } from '../../store/authStore';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { formatPrice } from '../../utils/formatPrice';
import { CustomSelect } from '../../components/common/FormControls';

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

  const handleRoleChange = async (target, role) => {
    try {
      await adminApi.updateUser(target._id, { role });
      toast.success(`Role updated to ${role}`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to change role');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Customers &amp; Team</h1>
          <p className="text-xs text-slate-500">Customer lifetime spend, order count, and access roles</p>
        </div>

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
                        <CustomSelect
                          disabled={isSelf}
                          value={u.role}
                          className="w-32"
                          onChange={(role) => handleRoleChange(u, role)}
                          options={[
                            { value: 'CUSTOMER', label: 'CUSTOMER' },
                            { value: 'ADMIN', label: 'ADMIN' },
                          ]}
                        />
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
                          disabled={isSelf}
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
