import { useState } from 'react';
import { Loader2, Award, SlidersHorizontal, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';

const PAGE_PROMPTS = [
  'একটি প্রিমিয়াম অর্গানিক স্কিনকেয়ার প্রোডাক্টের ল্যান্ডিং পেজ — হিরো, উপকারিতা, কাস্টমার রিভিউ, FAQ ও অর্ডার বাটনসহ।',
  'আমাদের ব্র্যান্ডের জন্য একটি আকর্ষণীয় About Us পেজ — ব্র্যান্ড স্টোরি, ভিশন, কোয়ালিটি প্রতিশ্রুতি ও ট্রাস্ট ব্যাজসহ।',
  'ঈদ স্পেশাল ফ্যাশন কালেকশন অফার পেজ — কাউন্টডাউন ব্যানার, হাইলাইট সেকশন, কাস্টমার ফিডব্যাক ও CTA।',
  'Modern minimalist homepage for a luxury jewelry boutique with hero, features, testimonials, and FAQ.',
];

const LANGUAGES = [
  { id: 'BANGLA', label: 'বাংলা' },
  { id: 'BILINGUAL', label: 'Bilingual' },
  { id: 'ENGLISH', label: 'English' },
];

const TONES = [
  { id: 'EDITORIAL', label: 'Editorial Luxury' },
  { id: 'BOLD_CONVERSION', label: 'High Conversion' },
  { id: 'MODERN', label: 'Modern Clean' },
  { id: 'MINIMAL', label: 'Minimalist' },
];

export function AiPageGeneratorModal({
  open,
  onClose,
  mode = 'PAGE',
  existingTitle = '',
  existingSectionsCount = 0,
  onApply,
}) {
  const [prompt, setPrompt] = useState('');
  const [language, setLanguage] = useState('BANGLA');
  const [styleTone, setStyleTone] = useState('EDITORIAL');
  const [applyMode, setApplyMode] = useState(existingSectionsCount > 0 ? 'APPEND' : 'REPLACE');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleGenerate = async (e) => {
    e?.preventDefault();
    const clean = prompt.trim();
    if (!clean) {
      toast.error('পেজ জেনারেট করতে একটি কমান্ড লিখুন।');
      return;
    }
    setLoading(true);
    try {
      const res = await adminApi.generateBuilderPageWithAi({
        prompt: clean,
        mode,
        language,
        styleTone,
        existingTitle,
        existingSectionsCount,
      });
      if (!Array.isArray(res?.sections) || res.sections.length === 0) {
        throw new Error('AI কোনো সেকশন রিটার্ন করেনি।');
      }
      onApply?.(res.sections, applyMode, res.pageSettings || null, res.summary || '');
      toast.success(res.summary || `${res.sections.length}টি সেকশন তৈরি হয়েছে!`);
      setPrompt('');
      onClose?.();
    } catch (err) {
      const msg =
        err?.response?.data?.message || err?.message || 'AI পেজ জেনারেট করতে সমস্যা হয়েছে।';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[2px]">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#E8CBD3] bg-[#FAF7F5] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E8CBD3]/70 bg-white px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F9EEF1] text-[#C25972]">
              <Award className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[#1F171A]">
                AI Page Generator
              </h3>
              <p className="text-[11px] text-[#6B5B61]">
                কমান্ড লিখেই সম্পূর্ণ পেজ বা নতুন সেকশন তৈরি করুন
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
            title="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleGenerate} className="flex-1 space-y-4 overflow-y-auto p-5">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#1F171A]">
              আপনি কেমন পেজ চান? (বাংলা বা ইংরেজিতে লিখুন)
            </label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={loading}
              placeholder="উদাহরণ: একটি আধুনিক স্কিনকেয়ার প্রোডাক্ট ল্যান্ডিং পেজ তৈরি করো যেখানে হিরো ব্যানার, ৩টি মূল উপকারিতা, কাস্টমার রিভিউ, FAQ এবং অর্ডার করার CTA থাকবে..."
              className="w-full rounded-xl border border-[#E8CBD3] bg-white p-3 text-xs leading-relaxed text-[#1F171A] outline-none focus:border-[#C25972] focus:ring-2 focus:ring-[#C25972]/15"
            />
          </div>

          {/* Quick Ideas */}
          <div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#6B5B61]">
              কুইক আইডিয়া
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PAGE_PROMPTS.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={loading}
                  onClick={() => setPrompt(p)}
                  className="rounded-full border border-[#E8CBD3] bg-white px-2.5 py-1 text-[10px] font-medium text-[#4B3F44] transition hover:border-[#C25972] hover:bg-[#F9EEF1] hover:text-[#1F171A] disabled:opacity-50"
                >
                  {p.length > 46 ? `${p.slice(0, 46)}…` : p}
                </button>
              ))}
            </div>
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-[#4B3F44]">Language</p>
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#E8CBD3] bg-white p-1">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    disabled={loading}
                    onClick={() => setLanguage(l.id)}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                      language === l.id
                        ? 'bg-[#1F171A] text-white'
                        : 'text-slate-600 hover:bg-[#F9EEF1]'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-[#4B3F44]">Apply Mode</p>
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#E8CBD3] bg-white p-1">
                {[
                  { id: 'REPLACE', label: 'Replace Page' },
                  { id: 'APPEND', label: 'Append Below' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    disabled={loading}
                    onClick={() => setApplyMode(m.id)}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                      applyMode === m.id
                        ? 'bg-[#C25972] text-white'
                        : 'text-slate-600 hover:bg-[#F9EEF1]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-semibold text-[#4B3F44]">Design Tone</p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {TONES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  disabled={loading}
                  onClick={() => setStyleTone(t.id)}
                  className={`rounded-lg border px-2 py-1.5 text-[10px] font-semibold transition ${
                    styleTone === t.id
                      ? 'border-[#C25972] bg-[#F9EEF1] text-[#1F171A]'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-[#E8CBD3]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 border-t border-[#E8CBD3]/70 pt-3.5">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F171A] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#C25972] disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Generate with AI
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
