import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Inbox,
  Link2,
  MessageCircle,
  MessageSquare,
  Package,
  Phone,
  Plus,
  Search,
  Send,
  Settings,
  Award,
  User,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { apiClient } from '../../api/axios';
import { OrderStatusBadge } from '../../components/admin/StatusBadge';
import { CustomSelect } from '../../components/common/FormControls';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { formatPrice } from '../../utils/formatPrice';
import { useAuthStore } from '../../store/authStore';
import { hasAnyPermission, hasPermission } from '../../utils/permissions';
import { playNewOrderSound } from '../../utils/orderSound';
import { CallActionButton } from './components/CallActionButton';
import { Customer360Drawer } from './components/Customer360Drawer';

const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

const CHANNEL_TABS = [
  { id: '', label: 'All Channels' },
  { id: 'WHATSAPP', label: 'WhatsApp' },
  { id: 'MESSENGER', label: 'Messenger' },
  { id: 'WEBCHAT', label: 'AI Live Chat' },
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
    return <Award className={`${className} text-indigo-600`} />;
  }
  return <Inbox className={className} />;
}

function getChannelMeta(channel) {
  if (channel === 'WHATSAPP') {
    return { label: 'WhatsApp', bg: 'bg-emerald-100 text-emerald-700', pill: 'bg-emerald-50 text-emerald-700', Icon: MessageCircle };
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
      } yet. Free-form replies are restricted until they reply (use Call).`,
    };
  }
  const diffMs = 24 * 60 * 60 * 1000 - (Date.now() - new Date(conv.lastInboundAt).getTime());
  if (diffMs <= 0) {
    return {
      active: false,
      label: `24-hour Meta reply window expired — Free-form ${
        conv.channel === 'WHATSAPP' ? 'WhatsApp' : 'Messenger'
      } replies are blocked after 24h of the customer's last message. Use an approved template or Call.`,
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
  const canViewInbox = hasAnyPermission(currentUser, ['inbox.view', 'inbox.reply']);
  const canReply = hasPermission(currentUser, 'inbox.reply');
  const canAssignTransfer = hasPermission(currentUser, 'inbox.assign_transfer');
  const canToggleAiHandover = hasPermission(currentUser, 'ai.toggle_handover');
  const canManageConversation = canReply || canAssignTransfer || canToggleAiHandover;
  const canSettings = hasAnyPermission(currentUser, [
    'inbox.channels_config',
    'inbox.quick_replies_manage',
    'ai.training_manage',
    'ai.provider_config',
    'settings.sms_email',
    'pbx.config',
  ]);

  const [channelFilter, setChannelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('OPEN');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 250);

  const [activeConvId, setActiveConvId] = useState(null);
  const [mobileView, setMobileView] = useState('list'); // 'list' | 'chat' | 'info' (mobile <lg only)
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [streamConnected, setStreamConnected] = useState(false);

  const [linkQuery, setLinkQuery] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [productResults, setProductResults] = useState([]);
  const [searchingProducts, setSearchingProducts] = useState(false);
  const [attachedProducts, setAttachedProducts] = useState([]);
  const [attachedButtons, setAttachedButtons] = useState([]);
  const [customBtnLabel, setCustomBtnLabel] = useState('');
  const [customBtnUrl, setCustomBtnUrl] = useState('');
  const debouncedProductSearch = useDebouncedValue(productSearch, 300);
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
    enabled: canSettings || canViewInbox,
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

  useEffect(() => {
    if (!pickerOpen) return undefined;
    let active = true;
    setSearchingProducts(true);
    apiClient
      .get('/products', {
        params: {
          limit: 12,
          inStock: 'false',
          ...(debouncedProductSearch.trim() ? { q: debouncedProductSearch.trim() } : {}),
        },
      })
      .then(({ data }) => {
        if (!active) return;
        const rows = data?.data?.products || data?.data?.items || data?.data || [];
        setProductResults(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (active) setProductResults([]);
      })
      .finally(() => {
        if (active) setSearchingProducts(false);
      });
    return () => {
      active = false;
    };
  }, [pickerOpen, debouncedProductSearch]);

  const attachProductCard = (p) => {
    const imgs = Array.isArray(p?.images) ? p.images : [];
    const primary = imgs.find((i) => i?.isPrimary && i?.url) || imgs.find((i) => i?.url);
    const regularPrice = Number(p?.basePrice ?? p?.price ?? 0);
    const salePrice =
      p?.discountPrice && Number(p.discountPrice) > 0 && Number(p.discountPrice) < regularPrice
        ? Number(p.discountPrice)
        : regularPrice;
    const stock =
      Array.isArray(p?.variants) && p.variants.length > 0
        ? p.variants.reduce((sum, v) => sum + (Number(v?.stock) || 0), 0)
        : Number(p?.totalStock ?? 0);
    const card = {
      productId: String(p._id || ''),
      title: p.title,
      slug: p.slug || '',
      price: salePrice,
      regularPrice,
      stock,
      isPreOrder: Boolean(p.isPreOrder),
      allowBackorder: Boolean(p.allowBackorder),
      imageUrl: primary?.url || '',
      url: p.slug ? `/product/${p.slug}` : '/shop',
    };
    setAttachedProducts((prev) => {
      if (prev.some((x) => x.slug && x.slug === card.slug)) {
        return prev.filter((x) => x.slug !== card.slug);
      }
      if (prev.length >= 5) {
        toast.error('সর্বোচ্চ ৫টি প্রোডাক্ট একসাথে পাঠানো যাবে');
        return prev;
      }
      return [...prev, card];
    });
  };

  const addActionButton = (label, url) => {
    const cleanLabel = String(label || '').trim();
    const cleanUrl = String(url || '').trim();
    if (!cleanLabel || !cleanUrl) {
      toast.error('Enter both button label and URL');
      return;
    }
    if (!(cleanUrl.startsWith('/') || /^https?:\/\//i.test(cleanUrl))) {
      toast.error('URL must start with / or https://');
      return;
    }
    setAttachedButtons((prev) =>
      prev.some((b) => b.url === cleanUrl && b.label === cleanLabel)
        ? prev
        : [...prev, { label: cleanLabel, url: cleanUrl }].slice(0, 4)
    );
    setCustomBtnLabel('');
    setCustomBtnUrl('');
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (
      !activeConvId ||
      (!replyText.trim() && attachedProducts.length === 0 && attachedButtons.length === 0)
    ) {
      return;
    }
    setSending(true);
    try {
      const res = await adminApi.replyToInbox(activeConvId, {
        text:
          replyText.trim() ||
          (attachedProducts.length > 0 ? 'আপনার জন্য প্রোডাক্ট সাজেশন:' : 'প্রয়োজনীয় লিংক:'),
        suggestedProducts: attachedProducts,
        actionButtons: attachedButtons,
      });
      setReplyText('');
      setAttachedProducts([]);
      setAttachedButtons([]);
      setPickerOpen(false);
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

  return (
    <div className="min-w-0 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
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
          <p className="mt-0.5 text-xs text-slate-500">
            {stats.unreadTotal} unread · {stats.whatsappOpen} WhatsApp open · {stats.messengerOpen}{' '}
            Messenger open
          </p>
        </div>

        {canSettings && (
          <Link
            to="/admin/inbox/settings"
            aria-label="Channel Settings"
            title="Channel Settings"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white transition hover:bg-indigo-600"
          >
            <Settings className="h-4 w-4" />
          </Link>
        )}
      </div>

      {/* 3-Pane Workspace (native tab-style chat switcher on mobile <lg) */}
      <div className="grid h-[calc(100dvh-13.5rem)] min-h-[300px] overflow-hidden rounded-2xl border border-slate-200 bg-white sm:min-h-[460px] lg:h-[72vh] lg:min-h-[540px] lg:grid-cols-12">
        {/* Pane 1: Conversations List */}
        <div
          className={`${
            mobileView === 'list' ? 'flex' : 'hidden lg:flex'
          } min-h-0 min-w-0 flex-col border-slate-200 lg:col-span-4 lg:border-r xl:col-span-3`}
        >
          <div className="shrink-0 space-y-2.5 border-b border-slate-100 p-3">
            <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-slate-100/80 p-1">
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
                No conversations yet. Connect Meta Webhook to start receiving messages.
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
                  {canManageConversation && (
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
                          {Array.isArray(m.suggestedProducts) && m.suggestedProducts.length > 0 && (
                            <div className="mt-2 space-y-1.5">
                              {m.suggestedProducts.map((p, idx) => (
                                <div
                                  key={`${p.slug || idx}-${idx}`}
                                  className="flex items-center gap-2 rounded-xl bg-white/95 p-1.5 text-slate-900"
                                >
                                  {p.imageUrl ? (
                                    <img
                                      src={p.imageUrl}
                                      alt={p.title}
                                      className="h-9 w-9 shrink-0 rounded-lg object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                                      <Package className="h-4 w-4" />
                                    </div>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-[10px] font-semibold">{p.title}</p>
                                    <p className="text-[10px] font-bold text-indigo-700">
                                      ৳{Number(p.price || 0).toLocaleString()} ·{' '}
                                      {Number(p.stock) > 0 ? `Stock: ${p.stock}` : 'Out of stock'}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                          {Array.isArray(m.actionButtons) && m.actionButtons.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {m.actionButtons.map((b, idx) => (
                                <span
                                  key={`${b.url}-${idx}`}
                                  className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-indigo-700"
                                >
                                  {b.label}
                                  <ArrowUpRight className="h-2.5 w-2.5" />
                                </span>
                              ))}
                            </div>
                          )}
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
              {canReply && (
                <div className="shrink-0 space-y-2 border-t border-slate-200 bg-white p-2.5 sm:p-3">
                  {quickReplies.length > 0 && (
                    <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                      {quickReplies.map((qr) => (
                        <button
                          key={qr.id}
                          type="button"
                          onClick={() => setReplyText(qr.text)}
                          className="min-h-[32px] shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          {qr.title}
                        </button>
                      ))}
                    </div>
                  )}
                  {pickerOpen && (
                    <div className="max-h-[42dvh] space-y-3 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          সিঙ্গেল বা মাল্টিপল প্রোডাক্ট ও লিংক বাটন ({attachedProducts.length}/5)
                        </span>
                        <button
                          type="button"
                          onClick={() => setPickerOpen(false)}
                          className="rounded-full p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        <div className="relative">
                          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <input
                            value={productSearch}
                            onChange={(e) => setProductSearch(e.target.value)}
                            placeholder="Search product name or SKU..."
                            className="h-9 w-full rounded-xl border border-slate-200 bg-white pr-8 pl-8 text-xs outline-none focus:border-indigo-500"
                          />
                          {productSearch && (
                            <button
                              type="button"
                              onClick={() => setProductSearch('')}
                              aria-label="Clear search"
                              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        {searchingProducts ? (
                          <p className="py-6 text-center text-xs text-slate-400">Searching products...</p>
                        ) : productResults.length > 0 ? (
                          <div className="grid max-h-[180px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:max-h-[320px] sm:grid-cols-3">
                            {productResults.map((p) => {
                              const imgs = Array.isArray(p?.images) ? p.images : [];
                              const primary =
                                imgs.find((i) => i?.isPrimary && i?.url) || imgs.find((i) => i?.url);
                              const stock =
                                Array.isArray(p?.variants) && p.variants.length > 0
                                  ? p.variants.reduce((s, v) => s + (Number(v?.stock) || 0), 0)
                                  : Number(p?.totalStock ?? 0);
                              const isSelected = attachedProducts.some(
                                (x) => x.slug && x.slug === p.slug
                              );
                              return (
                                <button
                                  key={p._id}
                                  type="button"
                                  onClick={() => attachProductCard(p)}
                                  className={`group flex flex-col overflow-hidden rounded-2xl border bg-white text-left transition ${
                                    isSelected
                                      ? 'border-indigo-600 ring-2 ring-indigo-500/20 shadow-sm'
                                      : 'border-slate-200 hover:border-indigo-400 hover:shadow-xs'
                                  }`}
                                >
                                  <div className="relative h-28 w-full overflow-hidden bg-slate-100">
                                    {primary?.url ? (
                                      <img
                                        src={primary.url}
                                        alt={p.title}
                                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                      />
                                    ) : (
                                      <div className="flex h-full w-full items-center justify-center text-slate-400">
                                        <Package className="h-7 w-7" />
                                      </div>
                                    )}
                                    <span
                                      className={`absolute top-1.5 left-1.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold shadow-xs ${
                                        stock > 0
                                          ? 'bg-emerald-600 text-white'
                                          : 'bg-rose-600 text-white'
                                      }`}
                                    >
                                      {stock > 0 ? `Stock ${stock}` : 'Out'}
                                    </span>
                                    <span
                                      className={`absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full shadow-xs ${
                                        isSelected
                                          ? 'bg-indigo-600 text-white'
                                          : 'bg-white/90 text-slate-500'
                                      }`}
                                    >
                                      {isSelected ? (
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                      ) : (
                                        <Plus className="h-3.5 w-3.5" />
                                      )}
                                    </span>
                                  </div>
                                  <div className="flex flex-1 flex-col justify-between gap-1 p-2">
                                    <p className="line-clamp-2 text-[11px] font-semibold leading-snug text-slate-800">
                                      {p.title}
                                    </p>
                                    <p className="text-[11px] font-bold text-indigo-700">
                                      ৳{Number(p.discountPrice || p.basePrice || 0).toLocaleString()}
                                    </p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="py-5 text-center text-xs text-slate-400">
                            No matching products found
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5 border-t border-slate-200 pt-2">
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { label: 'সব প্রোডাক্ট দেখুন', url: '/shop' },
                            { label: 'অর্ডার ট্র্যাক করুন', url: '/track-order' },
                            { label: 'কার্ট দেখুন', url: '/cart' },
                            { label: 'চেকআউট করুন', url: '/checkout' },
                          ].map((q) => (
                            <button
                              key={q.url}
                              type="button"
                              onClick={() => addActionButton(q.label, q.url)}
                              className="rounded-full border border-indigo-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-50"
                            >
                              + {q.label}
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <input
                            value={customBtnLabel}
                            onChange={(e) => setCustomBtnLabel(e.target.value)}
                            placeholder="Button label..."
                            className="h-8 min-w-[110px] flex-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px]"
                          />
                          <input
                            value={customBtnUrl}
                            onChange={(e) => setCustomBtnUrl(e.target.value)}
                            placeholder="/shop or https://..."
                            className="h-8 min-w-[130px] flex-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={() => addActionButton(customBtnLabel, customBtnUrl)}
                            className="h-8 rounded-lg bg-indigo-600 px-3 text-[11px] font-semibold text-white hover:bg-indigo-700"
                          >
                            যুক্ত করুন
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {(attachedProducts.length > 0 || attachedButtons.length > 0) && (
                    <div className="flex flex-wrap gap-1.5">
                      {attachedProducts.map((p, idx) => (
                        <span
                          key={`${p.slug}-${idx}`}
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-800"
                        >
                          <Package className="h-3 w-3" />
                          <span className="max-w-[120px] truncate">{p.title}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setAttachedProducts((prev) => prev.filter((_, i) => i !== idx))
                            }
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                      {attachedButtons.map((b, idx) => (
                        <span
                          key={`${b.url}-${idx}`}
                          className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold text-indigo-800"
                        >
                          <Link2 className="h-3 w-3" />
                          <span>{b.label}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setAttachedButtons((prev) => prev.filter((_, i) => i !== idx))
                            }
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <form onSubmit={handleSendReply} className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPickerOpen((o) => !o)}
                      title="Attach product card or link button"
                      className={`inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border px-3 text-xs font-semibold transition ${
                        pickerOpen
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Package className="h-4 w-4" />
                    </button>
                    <input
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={`Reply via ${getChannelMeta(activeConv.channel).label}...`}
                      className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs outline-none focus:border-indigo-500 focus:bg-white"
                    />
                    <button
                      type="submit"
                      disabled={
                        sending ||
                        (!replyText.trim() &&
                          attachedProducts.length === 0 &&
                          attachedButtons.length === 0)
                      }
                      className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-45 sm:px-4"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span className="hidden min-[380px]:inline">
                        {sending ? 'Sending...' : 'Send'}
                      </span>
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
                    <OrderStatusBadge status={ord.orderStatus} />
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
              {(canAssignTransfer || canReply) && (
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
