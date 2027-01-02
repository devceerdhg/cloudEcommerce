import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Loader2,
  Maximize2,
  MessageCircle,
  Minimize2,
  Package,
  Paperclip,
  Phone,
  Send,
  X,
} from 'lucide-react';
import { apiClient } from '../../api/axios';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { HIMU_NAME, getHimuAvatarUrl } from '../../utils/himuAvatars';
import { isStorefrontModuleEnabled } from '../../utils/storefrontModules';

const QUICK_TOPICS = [
  'ডেলিভারি চার্জ ও সময় কত?',
  'ক্যাশ অন ডেলিভারি আছে কি?',
  'রিটার্ন ও এক্সচেঞ্জ পলিসি',
];

const SESSION_KEY = 'shopbd_webchat_session_v1';
const LAST_SEEN_OUTBOUND_KEY = 'shopbd_webchat_last_seen_id_v1';
const BEHAVIOR_KEY = 'shopbd_himu_behavior_v1';
const NUDGE_KEY = 'shopbd_himu_nudge_v1';
const MAX_NUDGES_PER_SESSION = 3;
const BASE_WIDTH = 340;
const MAX_WIDTH = 440;
const BASE_MSG_HEIGHT = 256;
const MAX_MSG_HEIGHT = 384; // 1.5x of 256px (+1/2 height)

function readJsonStorage(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key, value) {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function getCleanProductTitle() {
  if (typeof document === 'undefined') return '';
  const h1 = document.querySelector('h1')?.textContent?.trim();
  if (h1 && h1.length > 2 && h1.length < 140) return h1;
  return String(document.title || '')
    .split('|')[0]
    .split('—')[0]
    .split('-')[0]
    .trim()
    .slice(0, 120);
}

function getInitials(name = '') {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function ChatProductLink({ url, onInternalClick, className, children }) {
  const isInternal = String(url || '').startsWith('/');
  if (isInternal) {
    return (
      <Link to={url} onClick={onInternalClick} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={url} target="_blank" rel="noreferrer" className={className}>
      {children}
    </a>
  );
}

function ChatProductShowcase({ products = [], browseUrl = '/shop', onNavigate }) {
  const trackRef = useRef(null);
  const items = Array.isArray(products) ? products.slice(0, 5) : [];
  if (items.length === 0) return null;

  const renderStockBadge = (prod) => {
    const inStock = Number(prod.stock) > 0;
    return (
      <span
        className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
          inStock
            ? 'bg-emerald-50 text-emerald-700'
            : prod.isPreOrder
              ? 'bg-amber-50 text-amber-700'
              : 'bg-rose-50 text-rose-700'
        }`}
      >
        {inStock ? 'স্টকে আছে' : prod.isPreOrder ? 'প্রি-অর্ডার' : 'স্টক আউট'}
      </span>
    );
  };

  // Single large featured product card
  if (items.length === 1) {
    const prod = items[0];
    const hasDiscount = Number(prod.regularPrice) > Number(prod.price) && Number(prod.price) > 0;
    return (
      <div className="mt-2 w-full max-w-[260px]">
        <ChatProductLink
          url={prod.url}
          onInternalClick={onNavigate}
          className="group block overflow-hidden rounded-2xl border border-[#E5C7D0] bg-white shadow-sm transition hover:shadow-md"
        >
          <div className="relative h-44 w-full overflow-hidden bg-canvas">
            {prod.imageUrl ? (
              <img
                src={prod.imageUrl}
                alt={prod.title}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-ink/30">
                <Package className="h-10 w-10" />
              </div>
            )}
            <div className="absolute top-2 left-2">{renderStockBadge(prod)}</div>
          </div>
          <div className="space-y-2 p-3">
            <p className="line-clamp-2 text-xs font-semibold leading-snug text-ink">
              {prod.title}
            </p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm font-bold text-rose-deep">
                ৳{Number(prod.price || 0).toLocaleString()}
              </span>
              {hasDiscount && (
                <span className="text-[11px] text-ink/40 line-through">
                  ৳{Number(prod.regularPrice).toLocaleString()}
                </span>
              )}
            </div>
            <span className="flex w-full items-center justify-center gap-1 rounded-xl bg-rose-brand py-2 text-[11px] font-bold text-white transition group-hover:bg-rose-deep">
              বিস্তারিত দেখুন
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </ChatProductLink>
      </div>
    );
  }

  // Multiple products (2-5): Horizontal swipeable carousel + "আরো দেখুন" card
  const scrollByCards = (dir) => {
    trackRef.current?.scrollBy({ left: dir * 204, behavior: 'smooth' });
  };

  return (
    <div className="relative mt-2 w-full max-w-[290px] sm:max-w-[330px]">
      <button
        type="button"
        onClick={() => scrollByCards(-1)}
        aria-label="Previous products"
        className="absolute top-1/2 -left-2 z-10 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white text-ink shadow-md transition hover:bg-rose-tint md:flex"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => scrollByCards(1)}
        aria-label="Next products"
        className="absolute top-1/2 -right-2 z-10 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white text-ink shadow-md transition hover:bg-rose-tint md:flex"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      <div
        ref={trackRef}
        className="no-scrollbar flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1.5"
      >
        {items.map((prod, pIdx) => {
          const hasDiscount =
            Number(prod.regularPrice) > Number(prod.price) && Number(prod.price) > 0;
          return (
            <ChatProductLink
              key={`${prod.slug || pIdx}-${pIdx}`}
              url={prod.url}
              onInternalClick={onNavigate}
              className="group flex w-[186px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-[#E5C7D0] bg-white shadow-xs transition hover:shadow-md"
            >
              <div className="relative h-32 w-full overflow-hidden bg-canvas">
                {prod.imageUrl ? (
                  <img
                    src={prod.imageUrl}
                    alt={prod.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-ink/30">
                    <Package className="h-8 w-8" />
                  </div>
                )}
                <div className="absolute top-1.5 left-1.5">{renderStockBadge(prod)}</div>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-1.5 p-2.5">
                <p className="line-clamp-2 text-[11px] font-semibold leading-snug text-ink">
                  {prod.title}
                </p>
                <div className="space-y-1.5">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xs font-bold text-rose-deep">
                      ৳{Number(prod.price || 0).toLocaleString()}
                    </span>
                    {hasDiscount && (
                      <span className="text-[10px] text-ink/40 line-through">
                        ৳{Number(prod.regularPrice).toLocaleString()}
                      </span>
                    )}
                  </div>
                  <span className="flex w-full items-center justify-center gap-1 rounded-lg bg-rose-tint py-1.5 text-[10px] font-bold text-rose-deep transition group-hover:bg-rose-brand group-hover:text-white">
                    দেখুন
                    <ArrowUpRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            </ChatProductLink>
          );
        })}

        {/* Browse More Card */}
        <ChatProductLink
          url={browseUrl || '/shop'}
          onInternalClick={onNavigate}
          className="flex w-[142px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-rose-brand/60 bg-rose-tint/45 p-3 text-center transition hover:bg-rose-tint"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-rose-deep shadow-xs">
            <ArrowUpRight className="h-5 w-5" />
          </span>
          <span className="text-xs font-bold text-rose-deep">আরো দেখুন</span>
          <span className="text-[10px] text-ink/65">সব কালেকশন ব্রাউজ করুন</span>
        </ChatProductLink>
      </div>
    </div>
  );
}

function buildProactiveNudge({ pathname, storeName, productTitle, cartCount, alreadyIntroduced = false }) {
  const intro = alreadyIntroduced ? '' : `আসসালামু আলাইকুম! আমি ${storeName} থেকে ${HIMU_NAME} বলছি। `;
  if (pathname.startsWith('/product/')) {
    return {
      key: `product:${pathname}`,
      delayMs: 25000,
      text: productTitle
        ? `${intro}"${productTitle.slice(0, 42)}" নিয়ে কোনো প্রশ্ন বা সাইজ/স্টক সম্পর্কে জানতে চান?`
        : `${intro}এই প্রোডাক্টটি নিয়ে কোনো প্রশ্ন আছে কি?`,
    };
  }
  if (pathname.startsWith('/cart') || pathname.startsWith('/checkout')) {
    return {
      key: 'cart-checkout',
      delayMs: 35000,
      text:
        cartCount > 0
          ? `আপনার কার্টে ${cartCount}টি পণ্য রয়েছে। অর্ডার কনফার্ম করতে বা ডেলিভারি চার্জ সম্পর্কে জানতে আমাকে লিখতে পারেন!`
          : `অর্ডার করতে কোনো সাহায্য লাগলে আমাকে জানান, আমি এখানে আছি।`,
    };
  }
  if (pathname.startsWith('/shop') || pathname.startsWith('/category')) {
    return {
      key: `browse:${pathname}`,
      delayMs: 35000,
      text: `${intro}পছন্দের ডিজাইন বা বাজেট অনুযায়ী কিছু খুঁজে পেতে সাহায্য করব?`,
    };
  }
  return {
    key: 'home-welcome',
    delayMs: 45000,
    text: `${intro}আপনাকে কীভাবে সাহায্য করতে পারি?`,
  };
}

function generateWebchatSessionId() {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`.slice(0, 32);
  return `wc_${rand}`;
}

function getOrCreateChatSessionId() {
  if (typeof window === 'undefined') return 'ssr';
  let id = localStorage.getItem(SESSION_KEY);
  if (!id || id.length < 12) {
    id = generateWebchatSessionId();
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

function formatBytes(bytes = 0) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function playChatReplySound() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [
      { freq: 880, start: 0, duration: 0.16, peak: 0.08 }, // A5
      { freq: 1174.66, start: 0.09, duration: 0.24, peak: 0.07 }, // D6
    ];

    notes.forEach(({ freq, start, duration, peak }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(peak, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    });

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    // Ignore autoplay / audio restrictions
  }
}

async function compressImageBeforeUpload(file) {
  if (!file || !file.type.startsWith('image/')) return file;
  try {
    const imgUrl = URL.createObjectURL(file);
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = imgUrl;
    });
    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round((img.width || 1) * scale));
    const height = Math.max(1, Math.round((img.height || 1) * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);
    URL.revokeObjectURL(imgUrl);

    const blob = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/webp', 0.72)
    );
    if (blob && blob.size < file.size) {
      return new File([blob], file.name.replace(/\.[^.]+$/, '.webp'), { type: 'image/webp' });
    }
    return file;
  } catch {
    return file;
  }
}

export function FloatingSupportWidget() {
  const inboxEnabled = isStorefrontModuleEnabled('omnichannel_inbox');
  const supportPhone = useAdminMockStore(
    (s) => s.generalSettings?.supportPhone || '+880 1700-000000'
  );
  const storeName = useAdminMockStore((s) => s.generalSettings?.storeName || 'Maison Rose');
  const user = useAuthStore((s) => s.user);
  const isCartDrawerOpen = useCartStore((s) => s.isDrawerOpen);
  const cartItems = useCartStore((s) => s.items);
  const location = useLocation();

  const cartCount = Array.isArray(cartItems)
    ? cartItems.reduce((sum, item) => sum + (Number(item?.quantity) || 1), 0)
    : 0;
  const cartTotal = Array.isArray(cartItems)
    ? cartItems.reduce(
        (sum, item) =>
          sum + (Number(item?.price ?? item?.product?.price) || 0) * (Number(item?.quantity) || 1),
        0
      )
    : 0;

  const welcomeMessage = `আসসালামু আলাইকুম! আমি ${storeName} থেকে ${HIMU_NAME} বলছি। আপনাকে কীভাবে সাহায্য করতে পারি?`;

  const [chatOpen, setChatOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [attachment, setAttachment] = useState(null);
  const [himuAvatarId, setHimuAvatarId] = useState('himu-1');
  const [aiChatEnabled, setAiChatEnabled] = useState(false);
  const [activeAgents, setActiveAgents] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [incomingAlert, setIncomingAlert] = useState(null);
  const [proactiveNudge, setProactiveNudge] = useState(null);
  const [sessionId] = useState(() => getOrCreateChatSessionId());
  const [boxSize, setBoxSize] = useState({ width: BASE_WIDTH, msgHeight: BASE_MSG_HEIGHT });
  const [mobileFullscreen, setMobileFullscreen] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [mobileViewport, setMobileViewport] = useState({ height: null, offsetTop: 0 });
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'bot',
      senderName: HIMU_NAME,
      senderAvatar: '',
      isHumanAgent: false,
      text: welcomeMessage,
    },
  ]);

  const listRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastBotCountRef = useRef(0);
  const chatOpenRef = useRef(chatOpen);
  chatOpenRef.current = chatOpen;
  const behaviorRef = useRef(readJsonStorage(BEHAVIOR_KEY, { recentProducts: [], visitedPaths: [] }));
  const himuAvatarUrl = getHimuAvatarUrl(himuAvatarId);

  const getLastSeenOutboundId = () => {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem(LAST_SEEN_OUTBOUND_KEY) || '';
  };

  const setLastSeenOutboundId = (id) => {
    if (typeof window === 'undefined' || !id) return;
    try {
      localStorage.setItem(LAST_SEEN_OUTBOUND_KEY, String(id));
    } catch {
      // ignore storage errors
    }
  };

  // Track browsing behavior in sessionStorage + schedule polite Bangla proactive nudges
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const pathname = location.pathname || '/';
    const isProductPage = pathname.startsWith('/product/');
    const state = readJsonStorage(BEHAVIOR_KEY, { recentProducts: [], visitedPaths: [] });
    const visitedPaths = Array.from(new Set([pathname, ...(state.visitedPaths || [])])).slice(0, 12);

    let showTimer = null;
    const captureTimer = setTimeout(() => {
      const productTitle = isProductPage ? getCleanProductTitle() : '';
      const recentProducts = productTitle
        ? Array.from(new Set([productTitle, ...(state.recentProducts || [])])).slice(0, 5)
        : state.recentProducts || [];

      const nextBehavior = {
        currentPath: pathname,
        currentProductTitle: productTitle,
        recentProducts,
        visitedPaths,
      };
      behaviorRef.current = nextBehavior;
      writeJsonStorage(BEHAVIOR_KEY, nextBehavior);

      if (!aiChatEnabled || chatOpen) return;
      const nudgeState = readJsonStorage(NUDGE_KEY, { count: 0, shownKeys: [], dismissed: false });
      if (nudgeState.dismissed || nudgeState.count >= MAX_NUDGES_PER_SESSION) return;

      const alreadyIntroduced =
        (nudgeState.count || 0) > 0 || lastBotCountRef.current > 0;
      const candidate = buildProactiveNudge({
        pathname,
        storeName,
        productTitle,
        cartCount,
        alreadyIntroduced,
      });
      if (nudgeState.shownKeys?.includes(candidate.key)) return;

      showTimer = setTimeout(() => {
        const latest = readJsonStorage(NUDGE_KEY, { count: 0, shownKeys: [], dismissed: false });
        if (latest.dismissed || latest.count >= MAX_NUDGES_PER_SESSION) return;
        if (latest.shownKeys?.includes(candidate.key)) return;
        setProactiveNudge(candidate.text);
        writeJsonStorage(NUDGE_KEY, {
          count: (latest.count || 0) + 1,
          shownKeys: [...(latest.shownKeys || []), candidate.key],
          dismissed: false,
        });
      }, candidate.delayMs);
    }, 900);

    return () => {
      clearTimeout(captureTimer);
      if (showTimer) clearTimeout(showTimer);
    };
  }, [location.pathname, storeName, cartCount, chatOpen, aiChatEnabled]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const syncViewport = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile && window.visualViewport) {
        setMobileViewport({
          height: window.visualViewport.height,
          offsetTop: window.visualViewport.offsetTop || 0,
        });
      } else {
        setMobileViewport({ height: null, offsetTop: 0 });
      }
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    window.visualViewport?.addEventListener('resize', syncViewport);
    window.visualViewport?.addEventListener('scroll', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.visualViewport?.removeEventListener('resize', syncViewport);
      window.visualViewport?.removeEventListener('scroll', syncViewport);
    };
  }, []);

  useEffect(() => {
    if (!chatOpen || !isMobile || !mobileFullscreen || typeof document === 'undefined') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [chatOpen, isMobile, mobileFullscreen]);

  // Poll history continuously (both open and closed) so admin replies trigger sound, badge & popup
  useEffect(() => {
    if (!inboxEnabled) return undefined;
    let active = true;

    const loadHistory = async () => {
      try {
        const { data } = await apiClient.get('/inbox/webchat/history', {
          params: { sessionId },
        });
        if (!active) return;
        const payload = data?.data;
        if (payload?.sessionReset) {
          localStorage.setItem(SESSION_KEY, generateWebchatSessionId());
        }
        if (payload?.himuAvatarId) {
          setHimuAvatarId(payload.himuAvatarId);
        }
        if (typeof payload?.aiChatEnabled === 'boolean') {
          setAiChatEnabled(payload.aiChatEnabled);
          if (!payload.aiChatEnabled) {
            setProactiveNudge(null);
          }
        }
        if (Array.isArray(payload?.activeAgents)) {
          setActiveAgents(payload.activeAgents);
        }
        if (Array.isArray(payload?.messages) && payload.messages.length > 0) {
          const outboundMsgs = payload.messages.filter((m) => m.direction !== 'INBOUND');
          const outboundCount = outboundMsgs.length;
          const latestOutbound = outboundMsgs[outboundMsgs.length - 1];
          const latestId = latestOutbound?._id ? String(latestOutbound._id) : '';
          const lastSeenId = getLastSeenOutboundId();

          // On first ever fetch for this browser, baseline silently so old history doesn't spam
          if (!lastSeenId && latestId && lastBotCountRef.current === 0 && !chatOpenRef.current) {
            setLastSeenOutboundId(latestId);
            lastBotCountRef.current = outboundCount;
          } else if (outboundCount > lastBotCountRef.current && latestId && latestId !== lastSeenId) {
            playChatReplySound();
            if (!chatOpenRef.current) {
              const lastSeenIdx = lastSeenId
                ? outboundMsgs.findIndex((m) => String(m._id) === lastSeenId)
                : -1;
              const newCount =
                lastSeenIdx >= 0 ? Math.max(1, outboundMsgs.length - 1 - lastSeenIdx) : 1;
              setUnreadCount(newCount);
              setProactiveNudge(null);
              setIncomingAlert({
                senderName: latestOutbound.senderName || HIMU_NAME,
                senderAvatar: latestOutbound.isHumanAgent ? latestOutbound.senderAvatar || '' : '',
                isHumanAgent: Boolean(latestOutbound.isHumanAgent),
                text:
                  latestOutbound.text && latestOutbound.text !== '[Attachment]'
                    ? latestOutbound.text
                    : 'একটি ফাইল/ছবি পাঠিয়েছেন',
              });
            } else {
              setLastSeenOutboundId(latestId);
              setUnreadCount(0);
              setIncomingAlert(null);
            }
            lastBotCountRef.current = outboundCount;
          } else if (chatOpenRef.current && latestId) {
            setLastSeenOutboundId(latestId);
            setUnreadCount(0);
            setIncomingAlert(null);
            lastBotCountRef.current = outboundCount;
          } else {
            lastBotCountRef.current = outboundCount;
          }

          setMessages([
            {
              id: 'welcome',
              sender: 'bot',
              senderName: HIMU_NAME,
              senderAvatar: '',
              isHumanAgent: false,
              text: welcomeMessage,
            },
            ...payload.messages.map((m, idx) => ({
              id: m._id || `h-${idx}`,
              sender: m.direction === 'INBOUND' ? 'user' : 'bot',
              text: m.text,
              mediaUrl: m.mediaUrl || '',
              senderName: m.senderName || HIMU_NAME,
              senderAvatar: m.senderAvatar || '',
              isHumanAgent: Boolean(m.isHumanAgent),
              suggestedProducts: Array.isArray(m.suggestedProducts) ? m.suggestedProducts : [],
              actionButtons: Array.isArray(m.actionButtons) ? m.actionButtons : [],
            })),
          ]);
        }
      } catch {
        // Keep local messages if history fetch fails
      }
    };

    loadHistory();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadHistory();
      }
    }, chatOpen ? 7000 : 10000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadHistory();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [chatOpen, sessionId, welcomeMessage]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, sending, chatOpen, attachment]);

  if (typeof document === 'undefined') return null;

  const cleanPhone = supportPhone.replace(/[^\d+]/g, '');

  const startResize = (mode) => (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = boxSize.width;
    const startMsgHeight = boxSize.msgHeight;

    const onMove = (ev) => {
      const dx = mode === 'top' ? 0 : startX - ev.clientX;
      const dy = mode === 'left' ? 0 : startY - ev.clientY;
      setBoxSize({
        width: mode === 'top' ? startWidth : Math.min(MAX_WIDTH, Math.max(320, startWidth + dx)),
        msgHeight:
          mode === 'left'
            ? startMsgHeight
            : Math.min(MAX_MSG_HEIGHT, Math.max(220, startMsgHeight + dy)),
      });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    try {
      const prepared = await compressImageBeforeUpload(file);
      const formData = new FormData();
      formData.append('sessionId', getOrCreateChatSessionId());
      formData.append('file', prepared);
      const { data } = await apiClient.post('/inbox/webchat/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploaded = data?.data;
      if (uploaded?.url) {
        setAttachment({
          url: uploaded.url,
          format: uploaded.format || 'webp',
          size: uploaded.size || prepared.size,
          name: uploaded.name || file.name,
        });
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'bot',
          text: 'Could not upload that file. Please try an image (JPG, PNG, WebP, GIF) under 5MB.',
        },
      ]);
    } finally {
      setUploading(false);
    }
  };

  const sendMessage = async (text) => {
    const trimmed = text.trim();
    const mediaUrl = attachment?.url || '';
    if ((!trimmed && !mediaUrl) || sending || uploading) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      mediaUrl,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setAttachment(null);
    setSending(true);

    try {
      const { data } = await apiClient.post('/inbox/webchat/message', {
        sessionId,
        message: trimmed,
        mediaUrl,
        customerName: user?.name || 'Website Visitor',
        customerPhone: user?.phone || '',
        browsingContext: {
          currentPath: location.pathname || '/',
          currentProductTitle: behaviorRef.current?.currentProductTitle || '',
          recentProducts: behaviorRef.current?.recentProducts || [],
          cartCount,
          cartTotal,
        },
      });
      const resPayload = data?.data || {};
      if (resPayload.himuAvatarId) {
        setHimuAvatarId(resPayload.himuAvatarId);
      }
      lastBotCountRef.current += 1;
      playChatReplySound();
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          senderName: resPayload.senderName || HIMU_NAME,
          senderAvatar: resPayload.senderAvatar || '',
          isHumanAgent: Boolean(resPayload.isHumanAgent),
          suggestedProducts: Array.isArray(resPayload.suggestedProducts)
            ? resPayload.suggestedProducts
            : [],
          actionButtons: Array.isArray(resPayload.actionButtons) ? resPayload.actionButtons : [],
          text:
            resPayload.reply ||
            'আপনার মেসেজটি পেয়েছি। আমাদের সাপোর্ট টিম খুব শিগগিরই এখানে রিপ্লাই দেবেন।',
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          senderName: HIMU_NAME,
          senderAvatar: '',
          isHumanAgent: false,
          text: 'আপনার মেসেজটি পেয়েছি। আমাদের সাপোর্ট টিম খুব শিগগিরই এখানে রিপ্লাই দেবেন।',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const isMobileFull = isMobile && mobileFullscreen;
  const mobileStyle =
    isMobileFull && mobileViewport.height
      ? {
          top: `${mobileViewport.offsetTop}px`,
          height: `${mobileViewport.height}px`,
        }
      : undefined;

  const syncNudgeToInbox = async (nudgeText) => {
    const cleanText = String(nudgeText || '').trim();
    if (!cleanText) return;
    setMessages((prev) => {
      if (prev.some((m) => m.sender === 'bot' && m.text === cleanText)) return prev;
      return [
        ...prev,
        {
          id: `nudge-${Date.now()}`,
          sender: 'bot',
          senderName: HIMU_NAME,
          senderAvatar: '',
          isHumanAgent: false,
          text: cleanText,
        },
      ];
    });
    try {
      await apiClient.post('/inbox/webchat/nudge', {
        sessionId,
        message: cleanText,
        customerName: user?.name || 'Website Visitor',
        customerPhone: user?.phone || '',
      });
    } catch {
      // non-fatal
    }
  };

  const handleOpenFromBubble = () => {
    const activeNudge = !incomingAlert ? proactiveNudge : null;
    setIncomingAlert(null);
    setProactiveNudge(null);
    setUnreadCount(0);
    setChatOpen(true);
    if (activeNudge) {
      syncNudgeToInbox(activeNudge);
    }
  };

  const handleChatWheel = (e) => {
    const listEl = listRef.current;
    if (listEl && listEl.contains(e.target) && listEl.scrollHeight > listEl.clientHeight) {
      const atTop = listEl.scrollTop <= 0 && e.deltaY < 0;
      const atBottom =
        listEl.scrollTop + listEl.clientHeight >= listEl.scrollHeight - 1 && e.deltaY > 0;
      if (atTop || atBottom) {
        e.preventDefault();
      }
      e.stopPropagation();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
  };

  if (!inboxEnabled) return null;

  return createPortal(
    <>
      {/* Chat Popover (Regular floating card on mobile first; expandable to fullscreen via header toggle) */}
      {chatOpen && (
        <div
          onWheel={handleChatWheel}
          style={isMobile ? mobileStyle : { width: `${boxSize.width}px` }}
          className={
            isMobileFull
              ? 'fixed inset-x-0 top-0 z-50 flex h-[100dvh] flex-col overflow-hidden overscroll-contain bg-white'
              : isMobile
                ? `animate-modal-pop fixed inset-x-3 z-50 flex h-[64vh] max-h-[520px] flex-col overflow-hidden overscroll-contain rounded-3xl border border-[#E5C7D0] bg-white shadow-[0_18px_40px_rgba(31,23,26,0.22)] ${
                    location.pathname.startsWith('/product/') ? 'bottom-[192px]' : 'bottom-[136px]'
                  }`
                : 'animate-modal-pop fixed bottom-24 right-6 z-50 flex flex-col overflow-hidden overscroll-contain rounded-3xl border border-[#E5C7D0] bg-white shadow-[0_18px_40px_rgba(31,23,26,0.18)]'
          }
        >
          {/* Invisible Resize Zones: Top-Left Corner, Left Border & Top Border (Desktop) */}
          {!isMobile && (
            <>
              <div
                onPointerDown={startResize('corner')}
                aria-label="Drag corner to resize chat window"
                className="absolute top-0 left-0 z-30 h-5 w-5 cursor-nwse-resize"
              />
              <div
                onPointerDown={startResize('left')}
                aria-label="Drag left edge to resize chat width"
                className="absolute top-5 bottom-0 left-0 z-20 w-2 cursor-ew-resize"
              />
              <div
                onPointerDown={startResize('top')}
                aria-label="Drag top edge to resize chat height"
                className="absolute top-0 right-0 left-5 z-20 h-2 cursor-ns-resize"
              />
            </>
          )}

          {/* Header with Stacked Avatars (Himu + active human support agents) */}
          <div className="flex shrink-0 items-center justify-between gap-2.5 bg-gradient-to-r from-rose-brand to-rose-deep px-4 py-3 text-white">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <div className="relative flex shrink-0 items-center -space-x-2.5">
                <img
                  src={himuAvatarUrl}
                  alt={HIMU_NAME}
                  className="relative z-10 h-9 w-9 rounded-full border-2 border-white/85 bg-white object-cover shadow-sm"
                />
                {activeAgents.slice(0, 2).map((agent, idx) =>
                  agent.avatar ? (
                    <img
                      key={agent.id || idx}
                      src={agent.avatar}
                      alt={agent.name || 'Support'}
                      style={{ zIndex: 9 - idx }}
                      className="relative h-9 w-9 rounded-full border-2 border-white/85 bg-white object-cover shadow-sm"
                    />
                  ) : (
                    <span
                      key={agent.id || idx}
                      style={{ zIndex: 9 - idx }}
                      className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/85 bg-rose-tint text-[11px] font-bold text-rose-deep shadow-sm"
                    >
                      {getInitials(agent.name)}
                    </span>
                  )
                )}
                <span className="absolute -right-0.5 bottom-0 z-20 h-2.5 w-2.5 rounded-full border-2 border-rose-deep bg-emerald-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-serif text-sm font-semibold">
                  {activeAgents.length > 0
                    ? `${HIMU_NAME} ও ${activeAgents[0].name}${
                        activeAgents.length > 1 ? ` +${activeAgents.length - 1}` : ''
                      }`
                    : HIMU_NAME}
                </p>
                <p className="truncate text-[11px] text-white/85">
                  {storeName} · অনলাইনে আছেন
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {cleanPhone && (
                <a
                  href={`tel:${cleanPhone}`}
                  aria-label={`Call ${supportPhone}`}
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-white/18 px-3 text-[11px] font-semibold text-white transition hover:bg-white/28"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>Call</span>
                </a>
              )}
              {isMobile && (
                <button
                  type="button"
                  onClick={() => setMobileFullscreen((f) => !f)}
                  aria-label={mobileFullscreen ? 'Exit fullscreen chat' : 'Open fullscreen chat'}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
                >
                  {mobileFullscreen ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setChatOpen(false);
                  setMobileFullscreen(false);
                }}
                aria-label="Close chat"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={listRef}
            style={isMobile ? undefined : { height: `${boxSize.msgHeight}px` }}
            className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain bg-canvas/60 p-3.5 text-xs md:flex-none"
          >
            {messages.map((msg, idx) => {
              const isUser = msg.sender === 'user';
              const prevMsg = idx > 0 ? messages[idx - 1] : null;
              const agentName = msg.senderName || HIMU_NAME;
              const showSenderMeta =
                !isUser &&
                (!prevMsg ||
                  prevMsg.sender === 'user' ||
                  (prevMsg.senderName || HIMU_NAME) !== agentName ||
                  Boolean(prevMsg.isHumanAgent) !== Boolean(msg.isHumanAgent));
              const avatarSrc = msg.isHumanAgent ? msg.senderAvatar || '' : himuAvatarUrl;

              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-6 shrink-0">
                      {showSenderMeta &&
                        (avatarSrc ? (
                          <img
                            src={avatarSrc}
                            alt={agentName}
                            className="h-6 w-6 rounded-full border border-line bg-white object-cover"
                          />
                        ) : (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-tint text-[9px] font-bold text-rose-deep">
                            {getInitials(agentName)}
                          </span>
                        ))}
                    </div>
                  )}
                  <div className={`max-w-[82%] ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
                    {showSenderMeta && (
                      <span className="mb-1 ml-1 text-[10px] font-semibold text-ink/60">
                        {agentName}
                      </span>
                    )}
                    <div
                      className={`w-full space-y-1.5 whitespace-pre-line rounded-2xl px-3.5 py-2 leading-relaxed ${
                        isUser
                          ? 'rounded-br-sm bg-ink text-canvas'
                          : 'rounded-bl-sm border border-line bg-white text-ink'
                      }`}
                    >
                      {msg.mediaUrl &&
                        (msg.mediaUrl.toLowerCase().endsWith('.pdf') ? (
                          <a
                            href={msg.mediaUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2 py-1 text-[11px] underline"
                          >
                            <FileText className="h-3.5 w-3.5" /> View PDF Attachment
                          </a>
                        ) : (
                          <a href={msg.mediaUrl} target="_blank" rel="noreferrer" className="block">
                            <img
                              src={msg.mediaUrl}
                              alt="Chat attachment"
                              className="max-h-40 w-full rounded-xl object-cover"
                            />
                          </a>
                        ))}
                      {msg.text && msg.text !== '[Attachment]' && <p>{msg.text}</p>}
                    </div>

                    {/* Product Suggestion Card (single large) or Carousel (2-5 + আরো দেখুন) */}
                    {!isUser &&
                      Array.isArray(msg.suggestedProducts) &&
                      msg.suggestedProducts.length > 0 && (
                        <ChatProductShowcase
                          products={msg.suggestedProducts}
                          browseUrl={
                            msg.actionButtons?.find((b) => /\/shop|\/category/i.test(b.url || ''))
                              ?.url || '/shop'
                          }
                          onNavigate={() => isMobile && setChatOpen(false)}
                        />
                      )}

                    {/* Clickable Action Link Buttons */}
                    {!isUser && Array.isArray(msg.actionButtons) && msg.actionButtons.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {msg.actionButtons.map((btn, bIdx) => {
                          const isInternal = String(btn.url || '').startsWith('/');
                          const cls =
                            'inline-flex items-center gap-1 rounded-full border border-[#E5C7D0] bg-white px-3 py-1 text-[11px] font-semibold text-rose-deep shadow-xs transition hover:bg-rose-brand hover:text-white';
                          return isInternal ? (
                            <Link
                              key={`${btn.url}-${bIdx}`}
                              to={btn.url}
                              onClick={() => isMobile && setChatOpen(false)}
                              className={cls}
                            >
                              <span>{btn.label}</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </Link>
                          ) : (
                            <a
                              key={`${btn.url}-${bIdx}`}
                              href={btn.url}
                              target="_blank"
                              rel="noreferrer"
                              className={cls}
                            >
                              <span>{btn.label}</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex items-end gap-2 justify-start">
                <img
                  src={himuAvatarUrl}
                  alt={HIMU_NAME}
                  className="h-6 w-6 shrink-0 rounded-full border border-line bg-white object-cover"
                />
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-line bg-white px-3.5 py-2 text-[11px] text-ink/75">
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-rose-brand" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-rose-brand [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-rose-brand [animation-delay:300ms]" />
                  </span>
                  <span>একটু সময় দিন, আমি দিচ্ছি...</span>
                </div>
              </div>
            )}

            {/* Quick Topics */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {QUICK_TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(topic)}
                  className="rounded-full border border-[#E5C7D0] bg-rose-tint/70 px-2.5 py-1 text-[11px] font-medium text-rose-deep transition hover:bg-rose-brand hover:text-white disabled:opacity-50"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          {/* Pending Attachment Preview */}
          {attachment && (
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-line bg-canvas/80 px-3 py-2 text-[11px]">
              <div className="flex min-w-0 items-center gap-2">
                {attachment.format === 'pdf' ? (
                  <FileText className="h-4 w-4 shrink-0 text-rose-brand" />
                ) : (
                  <img
                    src={attachment.url}
                    alt={attachment.name}
                    className="h-8 w-8 shrink-0 rounded-lg border border-line object-cover"
                  />
                )}
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{attachment.name}</p>
                  <p className="text-[10px] text-emerald-700">
                    Compressed · {formatBytes(attachment.size)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                className="rounded-full p-1 text-ink/50 hover:bg-white hover:text-ink"
                aria-label="Remove attachment"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex shrink-0 items-center gap-1.5 border-t border-line bg-white p-2.5 pb-[max(10px,env(safe-area-inset-bottom))]"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading || sending}
              onClick={() => fileInputRef.current?.click()}
              title="Attach image or PDF (auto-compressed)"
              aria-label="Attach file"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-canvas text-ink/70 transition hover:border-rose-brand hover:text-rose-brand disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Paperclip className="h-4 w-4" />
              )}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Write a message..."
              disabled={sending}
              className="h-9 min-w-0 flex-1 rounded-full border border-line bg-canvas px-3.5 text-xs text-ink outline-none focus:border-rose-brand disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || uploading || (!input.trim() && !attachment)}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-brand text-white transition hover:bg-rose-deep disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Single Global Floating Help Trigger (visible on all storefront pages, hidden only when cart drawer is open) */}
      {!isCartDrawerOpen && (
          <div
            className={`fixed right-3.5 z-40 flex flex-col items-end gap-2 md:bottom-6 md:right-6 ${
              location.pathname.startsWith('/product/') ? 'bottom-[138px]' : 'bottom-[82px]'
            }`}
          >
            {(incomingAlert || proactiveNudge) && !chatOpen && (
              <div className="animate-modal-pop relative max-w-[270px] rounded-2xl rounded-br-sm border border-[#E5C7D0] bg-white p-3 pr-7 text-left shadow-[0_12px_28px_rgba(31,23,26,0.18)]">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (incomingAlert) {
                      setIncomingAlert(null);
                    } else {
                      setProactiveNudge(null);
                      const latest = readJsonStorage(NUDGE_KEY, { count: 0, shownKeys: [], dismissed: false });
                      writeJsonStorage(NUDGE_KEY, { ...latest, dismissed: true });
                    }
                  }}
                  aria-label="Dismiss message"
                  className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full text-ink/45 transition hover:bg-canvas hover:text-ink"
                >
                  <X className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={handleOpenFromBubble}
                  className="flex items-start gap-2.5 text-left"
                >
                  {incomingAlert && incomingAlert.isHumanAgent ? (
                    incomingAlert.senderAvatar ? (
                      <img
                        src={incomingAlert.senderAvatar}
                        alt={incomingAlert.senderName}
                        className="h-8 w-8 shrink-0 rounded-full border border-line bg-white object-cover"
                      />
                    ) : (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-tint text-[11px] font-bold text-rose-deep">
                        {getInitials(incomingAlert.senderName)}
                      </span>
                    )
                  ) : (
                    <img
                      src={himuAvatarUrl}
                      alt={HIMU_NAME}
                      className="h-8 w-8 shrink-0 rounded-full border border-line bg-white object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[11px] font-bold text-ink">
                      <span className="truncate">
                        {incomingAlert ? incomingAlert.senderName : HIMU_NAME}
                      </span>
                      {incomingAlert && (
                        <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      )}
                    </p>
                    <p className="mt-0.5 line-clamp-3 text-[11px] leading-snug text-ink/80">
                      {incomingAlert ? incomingAlert.text : proactiveNudge}
                    </p>
                  </div>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                const activeNudge = !chatOpen && !incomingAlert ? proactiveNudge : null;
                setProactiveNudge(null);
                setIncomingAlert(null);
                setUnreadCount(0);
                setChatOpen((o) => {
                  if (o) setMobileFullscreen(false);
                  return !o;
                });
                if (activeNudge) {
                  syncNudgeToInbox(activeNudge);
                }
              }}
              aria-label="Help & live chat"
              className="relative flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-rose-brand to-rose-deep text-white shadow-[0_8px_20px_rgba(194,89,114,0.34)] transition hover:scale-105 active:scale-95 md:h-12 md:w-12"
            >
              {chatOpen ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
              {!chatOpen && unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-white bg-rose-600 px-1 text-[10px] font-bold text-white shadow">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          </div>
      )}
    </>,
    document.body
  );
}
