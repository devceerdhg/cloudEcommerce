import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  ArrowUpCircle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  GitBranch,
  GitCommitHorizontal,
  Globe,
  HardDrive,
  History,
  Loader2,
  RefreshCw,
  RotateCcw,
  Server,
  ShieldCheck,
  Terminal,
  Upload,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { useAuthStore } from '../../store/authStore';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { useUrlTab } from '../../hooks/useUrlTab';
import { clearAppCache } from '../../utils/clearCache';

function formatRelative(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  const diffSec = Math.max(0, Math.round((Date.now() - d.getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return d.toLocaleDateString();
}

function formatUptime(sec = 0) {
  const s = Math.max(0, Number(sec) || 0);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function CopyButton({ text, label = 'Copy' }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(text || '');
      setCopied(true);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Copy failed');
    }
  };
  return (
    <button
      type="button"
      onClick={onCopy}
      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Copied' : label}
    </button>
  );
}

export function AdminSystemPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const [activeTab, setActiveTab] = useUrlTab(['updates', 'migration', 'new-site', 'health'], 'updates');

  const isAdmin = user?.role === 'ADMIN';

  const {
    data: updateStatus,
    isLoading: loadingStatus,
    isFetching: checkingUpdates,
    refetch: refetchStatus,
  } = useQuery({
    queryKey: ['system', 'update-status'],
    queryFn: () => adminApi.getSystemUpdateStatus({ force: false }),
    enabled: isAdmin,
    staleTime: 60_000,
  });

  const { data: healthInfo, refetch: refetchHealth } = useQuery({
    queryKey: ['system', 'health-info'],
    queryFn: adminApi.getSystemHealth,
    enabled: isAdmin,
    staleTime: 30_000,
  });

  const [manualChecking, setManualChecking] = useState(false);
  const [startingUpdate, setStartingUpdate] = useState(false);
  const [pollingProgress, setPollingProgress] = useState(false);

  const { data: progressData, refetch: refetchProgress } = useQuery({
    queryKey: ['system', 'update-progress'],
    queryFn: adminApi.getSystemUpdateProgress,
    enabled: isAdmin,
    refetchInterval: pollingProgress ? 1500 : false,
  });

  useEffect(() => {
    const running = Boolean(progressData?.isUpdating || progressData?.status === 'UPDATING');
    if (running && !pollingProgress) {
      setPollingProgress(true);
    } else if (!running && pollingProgress) {
      setPollingProgress(false);
      refetchStatus();
      refetchHealth();
      queryClient.invalidateQueries({ queryKey: ['system', 'header-update-check'] });
      if (progressData?.status === 'SUCCESS') {
        toast.success(`Updated to ${String(progressData?.toCommit || '').slice(0, 7)}! Reloading recommended.`);
      } else if (progressData?.status === 'ROLLED_BACK') {
        toast.error('Update failed and was safely rolled back.');
      } else if (progressData?.status === 'FAILED') {
        toast.error(progressData?.error || 'Update failed.');
      }
    }
  }, [progressData?.isUpdating, progressData?.status, pollingProgress, refetchStatus, refetchHealth, queryClient, progressData?.toCommit, progressData?.error]);

  // Migration state
  const [backupOpts, setBackupOpts] = useState({
    includeOrders: true,
    includeCustomers: true,
    includeLogs: false,
  });
  const [exportingBackup, setExportingBackup] = useState(false);
  const [exportingUploads, setExportingUploads] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importMode, setImportMode] = useState('MERGE');
  const [oldDomain, setOldDomain] = useState('');
  const [newDomain, setNewDomain] = useState('');
  const [importingDb, setImportingDb] = useState(false);
  const [importSummary, setImportSummary] = useState(null);
  const [uploadsFile, setUploadsFile] = useState(null);
  const [importingUploads, setImportingUploads] = useState(false);

  // New site generator state
  const [siteForm, setSiteForm] = useState({
    domain: '',
    appName: 'New Store',
    port: 5001,
    installDir: '',
    pm2Name: '',
    mongoUri: '',
    redisUrl: '',
    branch: 'main',
    repoUrl: 'https://github.com/devceerdhg/cloudEcommerce.git',
    withNginx: true,
    withSsl: true,
  });
  const [generatingBundle, setGeneratingBundle] = useState(false);
  const [generatedBundle, setGeneratedBundle] = useState(null);

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Only Super Admins (`ADMIN`) can access System Updates &amp; Multi-Site Migration.
      </div>
    );
  }

  const handleForceCheck = async () => {
    setManualChecking(true);
    try {
      const fresh = await adminApi.getSystemUpdateStatus({ force: true });
      queryClient.setQueryData(['system', 'update-status'], fresh);
      queryClient.setQueryData(['system', 'header-update-check'], fresh);
      if (fresh.fetchError) {
        toast.error(fresh.fetchError);
      } else if (fresh.hasUpdate) {
        toast.success(`${fresh.behind} new update(s) available on GitHub!`);
      } else {
        toast.success('System is already up to date.');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to check GitHub updates.');
    } finally {
      setManualChecking(false);
    }
  };

  const handleApplyUpdate = async ({ mode = 'update', targetCommit = '', forceBuild = false } = {}) => {
    const isRollback = mode === 'rollback';
    const ok = await confirm({
      title: isRollback ? `Rollback to ${targetCommit.slice(0, 7)}?` : 'Install GitHub Update Now?',
      message: isRollback
        ? 'The server will restore this commit, rebuild the frontend, reload PM2, and verify health.'
        : 'The server will backup frontend/dist, pull latest GitHub commits, rebuild if needed, reload PM2 zero-downtime, and auto-rollback if health check fails. Your .env and uploads will NOT be touched.',
      confirmText: isRollback ? 'Rollback Now' : 'Update Now',
      tone: isRollback ? 'danger' : 'default',
    });
    if (!ok) return;

    setStartingUpdate(true);
    try {
      await adminApi.applySystemUpdate({ mode, targetCommit, forceBuild });
      setPollingProgress(true);
      await refetchProgress();
      toast.success(isRollback ? 'Rollback started...' : 'Auto-update started!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not start update.');
    } finally {
      setStartingUpdate(false);
    }
  };

  const handleExportBackup = async (preset) => {
    const opts =
      preset === 'blueprint'
        ? { includeOrders: false, includeCustomers: false, includeLogs: false }
        : preset === 'full'
        ? { includeOrders: true, includeCustomers: true, includeLogs: false }
        : backupOpts;

    setExportingBackup(true);
    try {
      const { blob, filename } = await adminApi.downloadSystemBackup(opts);
      triggerBlobDownload(blob, filename);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Backup export failed.');
    } finally {
      setExportingBackup(false);
    }
  };

  const handleExportUploads = async () => {
    setExportingUploads(true);
    try {
      const { blob, filename } = await adminApi.downloadUploadsArchive();
      triggerBlobDownload(blob, filename);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Uploads archive export failed.');
    } finally {
      setExportingUploads(false);
    }
  };

  const handleImportBackup = async (e) => {
    e.preventDefault();
    if (!importFile) {
      toast.error('Select a .json or .json.gz backup file first.');
      return;
    }
    if (importMode === 'REPLACE') {
      const ok = await confirm({
        title: 'Replace Existing Collections?',
        message:
          'REPLACE mode deletes existing records in imported collections before restoring. Are you sure?',
        confirmText: 'Yes, Replace & Restore',
        tone: 'danger',
      });
      if (!ok) return;
    }
    setImportingDb(true);
    setImportSummary(null);
    try {
      const res = await adminApi.importSystemBackup({
        file: importFile,
        mode: importMode,
        oldDomain: oldDomain.trim(),
        newDomain: newDomain.trim(),
      });
      setImportSummary(res);
      await clearAppCache(queryClient);
      toast.success(`Backup restored (${res.collectionsProcessed} collections).`);
      setImportFile(null);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Backup restore failed.');
    } finally {
      setImportingDb(false);
    }
  };

  const handleImportUploads = async (e) => {
    e.preventDefault();
    if (!uploadsFile) {
      toast.error('Select a .tar.gz uploads archive first.');
      return;
    }
    setImportingUploads(true);
    try {
      const res = await adminApi.importUploadsArchive(uploadsFile);
      toast.success(`Restored ${res.extractedEntries} media entries.`);
      setUploadsFile(null);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Uploads restore failed.');
    } finally {
      setImportingUploads(false);
    }
  };

  const handleGenerateBundle = async (e) => {
    e.preventDefault();
    setGeneratingBundle(true);
    try {
      const res = await adminApi.generateNewSiteBundle(siteForm);
      setGeneratedBundle(res);
      toast.success('New site setup bundle generated!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not generate site bundle.');
    } finally {
      setGeneratingBundle(false);
    }
  };

  const activeProgress = progressData || updateStatus?.progress || {};
  const isUpdating = Boolean(activeProgress?.isUpdating || activeProgress?.status === 'UPDATING');
  const current = updateStatus?.current || healthInfo?.git || {};

  const tabs = [
    { id: 'updates', label: 'Updates & Version', icon: ArrowUpCircle, badge: updateStatus?.hasUpdate ? updateStatus.behind : 0 },
    { id: 'migration', label: 'Migration & Backup', icon: Database },
    { id: 'new-site', label: 'New Site Setup', icon: Globe },
    { id: 'health', label: 'System Health', icon: Activity },
  ];

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-bold text-slate-900 sm:text-xl">
            <Server className="h-5 w-5 text-indigo-600" />
            System Updates &amp; Multi-Site Migration
          </h1>
          <p className="text-xs text-slate-500">
            GitHub থেকে ওয়ান-ক্লিক অটো আপডেট, রোলব্যাক এবং নতুন ওয়েবসাইট বা সার্ভারে দ্রুত মাইগ্রেশন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={manualChecking || checkingUpdates}
            onClick={handleForceCheck}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${manualChecking || checkingUpdates ? 'animate-spin' : ''}`} />
            Check GitHub
          </button>
          {updateStatus?.hasUpdate && (
            <button
              type="button"
              disabled={isUpdating || startingUpdate || !updateStatus?.canAutoUpdate}
              onClick={() => handleApplyUpdate({ mode: 'update' })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50"
            >
              {isUpdating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowUpCircle className="h-3.5 w-3.5" />}
              Update Now ({updateStatus.behind})
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5">
        {tabs.map(({ id, label, icon: Icon, badge }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === id
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
            {badge > 0 && (
              <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: UPDATES & VERSION */}
      {activeTab === 'updates' && (
        <div className="space-y-4">
          {/* Current Version Summary */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Current Commit</p>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-base font-bold text-slate-900">
                <GitCommitHorizontal className="h-4 w-4 text-indigo-500" />
                {current.shortCommit || 'N/A'}
              </p>
              <p className="mt-1 truncate text-[11px] text-slate-500" title={current.commitMessage}>
                {current.commitMessage || 'No git metadata'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Branch</p>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-base font-bold text-slate-900">
                <GitBranch className="h-4 w-4 text-indigo-500" />
                {current.branch || 'main'}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {updateStatus?.pm2AppName ? `PM2: ${updateStatus.pm2AppName}` : 'Standalone Node'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Update Status</p>
              <p className="mt-1 text-base font-bold">
                {loadingStatus ? (
                  <span className="text-slate-400">Checking...</span>
                ) : updateStatus?.hasUpdate ? (
                  <span className="text-emerald-600">{updateStatus.behind} New Commit{updateStatus.behind > 1 ? 's' : ''}</span>
                ) : updateStatus?.fetchError ? (
                  <span className="text-amber-600">Check Warning</span>
                ) : (
                  <span className="text-slate-900">Up to Date</span>
                )}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Checked {formatRelative(updateStatus?.checkedAt)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Runtime</p>
              <p className="mt-1 text-base font-bold text-slate-900">{healthInfo?.nodeVersion || '—'}</p>
              <p className="mt-1 text-[11px] text-slate-500">
                Uptime: {formatUptime(healthInfo?.uptimeSeconds)}
              </p>
            </div>
          </div>

          {/* Warnings (dirty files / windows / fetch error) */}
          {current?.dirtyFiles?.length > 0 && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">Uncommitted edits detected on server</p>
                <p className="mt-0.5">
                  Auto-update pauses safely when tracked files are modified locally: {current.dirtyFiles.slice(0, 5).join(', ')}
                </p>
              </div>
            </div>
          )}

          {updateStatus?.fetchError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>
                <p className="font-bold">Could not fetch from GitHub</p>
                <p className="mt-0.5 font-mono text-[11px]">{updateStatus.fetchError}</p>
              </div>
            </div>
          )}

          {updateStatus && !updateStatus.canAutoUpdate && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
              <Terminal className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              <p>
                One-click detached auto-update activates automatically on Linux/VPS production servers (with Git &amp; Bash). Checking GitHub updates still works here.
              </p>
            </div>
          )}

          {/* Available Update Banner */}
          {updateStatus?.hasUpdate && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                    <ArrowUpCircle className="h-4 w-4 text-emerald-600" />
                    GitHub-এ নতুন {updateStatus.behind}টি আপডেট পাওয়া গেছে!
                  </h3>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                    <span className="rounded-full bg-white px-2 py-0.5 font-semibold text-emerald-800 ring-1 ring-emerald-200">
                      {updateStatus.changes?.totalFilesChanged || 0} files changed
                    </span>
                    {updateStatus.changes?.backendChanged && (
                      <span className="rounded-full bg-white px-2 py-0.5 font-semibold text-slate-700 ring-1 ring-slate-200">
                        Backend reload
                      </span>
                    )}
                    {updateStatus.changes?.frontendChanged && (
                      <span className="rounded-full bg-white px-2 py-0.5 font-semibold text-slate-700 ring-1 ring-slate-200">
                        Frontend rebuild
                      </span>
                    )}
                    {(updateStatus.changes?.backendDepsChanged || updateStatus.changes?.frontendDepsChanged) && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                        npm install required
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isUpdating || startingUpdate || !updateStatus.canAutoUpdate}
                  onClick={() => handleApplyUpdate({ mode: 'update' })}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {isUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUpCircle className="h-4 w-4" />}
                  {isUpdating ? 'Updating...' : 'Auto Update Now'}
                </button>
              </div>

              <div className="mt-4 max-h-60 space-y-1.5 overflow-y-auto rounded-xl border border-emerald-200/80 bg-white p-3">
                {(updateStatus.commits || []).map((c) => (
                  <div key={c.hash} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-1.5 text-xs last:border-0 last:pb-0">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                        {c.shortHash}
                      </span>
                      <span className="truncate font-medium text-slate-800">{c.message}</span>
                    </div>
                    <span className="shrink-0 text-[10px] text-slate-400">
                      {c.author} · {formatRelative(c.date)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Force Rebuild Option when already up to date */}
          {!updateStatus?.hasUpdate && updateStatus?.canAutoUpdate && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs">
              <div className="flex items-center gap-2 text-slate-700">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <span>সবকিছু আপ-টু-ডেট আছে। প্রয়োজনে ম্যানুয়ালি ফ্রন্টএন্ড রিবিল্ড ও PM2 রিলোড করতে পারেন।</span>
              </div>
              <button
                type="button"
                disabled={isUpdating || startingUpdate}
                onClick={() => handleApplyUpdate({ mode: 'update', forceBuild: true })}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Rebuild &amp; Reload
              </button>
            </div>
          )}

          {/* Live Update Progress & Log Console */}
          {(isUpdating || activeProgress?.logTail) && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                <div className="flex items-center gap-2">
                  {isUpdating ? (
                    <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                  ) : activeProgress?.status === 'SUCCESS' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-600" />
                  )}
                  <span className="text-xs font-bold text-slate-900">
                    {activeProgress?.step || activeProgress?.status || 'Update Log'}
                  </span>
                </div>
                {activeProgress?.status === 'SUCCESS' && (
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-600"
                  >
                    Reload Admin Panel
                  </button>
                )}
              </div>
              <pre className="max-h-64 overflow-auto rounded-xl bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-emerald-300">
                {activeProgress?.logTail || 'Waiting for logs...'}
              </pre>
            </div>
          )}

          {/* Update History & Rollback */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <History className="h-4 w-4 text-slate-500" />
              Update History &amp; Rollback
            </h3>
            {!(activeProgress?.history || []).length ? (
              <p className="text-xs text-slate-500">No update runs recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {activeProgress.history.map((h) => (
                  <div
                    key={h.id}
                    className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            h.status === 'SUCCESS'
                              ? 'bg-emerald-100 text-emerald-700'
                              : h.status === 'ROLLED_BACK'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {h.status}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-slate-700">
                          {h.fromCommit?.slice(0, 7) || '—'} → {h.toCommit?.slice(0, 7) || '—'}
                        </span>
                        <span className="text-[10px] text-slate-400">{formatRelative(h.finishedAt || h.startedAt)}</span>
                      </div>
                      {h.message && <p className="truncate text-[11px] text-slate-600">{h.message}</p>}
                    </div>
                    {h.fromCommit && updateStatus?.canAutoUpdate && h.fromCommit !== current.commit && (
                      <button
                        type="button"
                        disabled={isUpdating || startingUpdate}
                        onClick={() => handleApplyUpdate({ mode: 'rollback', targetCommit: h.fromCommit })}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-rose-300 hover:text-rose-700"
                      >
                        <RotateCcw className="h-3 w-3" /> Rollback to {h.fromCommit.slice(0, 7)}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MIGRATION & BACKUP */}
      {activeTab === 'migration' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Export Card */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Download className="h-4 w-4 text-indigo-600" />
                Export Site Backup / Blueprint
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                কোনো এক্সটার্নাল `mongodump` ছাড়াই সম্পূর্ণ MongoDB ডেটা EJSON `.json.gz` আকারে ডাউনলোড করুন।
              </p>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
              <label className="flex items-center justify-between">
                <span className="font-medium text-slate-700">Include Orders, Shipments &amp; Payments</span>
                <input
                  type="checkbox"
                  checked={backupOpts.includeOrders}
                  onChange={(e) => setBackupOpts((o) => ({ ...o, includeOrders: e.target.checked }))}
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="font-medium text-slate-700">Include Customers, Users &amp; Inbox</span>
                <input
                  type="checkbox"
                  checked={backupOpts.includeCustomers}
                  onChange={(e) => setBackupOpts((o) => ({ ...o, includeCustomers: e.target.checked }))}
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="font-medium text-slate-700">Include Activity &amp; Analytics Logs</span>
                <input
                  type="checkbox"
                  checked={backupOpts.includeLogs}
                  onChange={(e) => setBackupOpts((o) => ({ ...o, includeLogs: e.target.checked }))}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={exportingBackup}
                onClick={() => handleExportBackup('custom')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-bold text-white hover:bg-indigo-600 disabled:opacity-50"
              >
                {exportingBackup ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                Export Selected
              </button>
              <button
                type="button"
                disabled={exportingBackup}
                onClick={() => handleExportBackup('blueprint')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
              >
                <Copy className="h-3.5 w-3.5" />
                Export Clean Blueprint
              </button>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="mb-2 text-xs font-semibold text-slate-700">Media Uploads Archive (`uploads/`)</p>
              <button
                type="button"
                disabled={exportingUploads}
                onClick={handleExportUploads}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {exportingUploads ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <HardDrive className="h-3.5 w-3.5" />}
                Download Uploads (.tar.gz)
              </button>
            </div>
          </div>

          {/* Import Card */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Upload className="h-4 w-4 text-emerald-600" />
                Import / Restore onto This Site
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                পুরনো সাইটের ব্যাকআপ রিস্টোর করুন এবং চাইলে ডোমেইন URL অটো-রিপ্লেস করুন।
              </p>
            </div>

            <form onSubmit={handleImportBackup} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Database Backup (.json or .json.gz)</label>
                <input
                  type="file"
                  accept=".json,.gz,.json.gz"
                  onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                {['MERGE', 'REPLACE'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setImportMode(m)}
                    className={`rounded-xl border py-2 text-xs font-bold transition ${
                      importMode === m
                        ? m === 'REPLACE'
                          ? 'border-rose-500 bg-rose-50 text-rose-700'
                          : 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {m === 'MERGE' ? 'Merge (Safe Upsert)' : 'Replace Collections'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">Old Domain URL (optional)</label>
                  <input
                    value={oldDomain}
                    onChange={(e) => setOldDomain(e.target.value)}
                    placeholder="https://oldsite.com"
                    className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">New Domain URL (optional)</label>
                  <input
                    value={newDomain}
                    onChange={(e) => setNewDomain(e.target.value)}
                    placeholder="https://newsite.com"
                    className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={importingDb || !importFile}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {importingDb ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                Restore Database Backup
              </button>
            </form>

            {importSummary && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                <p className="font-bold">Restore Complete ({importSummary.mode})</p>
                <p className="mt-0.5">
                  Collections: {importSummary.collectionsProcessed} · Docs:{' '}
                  {importSummary.documentsInserted || importSummary.documentsUpserted}
                  {importSummary.domainRewritten ? ' · Domain URLs rewritten' : ''}
                </p>
              </div>
            )}

            <form onSubmit={handleImportUploads} className="space-y-2 border-t border-slate-100 pt-3 text-xs">
              <label className="block font-semibold text-slate-700">Restore Uploads Archive (.tar.gz)</label>
              <input
                type="file"
                accept=".tar.gz,.tgz,.gz"
                onChange={(e) => setUploadsFile(e.target.files?.[0] || null)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs"
              />
              <button
                type="submit"
                disabled={importingUploads || !uploadsFile}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {importingUploads ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <HardDrive className="h-3.5 w-3.5" />}
                Extract &amp; Restore Uploads
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: NEW SITE SETUP (MULTI-SITE) */}
      {activeTab === 'new-site' && (
        <div className="space-y-4">
          <form onSubmit={handleGenerateBundle} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Globe className="h-4 w-4 text-indigo-600" />
                Provision a New Website / Server
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                একই VPS-এ আরেকটি সাইট বা সম্পূর্ণ নতুন সার্ভারে মাইগ্রেশনের জন্য রেডি ইনস্টল কমান্ড, `.env` এবং Nginx কনফিগ তৈরি করুন।
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Domain</label>
                <input
                  required
                  value={siteForm.domain}
                  onChange={(e) => setSiteForm((f) => ({ ...f, domain: e.target.value }))}
                  placeholder="shop2.example.com"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">App / Store Name</label>
                <input
                  value={siteForm.appName}
                  onChange={(e) => setSiteForm((f) => ({ ...f, appName: e.target.value }))}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Backend Port</label>
                <input
                  type="number"
                  value={siteForm.port}
                  onChange={(e) => setSiteForm((f) => ({ ...f, port: Number(e.target.value) || 5001 }))}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Install Directory (optional)</label>
                <input
                  value={siteForm.installDir}
                  onChange={(e) => setSiteForm((f) => ({ ...f, installDir: e.target.value }))}
                  placeholder="/var/www/shop2.example.com"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono text-[11px]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">MongoDB URI (optional)</label>
                <input
                  value={siteForm.mongoUri}
                  onChange={(e) => setSiteForm((f) => ({ ...f, mongoUri: e.target.value }))}
                  placeholder="mongodb://127.0.0.1:27017/shop2"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono text-[11px]"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Git Branch</label>
                <input
                  value={siteForm.branch}
                  onChange={(e) => setSiteForm((f) => ({ ...f, branch: e.target.value }))}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono text-[11px]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-2 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={siteForm.withNginx}
                  onChange={(e) => setSiteForm((f) => ({ ...f, withNginx: e.target.checked }))}
                />
                Auto-configure Nginx
              </label>
              <label className="flex items-center gap-2 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={siteForm.withSsl}
                  onChange={(e) => setSiteForm((f) => ({ ...f, withSsl: e.target.checked }))}
                />
                Enable Free SSL (Certbot)
              </label>
            </div>

            <button
              type="submit"
              disabled={generatingBundle || !siteForm.domain.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-600 disabled:opacity-50"
            >
              {generatingBundle ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Terminal className="h-3.5 w-3.5" />}
              Generate Setup Command &amp; .env
            </button>
          </form>

          {generatedBundle && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-900">1. One-Command VPS Installer</p>
                  <CopyButton text={generatedBundle.installCommand} />
                </div>
                <pre className="overflow-auto rounded-xl bg-slate-950 p-3 font-mono text-[11px] text-emerald-300">
                  {generatedBundle.installCommand}
                </pre>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-900">2. Production `backend/.env` (Secure Random Secrets)</p>
                  <CopyButton text={generatedBundle.envContent} />
                </div>
                <pre className="max-h-60 overflow-auto rounded-xl bg-slate-950 p-3 font-mono text-[11px] text-sky-200">
                  {generatedBundle.envContent}
                </pre>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-900">3. Fleet Auto-Update Entry (`scripts/sites.conf`)</p>
                  <CopyButton text={generatedBundle.fleetLine} />
                </div>
                <pre className="overflow-auto rounded-xl bg-slate-950 p-3 font-mono text-[11px] text-amber-300">
                  {generatedBundle.fleetLine}
                </pre>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-900">4. Nginx Config (Includes SSE Buffering Off)</p>
                  <CopyButton text={generatedBundle.nginxConfig} />
                </div>
                <pre className="max-h-64 overflow-auto rounded-xl bg-slate-950 p-3 font-mono text-[11px] text-slate-200">
                  {generatedBundle.nginxConfig}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SYSTEM HEALTH */}
      {activeTab === 'health' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Server className="h-4 w-4 text-indigo-600" />
              Server Diagnostics
            </h3>
            <div className="divide-y divide-slate-100">
              {[
                ['Hostname', healthInfo?.hostname],
                ['Platform', healthInfo?.platform],
                ['Node.js', healthInfo?.nodeVersion],
                ['Environment', healthInfo?.nodeEnv],
                ['MongoDB', healthInfo?.checks?.mongodb],
                ['Redis', healthInfo?.checks?.redis],
                ['Storage Driver', healthInfo?.checks?.storageDriver],
                ['Uploads Writable', healthInfo?.checks?.uploadsWritable ? 'Yes' : 'No'],
                ['PM2 App / Worker', `${healthInfo?.checks?.pm2AppName || '—'} (#${healthInfo?.checks?.pm2WorkerId ?? '0'})`],
                ['Memory (RSS / Heap)', `${healthInfo?.memoryMb?.rss || 0} MB / ${healthInfo?.memoryMb?.heapUsed || 0} MB`],
                ['System RAM Free', `${healthInfo?.memoryMb?.systemFree || 0} MB / ${healthInfo?.memoryMb?.systemTotal || 0} MB`],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-2">
                  <span className="text-slate-500">{k}</span>
                  <span className="font-mono font-semibold text-slate-900">{v || '—'}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Environment Checklist (Secrets Hidden)
              </h3>
              <div className="space-y-2">
                {(healthInfo?.envChecklist || []).map((item) => (
                  <div key={item.key} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                    <span className="font-mono text-[11px] text-slate-700">{item.key}</span>
                    {item.ok ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> Configured
                      </span>
                    ) : (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.required ? 'bg-rose-100 text-rose-700' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {item.required ? 'Missing' : 'Optional'}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">GitHub Push Webhook (Instant Alert)</h3>
                <CopyButton text={healthInfo?.webhookUrl || ''} />
              </div>
              <p className="mb-2 text-slate-500">
                GitHub → Settings → Webhooks-এ এই URL যোগ করলে এবং `.env`-এ `UPDATE_WEBHOOK_SECRET` দিলে পুশ করার সাথে সাথেই অ্যাডমিন প্যানেলে আপডেট নোটিফিকেশন আসবে।
              </p>
              <code className="block truncate rounded-xl bg-slate-100 px-3 py-2 font-mono text-[11px] text-slate-800">
                {healthInfo?.webhookUrl || '—'}
              </code>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
