import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '../../api/auth.api';
import { useAdminMockStore } from '../../store/adminMockStore';
import { getThemePageMeta } from '../../utils/themePageStyles';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const meta = getThemePageMeta(activeTheme);
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [sentInfo, setSentInfo] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim()) return;
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(identifier.trim());
      setSentInfo({
        identifier: identifier.trim(),
        channel: res.data?.channel || 'EMAIL',
        message: res.message,
      });
      toast.success('Reset instructions sent');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send reset code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`mx-auto max-w-md p-7 sm:p-10 ${meta.cardClass}`}>
      <div className={`inline-flex h-12 w-12 items-center justify-center ${meta.emptyIconClass}`}>
        <KeyRound className="h-5 w-5" />
      </div>
      <p className={`mt-4 ${meta.eyebrowClass}`}>{meta.brandLabel}</p>
      <h1 className={`mt-1 text-3xl ${meta.headingClass}`}>Forgot password?</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Enter your email address or Bangladeshi mobile number and we&apos;ll send a reset code.
      </p>

      {sentInfo ? (
        <div className="mt-6 space-y-4">
          <div className={`p-4 text-sm text-ink ${meta.softCardClass}`}>
            {sentInfo.message}
          </div>
          <button
            type="button"
            onClick={() =>
              navigate(`/reset-password?identifier=${encodeURIComponent(sentInfo.identifier)}`)
            }
            className={`h-12 w-full text-xs font-semibold uppercase tracking-[0.14em] transition ${meta.buttonPrimary}`}
          >
            Enter Reset Code
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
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

          <button
            type="submit"
            disabled={loading || !identifier.trim()}
            className={`h-12 w-full text-xs font-semibold uppercase tracking-[0.14em] transition disabled:opacity-60 ${meta.buttonPrimary}`}
          >
            {loading ? 'Sending...' : 'Send Reset Code'}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-ink-muted">
        Remembered it?{' '}
        <Link to="/login" className="font-semibold text-rose-brand hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
