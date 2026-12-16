import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { firstAllowedAdminRoute, hasAnyPermission, hasPermission } from '../utils/permissions';

export function ProtectedRoute({ allowedRoles, requiredPermission, anyPermission, children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitializing = useAuthStore((s) => s.isInitializing);
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  if (isInitializing) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-rose-brand border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/" replace />;
  }

  const permOk =
    (!requiredPermission || hasPermission(user, requiredPermission)) &&
    (!anyPermission || hasAnyPermission(user, anyPermission));

  if (!permOk) {
    const fallback = firstAllowedAdminRoute(user);
    return (
      <div className="mx-auto my-12 max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Access Restricted</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
          Your staff account does not have permission to open this section. Contact a Super Admin if you need access.
        </p>
        <Link
          to={fallback}
          className="mt-5 inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-600"
        >
          Go to Allowed Section
        </Link>
      </div>
    );
  }

  return children || <Outlet />;
}
