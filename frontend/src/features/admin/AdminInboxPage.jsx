import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FlaskConical,
  Inbox,
  Link2,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Search,
  Send,
  Settings,
  Smartphone,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { CustomSelect } from '../../components/common/FormControls';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { formatPrice } from '../../utils/formatPrice';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';
import { playNewOrderSound } from '../../utils/orderSound';
import { CallActionButton } from './components/CallActionButton';
import { Customer360Drawer } from './components/Customer360Drawer';

const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

const CHANNEL_TABS = [
  { id: '', label: 'All Channels' },
  { id: 'WHATSAPP', label: 'WhatsApp' },
  { id: 'MESSENGER', label: 'Messenger' },
  { id: 'WEBCHAT', label: 'AI Live Chat' },
  { id: 'SMS', label: 'SMS' },
  { id: 'EMAIL', label: 'Email' },
];

function ChannelLogoIcon({ channel, className = 'h-4 w-4' }) {
  if (channel === 'WHATSAPP') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="10.5" fill="#25D366" />
        <path
          d="M16.2 14.3c-.2-.1-1.3-.6-1.5-.7-.2-.1-.3-.1-.5.1-.1.2-.6.7-.7.9-.1.1-.3.2-.5.1-.2-.1-1-.4-1.8-1.1-.7-.6-1.1-1.4-1.3-1.6-.1-.2 0-.4.1-.5.1-.1.2-.3.3-.4.1-.1.1-.2.2-.4.1-.1 0-.3 0-.4-.1-.1-.5-1.2-.7-1.6-.2-.4-.4-.4-.5-.4h-.4c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.4c.1.1 1.6 2.5 3.9 3.5.5.2 1 .4 1.3.5.5.2 1 .1 1.4.1.4-.1 1.3-.5 1.5-1 .2-.5.2-.9.1-1-.1-.1-.2-.1-.4-.2z"
          fill="#fff"
        />
      </svg>
    );
  }
  if (channel === 'MESSENGER') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="12" cy="11.5" r="10" fill="#0084FF" />
        <path
          d="M6.8 14.4l3.1-4.9c.4-.6 1.2-.8 1.8-.3l2.2 1.6c.2.1.4.1.6 0l3-2.3c.4-.3.9.2.6.6l-3.1 4.9c-.4.6-1.2.8-1.8.3l-2.2-1.6c-.2-.1-.4-.1-.6 0l-3 2.3c-.4.3-.9-.2-.6-.6z"
          fill="#fff"
        />
      </svg>
    );
  }
  if (channel === 'WEBCHAT') {
    return <Sparkles className={`${className} text-indigo-600`} />;
  }
  if (channel === 'SMS') {
    return <Smartphone className={`${className} text-sky-600`} />;
  }
  if (channel === 'EMAIL') {
    return <Mail className={`${className} text-rose-600`} />;
  }
  return <Inbox className={className} />;
}

function getChannelMeta(channel) {
  if (channel === 'WHATSAPP') {
    return { label: 'WhatsApp', bg: 'bg-emerald-100 text-emerald-700', pill: 'bg-emerald-50 text-emerald-700', Icon: MessageCircle };
  }
  if (channel === 'SMS') {
    return { label: 'SMS', bg: 'bg-sky-100 text-sky-700', pill: 'bg-sky-50 text-sky-700', Icon: Smartphone };
  }
  if (channel === 'EMAIL') {
    return { label: 'Email', bg: 'bg-rose-100 text-rose-700', pill: 'bg-rose-50 text-rose-700', Icon: Mail };
  }
  if (channel === 'WEBCHAT') {
    return { label: 'Live Chat', bg: 'bg-indigo-100 text-indigo-700', pill: 'bg-indigo-50 text-indigo-700', Icon: MessageCircle };
  }
  return { label: 'Messenger', bg: 'bg-blue-100 text-blue-700', pill: 'bg-blue-50 text-blue-700', Icon: MessageSquare };
}

function getReplyWindowInfo(conv) {
  if (!conv || !['WHATSAPP', 'MESSENGER'].includes(conv.channel)) return null;
  if (!conv.lastInboundAt) {
    return {
      active: false,
      label: `24-hour Meta reply window inactive — Customer hasn't messaged on ${
        conv.channel === 'WHATSAPP' ? 'WhatsApp' : 'Messenger'
      } yet. Free-form replies are restricted until they reply (use SMS or Call).`,
    };
  }
  const diffMs = 24 * 60 * 60 * 1000 - (Date.now() - new Date(conv.lastInboundAt).getTime());
  if (diffMs <= 0) {
    return {
      active: false,
      label: `24-hour Meta reply window expired — Free-form ${
        conv.channel === 'WHATSAPP' ? 'WhatsApp' : 'Messenger'
      } replies are blocked after 24h of the customer's last message. Use an approved template, SMS, or Call.`,
    };
  }
  const hrs = Math.floor(diffMs / (60 * 60 * 1000));
  const mins = Math.floor((diffMs % (60 * 60 * 1000)) / (60 * 1000));
  return {
    active: true,
    label: `24h Meta Reply Window Active · ${hrs}h ${mins}m remaining for free-form replies`,
  };
}

export function AdminInboxPage() {
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const canManage = hasPermission(currentUser, 'customers.manage');
  const canSettings = hasPermission(currentUser, 'settings.manage');

  const [channelFilter, setChannelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('OPEN');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 250);

  const [activeConvId, setActiveConvId] = useState(null);
  const [mobileView, setMobileView] = useState('list'); // 'list' | 'chat' | 'info' (mobile <lg only)
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [streamConnected, setStreamConnected] = useState(false);

  const [simOpen, setSimOpen] = useState(false);
  const [simForm, setSimForm] = useState({
    channel: 'WHATSAPP',
    externalId: '01712345678',
    contactName: 'Nadia Rahman',
    text: 'Assalamu Alaikum, amar order er status ki?',
  });
  const [simulating, setSimulating] = useState(false);

  const [linkQuery, setLinkQuery] = useState('');
  const debouncedLinkQuery = useDebouncedValue(linkQuery, 250);
  const [crmDrawerKey, setCrmDrawerKey] = useState(null);
  const messagesEndRef = useRef(null);

  const { data: listData, isLoading: loadingList } = useQuery({
    queryKey: ['inbox', 'conversations', channelFilter, statusFilter, debouncedSearch],
    queryFn: () =>
      adminApi.getInboxConversations({
        channel: channelFilter,
        status: statusFilter,
        q: debouncedSearch,
      }),
  });

  const { data: threadData, isLoading: loadingThread } = useQuery({
    queryKey: ['inbox', 'thread', activeConvId],
    queryFn: () => adminApi.getInboxMessages(activeConvId),
    enabled: Boolean(activeConvId),
  });

  const { data: settingsConfig } = useQuery({
    queryKey: ['inbox', 'settings'],
    queryFn: () => adminApi.getInboxSettings(),
    enabled: canSettings,
  });

  const { data: linkCandidates } = useQuery({
    queryKey: ['crm', 'customers', 'link-search', debouncedLinkQuery],
    queryFn: () => adminApi.getCrmCustomers({ q: debouncedLinkQuery, limit: 6 }),
    enabled: Boolean(debouncedLinkQuery.trim().length >= 2),
  });

  const conversations = listData?.conversations || [];
  const stats = listData?.stats || { unreadTotal: 0, whatsappOpen: 0, messengerOpen: 0 };
  const activeConv = threadData?.conversation || conversations.find((c) => c._id === activeConvId) || null;
  const messages = threadData?.messages || [];
  const customer360 = threadData?.customer360 || null;
  const quickReplies = settingsConfig?.quickReplies || [];

  // Live SSE Stream for incoming WhatsApp & Messenger messages
  useEffect(() => {
    let disposed = false;
    let es = null;
    let timer = null;

    const connect = () => {
      if (disposed) return;
      es = new EventSource(`${API_URL}/inbox/stream`, { withCredentials: true });
      es.addEventListener('connected', () => {
        if (!disposed) setStreamConnected(true);
      });
      es.onopen = () => {
        if (!disposed) setStreamConnected(true);
      };
      es.addEventListener('inbox:message', (event) => {
        try {
          const payload = JSON.parse(event.data);
          queryClient.invalidateQueries({ queryKey: ['inbox', 'conversations'] });
          if (payload?.conversation?._id) {
            queryClient.invalidateQueries({ queryKey: ['inbox', 'thread', payload.conversation._id] });
          }
          if (payload?.message?.direction === 'INBOUND') {
            playNewOrderSound();
            toast.success(
              `${payload.conversation?.channel === 'WHATSAPP' ? 'WhatsApp' : 'Messenger'}: ${
                payload.conversation?.contactName || 'Customer'
              }`
            );
          }
        } catch {
          // ignore
        }
      });
      es.onerror = () => {
        if (disposed) return;
        setStreamConnected(false);
        es?.close();
        timer = setTimeout(connect, 4000);
      };
    };

    connect();
    return () => {
      disposed = true;
      setStreamConnected(false);
      if (timer) clearTimeout(timer);
      es?.close();
    };
  }, [queryClient]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeConvId]);

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!activeConvId || !replyText.trim()) return;
    setSending(true);
    try {
      const res = await adminApi.replyToInbox(activeConvId, { text: replyText.trim() });
      setReplyText('');
      queryClient.invalidateQueries({ queryKey: ['inbox', 'thread', activeConvId] });
      queryClient.invalidateQueries({ queryKey: ['inbox', 'conversations'] });
      if (res?.message?.status === 'SIMULATED') {
        toast('Saved in Simulator mode (connect Meta token in Settings for live send)');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send reply');
    } finally {
      setSending(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!activeConv) return;
    const nextStatus = activeConv.status === 'OPEN' ? 'RESOLVED' : 'OPEN';
    try {
      await adminApi.updateInboxConversation(activeConv._id, { status: nextStatus });
      toast.success(`Marked as ${nextStatus}`);
      queryClient.invalidateQueries({ queryKey: ['inbox', 'thread', activeConv._id] });
      queryClient.invalidateQueries({ queryKey: ['inbox', 'conversations'] });
    } catch {
      toast.error('Unable to update status');
    }
  };

  const handleLinkCustomer = async (customerKey) => {
    if (!activeConv) return;
    try {
      await adminApi.updateInboxConversation(activeConv._id, { customerKey });
      toast.success('Linked conversation to CRM profile');
      setLinkQuery('');
      queryClient.invalidateQueries({ queryKey: ['inbox', 'thread', activeConv._id] });
      queryClient.invalidateQueries({ queryKey: ['inbox', 'conversations'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Link failed');
    }
  };

  const handleSimulateInbound = async (e) => {
    e.preventDefault();
    setSimulating(true);
    try {
      const res = await adminApi.simulateInboxInbound(simForm);
      toast.success('Test customer message received');
      setSimOpen(false);
      if (res?.conversation?._id) {
        setActiveConvId(res.conversation._id);
        setMobileView('chat');
      }
      queryClient.invalidateQueries({ queryKey: ['inbox', 'conversations'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Simulation failed');
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="min-w-0 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-2xl">
              Unified Inbox
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                streamConnected
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-amber-200 bg-amber-50 text-amber-700'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  streamConnected ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {streamConnected ? 'Live Inbox' : 'Connecting...'}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            {stats.unreadTotal} unread · {stats.whatsappOpen} WhatsApp open · {stats.messengerOpen}{' '}
            Messenger open
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManage && (
            <button
              type="button"
              onClick={() => setSimOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <FlaskConical className="h-3.5 w-3.5" /> Simulate Message
            </button>
          )}
          {canSettings && (
            <Link
              to="/admin/inbox/settings"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-indigo-600"
            >
              <Settings className="h-3.5 w-3.5" /> Channel Settings
            </Link>
          )}
        </div>
      </div>

      {/* 3-Pane Workspace (native tab-style chat switcher on mobile <lg) */}
      <div className="grid h-[calc(100dvh-16rem)] min-h-[460px] overflow-hidden rounded-2xl border border-slate-200 bg-white lg:h-[72vh] lg:min-h-[540px] lg:grid-cols-12">
        {/* Pane 1: Conversations List */}
        <div
          className={`${
            mobileView === 'list' ? 'flex' : 'hidden lg:flex'
          } min-h-0 min-w-0 flex-col border-slate-200 lg:col-span-4 lg:border-r xl:col-span-3`}
        >
          <div className="shrink-0 space-y-2.5 border-b border-slate-100 p-3">
            <div className="grid grid-cols-6 gap-1.5 rounded-xl bg-slate-100/80 p-1">
              {CHANNEL_TABS.map((t) => {
                const active = channelFilter === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    aria-label={t.label}
                    onClick={() => setChannelFilter(t.id)}
                    className={`flex h-8 items-center justify-center rounded-lg transition ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                        : 'text-slate-500 hover:bg-white/60 hover:text-slate-800'
                    }`}
                  >
                    <ChannelLogoIcon channel={t.id} className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search chat..."
                  className="min-h-[34px] w-full rounded-xl border border-slate-200 bg-slate-50 pr-2.5 pl-8 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <CustomSelect
                value={statusFilter}
                onChange={setStatusFilter}
                className="w-28 shrink-0"
                options={[
                  { value: 'OPEN', label: 'Open' },
                  { value: 'RESOLVED', label: 'Resolved' },
                  { value: '', label: 'All' },
                ]}
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
            {loadingList ? (
              <p className="p-6 text-center text-xs text-slate-400">Loading chats...</p>
            ) : conversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                No conversations yet. Click &ldquo;Simulate Message&rdquo; or connect Meta Webhook.
              </div>
            ) : (
              conversations.map((conv) => {
                const isActive = conv._id === activeConvId;
                const chMeta = getChannelMeta(conv.channel);
                return (
                  <button
                    key={conv._id}
                    type="button"
                    onClick={() => {
                      setActiveConvId(conv._id);
                      setMobileView('chat');
                    }}
                    className={`flex w-full items-start gap-2.5 p-3 text-left transition ${
                      isActive ? 'bg-indigo-50/75' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span
                      title={chMeta.label}
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${chMeta.bg}`}
                    >
                      <ChannelLogoIcon channel={conv.channel} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {conv.contactName}
                        </p>
                        <span className="shrink-0 text-[10px] text-slate-400">
                          {new Date(conv.lastMessageAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p className="truncate text-[11px] text-slate-500">
                          {conv.lastMessageText}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-emerald-600 px-1 text-[9px] font-bold text-white">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Pane 2: Active Chat Thread */}
        <div
          className={`${
            mobileView === 'chat' ? 'flex' : 'hidden lg:flex'
          } min-h-0 min-w-0 flex-col border-slate-200 bg-slate-50/50 lg:col-span-5 lg:border-r xl:col-span-6`}
        >
          {!activeConv ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-xs text-slate-400">
              <MessageCircle className="mb-2 h-8 w-8 text-slate-300" />
              Select a WhatsApp or Messenger conversation to reply.
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2.5 sm:px-4 sm:py-3">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMobileView('list')}
                    aria-label="Back to conversations"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-slate-900">{activeConv.contactName}</p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${getChannelMeta(activeConv.channel).pill}`}
                      >
                        {activeConv.channel}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="break-all font-mono text-[11px] text-slate-500">
                        {activeConv.contactPhone || activeConv.contactEmail || activeConv.externalId}
                      </p>
                      {activeConv.contactPhone && (
                        <CallActionButton
                          phone={activeConv.contactPhone}
                          label="Call"
                          variant="pill"
                          showDirectSoftphone
                        />
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMobileView('info')}
                    aria-label="Customer info"
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 lg:hidden"
                  >
                    <User className="h-4 w-4" />
                  </button>
                  {canManage && (
                    <button
                      type="button"
                      onClick={handleToggleStatus}
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold sm:px-3 sm:text-xs ${
                        activeConv.status === 'OPEN'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span className="hidden sm:inline">
                        {activeConv.status === 'OPEN' ? 'Mark Resolved' : 'Reopen'}
                      </span>
                      <span className="sm:hidden">
                        {activeConv.status === 'OPEN' ? 'Resolve' : 'Reopen'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* 24-Hour WhatsApp & Messenger Reply Window Notice */}
              {(() => {
                const win = getReplyWindowInfo(activeConv);
                if (!win) return null;
                return (
                  <div
                    className={`flex items-center gap-2 border-b px-4 py-2 text-[11px] font-medium ${
                      win.active
                        ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span>{win.label}</span>
                  </div>
                );
              })()}

              {/* Messages */}
              <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3 sm:p-4">
                {loadingThread ? (
                  <p className="py-8 text-center text-xs text-slate-400">Loading messages...</p>
                ) : (
                  messages.map((m) => {
                    const isOut = m.direction === 'OUTBOUND';
                    return (
                      <div
                        key={m._id}
                        className={`flex ${isOut ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`min-w-0 max-w-[85%] break-words rounded-2xl px-3.5 py-2.5 text-xs shadow-xs sm:max-w-[80%] ${
                            isOut
                              ? activeConv.channel === 'WHATSAPP'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-indigo-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-800'
                          }`}
                        >
                          {m.mediaUrl && (
                            <img
                              src={m.mediaUrl}
                              alt="Attachment"
                              className="mb-2 max-h-48 max-w-full rounded-xl object-cover"
                            />
                          )}
                          {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
                          <p
                            className={`mt-1 text-[9px] ${
                              isOut ? 'text-white/75' : 'text-slate-400'
                            }`}
                          >
                            {new Date(m.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                            {isOut ? ` · ${m.status}` : ''}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Replies + Composer */}
              {canManage && (
                <div className="shrink-0 space-y-2 border-t border-slate-200 bg-white p-2.5 sm:p-3">
                  {quickReplies.length > 0 && (
                    <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                      {quickReplies.map((qr) => (
                        <button
                          key={qr.id}
                          type="button"
                          onClick={() => setReplyText(qr.text)}
                          className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          {qr.title}
                        </button>
                      ))}
                    </div>
                  )}
                  <form onSubmit={handleSendReply} className="flex gap-2">
                    <input
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={`Reply via ${getChannelMeta(activeConv.channel).label}...`}
                      className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                    />
                    <button
                      type="submit"
                      disabled={sending || !replyText.trim()}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-45"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {sending ? 'Sending...' : 'Send'}
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </div>

        {/* Pane 3: Live CRM Context Sidebar */}
        <div
          className={`${
            mobileView === 'info' ? 'flex' : 'hidden lg:flex'
          } min-h-0 min-w-0 flex-col overflow-y-auto p-4 text-xs lg:col-span-3`}
        >
          <button
            type="button"
            onClick={() => setMobileView('chat')}
            className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 lg:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Chat
          </button>
          {!activeConv ? (
            <div className="flex flex-1 items-center justify-center text-center text-slate-400">
              Customer 360° info appears here.
            </div>
          ) : customer360?.customer ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-slate-900">{customer360.customer.name}</p>
                  <p className="font-mono text-[11px] text-slate-500">
                    {customer360.customer.phone || customer360.customer.email}
                  </p>
                </div>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                  {customer360.customer.segment}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                  <p className="text-[10px] text-slate-400">Lifetime Spend</p>
                  <p className="font-bold text-slate-900">
                    {formatPrice(customer360.customer.lifetimeSpend)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                  <p className="text-[10px] text-slate-400">Delivery Rate</p>
                  <p className="font-bold text-emerald-700">
                    {customer360.customer.deliverySuccessRate}% ({customer360.customer.totalOrders})
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCrmDrawerKey(customer360.customer.customerKey)}
                  className="flex-1 rounded-xl border border-slate-200 bg-white py-2 font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Open 360° Profile
                </button>
                {customer360.customer.phone && (
                  <a
                    href={`tel:${customer360.customer.phone}`}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-indigo-600 hover:bg-indigo-50"
                  >
                    <Phone className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              <div className="space-y-1.5 border-t border-slate-100 pt-3">
                <p className="font-bold text-slate-800">
                  Recent Orders ({customer360.orders?.length || 0})
                </p>
                {(customer360.orders || []).slice(0, 4).map((ord) => (
                  <Link
                    key={ord._id}
                    to={`/admin/orders?inspect=${encodeURIComponent(ord.orderNumber)}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-2.5 hover:bg-slate-50"
                  >
                    <div>
                      <p className="font-mono text-[11px] font-bold text-indigo-700">
                        {ord.orderNumber}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {formatPrice(ord.totalAmount)}
                      </p>
                    </div>
                    <StatusBadge status={ord.orderStatus} />
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                  <User className="h-3.5 w-3.5 text-slate-500" /> Unlinked Contact
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Link this {activeConv.channel} chat to an existing CRM customer to view order history.
                </p>
              </div>
              {canManage && (
                <div className="space-y-2">
                  <div className="relative">
                    <Link2 className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      value={linkQuery}
                      onChange={(e) => setLinkQuery(e.target.value)}
                      placeholder="Search customer by phone or name..."
                      className="min-h-[36px] w-full rounded-xl border border-slate-200 pr-3 pl-8"
                    />
                  </div>
                  {(linkCandidates?.customers || []).map((c) => (
                    <button
                      key={c.customerKey}
                      type="button"
                      onClick={() => handleLinkCustomer(c.customerKey)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-2 text-left hover:bg-indigo-50"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">{c.name}</p>
                        <p className="font-mono text-[10px] text-slate-500">{c.phone || c.email}</p>
                      </div>
                      <span className="text-[10px] font-bold text-indigo-600">Link</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Simulate Inbound Modal */}
      {simOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div
            className="animate-backdrop-in fixed inset-0 bg-slate-900/50"
            onClick={() => setSimOpen(false)}
          />
          <form
            onSubmit={handleSimulateInbound}
            className="animate-modal-pop relative max-h-[90vh] w-full max-w-md space-y-3 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-slate-900">Simulate Customer Message</h3>
              <button type="button" onClick={() => setSimOpen(false)} className="text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Channel</label>
              <CustomSelect
                value={simForm.channel}
                onChange={(channel) => setSimForm((p) => ({ ...p, channel }))}
                options={[
                  { value: 'WHATSAPP', label: 'WhatsApp' },
                  { value: 'MESSENGER', label: 'Facebook Messenger' },
                ]}
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                {simForm.channel === 'WHATSAPP' ? 'Customer Phone' : 'Messenger PSID'}
              </label>
              <input
                required
                value={simForm.externalId}
                onChange={(e) => setSimForm((p) => ({ ...p, externalId: e.target.value }))}
                className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Contact Name</label>
              <input
                value={simForm.contactName}
                onChange={(e) => setSimForm((p) => ({ ...p, contactName: e.target.value }))}
                className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Message</label>
              <textarea
                required
                rows={3}
                value={simForm.text}
                onChange={(e) => setSimForm((p) => ({ ...p, text: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSimOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={simulating}
                className="rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-indigo-600"
              >
                {simulating ? 'Sending...' : 'Trigger Inbound'}
              </button>
            </div>
          </form>
        </div>
      )}

      {crmDrawerKey && (
        <Customer360Drawer
          key={crmDrawerKey}
          customerKey={crmDrawerKey}
          onClose={() => setCrmDrawerKey(null)}
        />
      )}
    </div>
  );
}
