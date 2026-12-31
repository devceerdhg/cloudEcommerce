import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowUpCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Award,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';
import { useConfirm } from '../../components/common/ConfirmDialog';

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function AdminUpdatesPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const canManageUpdates = hasPermission(user, 'system.backup_updates');

  const [checking, setChecking] = useState(false);
  const [starting, setStarting] = useState(false);
  const [polling, setPolling] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['app', 'update-status'],
    queryFn: () => adminApi.getAppUpdateStatus({ force: false }),
    enabled: canManageUpdates,
    staleTime: 60_000,
  });

  const { data: liveState, refetch: refetchProgress } = useQuery({
    queryKey: ['app', 'update-progress'],
    queryFn: adminApi.getAppUpdateProgress,
    enabled: canManageUpdates && polling,
    refetchInterval: polling ? 1500 : false,
  });

  const currentState = liveState || data?.state || { status: 'IDLE', progress: 0, message: '' };
  const isUpdating = Boolean(currentState?.isUpdating || currentState?.status === 'UPDATING');

  useEffect(() => {
    if (data?.state?.isUpdating && !polling) {
      setPolling(true);
    }
  }, [data?.state?.isUpdating, polling]);

  useEffect(() => {
    if (!polling || !liveState) return;
    if (!liveState.isUpdating && liveState.status !== 'UPDATING') {
      setPolling(false);
      refetch();
      queryClient.invalidateQueries({ queryKey: ['app', 'header-update-check'] });
      if (liveState.status === 'SUCCESS') {
        toast.success(liveState.message || 'Update completed!');
      } else if (liveState.status === 'FAILED') {
        toast.error(liveState.message || 'Update could not be completed.');
      }
    }
  }, [liveState, polling, refetch, queryClient]);

  if (!canManageUpdates) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        You do not have permission to manage software updates.
      </div>
    );
  }

  const handleCheck = async () => {
    setChecking(true);
    try {
      const fresh = await adminApi.getAppUpdateStatus({ force: true });
      queryClient.setQueryData(['app', 'update-status'], fresh);
      queryClient.setQueryData(['app', 'header-update-check'], fresh);
      if (fresh.unavailableReason) {
        toast.error(fresh.unavailableReason);
      } else if (fresh.hasUpdate) {
        toast.success(`Version v${fresh.latestVersion} is available!`);
      } else {
        toast.success('You are on the latest version.');
      }
    } catch {
      toast.error('Unable to check for updates right now.');
    } finally {
      setChecking(false);
    }
  };

  const handleUpdate = async () => {
    const ok = await confirm({
      title: `Update to v${data?.latestVersion}?`,
      message:
        'Your site will update automatically in the background. It takes about a minute, and your previous version is kept safe if anything goes wrong.',
      confirmText: 'Update Now',
    });
    if (!ok) return;

    setStarting(true);
    try {
      await adminApi.applyAppUpdate();
      setPolling(true);
      await refetchProgress();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to start update right now.');
    } finally {
      setStarting(false);
    }
  };

  const hasUpdate = Boolean(data?.hasUpdate);
  const progressPct = Math.max(0, Math.min(100, Number(currentState?.progress || 0)));

  return (
    <div className="mx-auto max-w-2xl space-y-5 py-2">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Updates</h1>
          <p className="text-xs text-slate-500">
            Current Version:{' '}
            <span className="font-semibold text-slate-800">
              v{data?.currentVersion || '1.0.0'}
            </span>
          </p>
        </div>
        <button
          type="button"
          disabled={checking || isUpdating}
          onClick={handleCheck}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
          Check for Updates
        </button>
      </div>

      {/* Main Status Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Checking for updates...
          </div>
        ) : isUpdating ? (
          <div className="space-y-4 p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                <Loader2 className="h-5 w-5 animate-spin" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Updating to v{currentState?.targetVersion || data?.latestVersion}
                </p>
                <p className="text-xs text-slate-500">
                  {currentState?.message || 'Please wait while the update installs...'}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                  style={{ width: `${Math.max(10, progressPct)}%` }}
                />
              </div>
              <p className="text-right text-[11px] font-semibold text-slate-500">
                {progressPct}%
              </p>
            </div>
          </div>
        ) : currentState?.status === 'SUCCESS' && !hasUpdate ? (
          <div className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {currentState.message || `Updated to v${data?.currentVersion}`}
                </p>
                <p className="text-xs text-slate-500">
                  Reload the page to start using the latest version.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-600 sm:w-auto"
            >
              Reload Now
            </button>
          </div>
        ) : hasUpdate ? (
          <div className="space-y-4 p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <Award className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    New Version Available — v{data.latestVersion}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {data.releaseTitle && data.releaseTitle !== `v${data.latestVersion}`
                      ? `${data.releaseTitle} · `
                      : ''}
                    {data.publishedAt ? `Released ${formatDate(data.publishedAt)}` : 'Ready to install'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={starting || !data?.canUpdate}
                onClick={handleUpdate}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {starting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowUpCircle className="h-4 w-4" />
                )}
                Update Now
              </button>
            </div>

            {data.releaseNotes && (
              <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  What&apos;s New
                </p>
                <div className="whitespace-pre-line break-words text-xs leading-relaxed text-slate-700">
                  {data.releaseNotes}
                </div>
              </div>
            )}

            {!data.canUpdate && (
              <p className="text-[11px] text-slate-400">
                Automatic installation is only available on live deployments.
              </p>
            )}
          </div>
        ) : data?.unavailableReason ? (
          <div className="flex items-center gap-3 p-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <AlertCircle className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">Unable to Check Updates</p>
              <p className="text-xs text-slate-500">{data.unavailableReason}</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 p-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">You&apos;re up to date</p>
              <p className="text-xs text-slate-500">
                Running the latest version (v{data?.currentVersion || '1.0.0'}).
                {data?.checkedAt ? ` · Last checked ${formatDate(data.checkedAt)}` : ''}
              </p>
            </div>
          </div>
        )}

        {currentState?.status === 'FAILED' && currentState?.message && !isUpdating && (
          <div className="flex items-center gap-2 border-t border-rose-100 bg-rose-50/70 px-6 py-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{currentState.message}</span>
          </div>
        )}
      </div>

      {/* Simple Release History */}
      {Array.isArray(data?.releases) && data.releases.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Recent Releases
          </h3>
          <div className="divide-y divide-slate-100">
            {data.releases.map((rel) => {
              const isCurrent = rel.version === data.currentVersion;
              return (
                <div key={rel.version} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">v{rel.version}</span>
                      {rel.title && rel.title !== `v${rel.version}` && (
                        <span className="text-xs text-slate-600">{rel.title}</span>
                      )}
                      {isCurrent && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          Current
                        </span>
                      )}
                    </div>
                    {rel.publishedAt && (
                      <span className="text-[11px] text-slate-400">
                        {formatDate(rel.publishedAt)}
                      </span>
                    )}
                  </div>
                  {rel.notes && (
                    <p className="mt-1 whitespace-pre-line break-words text-xs leading-relaxed text-slate-500">
                      {rel.notes}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
