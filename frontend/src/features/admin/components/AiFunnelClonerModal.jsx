import { useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Globe,
  Image as ImageIcon,
  LayoutTemplate,
  Link2,
  Loader2,
  Sparkles,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { funnelApi } from '../../../api/funnel.api';
import { productApi } from '../../../api/product.api';
import { formatPrice } from '../../../utils/formatPrice';

export function AiFunnelClonerModal({
  open,
  onClose,
  insideBuilder = false,
  onCreateFunnel,
  onApplyToCanvas,
}) {
  const fileInputRef = useRef(null);
  const [mode, setMode] = useState('url'); // 'url' | 'screenshot'
  const [url, setUrl] = useState('');
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [screenshotPreview, setScreenshotPreview] = useState('');
  const [productId, setProductId] = useState('');
  const [notes, setNotes] = useState('');
  const [generating, setGenerating] = useState(false);
  const [creating, setCreating] = useState(false);
  const [result, setResult] = useState(null);

  const { data: catalogData } = useQuery({
    queryKey: ['admin', 'funnel-products-catalog'],
    queryFn: () => productApi.getProducts({ limit: 100 }),
    enabled: open,
  });

  const products = useMemo(() => catalogData?.products || [], [catalogData?.products]);

  if (!open) return null;

  const resetModal = () => {
    setResult(null);
    setGenerating(false);
    setCreating(false);
  };

  const handleClose = () => {
    if (generating || creating) return;
    resetModal();
    onClose?.();
  };

  const handlePickFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload a valid PNG, JPG, or WebP screenshot');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Screenshot must be smaller than 10MB');
      return;
    }
    setScreenshotFile(file);
    const reader = new FileReader();
    reader.onload = () => setScreenshotPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleGenerate = async (e) => {
    e?.preventDefault?.();
    if (mode === 'url' && !url.trim()) {
      toast.error('Please enter a funnel page URL');
      return;
    }
    if (mode === 'screenshot' && !screenshotFile) {
      toast.error('Please upload a screenshot of the funnel page');
      return;
    }

    setGenerating(true);
    setResult(null);
    try {
      const formData = new FormData();
      formData.append('mode', mode);
      if (mode === 'url') formData.append('url', url.trim());
      if (mode === 'screenshot' && screenshotFile) {
        formData.append('screenshot', screenshotFile);
      }
      if (productId) formData.append('productId', productId);
      if (notes.trim()) formData.append('notes', notes.trim());

      const data = await funnelApi.aiCloneFunnel(formData);
      setResult(data);
      toast.success(
        `Generated ${data.builderData?.sections?.length || 0} sections via ${data.aiMeta?.provider?.toUpperCase() || 'AI'}!`
      );
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || 'AI failed to analyze the page'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateFunnel = async () => {
    if (!result) return;
    setCreating(true);
    try {
      const chosenProd = products.find((p) => String(p._id) === String(productId));
      const starterPackages = chosenProd
        ? [
            {
              id: `pkg-${Date.now().toString(36)}`,
              name: `1× ${chosenProd.title}`,
              subtitle: 'Starter Offer Pack',
              badgeText: 'POPULAR',
              isDefault: true,
              isPopular: true,
              items: [
                {
                  productId: chosenProd._id,
                  variantId: chosenProd.variants?.[0]?._id || null,
                  quantity: 1,
                },
              ],
              regularPrice: Number(chosenProd.basePrice || chosenProd.discountPrice || 0),
              offerPrice: Number(chosenProd.discountPrice || chosenProd.basePrice || 0),
              freeShipping: false,
              imageUrl:
                chosenProd.images?.find((i) => i?.isPrimary)?.url ||
                chosenProd.images?.[0]?.url ||
                '',
            },
          ]
        : [];

      const res = await funnelApi.createFunnel({
        title: result.title || 'AI Cloned Funnel',
        niche: result.niche || 'COMBO',
        status: 'DRAFT',
        style: result.style,
        packages: starterPackages,
        builderVersion: 2,
        builderData: result.builderData,
      });
      toast.success('Funnel created! Opening in Visual Builder...');
      resetModal();
      onCreateFunnel?.(res.funnel, result.warnings || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create funnel');
    } finally {
      setCreating(false);
    }
  };

  const handleApplyCanvas = (applyMode) => {
    if (!result) return;
    onApplyToCanvas?.(
      result.builderData?.sections || [],
      applyMode,
      result.builderData?.pageSettings,
      result.warnings || []
    );
    resetModal();
    onClose?.();
  };

  const secCount = result?.builderData?.sections?.length || 0;
  const warnings = Array.isArray(result?.warnings) ? result.warnings : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div
        className="fixed inset-0 bg-[#1F171A]/55 backdrop-blur-[2px]"
        onClick={handleClose}
      />

      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#E6DCDF] bg-[#FAF7F5] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E6DCDF] bg-white px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F9EEF1] text-[#C25972]">
              <Wand2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-[#1F171A]">
                AI Funnel Designer (URL / Screenshot)
              </h2>
              <p className="text-xs text-[#6B5B61]">
                Uses your saved Gemini / Groq API keys to rebuild any reference funnel inside our Visual Builder.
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
          {!result ? (
            <form onSubmit={handleGenerate} className="space-y-4">
              {/* Mode Toggle */}
              <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[#E6DCDF] bg-white p-1.5">
                <button
                  type="button"
                  onClick={() => setMode('url')}
                  className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${
                    mode === 'url'
                      ? 'bg-[#1F171A] text-white'
                      : 'text-[#4A3F43] hover:bg-[#FAF7F5]'
                  }`}
                >
                  <Globe className="h-4 w-4" /> From Website URL
                </button>
                <button
                  type="button"
                  onClick={() => setMode('screenshot')}
                  className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${
                    mode === 'screenshot'
                      ? 'bg-[#1F171A] text-white'
                      : 'text-[#4A3F43] hover:bg-[#FAF7F5]'
                  }`}
                >
                  <ImageIcon className="h-4 w-4" /> From Screenshot
                </button>
              </div>

              {mode === 'url' ? (
                <div className="rounded-2xl border border-[#E6DCDF] bg-white p-4 space-y-2">
                  <label className="block text-[11px] font-bold text-[#1F171A]">
                    Reference Funnel Page URL *
                  </label>
                  <input
                    type="url"
                    required
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://example.com/landing-offer"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-3.5 text-xs font-medium text-[#1F171A] outline-none focus:border-[#C25972] focus:bg-white"
                  />
                  <p className="text-[11px] text-[#6B5B61]">
                    External logos &amp; images will be replaced with relevant photos. Private/competitor links will be replaced with safe store routes (`/shop` / `#funnel-checkout`).
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#E6DCDF] bg-white p-4 space-y-3">
                  <label className="block text-[11px] font-bold text-[#1F171A]">
                    Upload Full-Page Funnel Screenshot *
                  </label>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handlePickFile(e.dataTransfer.files?.[0]);
                    }}
                    className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D8CDD0] bg-[#FAF7F5] p-6 text-center transition hover:border-[#C25972]"
                  >
                    {screenshotPreview ? (
                      <img
                        src={screenshotPreview}
                        alt="Screenshot preview"
                        className="max-h-48 rounded-xl border border-[#E6DCDF] object-contain"
                      />
                    ) : (
                      <>
                        <Upload className="h-7 w-7 text-[#C25972]" />
                        <p className="mt-2 font-semibold text-[#1F171A]">
                          Click or drag screenshot here
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6B5B61]">
                          PNG, JPG or WebP (best for sites with Cloudflare / bot protection). Requires a Gemini API key.
                        </p>
                      </>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => handlePickFile(e.target.files?.[0])}
                    />
                  </div>
                  {screenshotFile && (
                    <div className="flex items-center justify-between text-[11px] text-[#6B5B61]">
                      <span className="truncate">{screenshotFile.name}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setScreenshotFile(null);
                          setScreenshotPreview('');
                        }}
                        className="font-semibold text-rose-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Optional Product Linking */}
              <div className="rounded-2xl border border-[#E6DCDF] bg-white p-4 space-y-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">
                    Replace Images Using Store Product (Optional)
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
                    placeholder="e.g. Keep copy in Bengali, emphasize Cash on Delivery, use dark luxury hero..."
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
                  disabled={generating}
                  className="inline-flex items-center gap-2 rounded-full bg-[#C25972] px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#A44259] disabled:opacity-60"
                >
                  {generating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Analyzing &amp; Building...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" /> Analyze &amp; Generate Design
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            /* RESULT & WARNINGS VIEW */
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-emerald-950">
                      Ready: {result.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-emerald-800">
                      Generated by{' '}
                      <strong>
                        {result.aiMeta?.provider?.toUpperCase()} ({result.aiMeta?.model})
                      </strong>{' '}
                      using key &ldquo;{result.aiMeta?.keyLabel}&rdquo;.
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] font-semibold">
                      <span className="rounded-full bg-white px-2.5 py-1 text-[#1F171A] shadow-2xs">
                        {secCount} Visual Sections
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[#1F171A] shadow-2xs">
                        <ImageIcon className="h-3 w-3 text-[#C25972]" />
                        {result.stats?.replacedImagesCount || 0} Images Replaced
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[#1F171A] shadow-2xs">
                        <Link2 className="h-3 w-3 text-[#C25972]" />
                        {result.stats?.replacedLinksCount || 0} Links Sanitized
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* BUILDER LIMITATIONS WARNINGS LIST */}
              <div className="rounded-2xl border border-amber-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                      Builder Limitations &amp; Notes ({warnings.length})
                    </h4>
                  </div>
                </div>

                {warnings.length === 0 ? (
                  <p className="text-xs text-[#6B5B61]">
                    All detected sections mapped cleanly to native Visual Page Builder widgets.
                  </p>
                ) : (
                  <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                    {warnings.map((w, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-amber-100 bg-amber-50/70 p-3 text-[11px]"
                      >
                        <p className="font-bold text-amber-950">{w.feature}</p>
                        {w.reason && (
                          <p className="mt-0.5 text-amber-900/85">{w.reason}</p>
                        )}
                        {w.workaround && (
                          <p className="mt-1 text-amber-800">
                            <strong>Suggestion:</strong> {w.workaround}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={resetModal}
                  className="rounded-full border border-[#D8CDD0] bg-white px-4 py-2 text-xs font-semibold text-[#1F171A] hover:border-[#1F171A]"
                >
                  Try Another
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  {insideBuilder ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleApplyCanvas('APPEND')}
                        className="rounded-full border border-[#D8CDD0] bg-white px-4 py-2 text-xs font-semibold text-[#1F171A] hover:border-[#C25972]"
                      >
                        Append Sections
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyCanvas('REPLACE')}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#1F171A] px-5 py-2 text-xs font-bold text-white hover:bg-[#C25972]"
                      >
                        <LayoutTemplate className="h-3.5 w-3.5" /> Replace Canvas
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={creating}
                      onClick={handleCreateFunnel}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1F171A] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#C25972] disabled:opacity-60"
                    >
                      <LayoutTemplate className="h-3.5 w-3.5" />
                      {creating ? 'Creating Funnel...' : 'Create & Open Visual Builder'}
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
