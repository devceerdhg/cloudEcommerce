import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  Monitor,
  MousePointerClick,
  Redo2,
  History,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
  Undo2,
  CopyPlus,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { funnelApi } from '../../api/funnel.api';

const EDITOR_STYLE_ID = '__studio-editor-styles';

function serializeCleanHtml(doc) {
  if (!doc?.documentElement) return '';
  const clone = doc.documentElement.cloneNode(true);
  clone.querySelector(`#${EDITOR_STYLE_ID}`)?.remove();
  clone.querySelectorAll('[contenteditable]').forEach((el) => {
    el.removeAttribute('contenteditable');
  });
  clone.querySelectorAll('[data-studio-selected]').forEach((el) => {
    el.removeAttribute('data-studio-selected');
  });
  clone.querySelectorAll('[data-studio-hover]').forEach((el) => {
    el.removeAttribute('data-studio-hover');
  });
  return `<!DOCTYPE html>\n${clone.outerHTML}`;
}

function rgbToHex(colorStr) {
  if (!colorStr) return '#1f171a';
  const trimmed = String(colorStr).trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed;
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`;
  }
  const m = trimmed.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!m) return '#1f171a';
  const toHex = (n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0');
  return `#${toHex(m[1])}${toHex(m[2])}${toHex(m[3])}`;
}

function buildElementSnapshot(el, win) {
  if (!el || !win) return null;
  const tag = el.tagName.toLowerCase();
  const cs = win.getComputedStyle(el);
  const isImage = tag === 'img';
  const isLink = tag === 'a';
  const isButton = tag === 'button' || (isLink && /btn|button|cta/i.test(el.className || ''));
  return {
    tag,
    isImage,
    isLink,
    isButton,
    text: isImage ? '' : el.innerText || el.textContent || '',
    src: isImage ? el.getAttribute('src') || '' : '',
    alt: isImage ? el.getAttribute('alt') || '' : '',
    href: isLink ? el.getAttribute('href') || '' : '',
    color: rgbToHex(el.style?.color || cs.color),
    bgColor: rgbToHex(el.style?.backgroundColor || cs.backgroundColor),
    fontSize: el.style?.fontSize || cs.fontSize || '',
    fontWeight: el.style?.fontWeight || cs.fontWeight || '400',
    borderRadius: el.style?.borderRadius || cs.borderRadius || '',
    objectFit: isImage ? el.style?.objectFit || cs.objectFit || 'cover' : 'cover',
  };
}

export function AdminHtmlEditorPage({ mode = 'FUNNEL' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isFunnelMode = mode === 'FUNNEL';

  const iframeRef = useRef(null);
  const selectedElRef = useRef(null);

  const [editorMode, setEditorMode] = useState('visual'); // 'visual' | 'code'
  const [device, setDevice] = useState('desktop'); // 'desktop' | 'mobile'
  const [title, setTitle] = useState('');
  const [html, setHtml] = useState('');
  const [iframeSrcDoc, setIframeSrcDoc] = useState('');
  const [attachLiveCheckout, setAttachLiveCheckout] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedInfo, setSelectedInfo] = useState(null);

  const [showAiBar, setShowAiBar] = useState(true);
  const [aiInstruction, setAiInstruction] = useState('');
  const [aiSectionInstruction, setAiSectionInstruction] = useState('');
  const [aiScope, setAiScope] = useState('page'); // 'page' | 'selected'
  const [aiEngine, setAiEngine] = useState('auto'); // 'auto' | 'groq-qwen' | 'gemini-lite'
  const [showHistory, setShowHistory] = useState(false);

  const [aiEditing, setAiEditing] = useState(false);

  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const { data: funnelRes, isLoading: loadingFunnel } = useQuery({
    queryKey: ['admin', 'funnel', id],
    queryFn: () => funnelApi.getAdminFunnelById(id),
    enabled: isFunnelMode && Boolean(id),
  });

  const { data: pagesRes, isLoading: loadingPages } = useQuery({
    queryKey: ['cms', 'admin', 'pages'],
    queryFn: () => adminApi.getAdminCmsPages(),
    enabled: !isFunnelMode && Boolean(id),
  });

  const entity = useMemo(() => {
    if (isFunnelMode) return funnelRes?.funnel || null;
    const list = Array.isArray(pagesRes?.pages)
      ? pagesRes.pages
      : Array.isArray(pagesRes)
      ? pagesRes
      : [];
    return list.find((p) => String(p._id) === String(id)) || null;
  }, [isFunnelMode, funnelRes, pagesRes, id]);

  const isLoading = isFunnelMode ? loadingFunnel : loadingPages;

  useEffect(() => {
    if (!entity) return;
    if (dirty) return;
    const initialHtml =
      entity.rawHtml ||
      `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${entity.title || 'Landing Page'}</title><style>body{font-family:system-ui,sans-serif;margin:0;padding:48px 24px;background:#faf7f5;color:#1f171a;text-align:center;}h1{font-size:40px;margin-bottom:12px;}p{color:#6b5b61;max-width:560px;margin:0 auto 24px;}a.cta{display:inline-block;padding:14px 28px;border-radius:999px;background:#c25972;color:#fff;text-decoration:none;font-weight:700;}</style></head><body><h1>${entity.title || 'Your Landing Page'}</h1><p>Click any text, button, or image to edit directly in Visual Click-to-Edit mode, or switch to Code Editor.</p><a class="cta" href="#funnel-checkout">Order Now</a></body></html>`;
    setTitle(entity.title || '');
    setHtml(initialHtml);
    setIframeSrcDoc(initialHtml);
    setAttachLiveCheckout(entity.content?.attachLiveCheckout !== false);
    setHistory([initialHtml]);
    setHistoryIndex(0);
  }, [entity, dirty]);

  const pushHistory = useCallback(
    (nextHtml) => {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        const updated = [...sliced, nextHtml].slice(-30);
        setHistoryIndex(updated.length - 1);
        return updated;
      });
    },
    [historyIndex]
  );

  const syncFromIframe = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const clean = serializeCleanHtml(doc);
    if (!clean) return;
    setHtml(clean);
    setDirty(true);
    pushHistory(clean);
  }, [pushHistory]);

  // Warn before closing / reloading with unsaved edits
  useEffect(() => {
    if (!dirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
      return '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const savedRevisions = useMemo(() => {
    const list = isFunnelMode
      ? entity?.htmlRevisions || []
      : (entity?.revisions || []).filter((r) => r?.rawHtml);
    return [...list].reverse();
  }, [entity, isFunnelMode]);

  const handleRestoreRevision = (rev) => {
    if (!rev?.rawHtml) return;
    if (!window.confirm('Restore this saved version? Your current unsaved edits will be replaced (you can still Undo).')) {
      return;
    }
    pushHistory(rev.rawHtml);
    setHtml(rev.rawHtml);
    setIframeSrcDoc(rev.rawHtml);
    setSelectedInfo(null);
    selectedElRef.current = null;
    setDirty(true);
    setShowHistory(false);
    toast.success('Version restored — click Save to keep it');
  };

  const handleUndo = () => {
    if (historyIndex <= 0) return;
    const nextIdx = historyIndex - 1;
    const prevHtml = history[nextIdx];
    setHistoryIndex(nextIdx);
    setHtml(prevHtml);
    setIframeSrcDoc(prevHtml);
    setSelectedInfo(null);
    selectedElRef.current = null;
    setDirty(true);
  };

  const handleRedo = () => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    const nextHtml = history[nextIdx];
    setHistoryIndex(nextIdx);
    setHtml(nextHtml);
    setIframeSrcDoc(nextHtml);
    setSelectedInfo(null);
    selectedElRef.current = null;
    setDirty(true);
  };

  // Wire Visual Click-to-Edit listeners inside the sandboxed iframe
  const attachIframeListeners = useCallback(() => {
    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument;
    const win = iframe?.contentWindow;
    if (!doc || !win) return;

    // Inject subtle visual hover/selected styles
    doc.getElementById(EDITOR_STYLE_ID)?.remove();
    if (editorMode === 'visual') {
      const styleEl = doc.createElement('style');
      styleEl.id = EDITOR_STYLE_ID;
      styleEl.textContent = `
        [data-studio-hover="1"] {
          outline: 2px dashed rgba(194, 89, 114, 0.65) !important;
          outline-offset: 2px !important;
          cursor: pointer !important;
        }
        [data-studio-selected="1"] {
          outline: 2.5px solid #C25972 !important;
          outline-offset: 3px !important;
        }
      `;
      (doc.head || doc.documentElement).appendChild(styleEl);
    }

    const isEditableTarget = (el) => {
      if (!el || el.nodeType !== 1) return false;
      const tag = el.tagName.toLowerCase();
      if (['html', 'body', 'head', 'style', 'script', 'meta', 'link', 'title'].includes(tag)) {
        return false;
      }
      return true;
    };

    const handleMouseOver = (e) => {
      if (editorMode !== 'visual') return;
      const target = e.target;
      if (!isEditableTarget(target)) return;
      doc.querySelectorAll('[data-studio-hover]').forEach((n) => n.removeAttribute('data-studio-hover'));
      if (target !== selectedElRef.current) {
        target.setAttribute('data-studio-hover', '1');
      }
    };

    const handleMouseOut = (e) => {
      if (e.target?.removeAttribute) {
        e.target.removeAttribute('data-studio-hover');
      }
    };

    const handleClick = (e) => {
      if (editorMode !== 'visual') return;
      const target = e.target;
      if (!isEditableTarget(target)) return;
      e.preventDefault();
      e.stopPropagation();

      if (selectedElRef.current && selectedElRef.current !== target) {
        selectedElRef.current.removeAttribute('data-studio-selected');
        selectedElRef.current.removeAttribute('contenteditable');
      }

      target.removeAttribute('data-studio-hover');
      target.setAttribute('data-studio-selected', '1');
      selectedElRef.current = target;

      const tag = target.tagName.toLowerCase();
      const canInlineEdit =
        ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'li', 'a', 'button', 'strong', 'em', 'label', 'td', 'th', 'small'].includes(tag) ||
        (tag === 'div' && target.children.length === 0 && (target.textContent || '').trim().length > 0);
      if (canInlineEdit) {
        target.setAttribute('contenteditable', 'true');
        target.focus();
      }

      setSelectedInfo(buildElementSnapshot(target, win));
    };

    const handleInput = (e) => {
      if (editorMode !== 'visual') return;
      if (e.target === selectedElRef.current) {
        setSelectedInfo(buildElementSnapshot(e.target, win));
        setDirty(true);
      }
    };

    const handleBlur = () => {
      if (editorMode !== 'visual') return;
      syncFromIframe();
    };

    doc.addEventListener('mouseover', handleMouseOver);
    doc.addEventListener('mouseout', handleMouseOut);
    doc.addEventListener('click', handleClick, true);
    doc.addEventListener('input', handleInput);
    doc.addEventListener('focusout', handleBlur);
  }, [editorMode, syncFromIframe]);

  useEffect(() => {
    attachIframeListeners();
  }, [attachIframeListeners]);

  const updateSelectedProp = (prop, value) => {
    const el = selectedElRef.current;
    const win = iframeRef.current?.contentWindow;
    if (!el || !win) return;

    if (prop === 'text') {
      el.innerText = value;
    } else if (prop === 'src') {
      el.setAttribute('src', value);
    } else if (prop === 'alt') {
      el.setAttribute('alt', value);
    } else if (prop === 'href') {
      el.setAttribute('href', value);
    } else if (prop === 'color') {
      el.style.color = value;
    } else if (prop === 'bgColor') {
      el.style.backgroundColor = value;
    } else if (prop === 'fontSize') {
      el.style.fontSize = value;
    } else if (prop === 'fontWeight') {
      el.style.fontWeight = value;
    } else if (prop === 'borderRadius') {
      el.style.borderRadius = value;
    } else if (prop === 'objectFit') {
      el.style.objectFit = value;
    }

    setSelectedInfo(buildElementSnapshot(el, win));
    syncFromIframe();
  };

  const handleDuplicateSelected = () => {
    const el = selectedElRef.current;
    if (!el || !el.parentNode) return;
    const copy = el.cloneNode(true);
    copy.removeAttribute('data-studio-selected');
    copy.removeAttribute('contenteditable');
    el.parentNode.insertBefore(copy, el.nextSibling);
    syncFromIframe();
    toast.success('Element duplicated');
  };

  const handleDeleteSelected = () => {
    const el = selectedElRef.current;
    if (!el || !el.parentNode) return;
    el.remove();
    selectedElRef.current = null;
    setSelectedInfo(null);
    syncFromIframe();
    toast.success('Element removed');
  };

  const handleMoveSelected = (dir) => {
    const el = selectedElRef.current;
    if (!el || !el.parentNode) return;
    if (dir === 'up' && el.previousElementSibling) {
      el.parentNode.insertBefore(el, el.previousElementSibling);
      syncFromIframe();
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (dir === 'down' && el.nextElementSibling) {
      el.parentNode.insertBefore(el.nextElementSibling, el);
      syncFromIframe();
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleInsertCheckoutHere = () => {
    const CHECKOUT_BLOCK_HTML = `<div data-funnel-checkout="true" style="margin:28px auto;max-width:960px;padding:24px;border:2px dashed #C25972;border-radius:16px;background:#F9EEF1;color:#1F171A;text-align:center;font-family:system-ui,sans-serif;"><strong style="font-size:15px;">Live Order Form Placement</strong><br/><span style="font-size:12px;color:#6B5B61;">Your real checkout form will appear right here on the live page. Use ↑ / ↓ in the editor to move it anywhere.</span></div>`;
    if (editorMode === 'code') {
      const next = html.includes('</body>')
        ? html.replace(/<\/body>/i, `\n<!-- FUNNEL_CHECKOUT -->\n</body>`)
        : `${html}\n<!-- FUNNEL_CHECKOUT -->`;
      handleCodeChange(next);
      toast.success('Inserted <!-- FUNNEL_CHECKOUT --> marker — move it anywhere in HTML!');
      return;
    }

    const doc = iframeRef.current?.contentDocument;
    if (!doc?.body) return;
    // Remove previous placeholder so there's only one clean checkout anchor
    doc.querySelectorAll('[data-funnel-checkout]').forEach((n) => n.remove());

    const wrapper = doc.createElement('div');
    wrapper.innerHTML = CHECKOUT_BLOCK_HTML;
    const node = wrapper.firstElementChild;
    const sel = selectedElRef.current;
    if (sel && sel.parentNode && sel !== doc.body) {
      sel.parentNode.insertBefore(node, sel.nextSibling);
    } else {
      doc.body.appendChild(node);
    }
    node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    syncFromIframe();
    toast.success('Checkout form placed here! Save to apply.');
  };

  const handleModeSwitch = (nextMode) => {
    if (nextMode === editorMode) return;
    if (editorMode === 'visual') {
      const doc = iframeRef.current?.contentDocument;
      if (doc) {
        const clean = serializeCleanHtml(doc);
        if (clean) setHtml(clean);
      }
    } else {
      setIframeSrcDoc(html);
    }
    setSelectedInfo(null);
    selectedElRef.current = null;
    setEditorMode(nextMode);
  };

  const handleCodeChange = (nextVal) => {
    setHtml(nextVal);
    setIframeSrcDoc(nextVal);
    setDirty(true);
  };

  const handleSelectParent = () => {
    const el = selectedElRef.current;
    const win = iframeRef.current?.contentWindow;
    if (!el || !el.parentElement || !win) return;
    const parent = el.parentElement;
    if (['html', 'body'].includes(parent.tagName.toLowerCase())) {
      toast('Already at the top-level section');
      return;
    }
    el.removeAttribute('data-studio-selected');
    el.removeAttribute('contenteditable');
    parent.setAttribute('data-studio-selected', '1');
    selectedElRef.current = parent;
    setSelectedInfo(buildElementSnapshot(parent, win));
    setAiScope('selected');
  };

  const handleAiQuickEdit = async (e, overridePrompt = '', forceScope = null) => {
    e?.preventDefault?.();
    const targetScope = forceScope || (selectedInfo ? aiScope : 'page');
    const promptText = String(
      overridePrompt || (forceScope === 'selected' ? aiSectionInstruction : aiInstruction) || ''
    ).trim();
    if (!promptText) {
      toast.error('Please write what you want AI to change');
      return;
    }

    const doc = iframeRef.current?.contentDocument;
    let currentHtml = html;
    if (editorMode === 'visual' && doc) {
      currentHtml = serializeCleanHtml(doc) || html;
    }

    let selectedHtml = '';
    if (targetScope === 'selected' && selectedElRef.current) {
      const clone = selectedElRef.current.cloneNode(true);
      clone.removeAttribute('data-studio-selected');
      clone.removeAttribute('data-studio-hover');
      clone.removeAttribute('contenteditable');
      selectedHtml = clone.outerHTML;
    }

    setAiEditing(true);
    try {
      const res = await funnelApi.aiEditHtml({
        currentHtml,
        selectedHtml,
        instruction: promptText,
        preferredProvider:
          aiEngine === 'groq-qwen' ? 'groq' : aiEngine === 'gemini-lite' ? 'gemini' : 'auto',
        preferredModel:
          aiEngine === 'groq-qwen'
            ? 'qwen/qwen3.8-27b'
            : aiEngine === 'gemini-lite'
            ? 'gemini-3.5-flash-lite'
            : '',
      });

      if (res?.isFragment && res?.fragmentHtml && selectedElRef.current && doc) {
        pushHistory(currentHtml);
        const wrapper = doc.createElement('div');
        wrapper.innerHTML = res.fragmentHtml;
        const replacement = wrapper.firstElementChild;
        if (replacement) {
          selectedElRef.current.replaceWith(replacement);
          replacement.setAttribute('data-studio-selected', '1');
          selectedElRef.current = replacement;
          const win = iframeRef.current?.contentWindow;
          setSelectedInfo(buildElementSnapshot(replacement, win));
        } else {
          selectedElRef.current.outerHTML = res.fragmentHtml;
          selectedElRef.current = null;
          setSelectedInfo(null);
        }
        const nextClean = serializeCleanHtml(doc);
        if (nextClean) {
          setHtml(nextClean);
          pushHistory(nextClean);
        }
        setDirty(true);
        setAiSectionInstruction('');
        if (forceScope !== 'selected') setAiInstruction('');
        toast.success(`Selected element updated via ${res.aiMeta?.model || 'AI'}!`);
        return;
      }

      if (res?.rawHtml) {
        pushHistory(currentHtml);
        setHtml(res.rawHtml);
        setIframeSrcDoc(res.rawHtml);
        pushHistory(res.rawHtml);
        setSelectedInfo(null);
        selectedElRef.current = null;
        setDirty(true);
        setAiInstruction('');
        toast.success(`Updated via ${res.aiMeta?.model || 'AI'}! (Click Undo anytime to revert)`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'AI Quick Edit failed');
    } finally {
      setAiEditing(false);
    }
  };

  const handleSave = async () => {
    if (!id || !entity) return;
    let finalHtml = html;
    if (editorMode === 'visual') {
      const doc = iframeRef.current?.contentDocument;
      if (doc) {
        finalHtml = serializeCleanHtml(doc) || html;
      }
    }

    setSaving(true);
    try {
      if (isFunnelMode) {
        await funnelApi.updateFunnel(id, {
          title: title.trim() || entity.title,
          renderMode: 'raw_html',
          rawHtml: finalHtml,
          content: {
            ...(entity.content || {}),
            attachLiveCheckout,
          },
        });
        queryClient.invalidateQueries({ queryKey: ['admin', 'funnel', id] });
        queryClient.invalidateQueries({ queryKey: ['admin', 'funnels'] });
      } else {
        await adminApi.updateAdminCmsPage(id, {
          title: title.trim() || entity.title,
          renderMode: 'raw_html',
          rawHtml: finalHtml,
          layoutMode: entity.layoutMode || 'CANVAS',
        });
        queryClient.invalidateQueries({ queryKey: ['cms', 'admin', 'pages'] });
      }
      setHtml(finalHtml);
      setDirty(false);
      toast.success('HTML page saved successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save HTML page');
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(html);
      setCopied(true);
      toast.success('HTML copied to clipboard');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Could not copy HTML');
    }
  };

  const handleDownload = () => {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const dlUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = `${(entity?.slug || title || 'landing-page').toLowerCase().replace(/[^a-z0-9-]+/g, '-')}.html`;
    a.click();
    URL.revokeObjectURL(dlUrl);
  };

  const previewHref = entity?.slug
    ? isFunnelMode
      ? `/lp/${entity.slug}${entity.status !== 'ACTIVE' ? '?preview=1' : ''}`
      : `/page/${entity.slug}`
    : '';

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#FAF7F5] text-sm text-[#6B5B61]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#C25972]" /> Loading HTML Page Studio...
      </div>
    );
  }

  if (!entity) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-[#FAF7F5] px-4 text-center">
        <p className="text-base font-bold text-[#1F171A]">Page not found</p>
        <button
          type="button"
          onClick={() => navigate(isFunnelMode ? '/admin/funnels' : '/admin/pages')}
          className="rounded-full bg-[#1F171A] px-5 py-2 text-xs font-semibold text-white"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F5F1EF] text-[#1F171A]">
      {/* TOP TOOLBAR */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#E6DCDF] bg-white px-3 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            to={isFunnelMode ? '/admin/funnels' : '/admin/pages'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E6DCDF] bg-[#FAF7F5] text-[#1F171A] hover:border-[#C25972]"
            title="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <input
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setDirty(true);
              }}
              className="w-44 truncate rounded-lg border border-transparent bg-transparent px-1.5 py-0.5 text-sm font-bold text-[#1F171A] outline-none hover:border-[#E6DCDF] focus:border-[#C25972] focus:bg-[#FAF7F5] sm:w-64"
            />
            <div className="flex items-center gap-1.5 px-1.5 text-[10px] font-semibold text-[#6B5B61]">
              <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-indigo-700">
                HTML Studio
              </span>
              {dirty && <span className="text-amber-700">● Unsaved changes</span>}
            </div>
          </div>
        </div>

        {/* Center Mode Switcher */}
        <div className="flex items-center gap-1 rounded-xl border border-[#E6DCDF] bg-[#FAF7F5] p-1">
          <button
            type="button"
            onClick={() => handleModeSwitch('visual')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              editorMode === 'visual'
                ? 'bg-[#1F171A] text-white shadow-2xs'
                : 'text-[#4A3F43] hover:bg-white'
            }`}
          >
            <MousePointerClick className="h-3.5 w-3.5" /> Click-to-Edit
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('code')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              editorMode === 'code'
                ? 'bg-[#1F171A] text-white shadow-2xs'
                : 'text-[#4A3F43] hover:bg-white'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" /> Code Editor
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5">
          <div className="hidden items-center gap-0.5 rounded-lg border border-[#E6DCDF] bg-[#FAF7F5] p-0.5 sm:flex">
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              title="Desktop View"
              className={`rounded-md p-1.5 ${
                device === 'desktop' ? 'bg-white text-[#1F171A] shadow-2xs' : 'text-[#6B5B61]'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              title="Mobile View"
              className={`rounded-md p-1.5 ${
                device === 'mobile' ? 'bg-white text-[#1F171A] shadow-2xs' : 'text-[#6B5B61]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              title="Saved versions"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E6DCDF] bg-white px-2 text-xs font-semibold text-[#1F171A] hover:border-[#C25972]"
            >
              <History className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">History ({savedRevisions.length})</span>
            </button>
            {showHistory && (
              <div className="absolute right-0 top-9 z-50 w-72 rounded-xl border border-[#E6DCDF] bg-white p-2 shadow-xl">
                <p className="px-2 pb-1 text-[11px] font-bold text-[#1F171A]">Saved versions</p>
                {savedRevisions.length === 0 ? (
                  <p className="px-2 py-3 text-[11px] text-[#6B5B61]">
                    No older versions yet. A snapshot is stored automatically each time you save.
                  </p>
                ) : (
                  <div className="max-h-64 space-y-1 overflow-y-auto">
                    {savedRevisions.map((rev, i) => (
                      <button
                        key={rev._id || i}
                        type="button"
                        onClick={() => handleRestoreRevision(rev)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] hover:bg-[#FAF7F5]"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-[#1F171A]">
                            {rev.label || 'Auto snapshot'}
                          </span>
                          <span className="block text-[10px] text-[#6B5B61]">
                            {rev.savedAt ? new Date(rev.savedAt).toLocaleString() : ''} · {rev.savedBy || 'Admin'}
                          </span>
                        </span>
                        <span className="shrink-0 rounded bg-[#F9EEF1] px-1.5 py-0.5 text-[10px] font-bold text-[#C25972]">
                          Restore
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleUndo}
            disabled={historyIndex <= 0}
            title="Undo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DCDF] bg-white text-[#1F171A] hover:border-[#C25972] disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
            title="Redo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DCDF] bg-white text-[#1F171A] hover:border-[#C25972] disabled:opacity-40"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleCopy}
            title="Copy HTML"
            className="hidden h-8 w-8 items-center justify-center rounded-lg border border-[#E6DCDF] bg-white text-[#1F171A] hover:border-[#C25972] md:inline-flex"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            title="Download .html"
            className="hidden h-8 w-8 items-center justify-center rounded-lg border border-[#E6DCDF] bg-white text-[#1F171A] hover:border-[#C25972] md:inline-flex"
          >
            <Download className="h-3.5 w-3.5" />
          </button>

          {previewHref && (
            <a
              href={previewHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E6DCDF] bg-white px-2.5 text-xs font-semibold text-[#1F171A] hover:border-[#C25972]"
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Preview</span>
              <ExternalLink className="h-3 w-3 opacity-60" />
            </a>
          )}

          <button
            type="button"
            onClick={() => setShowAiBar((v) => !v)}
            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-bold transition ${
              showAiBar
                ? 'border-[#C25972] bg-[#F9EEF1] text-[#C25972]'
                : 'border-[#E6DCDF] bg-white text-[#1F171A] hover:border-[#C25972]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">AI Edit</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#C25972] px-3.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#A44259] disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save
          </button>
        </div>
      </header>

      {/* AI QUICK EDIT PROMPT BAR */}
      {showAiBar && (
        <div className="shrink-0 border-b border-[#E8CBD3] bg-[#FDF7F8] px-3 py-2 sm:px-4">
          <form onSubmit={handleAiQuickEdit} className="flex flex-wrap items-center gap-2">
            <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-[#DFC4CC] bg-white px-3 py-1.5 shadow-2xs focus-within:border-[#C25972]">
              <Sparkles className="h-4 w-4 shrink-0 text-[#C25972]" />
              <input
                type="text"
                disabled={aiEditing}
                value={aiInstruction}
                onChange={(e) => setAiInstruction(e.target.value)}
                placeholder={
                  selectedInfo && aiScope === 'selected'
                    ? `Ask AI to edit ONLY selected <${selectedInfo.tag}>...`
                    : 'Ask AI to edit this page (e.g. সব লেখা বাংলায় করো, বাটন সবুজ করো)...'
                }
                className="w-full bg-transparent text-xs text-[#1F171A] outline-none placeholder:text-[#8E7B82] disabled:opacity-60"
              />
            </div>

            {selectedInfo && (
              <div className="flex items-center gap-0.5 rounded-xl border border-[#DFC4CC] bg-white p-0.5 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setAiScope('selected')}
                  className={`rounded-lg px-2 py-1 transition ${
                    aiScope === 'selected'
                      ? 'bg-[#C25972] text-white'
                      : 'text-[#6B5B61] hover:bg-[#FAF7F5]'
                  }`}
                >
                  Selected &lt;{selectedInfo.tag}&gt;
                </button>
                <button
                  type="button"
                  onClick={() => setAiScope('page')}
                  className={`rounded-lg px-2 py-1 transition ${
                    aiScope === 'page'
                      ? 'bg-[#1F171A] text-white'
                      : 'text-[#6B5B61] hover:bg-[#FAF7F5]'
                  }`}
                >
                  Full Page
                </button>
              </div>
            )}

            <select
              value={aiEngine}
              disabled={aiEditing}
              onChange={(e) => setAiEngine(e.target.value)}
              className="h-8 rounded-xl border border-[#DFC4CC] bg-white px-2.5 text-[11px] font-semibold text-[#1F171A] outline-none focus:border-[#C25972]"
            >
              <option value="auto">Auto AI</option>
              <option value="groq-qwen">Groq Qwen 3.8 27B</option>
              <option value="gemini-lite">Gemini 3.5 Flash-Lite</option>
            </select>

            <button
              type="submit"
              disabled={aiEditing}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[#C25972] px-3.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#A44259] disabled:opacity-60"
            >
              {aiEditing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Updating...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" /> Apply AI Edit
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowAiBar(false)}
              title="Hide AI bar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#6B5B61] hover:bg-white hover:text-[#1F171A]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </form>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {[
              'Translate all text into natural Bengali (বাংলা)',
              'Change all CTA buttons to rich emerald green (#16a34a)',
              'Highlight Cash on Delivery & 100% Authentic badge in Hero',
              'Make hero section dark luxury (#111827 background, gold accent)',
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={aiEditing}
                onClick={() => handleAiQuickEdit(null, chip)}
                className="rounded-full border border-[#E8CBD3] bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#6B4E58] transition hover:border-[#C25972] hover:text-[#C25972] disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* MAIN WORKSPACE */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {editorMode === 'code' && (
          <div className="flex w-full flex-col border-r border-[#E6DCDF] bg-[#16141A] md:w-[46%] md:min-w-[360px]">
            <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[11px] font-semibold text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Code2 className="h-3.5 w-3.5 text-[#E390A3]" /> index.html (HTML5 + CSS)
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {Math.max(1, Math.round(html.length / 1024))} KB
              </span>
            </div>
            <textarea
              value={html}
              onChange={(e) => handleCodeChange(e.target.value)}
              spellCheck={false}
              className="flex-1 resize-none bg-[#16141A] p-4 font-mono text-[12px] leading-relaxed text-slate-100 outline-none"
            />
          </div>
        )}

        {/* LIVE PREVIEW CANVAS */}
        <div className="flex min-w-0 flex-1 flex-col items-center overflow-auto bg-[#EFEAE7] p-3 sm:p-5">
          {editorMode === 'visual' && !selectedInfo && (
            <div className="mb-2.5 flex items-center gap-2 rounded-full border border-[#E6DCDF] bg-white px-4 py-1.5 text-[11px] font-medium text-[#4A3F43] shadow-2xs">
              <MousePointerClick className="h-3.5 w-3.5 text-[#C25972]" />
              Click any heading, text, button, or image below to edit it directly.
            </div>
          )}
          <div
            className={`min-h-full flex-1 overflow-hidden rounded-xl border border-[#DFD4D7] bg-white shadow-md transition-all ${
              device === 'mobile' ? 'w-[390px] max-w-full' : 'w-full'
            }`}
          >
            <iframe
              ref={iframeRef}
              title="HTML Studio Preview"
              srcDoc={iframeSrcDoc}
              sandbox="allow-same-origin"
              onLoad={attachIframeListeners}
              className="block h-full min-h-[calc(100vh-110px)] w-full border-0 bg-white"
            />
          </div>
        </div>

        {/* RIGHT INSPECTOR (Visual Mode) */}
        {editorMode === 'visual' && (
          <aside className="hidden w-80 shrink-0 flex-col border-l border-[#E6DCDF] bg-white lg:flex">
            {isFunnelMode && (
              <div className="space-y-2 border-b border-[#E6DCDF] bg-[#FAF7F5] p-3.5">
                <label className="flex cursor-pointer items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#1F171A]">Live Order Form</p>
                    <p className="text-[10px] text-[#6B5B61]">
                      Place anywhere using <code>&lt;!-- FUNNEL_CHECKOUT --&gt;</code>
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={attachLiveCheckout}
                    onChange={(e) => {
                      setAttachLiveCheckout(e.target.checked);
                      setDirty(true);
                    }}
                    className="h-4 w-4 accent-[#C25972]"
                  />
                </label>
                {attachLiveCheckout && (
                  <button
                    type="button"
                    onClick={handleInsertCheckoutHere}
                    className="w-full rounded-xl border border-[#C25972] bg-white px-3 py-1.5 text-[11px] font-bold text-[#C25972] transition hover:bg-[#F9EEF1]"
                  >
                    + Place Checkout Form {selectedInfo ? `After <${selectedInfo.tag}>` : 'Here'}
                  </button>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4">
              {!selectedInfo ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-[#6B5B61]">
                  <Layers className="mb-2 h-8 w-8 text-[#D8CDD0]" />
                  <p className="text-xs font-bold text-[#1F171A]">No Element Selected</p>
                  <p className="mt-1 text-[11px] leading-relaxed">
                    Click any element on the page to edit text, images, links, colors, or remove it.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#F9EEF1] px-2.5 py-1 font-mono text-[11px] font-bold text-[#C25972]">
                        &lt;{selectedInfo.tag}&gt;
                      </span>
                      <button
                        type="button"
                        onClick={handleSelectParent}
                        title="Select parent section/container"
                        className="rounded-lg border border-[#E6DCDF] bg-[#FAF7F5] px-2 py-1 text-[10px] font-bold text-[#4A3F43] hover:border-[#C25972] hover:text-[#C25972]"
                      >
                        ↑ Parent
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveSelected('up')}
                        title="Move element up"
                        className="rounded-lg border border-[#E6DCDF] p-1.5 text-[#1F171A] hover:border-[#C25972]"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveSelected('down')}
                        title="Move element down"
                        className="rounded-lg border border-[#E6DCDF] p-1.5 text-[#1F171A] hover:border-[#C25972]"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleDuplicateSelected}
                        title="Duplicate element"
                        className="rounded-lg border border-[#E6DCDF] p-1.5 text-[#1F171A] hover:border-[#C25972]"
                      >
                        <CopyPlus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleDeleteSelected}
                        title="Delete element"
                        className="rounded-lg border border-[#E6DCDF] p-1.5 text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {selectedInfo.isImage ? (
                    <div className="space-y-3">
                      <div className="overflow-hidden rounded-xl border border-[#E6DCDF] bg-[#FAF7F5]">
                        <img
                          src={selectedInfo.src}
                          alt={selectedInfo.alt || 'Preview'}
                          className="h-32 w-full object-cover"
                        />
                      </div>
                      <div>
                        <label className="mb-1 flex items-center gap-1 text-[11px] font-bold text-[#1F171A]">
                          <ImageIcon className="h-3 w-3 text-[#C25972]" /> Image URL
                        </label>
                        <input
                          type="url"
                          value={selectedInfo.src}
                          onChange={(e) => updateSelectedProp('src', e.target.value)}
                          placeholder="https://..."
                          className="h-9 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-3 text-[11px] outline-none focus:border-[#C25972] focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">
                          Alt Text
                        </label>
                        <input
                          type="text"
                          value={selectedInfo.alt}
                          onChange={(e) => updateSelectedProp('alt', e.target.value)}
                          className="h-9 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-3 text-[11px] outline-none focus:border-[#C25972] focus:bg-white"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">
                            Radius
                          </label>
                          <input
                            type="text"
                            value={selectedInfo.borderRadius}
                            onChange={(e) => updateSelectedProp('borderRadius', e.target.value)}
                            placeholder="12px"
                            className="h-9 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-2.5 text-[11px] outline-none focus:border-[#C25972]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">
                            Fit
                          </label>
                          <select
                            value={selectedInfo.objectFit}
                            onChange={(e) => updateSelectedProp('objectFit', e.target.value)}
                            className="h-9 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-2 text-[11px] outline-none focus:border-[#C25972]"
                          >
                            <option value="cover">Cover</option>
                            <option value="contain">Contain</option>
                            <option value="fill">Fill</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">
                          Text Content
                        </label>
                        <textarea
                          rows={4}
                          value={selectedInfo.text}
                          onChange={(e) => updateSelectedProp('text', e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-[#FAF7F5] p-2.5 text-xs outline-none focus:border-[#C25972] focus:bg-white"
                        />
                      </div>

                      {selectedInfo.isLink && (
                        <div>
                          <div className="mb-1 flex items-center justify-between">
                            <label className="flex items-center gap-1 text-[11px] font-bold text-[#1F171A]">
                              <Link2 className="h-3 w-3 text-[#C25972]" /> Link URL
                            </label>
                            {isFunnelMode && (
                              <button
                                type="button"
                                onClick={() => updateSelectedProp('href', '#funnel-checkout')}
                                className="rounded bg-[#F9EEF1] px-1.5 py-0.5 text-[9px] font-bold text-[#C25972]"
                              >
                                Use #funnel-checkout
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            value={selectedInfo.href}
                            onChange={(e) => updateSelectedProp('href', e.target.value)}
                            placeholder="https:// or #section"
                            className="h-9 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-3 font-mono text-[11px] outline-none focus:border-[#C25972] focus:bg-white"
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">
                            Text Color
                          </label>
                          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#FAF7F5] p-1">
                            <input
                              type="color"
                              value={selectedInfo.color}
                              onChange={(e) => updateSelectedProp('color', e.target.value)}
                              className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent"
                            />
                            <span className="font-mono text-[10px]">{selectedInfo.color}</span>
                          </div>
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">
                            Background
                          </label>
                          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#FAF7F5] p-1">
                            <input
                              type="color"
                              value={selectedInfo.bgColor}
                              onChange={(e) => updateSelectedProp('bgColor', e.target.value)}
                              className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent"
                            />
                            <span className="font-mono text-[10px]">{selectedInfo.bgColor}</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">
                            Font Size
                          </label>
                          <input
                            type="text"
                            value={selectedInfo.fontSize}
                            onChange={(e) => updateSelectedProp('fontSize', e.target.value)}
                            placeholder="16px"
                            className="h-9 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-2.5 text-[11px] outline-none focus:border-[#C25972]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">
                            Weight
                          </label>
                          <select
                            value={selectedInfo.fontWeight}
                            onChange={(e) => updateSelectedProp('fontWeight', e.target.value)}
                            className="h-9 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-2 text-[11px] outline-none focus:border-[#C25972]"
                          >
                            <option value="400">Normal</option>
                            <option value="500">Medium</option>
                            <option value="600">SemiBold</option>
                            <option value="700">Bold</option>
                            <option value="800">ExtraBold</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* AI EDIT FOR SELECTED ELEMENT / SECTION */}
                  <div className="rounded-2xl border border-[#E8CBD3] bg-[#FDF7F8] p-3 space-y-2">
                    <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#C25972]">
                      <Sparkles className="h-3.5 w-3.5" /> Edit Selected &lt;{selectedInfo.tag}&gt; with AI
                    </p>
                    <textarea
                      rows={2}
                      disabled={aiEditing}
                      value={aiSectionInstruction}
                      onChange={(e) => setAiSectionInstruction(e.target.value)}
                      placeholder={`Tell AI how to update ONLY this <${selectedInfo.tag}>...`}
                      className="w-full rounded-xl border border-[#DFC4CC] bg-white p-2 text-[11px] outline-none focus:border-[#C25972]"
                    />
                    <button
                      type="button"
                      disabled={aiEditing}
                      onClick={() => handleAiQuickEdit(null, aiSectionInstruction, 'selected')}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#C25972] px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#A44259] disabled:opacity-60"
                    >
                      {aiEditing ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" /> Updating &lt;{selectedInfo.tag}&gt;...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3 w-3" /> Apply to &lt;{selectedInfo.tag}&gt;
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
