import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '../../api/auth.api';
import { useAdminMockStore } from '../../store/adminMockStore';
import { getThemePageMeta } from '../../utils/themePageStyles';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const meta = getThemePageMeta(activeTheme);
  const token = params.get('token') || '';
  const initialIdentifier = params.get('identifier') || params.get('email') || '';

  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      toast.error('Password must be at least 8 characters with letters and numbers');
      return;
    }
    if (password !== confirm) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const payload = token
        ? { token, password }
        : { identifier: identifier.trim(), code: code.trim(), password };
      await authApi.resetPassword(payload);
      toast.success('Password updated! Please sign in.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`mx-auto max-w-md p-7 sm:p-10 ${meta.cardClass}`}>
      <div className={`inline-flex h-12 w-12 items-center justify-center ${meta.emptyIconClass}`}>
        <LockKeyhole className="h-5 w-5" />
      </div>
      <p className={`mt-4 ${meta.eyebrowClass}`}>{meta.brandLabel}</p>
      <h1 className={`mt-1 text-3xl ${meta.headingClass}`}>Set new password</h1>
      <p className="mt-1 text-sm text-ink-muted">
        {token
          ? 'Choose a strong new password for your account.'
          : 'Enter the 6-digit code you received and choose a new password.'}
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {!token && (
          <>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                Email or Mobile Number
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="you@example.com or 017XXXXXXXX"
                className={`w-full px-4 py-3 text-sm outline-none ${meta.inputClass}`}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
                6-Digit Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="••••••"
                className={`w-full px-4 py-3 text-center font-mono text-lg tracking-[0.35em] outline-none ${meta.inputClass}`}
              />
            </div>
          </>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
            New Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Min 8 chars, letters & numbers"
            className={`w-full px-4 py-3 text-sm outline-none ${meta.inputClass}`}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink">
            Confirm Password
          </label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Repeat new password"
            className={`w-full px-4 py-3 text-sm outline-none ${meta.inputClass}`}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`h-12 w-full text-xs font-semibold uppercase tracking-[0.14em] transition disabled:opacity-60 ${meta.buttonPrimary}`}
        >
          {loading ? 'Updating...' : 'Update Password'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        <Link to="/forgot-password" className="font-semibold text-rose-brand hover:underline">
          Need a new code?
        </Link>
      </p>
    </div>
  );
}
