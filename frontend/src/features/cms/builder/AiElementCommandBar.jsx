import { useState } from 'react';
import { ChevronDown, Loader2, Send, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';

const QUICK_COMMANDS = {
  WIDGET: [
    'আরও আকর্ষণীয় ও সেলস-ফোকাসড করে লেখো',
    'বাংলায় অনুবাদ করো',
    'Make it crisp & minimal',
    'Soft padding ও rounded style দাও',
  ],
  COLUMN: [
    'সব এলিমেন্ট center align করো',
    'সফট কার্ড ব্যাকগ্রাউন্ড ও শ্যাডো দাও',
    'Padding ও spacing বাড়াও',
  ],
  SECTION: [
    'মডার্ন ও ক্লিন লেআউটে সাজাও',
    '২ কলামে ভাগ করো',
    'সফট প্যাস্টেল ব্যাকগ্রাউন্ড দাও',
    'স্পেসিং ও প্যাডিং কমপ্যাক্ট করো',
  ],
};

export function AiElementCommandBar({ kind, element, onApplied }) {
  const [open, setOpen] = useState(true);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);

  if (!kind || !element) return null;

  const chips = QUICK_COMMANDS[kind] || QUICK_COMMANDS.WIDGET;

  const runCommand = async (customPrompt) => {
    const cmd = String(customPrompt ?? prompt).trim();
    if (!cmd) {
      toast.error('AI কমান্ড লিখুন।');
      return;
    }
    setLoading(true);
    try {
      const res = await adminApi.editBuilderElementWithAi({
        kind,
        element,
        prompt: cmd,
      });
      if (!res?.element) {
        throw new Error('AI আপডেটেড এলিমেন্ট রিটার্ন করেনি।');
      }
      onApplied?.(res.element, res.summary || 'Element updated with AI');
      toast.success(res.summary || 'AI দিয়ে আপডেট হয়েছে!');
      setPrompt('');
    } catch (err) {
      const msg =
        err?.response?.data?.message || err?.message || 'AI কমান্ড চালাতে সমস্যা হয়েছে।';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border-b border-[#E8CBD3]/80 bg-gradient-to-br from-[#F9EEF1]/90 via-[#FAF7F5] to-white px-3 py-2.5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between text-left"
      >
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#1F171A]">
          <Sparkles className="h-3.5 w-3.5 text-[#C25972]" />
          AI Command
          <span className="rounded-full bg-white px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#C25972] ring-1 ring-[#E8CBD3]">
            {kind}
          </span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#6B5B61] transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="mt-2 space-y-2">
          <div className="flex items-end gap-1.5">
            <textarea
              rows={2}
              value={prompt}
              disabled={loading}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  runCommand();
                }
              }}
              placeholder={
                kind === 'WIDGET'
                  ? 'যেমন: টেক্সট ছোট করো, রঙ #C25972 দাও...'
                  : kind === 'SECTION'
                  ? 'যেমন: ২ কলামে নাও, ব্যাকগ্রাউন্ড সাদা করো...'
                  : 'যেমন: কার্ড স্টাইল দাও, সেন্টার অ্যালাইন করো...'
              }
              className="min-h-[44px] flex-1 resize-none rounded-lg border border-[#E8CBD3] bg-white px-2.5 py-1.5 text-[11px] text-[#1F171A] outline-none focus:border-[#C25972]"
            />
            <button
              type="button"
              disabled={loading || !prompt.trim()}
              onClick={() => runCommand()}
              title="Apply AI Command (Ctrl+Enter)"
              className="inline-flex h-[44px] w-9 shrink-0 items-center justify-center rounded-lg bg-[#1F171A] text-white transition hover:bg-[#C25972] disabled:opacity-45"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <div className="flex flex-wrap gap-1">
            {chips.map((chip, i) => (
              <button
                key={i}
                type="button"
                disabled={loading}
                onClick={() => runCommand(chip)}
                className="rounded-full border border-[#E8CBD3] bg-white px-2 py-0.5 text-[9.5px] font-medium text-[#4B3F44] transition hover:border-[#C25972] hover:bg-[#F9EEF1] hover:text-[#1F171A] disabled:opacity-45"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
