import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Settings } from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { useAuthStore } from '../../store/authStore';
import { hasAnyPermission, hasPermission } from '../../utils/permissions';
import { InboxSettingsForm } from './components/InboxSettingsModal';

export function AdminInboxSettingsPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canChannels = hasPermission(currentUser, 'inbox.channels_config');
  const canQuickReplies = hasPermission(currentUser, 'inbox.quick_replies_manage');
  const canAiTraining = hasPermission(currentUser, 'ai.training_manage');
  const canAiProvider = hasPermission(currentUser, 'ai.provider_config');
  const canSmsEmail = hasPermission(currentUser, 'settings.sms_email');
  const canPbxConfig = hasPermission(currentUser, 'pbx.config');
  const canAccessSettings = hasAnyPermission(currentUser, [
    'inbox.channels_config',
    'inbox.quick_replies_manage',
    'ai.training_manage',
    'ai.provider_config',
    'settings.sms_email',
    'pbx.config',
  ]);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const defaultAllowedTab = canChannels
    ? 'channels'
    : canQuickReplies
      ? 'quick-replies'
      : canAiTraining || canAiProvider
        ? 'ai'
        : canSmsEmail
          ? 'sms-email'
          : canPbxConfig
            ? 'pbx'
            : 'channels';
  const initialTab = searchParams.get('tab') || defaultAllowedTab;

  const { data: config, isLoading } = useQuery({
    queryKey: ['inbox', 'settings'],
    queryFn: () => adminApi.getInboxSettings(),
    enabled: canAccessSettings,
  });

  if (!canAccessSettings) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        You do not have permission to view or configure Inbox, AI, SMS/Email, or PBX settings.
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/inbox"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            title="Back to Inbox"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              <Settings className="h-5 w-5 shrink-0 text-indigo-600" />
              Channel, AI Live Chat &amp; Messaging Settings
            </h1>
            <p className="text-xs text-slate-500">
              Configure WhatsApp, Messenger, Gemini + Groq AI Live Chat, SMS, SMTP &amp; Softphone
            </p>
          </div>
        </div>

        <Link
          to="/admin/inbox"
          className="hidden min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Inbox
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {isLoading || !config ? (
          <div className="space-y-3 p-6">
            <div className="h-10 w-full animate-pulse rounded-xl bg-slate-100" />
            <div className="h-40 w-full animate-pulse rounded-xl bg-slate-100" />
          </div>
        ) : (
          <InboxSettingsForm
            key={config.webhookVerifyToken || 'cfg'}
            initialConfig={config}
            initialTab={initialTab}
            onTabChange={(nextTab) =>
              setSearchParams(
                (prev) => {
                  const next = new URLSearchParams(prev);
                  if (!nextTab || nextTab === 'channels') next.delete('tab');
                  else next.set('tab', nextTab);
                  return next;
                },
                { replace: true }
              )
            }
            cancelLabel="Back to Inbox"
            onClose={() => navigate('/admin/inbox')}
            onSaved={() => queryClient.invalidateQueries({ queryKey: ['inbox', 'settings'] })}
          />
        )}
      </div>
    </div>
  );
}
