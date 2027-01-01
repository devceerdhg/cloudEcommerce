import { useState } from 'react';
import { ArrowLeft, Loader2, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';

export function ImpersonationBanner() {
  const user = useAuthStore((s) => s.user);
  const impersonation = useAuthStore((s) => s.impersonation);
  const stopImpersonation = useAuthStore((s) => s.stopImpersonation);
  const [returning, setReturning] = useState(false);

  if (!impersonation?.active || !user) return null;

  const handleReturn = async () => {
    setReturning(true);
    try {
      await stopImpersonation();
      toast.success('Returned to Super Admin account');
      window.location.href = '/admin/staff';
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not return to Admin account');
      setReturning(false);
    }
  };

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-950 shadow-xs">
      <div className="flex min-w-0 items-center gap-2">
        <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
        <span className="truncate">
          You are logged in as <strong>{user.name}</strong> ({user.staffRoleName || user.role})
        </span>
      </div>
      <button
        type="button"
        disabled={returning}
        onClick={handleReturn}
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl bg-amber-600 px-3 text-[11px] font-bold text-white transition hover:bg-amber-700 disabled:opacity-60"
      >
        {returning ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <ArrowLeft className="h-3.5 w-3.5" />
        )}
        Return to Admin
      </button>
    </div>
  );
}
