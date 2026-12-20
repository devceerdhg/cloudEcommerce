import { useEffect, useState } from 'react';
import { ShieldCheck, ShieldOff, RefreshCw, Copy, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '../../api/auth.api';
import { useAuthStore } from '../../store/authStore';

export function TwoFactorSetupCard() {
  const setUser = useAuthStore((s) => s.setUser);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [setupData, setSetupData] = useState(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [backupCodes, setBackupCodes] = useState([]);
  const [actionMode, setActionMode] = useState(''); // '' | 'disable' | 'regen'
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadStatus = async () => {
    try {
      const data = await authApi.getTwoFactorStatus();
      setStatus(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleStartSetup = async () => {
    setBusy(true);
    try {
      const data = await authApi.setupTwoFactor();
      setSetupData(data);
      setCode('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not start 2FA setup');
    } finally {
      setBusy(false);
    }
  };

  const handleEnable = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const data = await authApi.enableTwoFactor(code.trim());
      setBackupCodes(data.backupCodes || []);
      setSetupData(null);
      setCode('');
      if (data.user) setUser(data.user);
      await loadStatus();
      toast.success('Two-factor authentication enabled');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid verification code');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmAction = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (actionMode === 'disable') {
        const data = await authApi.disableTwoFactor({ password, code: code.trim() });
        if (data.user) setUser(data.user);
        setBackupCodes([]);
        toast.success('Two-factor authentication disabled');
      } else if (actionMode === 'regen') {
        const data = await authApi.regenerateBackupCodes({ password, code: code.trim() });
        setBackupCodes(data.backupCodes || []);
        toast.success('New backup codes generated');
      }
      setActionMode('');
      setPassword('');
      setCode('');
      await loadStatus();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification failed');
    } finally {
      setBusy(false);
    }
  };

  const copyCodes = () => {
    navigator.clipboard?.writeText(backupCodes.join('\n')).then(() => {
      setCopied(true);
      toast.success('Backup codes copied');
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-500">
        Loading two-factor status...
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <ShieldCheck
            className={`h-4 w-4 ${status?.enabled ? 'text-emerald-600' : 'text-slate-400'}`}
          />
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Two-Factor Authentication (2FA)
            </h2>
            <p className="text-[11px] text-slate-500">
              Protect your account with Google Authenticator, Authy, or 1Password (TOTP)
            </p>
          </div>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            status?.enabled
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-amber-50 text-amber-700'
          }`}
        >
          {status?.enabled ? 'ENABLED' : 'NOT ENABLED'}
        </span>
      </div>

      {backupCodes.length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-amber-900">
              Save these backup codes somewhere safe (shown only once)
            </p>
            <button
              type="button"
              onClick={copyCodes}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy all'}
            </button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {backupCodes.map((c) => (
              <code
                key={c}
                className="rounded-lg border border-amber-200 bg-white px-2 py-1.5 text-center font-mono text-xs font-semibold text-slate-900"
              >
                {c}
              </code>
            ))}
          </div>
        </div>
      )}

      {!status?.enabled && !setupData && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-600">
            Strongly recommended for all Admin and Staff accounts.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={handleStartSetup}
            className="min-h-[40px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {busy ? 'Starting...' : 'Enable 2FA'}
          </button>
        </div>
      )}

      {!status?.enabled && setupData && (
        <form onSubmit={handleEnable} className="mt-4 grid gap-5 sm:grid-cols-[auto_1fr]">
          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-3">
            <img
              src={setupData.qrCodeDataUrl}
              alt="2FA QR code"
              className="h-44 w-44 rounded-lg bg-white p-1"
            />
            <code className="mt-2 max-w-[180px] break-all text-center font-mono text-[10px] text-slate-600">
              {setupData.secret}
            </code>
          </div>
          <div className="space-y-3 text-xs">
            <p className="font-semibold text-slate-900">
              1. Scan this QR code in your authenticator app.
            </p>
            <p className="text-slate-600">
              2. Enter the 6-digit code shown in the app to activate protection.
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="w-48 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-center font-mono text-base tracking-[0.3em] text-slate-900 outline-none focus:border-slate-900"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy || code.length !== 6}
                className="min-h-[40px] rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {busy ? 'Verifying...' : 'Verify & Enable'}
              </button>
              <button
                type="button"
                onClick={() => setSetupData(null)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {status?.enabled && !actionMode && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <p className="text-slate-600">
            Backup codes remaining:{' '}
            <strong className="text-slate-900">{status.backupCodesRemaining}</strong>
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setActionMode('regen');
                setPassword('');
                setCode('');
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerate Backup Codes
            </button>
            <button
              type="button"
              onClick={() => {
                setActionMode('disable');
                setPassword('');
                setCode('');
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-200 px-3 font-semibold text-rose-700 hover:bg-rose-50"
            >
              <ShieldOff className="h-3.5 w-3.5" />
              Disable 2FA
            </button>
          </div>
        </div>
      )}

      {status?.enabled && actionMode && (
        <form onSubmit={handleConfirmAction} className="mt-4 space-y-3 text-xs">
          <p className="font-semibold text-slate-900">
            {actionMode === 'disable'
              ? 'Confirm your password and a 6-digit code to disable 2FA:'
              : 'Confirm your password and a 6-digit code to generate new backup codes:'}
          </p>
          <div className="flex flex-wrap gap-3">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Current password"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-900"
            />
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="6-digit code"
              className="w-36 rounded-xl border border-slate-200 px-3 py-2 text-center font-mono text-xs tracking-widest outline-none focus:border-slate-900"
            />
            <button
              type="submit"
              disabled={busy || !password || code.length !== 6}
              className={`min-h-[38px] rounded-xl px-4 font-semibold text-white disabled:opacity-60 ${
                actionMode === 'disable'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-slate-900 hover:bg-slate-800'
              }`}
            >
              {busy ? 'Working...' : actionMode === 'disable' ? 'Confirm Disable' : 'Generate Codes'}
            </button>
            <button
              type="button"
              onClick={() => setActionMode('')}
              className="min-h-[38px] rounded-xl border border-slate-200 px-3 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
