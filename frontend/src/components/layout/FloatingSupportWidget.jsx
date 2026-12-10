import { useState } from 'react';
import { createPortal } from 'react-dom';
import { MessageCircle, Phone, Send, X } from 'lucide-react';
import { useAdminMockStore } from '../../store/adminMockStore';

const QUICK_TOPICS = [
  'Order tracking & delivery time',
  'Cash on Delivery availability',
  '7-day return & exchange',
];

export function FloatingSupportWidget() {
  const supportPhone = useAdminMockStore(
    (s) => s.generalSettings?.supportPhone || '+880 1700-000000'
  );
  const storeName = useAdminMockStore((s) => s.generalSettings?.storeName || 'Maison Rose');

  const [chatOpen, setChatOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'bot',
      text: `Hi! Welcome to ${storeName}. How can we help you today?`,
    },
  ]);

  if (typeof document === 'undefined') return null;

  const cleanPhone = supportPhone.replace(/[^\d+]/g, '');
  const waPhone = cleanPhone.replace(/^\+/, '');

  const sendMessage = (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg = { id: `u-${Date.now()}`, sender: 'user', text: trimmed };
    const botReply = {
      id: `b-${Date.now() + 1}`,
      sender: 'bot',
      text: `Thanks for reaching out! Our team will assist you shortly, or you can tap WhatsApp / Call (${supportPhone}) for instant help.`,
    };
    setMessages((prev) => [...prev, userMsg, botReply]);
    setInput('');
  };

  return createPortal(
    <>
      {/* Chat Popover */}
      {chatOpen && (
        <div className="animate-modal-pop fixed bottom-[198px] right-3.5 z-50 w-[calc(100vw-28px)] max-w-[330px] overflow-hidden rounded-3xl border border-[#E5C7D0] bg-white shadow-[0_18px_40px_rgba(31,23,26,0.18)] md:bottom-24 md:right-6">
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-rose-brand to-rose-deep px-4 py-3 text-white">
            <div>
              <p className="font-serif text-sm font-semibold">{storeName} Support</p>
              <p className="flex items-center gap-1.5 text-[11px] text-white/85">
                <span className="h-2 w-2 rounded-full bg-emerald-300" />
                Typically replies in a few minutes
              </p>
            </div>
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              aria-label="Close chat"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="max-h-60 space-y-2.5 overflow-y-auto bg-canvas/60 p-3.5 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 leading-relaxed ${
                    msg.sender === 'user'
                      ? 'rounded-br-sm bg-ink text-canvas'
                      : 'rounded-bl-sm border border-line bg-white text-ink'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {/* Quick Topics */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {QUICK_TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => sendMessage(topic)}
                  className="rounded-full border border-[#E5C7D0] bg-rose-tint/70 px-2.5 py-1 text-[11px] font-medium text-rose-deep transition hover:bg-rose-brand hover:text-white"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          {/* Direct WhatsApp & Call Bar */}
          <div className="flex items-center gap-2 border-t border-line bg-white px-3.5 py-2 text-[11px] font-semibold">
            <a
              href={`https://wa.me/${waPhone}`}
              target="_blank"
              rel="noreferrer"
              className="flex-1 rounded-full border border-line bg-canvas py-1.5 text-center text-ink transition hover:border-rose-brand hover:text-rose-brand"
            >
              WhatsApp Chat
            </a>
            <a
              href={`tel:${cleanPhone}`}
              className="flex-1 rounded-full border border-line bg-canvas py-1.5 text-center text-ink transition hover:border-rose-brand hover:text-rose-brand"
            >
              Call {supportPhone}
            </a>
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-line bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Write a message..."
              className="h-9 flex-1 rounded-full border border-line bg-canvas px-3.5 text-xs text-ink outline-none focus:border-rose-brand"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-brand text-white transition hover:bg-rose-deep"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Call & Chat Action Buttons */}
      <div className="fixed bottom-[144px] right-3.5 z-40 flex flex-col items-center gap-2.5 md:bottom-6 md:right-6">
        <a
          href={`tel:${cleanPhone}`}
          aria-label={`Call ${supportPhone}`}
          title={`Call ${supportPhone}`}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E5C7D0] bg-gradient-to-br from-[#FDF8FA] to-[#F7DCE4] text-rose-deep shadow-[0_8px_20px_rgba(194,89,114,0.22)] transition hover:scale-105 hover:border-rose-brand md:h-12 md:w-12"
        >
          <Phone className="h-4 w-4 md:h-5 md:w-5" />
        </a>

        <button
          type="button"
          onClick={() => setChatOpen((o) => !o)}
          aria-label="Open live chat"
          title="Live Chat"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-rose-brand to-rose-deep text-white shadow-[0_10px_22px_rgba(194,89,114,0.42)] transition hover:scale-105 active:scale-95 md:h-12 md:w-12"
        >
          {chatOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <MessageCircle className="h-5 w-5" />
          )}
        </button>
      </div>
    </>,
    document.body
  );
}
