import { useRef, useState } from 'react';
import {
  BookOpen,
  MessageSquare,
  Check,
  Download,
  FlaskConical,
  Plus,
  Send,
  Award,
  Trash2,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { CustomSelect } from '../../../components/common/FormControls';

const CATEGORIES = [
  'Policy',
  'Product & Pricing',
  'Order & Delivery',
  'Tone & Behavior',
  'FAQ',
  'Restrictions',
  'General',
];

export function AiTrainingStudio({
  entries = [],
  onChangeEntries,
  strictBoundary = false,
  systemPrompt = '',
  onPersistNow,
}) {
  const [mode, setMode] = useState('train'); // 'train' | 'test'
  const [autoAdd, setAutoAdd] = useState(true);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'MessageSquare',
      text: 'Assalamu Alaikum! I am your AI Support Trainer. Chat with me naturally to teach your store policies and reply rules — I will save them to your permanent Training File. You can also switch to "Test as Customer" mode to preview replies.',
      extractedRule: null,
      savedRuleId: null,
    },
  ]);

  const importRef = useRef(null);
  const listRef = useRef(null);

  const addRuleToEntries = async (rule) => {
    if (!rule?.content) return;
    const newEntry = {
      id: rule.id || `rule_${Date.now()}_${Math.round(Math.random() * 1000)}`,
      category: rule.category || 'General',
      title: rule.title || 'Store Rule',
      content: rule.content,
      enabled: true,
      updatedAt: new Date().toISOString(),
    };
    const updated = [newEntry, ...entries];
    onChangeEntries(updated);
    if (onPersistNow) {
      await onPersistNow(updated);
    }
    toast.success(`Saved to Training File: ${newEntry.title}`);
    return newEntry.id;
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    const userMsg = { id: `u_${Date.now()}`, sender: 'user', text: trimmed };
    const nextHistory = [...messages, userMsg]
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({
        direction: m.sender === 'user' ? 'INBOUND' : 'OUTBOUND',
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await adminApi.trainInboxAi({
        message: trimmed,
        history: nextHistory.slice(0, -1),
        mode,
        draftEntries: entries,
        strictBoundaryOverride: strictBoundary,
        systemPromptOverride: systemPrompt,
      });

      let savedRuleId = null;
      if (res.extractedRule && autoAdd && mode === 'train') {
        savedRuleId = await addRuleToEntries(res.extractedRule);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `b_${Date.now()}`,
          sender: 'MessageSquare',
          text: res.reply,
          provider: res.provider,
          extractedRule: res.extractedRule || null,
          savedRuleId,
        },
      ]);
      setTimeout(() => {
        if (listRef.current) {
          listRef.current.scrollTop = listRef.current.scrollHeight;
        }
      }, 50);
    } catch (err) {
      toast.error(err.response?.data?.message || 'AI training request failed. Save API keys first.');
    } finally {
      setSending(false);
    }
  };

  const handleManualAdd = () => {
    const newRule = {
      id: `rule_${Date.now()}`,
      category: 'Policy',
      title: 'New Store Rule',
      content: '',
      enabled: true,
      updatedAt: new Date().toISOString(),
    };
    onChangeEntries([newRule, ...entries]);
  };

  const updateEntry = (idx, field, val) => {
    const next = [...entries];
    next[idx] = { ...next[idx], [field]: val, updatedAt: new Date().toISOString() };
    onChangeEntries(next);
  };

  const removeEntry = (idx) => {
    onChangeEntries(entries.filter((_, i) => i !== idx));
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-training-file-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportMarkdown = () => {
    const md = [
      '# AI Support Training Knowledge Base',
      `Exported: ${new Date().toISOString()}`,
      '',
      ...entries.map(
        (r) =>
          `## [${r.category || 'General'}] ${r.title || 'Rule'} ${r.enabled === false ? '(Disabled)' : ''}\n${r.content}\n`
      ),
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-training-file-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error('Invalid format');
      const normalized = parsed
        .filter((r) => r && r.content)
        .map((r, i) => ({
          id: r.id || `imp_${Date.now()}_${i}`,
          category: r.category || 'General',
          title: r.title || 'Imported Rule',
          content: String(r.content),
          enabled: r.enabled !== false,
          updatedAt: new Date().toISOString(),
        }));
      const merged = [...normalized, ...entries];
      onChangeEntries(merged);
      if (onPersistNow) await onPersistNow(merged);
      toast.success(`Imported ${normalized.length} training rule(s)`);
    } catch {
      toast.error('Invalid JSON training file');
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* Left: Interactive Training Chat */}
      <div className="flex flex-col overflow-hidden rounded-2xl border border-indigo-200 bg-white lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 bg-indigo-50/60 px-4 py-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-indigo-600" />
            <span className="font-bold text-slate-900">Interactive AI Training Chat</span>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-white p-1 shadow-2xs ring-1 ring-slate-200">
            <button
              type="button"
              onClick={() => setMode('train')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                mode === 'train' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Award className="h-3 w-3" /> Teach AI
            </button>
            <button
              type="button"
              onClick={() => setMode('test')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                mode === 'test' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <FlaskConical className="h-3 w-3" /> Test as Customer
            </button>
          </div>
        </div>

        {mode === 'train' && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-2 text-[11px]">
            <span className="text-slate-600">
              Chat naturally to teach rules. Saved rules work across <strong>Gemini, Groq &amp; any future AI</strong>.
            </span>
            <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 font-semibold text-indigo-700">
              <input
                type="checkbox"
                checked={autoAdd}
                onChange={(e) => setAutoAdd(e.target.checked)}
              />
              Auto-save rules
            </label>
          </div>
        )}

        <div ref={listRef} className="h-[280px] space-y-3 overflow-y-auto bg-slate-50/40 p-4 text-xs sm:h-[360px]">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                  msg.sender === 'user'
                    ? 'rounded-br-sm bg-slate-900 text-white'
                    : 'rounded-bl-sm border border-slate-200 bg-white text-slate-800 shadow-2xs'
                }`}
              >
                {msg.text}
              </div>

              {msg.extractedRule && (
                <div className="mt-1.5 max-w-[88%] rounded-xl border border-emerald-200 bg-emerald-50/80 p-2.5 text-[11px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-emerald-900">
                      [{msg.extractedRule.category}] {msg.extractedRule.title}
                    </span>
                    {msg.savedRuleId ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <Check className="h-3 w-3" /> Saved
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={async () => {
                          const id = await addRuleToEntries(msg.extractedRule);
                          setMessages((prev) =>
                            prev.map((m) => (m.id === msg.id ? { ...m, savedRuleId: id } : m))
                          );
                        }}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700"
                      >
                        + Save to Training File
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-emerald-900/90">{msg.extractedRule.content}</p>
                </div>
              )}
            </div>
          ))}
          {sending && (
            <div className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-[11px] text-slate-500">
              Thinking...
            </div>
          )}
        </div>

        <div className="flex gap-2 border-t border-slate-200 bg-white p-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={
              mode === 'train'
                ? 'Teach a rule (e.g. "Free exchange is available within 7 days of delivery")...'
                : 'Ask a test question as a customer...'
            }
            className="min-h-[38px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
          />
          <button
            type="button"
            disabled={sending || !input.trim()}
            onClick={handleSend}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            Send
          </button>
        </div>
      </div>

      {/* Right: Portable Training File (Knowledge Base) */}
      <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
          <div>
            <h4 className="flex items-center gap-1.5 font-bold text-slate-900">
              <BookOpen className="h-4 w-4 text-indigo-600" />
              Saved Training File ({entries.length})
            </h4>
            <p className="text-[11px] text-slate-500">
              Model-independent knowledge base — preserved even if you switch AI/API
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              ref={importRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              title="Import JSON Training File"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Upload className="h-3 w-3" /> Import
            </button>
            <button
              type="button"
              onClick={exportJson}
              title="Export as JSON"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3 w-3" /> .json
            </button>
            <button
              type="button"
              onClick={exportMarkdown}
              title="Export as Markdown"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3 w-3" /> .md
            </button>
            <button
              type="button"
              onClick={handleManualAdd}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-slate-900 px-2.5 text-[11px] font-semibold text-white hover:bg-indigo-600"
            >
              <Plus className="h-3 w-3" /> Add Rule
            </button>
          </div>
        </div>

        <div className="max-h-[340px] space-y-2.5 overflow-y-auto p-3.5 lg:h-[410px] lg:max-h-none">
          {entries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-12 text-center text-xs text-slate-500">
              No training rules saved yet. Teach the AI on the left chat or click{' '}
              <strong>+ Add Rule</strong>.
            </div>
          ) : (
            entries.map((entry, idx) => (
              <div
                key={entry.id || idx}
                className={`space-y-2 rounded-xl border p-3 ${
                  entry.enabled === false
                    ? 'border-slate-200 bg-slate-50/70 opacity-65'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <div className="w-full sm:w-40">
                    <CustomSelect
                      value={entry.category || 'General'}
                      onChange={(val) => updateEntry(idx, 'category', val)}
                      options={CATEGORIES.map((c) => ({ value: c, label: c }))}
                    />
                  </div>
                  <input
                    value={entry.title || ''}
                    onChange={(e) => updateEntry(idx, 'title', e.target.value)}
                    placeholder="Rule title"
                    className="min-h-[34px] w-full rounded-lg border border-slate-200 px-2.5 text-xs font-semibold sm:w-auto sm:flex-1"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={entry.enabled !== false}
                      onChange={(e) => updateEntry(idx, 'enabled', e.target.checked)}
                    />
                    Active
                  </label>
                  <button
                    type="button"
                    onClick={() => removeEntry(idx)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete rule"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={entry.content || ''}
                  onChange={(e) => updateEntry(idx, 'content', e.target.value)}
                  placeholder="Write the exact rule or knowledge..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/60 p-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
