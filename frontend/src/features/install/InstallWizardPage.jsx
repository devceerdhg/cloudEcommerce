import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Database,
  Globe,
  KeyRound,
  Loader2,
  ShieldCheck,
  Sparkles,
  UserCog,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axios';

const STEPS = [
  { id: 1, label: 'Security Key', icon: KeyRound },
  { id: 2, label: 'Store', icon: Globe },
  { id: 3, label: 'Database', icon: Database },
  { id: 4, label: 'Admin', icon: UserCog },
];

export function InstallWizardPage() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [step, setStep] = useState(1);
  const [verifyingKey, setVerifyingKey] = useState(false);
  const [testingDb, setTestingDb] = useState(false);
  const [dbVerified, setDbVerified] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [finished, setFinished] = useState(false);

  const [form, setForm] = useState(() => ({
    setupKey: '',
    appName: 'My Store',
    domain: typeof window !== 'undefined' ? window.location.origin : '',
    port: 5000,
    trustProxy: 2,
    supportPhone: '',
    mongoUri: 'mongodb://127.0.0.1:27017/ecommerce_store',
    redisUrl: '',
    storageDriver: 'local',
    s3Endpoint: '',
    s3Region: 'auto',
    s3Bucket: '',
    s3AccessKeyId: '',
    s3SecretAccessKey: '',
    s3PublicBaseUrl: '',
    adminName: 'Store Admin',
    adminEmail: '',
    adminPassword: '',
    githubRepo: 'devceerdhg/cloudEcommerce',
    githubToken: '',
  }));

  useEffect(() => {
    let alive = true;
    apiClient
      .get('/install/status')
      .then((res) => {
        if (!alive) return;
        if (!res?.data?.data?.setupRequired) {
          navigate('/', { replace: true });
          return;
        }
        const defaultPort = res?.data?.data?.defaultPort;
        if (defaultPort) {
          setForm((f) => ({ ...f, port: Number(defaultPort) || 5000 }));
        }
      })
      .catch(() => {
        // Keep wizard visible if setup status request fails transiently
      })
      .finally(() => {
        if (alive) setChecking(false);
      });
    return () => {
      alive = false;
    };
  }, [navigate]);

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const handleVerifyKey = async () => {
    if (!form.setupKey.trim()) {
      toast.error('Enter the Setup Key from your terminal.');
      return;
    }
    setVerifyingKey(true);
    try {
      await apiClient.post('/install/verify-key', { setupKey: form.setupKey.trim() });
      toast.success('Setup Key verified!');
      setStep(2);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Invalid Setup Key.');
    } finally {
      setVerifyingKey(false);
    }
  };

  const handleTestDb = async () => {
    if (!form.mongoUri.trim()) {
      toast.error('Enter a MongoDB URI first.');
      return;
    }
    setTestingDb(true);
    setDbVerified(false);
    try {
      const res = await apiClient.post('/install/test-db', {
        setupKey: form.setupKey.trim(),
        mongoUri: form.mongoUri.trim(),
      });
      setDbVerified(true);
      toast.success(res?.data?.message || 'MongoDB connected!');
    } catch (err) {
      setDbVerified(false);
      toast.error(err?.response?.data?.message || 'Database connection failed.');
    } finally {
      setTestingDb(false);
    }
  };

  const pollUntilLive = async () => {
    for (let i = 0; i < 20; i += 1) {
      await new Promise((r) => setTimeout(r, 1500));
      try {
        const res = await apiClient.get('/install/status', { timeout: 3000 });
        if (res?.data?.data?.setupRequired === false) {
          sessionStorage.setItem('__app_installed', '1');
          window.location.href = '/login';
          return;
        }
      } catch {
        // Server is restarting into Production Mode
      }
    }
    window.location.href = '/login';
  };

  const handleComplete = async (e) => {
    e.preventDefault();
    if (!form.adminEmail.trim() || form.adminPassword.length < 8) {
      toast.error('Provide a valid admin email and password (min 8 chars).');
      return;
    }
    setInstalling(true);
    try {
      await apiClient.post('/install/complete', {
        ...form,
        setupKey: form.setupKey.trim(),
        port: Number(form.port) || 5000,
        trustProxy: Number(form.trustProxy) || 2,
      });
      setFinished(true);
      toast.success('Installed! Launching your store...');
      await pollUntilLive();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Installation failed.');
      setInstalling(false);
    }
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F5]">
        <Loader2 className="h-6 w-6 animate-spin text-[#C25972]" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF7F5] px-4 py-10">
      <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-[#E8CBD3]/80 bg-white shadow-xl shadow-[#1F171A]/5">
        {/* Header */}
        <div className="border-b border-[#E8CBD3]/60 bg-gradient-to-br from-[#F9EEF1] via-[#FAF7F5] to-white px-6 py-6 sm:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1F171A] text-white">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg font-bold text-[#1F171A]">Setup Wizard</h1>
              <p className="text-xs text-[#6B5B61]">
                Complete a few quick steps to launch your store.
              </p>
            </div>
          </div>

          {!finished && (
            <div className="mt-5 grid grid-cols-4 gap-2">
              {STEPS.map(({ id, label, icon: Icon }) => {
                const done = step > id;
                const active = step === id;
                return (
                  <div
                    key={id}
                    className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-semibold transition ${
                      active
                        ? 'bg-[#1F171A] text-white'
                        : done
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-white text-slate-400 ring-1 ring-slate-200'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span className="hidden sm:inline">{label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8">
          {finished ? (
            <div className="flex flex-col items-center space-y-3 py-8 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-7 w-7" />
              </span>
              <h2 className="text-lg font-bold text-[#1F171A]">Your store is ready!</h2>
              <p className="max-w-sm text-xs text-[#6B5B61]">
                Restarting into live mode. You&apos;ll be redirected to the login page automatically...
              </p>
              <Loader2 className="h-5 w-5 animate-spin text-[#C25972]" />
            </div>
          ) : step === 1 ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#E8CBD3]/70 bg-[#FAF7F5] p-4 text-xs text-[#4B3F44]">
                <p className="flex items-center gap-1.5 font-bold text-[#1F171A]">
                  <ShieldCheck className="h-4 w-4 text-[#C25972]" />
                  Security Verification
                </p>
                <p className="mt-1">
                  Paste the one-time <strong>Setup Key</strong> printed in your terminal after running{' '}
                  <code className="rounded bg-white px-1.5 py-0.5 text-[11px]">bootstrap.sh</code>.
                </p>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1F171A]">
                  One-Time Setup Key
                </label>
                <input
                  value={form.setupKey}
                  onChange={(e) => set('setupKey', e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleVerifyKey()}
                  placeholder="Enter your 32-character setup key"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3.5 font-mono text-xs outline-none focus:border-[#C25972]"
                />
              </div>
              <button
                type="button"
                disabled={verifyingKey}
                onClick={handleVerifyKey}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#1F171A] text-xs font-bold text-white transition hover:bg-[#C25972] disabled:opacity-50"
              >
                {verifyingKey ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Verify &amp; Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : step === 2 ? (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1F171A]">
                  Store Name
                </label>
                <input
                  value={form.appName}
                  onChange={(e) => set('appName', e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3.5 text-xs outline-none focus:border-[#C25972]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1F171A]">
                  Website URL
                </label>
                <input
                  value={form.domain}
                  onChange={(e) => set('domain', e.target.value)}
                  placeholder="https://yourstore.com"
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3.5 text-xs outline-none focus:border-[#C25972]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1F171A]">
                    App Port
                  </label>
                  <input
                    type="number"
                    value={form.port}
                    onChange={(e) => set('port', e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3.5 text-xs outline-none focus:border-[#C25972]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1F171A]">
                    Support Phone (optional)
                  </label>
                  <input
                    value={form.supportPhone}
                    onChange={(e) => set('supportPhone', e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3.5 text-xs outline-none focus:border-[#C25972]"
                  />
                </div>
              </div>
              <div className="flex justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!form.appName.trim() || !form.domain.trim()) {
                      toast.error('Store name and website URL are required.');
                      return;
                    }
                    setStep(3);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#1F171A] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#C25972]"
                >
                  Continue <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : step === 3 ? (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1F171A]">
                  MongoDB Connection URI
                </label>
                <div className="flex gap-2">
                  <input
                    value={form.mongoUri}
                    onChange={(e) => {
                      set('mongoUri', e.target.value);
                      setDbVerified(false);
                    }}
                    placeholder="mongodb://127.0.0.1:27017/your_store_db"
                    className="min-h-[40px] flex-1 rounded-xl border border-slate-200 px-3 font-mono text-[11px] outline-none focus:border-[#C25972]"
                  />
                  <button
                    type="button"
                    disabled={testingDb}
                    onClick={handleTestDb}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E8CBD3] bg-[#F9EEF1] px-3.5 text-xs font-bold text-[#1F171A] hover:bg-[#F3E2E7] disabled:opacity-50"
                  >
                    {testingDb ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : dbVerified ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    ) : null}
                    Test
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1F171A]">
                  Redis URL (optional)
                </label>
                <input
                  value={form.redisUrl}
                  onChange={(e) => set('redisUrl', e.target.value)}
                  placeholder="redis://127.0.0.1:6379"
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 font-mono text-[11px] outline-none focus:border-[#C25972]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1F171A]">
                  Media Storage
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'local', label: 'Local Disk' },
                    { id: 's3', label: 'S3 / Cloudflare R2' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => set('storageDriver', opt.id)}
                      className={`rounded-xl border py-2 text-xs font-semibold transition ${
                        form.storageDriver === opt.id
                          ? 'border-[#C25972] bg-[#F9EEF1] text-[#1F171A]'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {form.storageDriver === 's3' && (
                <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-2">
                  <input
                    value={form.s3Endpoint}
                    onChange={(e) => set('s3Endpoint', e.target.value)}
                    placeholder="Endpoint URL"
                    className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  />
                  <input
                    value={form.s3Bucket}
                    onChange={(e) => set('s3Bucket', e.target.value)}
                    placeholder="Bucket Name"
                    className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  />
                  <input
                    value={form.s3AccessKeyId}
                    onChange={(e) => set('s3AccessKeyId', e.target.value)}
                    placeholder="Access Key ID"
                    className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  />
                  <input
                    type="password"
                    value={form.s3SecretAccessKey}
                    onChange={(e) => set('s3SecretAccessKey', e.target.value)}
                    placeholder="Secret Access Key"
                    className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  />
                  <input
                    value={form.s3PublicBaseUrl}
                    onChange={(e) => set('s3PublicBaseUrl', e.target.value)}
                    placeholder="Public CDN Base URL (optional)"
                    className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs sm:col-span-2"
                  />
                </div>
              )}

              <div className="flex justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!form.mongoUri.trim()) {
                      toast.error('MongoDB URI is required.');
                      return;
                    }
                    setStep(4);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#1F171A] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#C25972]"
                >
                  Continue <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleComplete} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1F171A]">
                    Admin Name
                  </label>
                  <input
                    required
                    value={form.adminName}
                    onChange={(e) => set('adminName', e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-[#C25972]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1F171A]">
                    Admin Email
                  </label>
                  <input
                    type="email"
                    required
                    value={form.adminEmail}
                    onChange={(e) => set('adminEmail', e.target.value)}
                    placeholder="admin@yourstore.com"
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-[#C25972]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1F171A]">
                  Admin Password (min 8 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.adminPassword}
                  onChange={(e) => set('adminPassword', e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-[#C25972]"
                />
              </div>

              <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-[#FAF7F5]/70 p-3.5">
                <p className="text-[11px] font-bold text-[#1F171A]">
                  Private Auto-Updates (Optional)
                </p>
                <input
                  value={form.githubRepo}
                  onChange={(e) => set('githubRepo', e.target.value)}
                  placeholder="owner/repo"
                  className="min-h-[36px] w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-[11px]"
                />
                <input
                  type="password"
                  value={form.githubToken}
                  onChange={(e) => set('githubToken', e.target.value)}
                  placeholder="GitHub read-only token (optional)"
                  className="min-h-[36px] w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-[11px]"
                />
              </div>

              <div className="flex justify-between gap-2 pt-2">
                <button
                  type="button"
                  disabled={installing}
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
                <button
                  type="submit"
                  disabled={installing}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {installing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Installing...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" /> Install &amp; Launch
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
