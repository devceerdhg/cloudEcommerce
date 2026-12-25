import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import {
  FileText,
  Loader2,
  Maximize2,
  MessageCircle,
  Minimize2,
  Paperclip,
  Phone,
  Send,
  Award,
  X,
} from 'lucide-react';
import { apiClient } from '../../api/axios';
import { useAdminMockStore } from '../../store/adminMockStore';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';

const QUICK_TOPICS = [
  'Order tracking & delivery time',
  'Cash on Delivery availability',
  '7-day return & exchange',
];

const SESSION_KEY = 'shopbd_webchat_session_v1';
const BASE_WIDTH = 340;
const MAX_WIDTH = 440;
const BASE_MSG_HEIGHT = 256;
const MAX_MSG_HEIGHT = 384; // 1.5x of 256px (+1/2 height)

function getOrCreateChatSessionId() {
  if (typeof window === 'undefined') return 'ssr';
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = `wc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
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
  const supportPhone = useAdminMockStore(
    (s) => s.generalSettings?.supportPhone || '+880 1700-000000'
  );
  const storeName = useAdminMockStore((s) => s.generalSettings?.storeName || 'Maison Rose');
  const user = useAuthStore((s) => s.user);
  const isCartDrawerOpen = useCartStore((s) => s.isDrawerOpen);
  const location = useLocation();

  const [chatOpen, setChatOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [attachment, setAttachment] = useState(null);
  const [aiEnabled, setAiEnabled] = useState(false);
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
      text: `Hi! Welcome to ${storeName}. How can we help you today?`,
    },
  ]);

  const listRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastBotCountRef = useRef(0);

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

  useEffect(() => {
    if (!chatOpen) return undefined;
    let active = true;

    const loadHistory = async () => {
      try {
        const { data } = await apiClient.get('/inbox/webchat/history', {
          params: { sessionId },
        });
        if (!active) return;
        const payload = data?.data;
        setAiEnabled(Boolean(payload?.aiEnabled));
        if (Array.isArray(payload?.messages) && payload.messages.length > 0) {
          const outboundCount = payload.messages.filter((m) => m.direction !== 'INBOUND').length;
          if (lastBotCountRef.current > 0 && outboundCount > lastBotCountRef.current) {
            playChatReplySound();
          }
          lastBotCountRef.current = outboundCount;
          setMessages([
            {
              id: 'welcome',
              sender: 'bot',
              text: `Hi! Welcome to ${storeName}. How can we help you today?`,
            },
            ...payload.messages.map((m, idx) => ({
              id: m._id || `h-${idx}`,
              sender: m.direction === 'INBOUND' ? 'user' : 'bot',
              text: m.text,
              mediaUrl: m.mediaUrl || '',
              senderName: m.senderName || '',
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
    }, 12000);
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
  }, [chatOpen, sessionId, storeName]);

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
          text: 'Could not upload that file. Please try an image (JPG, PNG, WebP) or PDF under 5MB.',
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
      });
      const resPayload = data?.data || {};
      lastBotCountRef.current += 1;
      playChatReplySound();
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text:
            resPayload.reply ||
            'Thanks for reaching out! Our support team has received your message and will reply right here shortly.',
          usedAi: Boolean(resPayload.usedAi),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: 'Thanks for reaching out! Our support team has received your message and will reply right here shortly.',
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

          {/* Header */}
          <div className="flex shrink-0 items-center justify-between gap-2 bg-gradient-to-r from-rose-brand to-rose-deep px-4 py-3 text-white">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-serif text-sm font-semibold">
                <span className="truncate">{storeName} Support</span>
                {aiEnabled && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-white/20 px-1.5 py-0.5 font-sans text-[9px] font-bold uppercase tracking-wider">
                    <Award className="h-2.5 w-2.5" /> AI
                  </span>
                )}
              </p>
              <p className="flex items-center gap-1.5 text-[11px] text-white/85">
                <span className="h-2 w-2 rounded-full bg-emerald-300" />
                {aiEnabled ? 'Instant AI + Live Support' : 'Typically replies in a few minutes'}
              </p>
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
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] space-y-1.5 whitespace-pre-line rounded-2xl px-3.5 py-2 leading-relaxed ${
                    msg.sender === 'user'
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
              </div>
            ))}

            {sending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-line bg-white px-3.5 py-2 text-ink/70">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-rose-brand" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-rose-brand [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-rose-brand [animation-delay:300ms]" />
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
              accept="image/*,.pdf"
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
            className={`fixed right-3.5 z-40 md:bottom-6 md:right-6 ${
              location.pathname.startsWith('/product/') ? 'bottom-[138px]' : 'bottom-[82px]'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setChatOpen((o) => {
                  if (o) setMobileFullscreen(false);
                  return !o;
                });
              }}
              aria-label="Help & live chat"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-rose-brand to-rose-deep text-white shadow-[0_8px_20px_rgba(194,89,114,0.34)] transition hover:scale-105 active:scale-95 md:h-12 md:w-12"
            >
              {chatOpen ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
            </button>
          </div>
      )}
    </>,
    document.body
  );
}
