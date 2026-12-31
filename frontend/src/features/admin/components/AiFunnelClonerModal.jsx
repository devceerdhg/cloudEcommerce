import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Link2,
  Loader2,
  RefreshCw,
  Award,
  Trash2,
  Upload,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { funnelApi } from '../../../api/funnel.api';
import { productApi } from '../../../api/product.api';
import { formatPrice } from '../../../utils/formatPrice';

export function AiFunnelClonerModal({
  open,
  onClose,
  targetContext = 'FUNNEL', // 'FUNNEL' | 'PAGE'
  insideBuilder = false,
  onCreateFunnel,
  onCreatePage,
  onApplyToCanvas,
}) {
  const isFunnelTarget = targetContext !== 'PAGE';
  const fileInputRef = useRef(null);
  const pollTimerRef = useRef(null);

  const [mode, setMode] = useState('url'); // 'url' | 'screenshot' | 'html'
  const [outputMode, setOutputMode] = useState('builder'); // 'builder' | 'raw_html'
  const [rawPreviewDevice, setRawPreviewDevice] = useState('desktop'); // 'desktop' | 'mobile'
  const [url, setUrl] = useState('');
  const [htmlSource, setHtmlSource] = useState('');
  const [screenshots, setScreenshots] = useState([]); // [{ file, preview }]
  const [productId, setProductId] = useState('');
  const [aiEngine, setAiEngine] = useState('auto'); // 'auto' | 'groq-qwen' | 'groq-gpt120' | 'gemini-lite'
  const [notes, setNotes] = useState('');

  const [generating, setGenerating] = useState(false);
  const [jobProgress, setJobProgress] = useState(0);
  const [jobStage, setJobStage] = useState('');
  const [jobLogs, setJobLogs] = useState([]);
  const [elapsedSec, setElapsedSec] = useState(0);

  const [creating, setCreating] = useState(false);
  const [result, setResult] = useState(null);
  const [editedTitle, setEditedTitle] = useState('');
  const [selectedSectionIds, setSelectedSectionIds] = useState([]);

  const { data: catalogData } = useQuery({
    queryKey: ['admin', 'funnel-products-catalog'],
    queryFn: () => productApi.getProducts({ limit: 100 }),
    enabled: open,
  });

  const products = useMemo(() => catalogData?.products || [], [catalogData?.products]);

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopPolling();
  }, []);

  //Elapsed second ticker while generating
  useEffect(() => {
    if (!generating) {
      setElapsedSec(0);
      return undefined;
    }
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [generating]);

  // Support Ctrl+V direct screenshot paste inside modal!
  useEffect(() => {
    if (!open || generating || result) return undefined;
    const onPaste = (e) => {
      const items = Array.from(e.clipboardData?.items || []);
      const imgItems = items.filter((it) => it.type.startsWith('image/'));
      if (imgItems.length === 0) return;
      const files = imgItems.map((it) => it.getAsFile()).filter(Boolean);
      if (files.length > 0) {
        handleAddFiles(files);
        if (mode === 'url' && !url.trim()) {
          setMode('screenshot');
        }
        toast.success('Screenshot pasted from clipboard');
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  if (!open) return null;

  const resetModal = () => {
    stopPolling();
    setResult(null);
    setGenerating(false);
    setCreating(false);
    setJobProgress(0);
    setJobStage('');
    setJobLogs([]);
  };

  const handleClose = () => {
    if (creating) return;
    if (generating) {
      stopPolling();
      setGenerating(false);
    }
    resetModal();
    onClose?.();
  };

  const handleAddFiles = (fileList) => {
    const incoming = Array.from(fileList || []).filter(Boolean);
    if (!incoming.length) return;

    const valid = [];
    for (const file of incoming) {
      if (!file.type.startsWith('image/')) {
        toast.error(`Skipped "${file.name}" (must be PNG, JPG, or WebP)`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`"${file.name}" exceeds 10MB limit`);
        continue;
      }
      valid.push(file);
    }

    valid.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        setScreenshots((prev) => {
          if (prev.length >= 4) return prev;
          return [...prev, { file, preview: String(reader.result || '') }];
        });
      };
      reader.readAsDataURL(file);
    });
  };

  const removeScreenshotAt = (idx) => {
    setScreenshots((prev) => prev.filter((_, i) => i !== idx));
  };

  const applyFinishedResult = (data) => {
    setResult(data);
    setEditedTitle(data?.title || (isFunnelTarget ? 'AI Cloned Funnel' : 'AI Cloned Page'));
    if (data?.renderMode === 'raw_html') {
      setSelectedSectionIds([]);
      toast.success(
        `Generated standalone HTML/CSS via ${data.aiMeta?.model || data.aiMeta?.provider?.toUpperCase() || 'AI'}!`
      );
      return;
    }
    const allIds = (data?.builderData?.sections || []).map((s) => s.id);
    setSelectedSectionIds(allIds);
    toast.success(
      `Generated ${allIds.length} sections via ${data.aiMeta?.model || data.aiMeta?.provider?.toUpperCase() || 'AI'}!`
    );
  };

  const handleGenerate = async (e) => {
    e?.preventDefault?.();
    if (mode === 'url' && !url.trim()) {
      toast.error('Please enter a reference page URL');
      return;
    }
    if (mode === 'screenshot' && screenshots.length === 0) {
      toast.error('Please upload or Ctrl+V paste at least one screenshot');
      return;
    }
    if (mode === 'html' && htmlSource.trim().length < 30) {
      toast.error('Please paste the HTML code of the target page');
      return;
    }

    stopPolling();
    setGenerating(true);
    setResult(null);
    setJobProgress(8);
    setJobStage('Submitting job to AI Layout Engine...');
    setJobLogs([]);

    try {
      const formData = new FormData();
      formData.append('mode', mode);
      formData.append('outputMode', outputMode);
      formData.append('targetContext', isFunnelTarget ? 'FUNNEL' : 'PAGE');
      if (mode === 'url') formData.append('url', url.trim());
      if (mode === 'html') formData.append('htmlSource', htmlSource.trim());
      screenshots.forEach((item) => {
        formData.append('screenshots', item.file);
      });
      if (productId) formData.append('productId', productId);
      if (notes.trim()) formData.append('notes', notes.trim());
      if (aiEngine === 'groq-qwen') {
        formData.append('preferredProvider', 'groq');
        formData.append('preferredModel', 'qwen/qwen3.8-27b');
      } else if (aiEngine === 'groq-gpt120') {
        formData.append('preferredProvider', 'groq');
        formData.append('preferredModel', 'openai/gpt-oss-120b');
      } else if (aiEngine === 'gemini-lite') {
        formData.append('preferredProvider', 'gemini');
        formData.append('preferredModel', 'gemini-3.5-flash-lite');
      } else {
        formData.append('preferredProvider', 'auto');
      }

      const started = await funnelApi.startAiCloneJob(formData);
      const jobId = started?.jobId;
      if (!jobId) {
        throw new Error('Could not start background AI job');
      }

      setJobProgress(started.progressPct || 10);
      setJobStage(started.stage || 'Analyzing design...');

      let consecutivePollErrors = 0;
      pollTimerRef.current = setInterval(async () => {
        try {
          const job = await funnelApi.getAiCloneJob(jobId);
          consecutivePollErrors = 0;

          if (typeof job.progressPct === 'number') setJobProgress(job.progressPct);
          if (job.stage) setJobStage(job.stage);
          if (Array.isArray(job.logs)) setJobLogs(job.logs);

          if (job.status === 'COMPLETED' && job.result) {
            stopPolling();
            setGenerating(false);
            applyFinishedResult(job.result);
          } else if (job.status === 'FAILED') {
            stopPolling();
            setGenerating(false);
            toast.error(job.error || 'AI failed to analyze the page');
          }
        } catch (pollErr) {
          consecutivePollErrors += 1;
          if (consecutivePollErrors >= 5) {
            stopPolling();
            setGenerating(false);
            toast.error(
              pollErr.response?.data?.message || 'Lost connection while checking AI job status'
            );
          }
        }
      }, 1500);
    } catch (err) {
      stopPolling();
      setGenerating(false);
      toast.error(
        err.response?.data?.message || err.message || 'AI failed to start analysis'
      );
    }
  };

  const getFilteredBuilderData = () => {
    const sections = (result?.builderData?.sections || []).filter((s) =>
      selectedSectionIds.includes(s.id)
    );
    return {
      ...(result?.builderData || {}),
      sections,
    };
  };

  const handleCreateEntity = async () => {
    if (!result) return;
    const isRawHtmlResult = result.renderMode === 'raw_html' && Boolean(result.rawHtml);
    const filteredBuilderData = isRawHtmlResult ? result.builderData : getFilteredBuilderData();
    if (!isRawHtmlResult && !filteredBuilderData?.sections?.length) {
      toast.error('Please keep at least 1 section selected');
      return;
    }

    setCreating(true);
    try {
      const finalTitle =
        editedTitle.trim() || result.title || (isFunnelTarget ? 'AI Cloned Funnel' : 'AI Cloned Page');

      if (!isFunnelTarget) {
        const createdPage = await adminApi.createAdminCmsPage({
          title: finalTitle,
          status: 'DRAFT',
          layoutMode: isRawHtmlResult
            ? 'CANVAS'
            : filteredBuilderData.pageSettings?.layoutMode || 'DEFAULT',
          renderMode: isRawHtmlResult ? 'raw_html' : 'builder',
          rawHtml: isRawHtmlResult ? result.rawHtml : '',
          builderData: filteredBuilderData,
        });
        toast.success(
          isRawHtmlResult
            ? 'Standalone HTML page saved! You can view it from Pages.'
            : 'Page created! Opening in Visual Builder...'
        );
        resetModal();
        onCreatePage?.(createdPage, result.warnings || []);
        return;
      }

      const chosenProd = products.find((p) => String(p._id) === String(productId));
      const unitRegular = Number(chosenProd?.basePrice || chosenProd?.discountPrice || 0);
      const unitOffer = Number(chosenProd?.discountPrice || chosenProd?.basePrice || 0);
      const prodImg =
        chosenProd?.images?.find((i) => i?.isPrimary)?.url ||
        chosenProd?.images?.[0]?.url ||
        '';
      const firstVar = chosenProd?.variants?.[0]?._id || null;

      const starterPackages = chosenProd
        ? [
            {
              id: `pkg-${Date.now().toString(36)}-1`,
              name: `1× ${chosenProd.title}`,
              subtitle: 'Single Starter Pack',
              badgeText: '',
              isDefault: false,
              isPopular: false,
              items: [{ productId: chosenProd._id, variantId: firstVar, quantity: 1 }],
              regularPrice: unitRegular,
              offerPrice: unitOffer,
              freeShipping: false,
              imageUrl: prodImg,
            },
            {
              id: `pkg-${Date.now().toString(36)}-2`,
              name: `2× ${chosenProd.title} (Duo Saver)`,
              subtitle: 'Extra 10% Off + Free Delivery',
              badgeText: 'MOST POPULAR',
              isDefault: true,
              isPopular: true,
              items: [{ productId: chosenProd._id, variantId: firstVar, quantity: 2 }],
              regularPrice: unitRegular * 2,
              offerPrice: Math.round(unitOffer * 2 * 0.9),
              freeShipping: true,
              imageUrl: prodImg,
            },
          ]
        : [];

      const res = await funnelApi.createFunnel({
        title: finalTitle,
        niche: result.niche || 'COMBO',
        status: 'DRAFT',
        style: result.style,
        packages: starterPackages,
        builderVersion: 2,
        renderMode: isRawHtmlResult ? 'raw_html' : 'builder',
        rawHtml: isRawHtmlResult ? result.rawHtml : '',
        builderData: filteredBuilderData,
      });
      toast.success(
        isRawHtmlResult
          ? 'Standalone HTML funnel saved! Click Preview to view it.'
          : 'Funnel created! Opening in Visual Builder...'
      );
      resetModal();
      onCreateFunnel?.(res.funnel, result.warnings || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create design');
    } finally {
      setCreating(false);
    }
  };

  const handleApplyCanvas = (applyMode) => {
    if (!result) return;
    const filteredBuilderData = getFilteredBuilderData();
    if (!filteredBuilderData.sections.length) {
      toast.error('Please keep at least 1 section selected');
      return;
    }
    onApplyToCanvas?.(
      filteredBuilderData.sections,
      applyMode,
      filteredBuilderData.pageSettings,
      result.warnings || []
    );
    resetModal();
    onClose?.();
  };

  const toggleSectionId = (secId) => {
    setSelectedSectionIds((prev) =>
      prev.includes(secId) ? prev.filter((id) => id !== secId) : [...prev, secId]
    );
  };

  const isRawHtmlResult = result?.renderMode === 'raw_html' && Boolean(result?.rawHtml);

  const handleCopyRawHtml = async () => {
    if (!result?.rawHtml) return;
    try {
      await navigator.clipboard.writeText(result.rawHtml);
      toast.success('HTML copied to clipboard');
    } catch {
      toast.error('Could not copy HTML');
    }
  };

  const handleDownloadRawHtml = () => {
    if (!result?.rawHtml) return;
    const blob = new Blob([result.rawHtml], { type: 'text/html;charset=utf-8' });
    const dlUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = `${(editedTitle || 'cloned-page').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`;
    a.click();
    URL.revokeObjectURL(dlUrl);
  };

  const allSections = result?.builderData?.sections || [];
  const warnings = Array.isArray(result?.warnings) ? result.warnings : [];
  const fallbacksUsed = Array.isArray(result?.aiMeta?.fallbacksUsed)
    ? result.aiMeta.fallbacksUsed
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5">
      <div
        className="fixed inset-0 bg-[#1F171A]/55"
        onClick={handleClose}
      />

      <div className="relative flex max-h-[calc(100dvh-1.25rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E6DCDF] bg-[#FAF7F5] shadow-2xl sm:max-h-[92dvh] sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E6DCDF] bg-white px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F9EEF1] text-[#C25972]">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-[#1F171A]">
                {isFunnelTarget
                  ? 'AI Funnel Cloner (URL / Screenshot / HTML)'
                  : 'AI Page Cloner (URL / Screenshot / HTML)'}
              </h2>
              <p className="text-xs text-[#6B5B61]">
                Background AI engine with instant fallback — zero timeout, auto-safe images &amp; links.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {generating ? (
            /* LIVE BACKGROUND PROGRESS VIEW */
            <div className="space-y-4 rounded-2xl border border-[#E6DCDF] bg-white p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Loader2 className="h-5 w-5 animate-spin text-[#C25972]" />
                  <div>
                    <p className="text-sm font-bold text-[#1F171A]">
                      {jobStage || 'Analyzing layout & generating sections...'}
                    </p>
                    <p className="text-[11px] text-[#6B5B61]">
                      Running in background cluster job (no browser timeout) · {elapsedSec}s elapsed
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#F9EEF1] px-3 py-1 font-mono text-xs font-bold text-[#C25972]">
                  {jobProgress}%
                </span>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3E9EC]">
                <div
                  className="h-full rounded-full bg-[#C25972] transition-all duration-500"
                  style={{ width: `${Math.max(8, Math.min(100, jobProgress))}%` }}
                />
              </div>

              {jobLogs.length > 0 && (
                <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-xl border border-slate-100 bg-[#FAF7F5] p-3 font-mono text-[11px] text-[#4A3F43]">
                  {jobLogs.map((log, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <span className="text-[#C25972]">›</span>
                      <span>{log.text}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-full border border-[#D8CDD0] bg-white px-4 py-1.5 text-xs font-semibold text-[#6B5B61] hover:border-[#1F171A] hover:text-[#1F171A]"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : !result ? (
            <form onSubmit={handleGenerate} className="space-y-4">
              {/* Output Mode Toggle: With Page Builder vs Standalone HTML */}
              <div className="rounded-2xl border border-[#E6DCDF] bg-white p-3">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#6B5B61]">
                  Output Mode
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    {
                      id: 'builder',
                      title: 'With Page Builder',
                      desc: 'Drag & drop editable widgets + native checkout',
                      icon: Layers,
                    },
                    {
                      id: 'raw_html',
                      title: 'Without Builder (Standalone HTML/CSS)',
                      desc: 'Unconstrained pixel-close HTML5 design like AI Studio',
                      icon: Code2,
                    },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = outputMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setOutputMode(opt.id)}
                        className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-[#C25972] bg-[#F9EEF1] text-[#1F171A]'
                            : 'border-[#E6DCDF] bg-[#FAF7F5] text-[#4A3F43] hover:border-[#C25972]/50'
                        }`}
                      >
                        <Icon
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            active ? 'text-[#C25972]' : 'text-[#6B5B61]'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold">{opt.title}</p>
                          <p className="mt-0.5 text-[10px] leading-snug text-[#6B5B61]">
                            {opt.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3-Mode Toggle */}
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#E6DCDF] bg-white p-1.5">
                {[
                  { id: 'url', label: 'Website URL', icon: Globe },
                  { id: 'screenshot', label: 'Screenshot(s)', icon: ImageIcon },
                  { id: 'html', label: 'Paste HTML', icon: Code2 },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`flex items-center justify-center gap-1 rounded-xl px-1.5 py-2.5 text-[11px] font-bold transition sm:gap-1.5 sm:text-xs ${
                        active
                          ? 'bg-[#1F171A] text-white'
                          : 'text-[#4A3F43] hover:bg-[#FAF7F5]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {mode === 'url' && (
                <div className="space-y-2.5 rounded-2xl border border-[#E6DCDF] bg-white p-4">
                  <label className="block text-[11px] font-bold text-[#1F171A]">
                    Reference Page URL *
                  </label>
                  <input
                    type="url"
                    required
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://example.com/offer-page"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-3.5 text-xs font-medium text-[#1F171A] outline-none focus:border-[#C25972] focus:bg-white"
                  />
                  <p className="text-[11px] text-[#6B5B61]">
                    Tip: You can also press <strong>Ctrl+V</strong> to attach a screenshot alongside the URL for hybrid visual + text precision!
                  </p>
                </div>
              )}

              {mode === 'html' && (
                <div className="space-y-2 rounded-2xl border border-[#E6DCDF] bg-white p-4">
                  <label className="block text-[11px] font-bold text-[#1F171A]">
                    Paste Page HTML Source Code *
                  </label>
                  <textarea
                    rows={6}
                    required
                    value={htmlSource}
                    onChange={(e) => setHtmlSource(e.target.value)}
                    placeholder="Open target page -> Right-click -> View Page Source (Ctrl+U) -> Copy & paste HTML here (works even on Cloudflare-protected pages!)..."
                    className="w-full rounded-xl border border-slate-200 bg-[#FAF7F5] p-3 font-mono text-[11px] text-[#1F171A] outline-none focus:border-[#C25972] focus:bg-white"
                  />
                </div>
              )}

              {(mode === 'screenshot' || screenshots.length > 0) && (
                <div className="space-y-3 rounded-2xl border border-[#E6DCDF] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-bold text-[#1F171A]">
                      {mode === 'screenshot'
                        ? 'Upload or Paste Screenshot(s) (Up to 4) *'
                        : `Attached Hybrid Screenshot(s) (${screenshots.length}/4)`}
                    </label>
                    {screenshots.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setScreenshots([])}
                        className="text-[11px] font-semibold text-rose-600 hover:underline"
                      >
                        Clear All
                      </button>
                    )}
                  </div>

                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleAddFiles(e.dataTransfer.files);
                    }}
                    className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D8CDD0] bg-[#FAF7F5] p-5 text-center transition hover:border-[#C25972]"
                  >
                    <Upload className="h-6 w-6 text-[#C25972]" />
                    <p className="mt-1.5 font-semibold text-[#1F171A]">
                      Click, drag &amp; drop, or press <kbd className="rounded bg-white px-1.5 py-0.5 shadow-2xs">Ctrl+V</kbd> to paste
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6B5B61]">
                      Upload 1 full-page screenshot (auto-sliced) or up to 4 sequential captures (Top → Bottom).
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        handleAddFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </div>

                  {screenshots.length > 0 && (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {screenshots.map((item, idx) => (
                        <div
                          key={idx}
                          className="group relative overflow-hidden rounded-xl border border-[#E6DCDF] bg-[#FAF7F5]"
                        >
                          <img
                            src={item.preview}
                            alt={`Part ${idx + 1}`}
                            className="h-24 w-full object-cover object-top"
                          />
                          <span className="absolute top-1.5 left-1.5 rounded-md bg-[#1F171A]/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeScreenshotAt(idx)}
                            className="absolute top-1.5 right-1.5 rounded-md bg-white/90 p-1 text-rose-600 shadow-xs hover:bg-white"
                            title="Remove"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Optional AI Engine, Store Product & Instructions */}
              <div className="space-y-3 rounded-2xl border border-[#E6DCDF] bg-white p-4">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">
                    AI Engine / Model
                  </label>
                  <select
                    value={aiEngine}
                    onChange={(e) => setAiEngine(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-3 text-xs font-medium text-[#1F171A] outline-none focus:border-[#C25972] focus:bg-white"
                  >
                    <option value="auto">Auto (Use Primary Provider with Fallback)</option>
                    <option value="groq-qwen">Groq — Qwen 3.8 27B (Best for URL/HTML &amp; Fast JSON)</option>
                    <option value="groq-gpt120">Groq — OpenAI GPT-OSS 120B (URL/HTML)</option>
                    <option value="gemini-lite">Gemini 3.5 Flash-Lite (Vision + URL/HTML)</option>
                  </select>
                  {mode === 'screenshot' && aiEngine.startsWith('groq') && (
                    <p className="mt-1 text-[10px] text-amber-700">
                      Screenshot mode requires Vision — it will automatically route to Gemini Vision while URL/HTML uses Groq.
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">
                    {isFunnelTarget
                      ? 'Link Store Product for Images & Auto-Packages (Optional)'
                      : 'Use Store Product Photos for Image Slots (Optional)'}
                  </label>
                  <select
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-3 text-xs outline-none focus:border-[#C25972] focus:bg-white"
                  >
                    <option value="">Auto-pick relevant royalty-free images</option>
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.title} ({formatPrice(p.discountPrice ?? p.basePrice)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">
                    Extra AI Instructions (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Translate copy to Bengali, highlight Cash on Delivery, use dark luxury hero..."
                    className="w-full rounded-xl border border-slate-200 bg-[#FAF7F5] p-2.5 text-xs outline-none focus:border-[#C25972] focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-full border border-[#D8CDD0] bg-white px-5 py-2.5 text-xs font-semibold text-[#1F171A] hover:border-[#1F171A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#C25972] px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#A44259]"
                >
                  <Award className="h-4 w-4" /> Analyze &amp; Generate Design
                </button>
              </div>
            </form>
          ) : (
            /* RESULT, SECTION OUTLINE & WARNINGS VIEW */
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-emerald-800">
                      Generated by{' '}
                      <strong>
                        {result.aiMeta?.provider?.toUpperCase()} ({result.aiMeta?.model})
                      </strong>{' '}
                      using key &ldquo;{result.aiMeta?.keyLabel}&rdquo;
                      {fallbacksUsed.length > 0 && (
                        <span className="ml-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          Auto-Failover from {fallbacksUsed.map((f) => f.model).join(', ')}
                        </span>
                      )}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                      {isRawHtmlResult ? (
                        <>
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[#1F171A] shadow-2xs">
                            <Code2 className="h-3 w-3 text-[#C25972]" />
                            Standalone HTML5 ({Math.max(1, Math.round((result.stats?.htmlBytes || result.rawHtml.length) / 1024))} KB)
                          </span>
                          {result.stats?.usedBrowser && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-indigo-700 shadow-2xs">
                              JS-Rendered
                            </span>
                          )}
                          {(result.stats?.mirroredImagesCount || 0) > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[#1F171A] shadow-2xs">
                              <ImageIcon className="h-3 w-3 text-emerald-600" />
                              {result.stats.mirroredImagesCount} Images Saved Locally
                            </span>
                          )}
                          {(result.stats?.continuationsUsed || 0) > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-amber-800 shadow-2xs">
                              Auto-Completed ({result.stats.continuationsUsed}x)
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[#1F171A] shadow-2xs">
                          <Layers className="h-3 w-3 text-[#C25972]" />
                          {selectedSectionIds.length}/{allSections.length} Sections Selected
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[#1F171A] shadow-2xs">
                        <ImageIcon className="h-3 w-3 text-[#C25972]" />
                        {result.stats?.replacedImagesCount || 0} Safe Images
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[#1F171A] shadow-2xs">
                        <Link2 className="h-3 w-3 text-[#C25972]" />
                        {result.stats?.replacedLinksCount || 0} Links Sanitized
                      </span>
                      {result.style && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[#1F171A] shadow-2xs">
                          {[
                            result.style.primaryColor,
                            result.style.accentColor,
                            result.style.bgColor,
                          ]
                            .filter(Boolean)
                            .map((hex, i) => (
                              <span
                                key={i}
                                className="h-3 w-3 rounded-full border border-black/15"
                                style={{ backgroundColor: hex }}
                                title={hex}
                              />
                            ))}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {!insideBuilder && (
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-emerald-900">
                      {isFunnelTarget ? 'Funnel Title' : 'Page Title'}
                    </label>
                    <input
                      type="text"
                      value={editedTitle}
                      onChange={(e) => setEditedTitle(e.target.value)}
                      className="h-9 w-full rounded-xl border border-emerald-200 bg-white px-3 text-xs font-bold text-[#1F171A] outline-none focus:border-[#C25972]"
                    />
                  </div>
                )}
              </div>

              {isRawHtmlResult ? (
                <div className="rounded-2xl border border-[#E6DCDF] bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#1F171A]">
                      Live Standalone HTML Preview
                    </h4>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setRawPreviewDevice('desktop')}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                          rawPreviewDevice === 'desktop'
                            ? 'bg-[#1F171A] text-white'
                            : 'bg-[#FAF7F5] text-[#4A3F43] hover:bg-[#F3E2E7]'
                        }`}
                      >
                        Desktop
                      </button>
                      <button
                        type="button"
                        onClick={() => setRawPreviewDevice('mobile')}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                          rawPreviewDevice === 'mobile'
                            ? 'bg-[#1F171A] text-white'
                            : 'bg-[#FAF7F5] text-[#4A3F43] hover:bg-[#F3E2E7]'
                        }`}
                      >
                        Mobile
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyRawHtml}
                        className="rounded-lg border border-[#E6DCDF] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1F171A] hover:border-[#C25972]"
                      >
                        Copy HTML
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadRawHtml}
                        className="rounded-lg border border-[#E6DCDF] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1F171A] hover:border-[#C25972]"
                      >
                        Download .html
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-2">
                    <iframe
                      title="Standalone HTML Preview"
                      srcDoc={result.rawHtml}
                      sandbox="allow-same-origin"
                      className={`h-[260px] max-w-full rounded-lg border border-slate-200 bg-white shadow-sm transition-all sm:h-[460px] ${
                        rawPreviewDevice === 'mobile' ? 'w-[390px]' : 'w-full'
                      }`}
                    />
                  </div>
                </div>
              ) : (
              /* INTERACTIVE SECTION CHECKLIST */
              <div className="rounded-2xl border border-[#E6DCDF] bg-white p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#1F171A]">
                    Generated Sections Preview ({selectedSectionIds.length} selected)
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedSectionIds(
                        selectedSectionIds.length === allSections.length
                          ? []
                          : allSections.map((s) => s.id)
                      )
                    }
                    className="text-[11px] font-semibold text-[#C25972] hover:underline"
                  >
                    {selectedSectionIds.length === allSections.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>

                <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                  {allSections.map((sec, idx) => {
                    const checked = selectedSectionIds.includes(sec.id);
                    const bgHex = sec.settings?.background?.color || '#FFFFFF';
                    const widgetTypes = Array.from(
                      new Set(
                        (sec.columns || []).flatMap((c) =>
                          (c.widgets || []).map((w) => w.widgetType)
                        )
                      )
                    );
                    return (
                      <label
                        key={sec.id}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 transition ${
                          checked
                            ? 'border-[#E8CBD3] bg-[#FAF7F5]'
                            : 'border-slate-100 bg-slate-50/50 opacity-55'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSectionId(sec.id)}
                          />
                          <span
                            className="h-4 w-4 shrink-0 rounded-md border border-black/15"
                            style={{ backgroundColor: bgHex }}
                            title={`Section bg: ${bgHex}`}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#1F171A]">
                              {idx + 1}. {sec.label || `Section #${idx + 1}`}
                            </p>
                            <p className="truncate text-[10px] text-[#6B5B61]">
                              Layout: {sec.settings?.columnsLayout || '100'} ·{' '}
                              {widgetTypes.join(', ')}
                            </p>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
              )}

              {/* BUILDER LIMITATIONS WARNINGS LIST */}
              {warnings.length > 0 && (
                <div className="rounded-2xl border border-amber-200 bg-white p-4 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                      Builder Limitations ({warnings.length})
                    </h4>
                  </div>

                  <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
                    {warnings.map((w, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-amber-100 bg-amber-50/70 p-2.5 text-[11px]"
                      >
                        <p className="font-bold text-amber-950">{w.feature}</p>
                        {w.reason && <p className="mt-0.5 text-amber-900/85">{w.reason}</p>}
                        {w.workaround && (
                          <p className="mt-1 text-amber-800">
                            <strong>Note:</strong> {w.workaround}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={resetModal}
                    className="flex-1 rounded-full border border-[#D8CDD0] bg-white px-4 py-2 text-xs font-semibold text-[#1F171A] hover:border-[#1F171A] sm:flex-none"
                  >
                    Back / Edit Input
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerate}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-full border border-[#E8CBD3] bg-[#F9EEF1] px-3.5 py-2 text-xs font-semibold text-[#C25972] hover:bg-[#F3E2E7] sm:flex-none"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Regenerate
                  </button>
                </div>

                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                  {insideBuilder && !isRawHtmlResult ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleApplyCanvas('APPEND')}
                        className="flex-1 rounded-full border border-[#D8CDD0] bg-white px-4 py-2 text-xs font-semibold text-[#1F171A] hover:border-[#C25972] sm:flex-none"
                      >
                        Append Selected
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyCanvas('REPLACE')}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1F171A] px-5 py-2 text-xs font-bold text-white hover:bg-[#C25972] sm:flex-none"
                      >
                        <LayoutTemplate className="h-3.5 w-3.5" /> Replace Canvas
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={creating}
                      onClick={handleCreateEntity}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1F171A] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#C25972] disabled:opacity-60 sm:w-auto"
                    >
                      {isRawHtmlResult ? (
                        <Code2 className="h-3.5 w-3.5" />
                      ) : (
                        <LayoutTemplate className="h-3.5 w-3.5" />
                      )}
                      {creating
                        ? 'Creating...'
                        : isRawHtmlResult
                        ? 'Create & Open HTML Studio'
                        : isFunnelTarget
                        ? 'Create & Open Funnel Builder'
                        : 'Create & Open Page Builder'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
