import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookmarkPlus,
  Check,
  Code2,
  Copy,
  CopyPlus,
  Download,
  ExternalLink,
  Eye,
  FileUp,
  FolderOpen,
  Globe,
  History,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  Monitor,
  MousePointerClick,
  Plus,
  Redo2,
  Save,
  Smartphone,
  Award,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { funnelApi } from '../../api/funnel.api';
import { MediaPickerModal } from './components/MediaPickerModal';
import { GOOGLE_FONT_PRESETS, STUDIO_BLOCK_PRESETS } from './htmlStudioPresets';

const MonacoEditor = lazy(() => import('@monaco-editor/react'));

const EDITOR_STYLE_ID = '__studio-editor-styles';

function serializeCleanHtml(doc) {
  if (!doc?.documentElement) return '';
  const clone = doc.documentElement.cloneNode(true);
  clone.querySelector(`#${EDITOR_STYLE_ID}`)?.remove();
  clone.querySelectorAll('[contenteditable]').forEach((el) => el.removeAttribute('contenteditable'));
  clone.querySelectorAll('[data-studio-selected]').forEach((el) =>
    el.removeAttribute('data-studio-selected')
  );
  clone.querySelectorAll('[data-studio-idx]').forEach((el) => el.removeAttribute('data-studio-idx'));
  clone.querySelectorAll('[data-studio-hover]').forEach((el) =>
    el.removeAttribute('data-studio-hover')
  );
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
    hasChildIcons: !isImage && Boolean(el.querySelector('svg, img')),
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
    previewText: isImage
      ? el.getAttribute('alt') || 'Image'
      : String(el.innerText || el.textContent || '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 42) || `<${tag}>`,
  };
}

function setElementLabelSafely(el, nextText) {
  const hasIcons = Boolean(el.querySelector('svg, img'));
  if (!hasIcons) {
    el.innerText = nextText;
    return;
  }
  // Preserve inline icons/SVGs by updating the first non-empty text node (or appending one)
  const textNodes = Array.from(el.childNodes).filter((n) => n.nodeType === 3);
  if (textNodes.length > 0) {
    textNodes[0].nodeValue = nextText;
    for (let i = 1; i < textNodes.length; i += 1) {
      textNodes[i].nodeValue = '';
    }
  } else {
    el.appendChild(el.ownerDocument.createTextNode(nextText));
  }
}

export function AdminHtmlEditorPage({ mode = 'FUNNEL' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isFunnelMode = mode === 'FUNNEL';

  const iframeRef = useRef(null);
  const importFileRef = useRef(null);
  const selectedElsRef = useRef([]);
  const historyRef = useRef([]);
  const historyIndexRef = useRef(-1);

  const [editorMode, setEditorMode] = useState('visual'); // 'visual' | 'code'
  const [mobileView, setMobileView] = useState('visual'); // 'visual' | 'code' | 'preview' (<768px)
  const [inspectorTab, setInspectorTab] = useState('element'); // 'element' | 'seo' | 'blocks'
  const [device, setDevice] = useState('desktop'); // 'desktop' | 'mobile'
  const [title, setTitle] = useState('');
  const [html, setHtml] = useState('');
  const [iframeSrcDoc, setIframeSrcDoc] = useState('');
  const [iframeVersion, setIframeVersion] = useState(0);
  const [attachLiveCheckout, setAttachLiveCheckout] = useState(true);
  const [layoutMode, setLayoutMode] = useState('CANVAS');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [seoImage, setSeoImage] = useState('');

  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedItems, setSelectedItems] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [historyMeta, setHistoryMeta] = useState({ index: -1, length: 0 });
  const [mediaTarget, setMediaTarget] = useState(''); // '' | 'element' | 'og'

  const [showAiBar, setShowAiBar] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [aiInstruction, setAiInstruction] = useState('');
  const [aiSectionInstruction, setAiSectionInstruction] = useState('');
  const [aiScope, setAiScope] = useState('page'); // 'page' | 'selected'
  const [aiEngine, setAiEngine] = useState('auto');
  const [aiEditing, setAiEditing] = useState(false);
  const [aiChatHistory, setAiChatHistory] = useState([]);
  const [showAiHistory, setShowAiHistory] = useState(false);
  const [aiRefImages, setAiRefImages] = useState([]); // [{ id, name, mimeType, data, previewUrl }]
  const [aiRefUrl, setAiRefUrl] = useState('');
  const [aiRefHtml, setAiRefHtml] = useState('');
  const [aiAttachOpen, setAiAttachOpen] = useState(null); // null | 'url' | 'html'
  const aiImageInputRef = useRef(null);

  const selectedInfo = selectedItems.length === 1 ? selectedItems[0] : null;
  const isMultiSelect = selectedItems.length >= 2;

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

  const pushHistory = useCallback((nextHtml) => {
    if (!nextHtml) return;
    const current = historyRef.current;
    const curIdx = historyIndexRef.current;
    if (current[curIdx] === nextHtml) return;
    const sliced = current.slice(0, curIdx + 1);
    const updated = [...sliced, nextHtml].slice(-40);
    historyRef.current = updated;
    historyIndexRef.current = updated.length - 1;
    setHistoryMeta({ index: historyIndexRef.current, length: updated.length });
  }, []);

  useEffect(() => {
    if (!entity || dirty) return;
    const initialHtml =
      entity.rawHtml ||
      `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${entity.title || 'Landing Page'}</title><style>body{font-family:system-ui,sans-serif;margin:0;padding:48px 24px;background:#faf7f5;color:#1f171a;text-align:center;}h1{font-size:40px;margin-bottom:12px;}p{color:#6b5b61;max-width:560px;margin:0 auto 24px;}a.cta{display:inline-block;padding:14px 28px;border-radius:999px;background:#c25972;color:#fff;text-decoration:none;font-weight:700;}</style></head><body><h1>${entity.title || 'Your Landing Page'}</h1><p>Click any text, button, or image to edit. Hold Shift + Click to select multiple elements and edit them together with AI!</p><a class="cta" href="#funnel-checkout">Order Now</a></body></html>`;
    setTitle(entity.title || '');
    setHtml(initialHtml);
    setIframeSrcDoc(initialHtml);
    setAttachLiveCheckout(entity.content?.attachLiveCheckout !== false);
    setLayoutMode(entity.layoutMode || 'CANVAS');
    setSeoTitle(isFunnelMode ? entity.seo?.metaTitle || '' : entity.seoTitle || '');
    setSeoDescription(
      isFunnelMode ? entity.seo?.metaDescription || '' : entity.seoDescription || ''
    );
    setSeoImage(isFunnelMode ? entity.seo?.ogImage || '' : entity.featuredImage || '');
    historyRef.current = [initialHtml];
    historyIndexRef.current = 0;
    setHistoryMeta({ index: 0, length: 1 });
  }, [entity, dirty, isFunnelMode]);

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

  const refreshSelectionSnapshots = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    const els = selectedElsRef.current.filter((el) => el && el.isConnected);
    selectedElsRef.current = els;
    els.forEach((el, i) => {
      el.setAttribute('data-studio-selected', '1');
      el.setAttribute('data-studio-idx', String(i + 1));
    });
    if (!win) {
      setSelectedItems([]);
      return;
    }
    setSelectedItems(els.map((el) => buildElementSnapshot(el, win)).filter(Boolean));
  }, []);

  const clearSelection = useCallback(() => {
    selectedElsRef.current.forEach((el) => {
      el?.removeAttribute?.('data-studio-selected');
      el?.removeAttribute?.('data-studio-idx');
      el?.removeAttribute?.('contenteditable');
    });
    selectedElsRef.current = [];
    setSelectedItems([]);
    setAiScope('page');
  }, []);

  const syncFromIframe = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    const clean = serializeCleanHtml(doc);
    if (!clean) return;
    setHtml(clean);
    setDirty(true);
    pushHistory(clean);
  }, [pushHistory]);

  const handleRestoreRevision = (rev) => {
    if (!rev?.rawHtml) return;
    if (!window.confirm('Restore this saved version? Current unsaved edits will be replaced (Undo available).')) {
      return;
    }
    pushHistory(rev.rawHtml);
    setHtml(rev.rawHtml);
    setIframeSrcDoc(rev.rawHtml);
    setIframeVersion((v) => v + 1);
    clearSelection();
    setDirty(true);
    setShowHistory(false);
    toast.success('Version restored — click Save to keep it');
  };

  const handleUndo = () => {
    if (historyIndexRef.current <= 0) return;
    const nextIdx = historyIndexRef.current - 1;
    const prevHtml = historyRef.current[nextIdx];
    historyIndexRef.current = nextIdx;
    setHistoryMeta({ index: nextIdx, length: historyRef.current.length });
    setHtml(prevHtml);
    setIframeSrcDoc(prevHtml);
    setIframeVersion((v) => v + 1);
    clearSelection();
    setDirty(true);
  };

  const handleRedo = () => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    const nextIdx = historyIndexRef.current + 1;
    const nextHtml = historyRef.current[nextIdx];
    historyIndexRef.current = nextIdx;
    setHistoryMeta({ index: nextIdx, length: historyRef.current.length });
    setHtml(nextHtml);
    setIframeSrcDoc(nextHtml);
    setIframeVersion((v) => v + 1);
    clearSelection();
    setDirty(true);
  };

  const attachIframeListeners = useCallback(() => {
    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument;
    const win = iframe?.contentWindow;
    if (!doc || !win) return;

    doc.getElementById(EDITOR_STYLE_ID)?.remove();
    if (editorMode === 'visual') {
      const styleEl = doc.createElement('style');
      styleEl.id = EDITOR_STYLE_ID;
      styleEl.textContent = `
        [data-studio-hover="1"] {
          outline: 2px dashed rgba(194, 89, 114, 0.7) !important;
          outline-offset: 2px !important;
          cursor: pointer !important;
        }
        [data-studio-selected="1"] {
          outline: 2.5px solid #C25972 !important;
          outline-offset: 3px !important;
          position: relative;
        }
        [data-studio-selected="1"]::after {
          content: attr(data-studio-idx);
          position: absolute;
          top: -10px;
          left: -10px;
          width: 18px;
          height: 18px;
          border-radius: 999px;
          background: #C25972;
          color: #FFFFFF;
          font-family: system-ui, sans-serif;
          font-size: 10px;
          font-weight: 800;
          line-height: 18px;
          text-align: center;
          pointer-events: none;
          z-index: 99999;
          box-shadow: 0 2px 6px rgba(0,0,0,0.2);
        }
      `;
      (doc.head || doc.documentElement).appendChild(styleEl);
    }

    const isEditableTarget = (el) => {
      if (!el || el.nodeType !== 1) return false;
      const tag = el.tagName.toLowerCase();
      return !['html', 'body', 'head', 'style', 'script', 'meta', 'link', 'title'].includes(tag);
    };

    const handleMouseOver = (e) => {
      if (editorMode !== 'visual') return;
      const target = e.target;
      if (!isEditableTarget(target)) return;
      doc.querySelectorAll('[data-studio-hover]').forEach((n) => n.removeAttribute('data-studio-hover'));
      if (!selectedElsRef.current.includes(target)) {
        target.setAttribute('data-studio-hover', '1');
      }
    };

    const handleMouseOut = (e) => {
      e.target?.removeAttribute?.('data-studio-hover');
    };

    const handleClick = (e) => {
      if (editorMode !== 'visual') return;
      const target = e.target;
      if (!isEditableTarget(target)) return;
      e.preventDefault();
      e.stopPropagation();

      target.removeAttribute('data-studio-hover');
      const isShift = Boolean(e.shiftKey);

      if (isShift) {
        // Multi-select toggle!
        const existingIdx = selectedElsRef.current.indexOf(target);
        if (existingIdx !== -1) {
          target.removeAttribute('data-studio-selected');
          target.removeAttribute('data-studio-idx');
          target.removeAttribute('contenteditable');
          selectedElsRef.current = selectedElsRef.current.filter((n) => n !== target);
        } else {
          selectedElsRef.current.forEach((n) => n?.removeAttribute?.('contenteditable'));
          selectedElsRef.current = [...selectedElsRef.current, target];
        }
        refreshSelectionSnapshots();
        setAiScope(selectedElsRef.current.length > 0 ? 'selected' : 'page');
        setInspectorTab('element');
        return;
      }

      // Single select
      selectedElsRef.current.forEach((n) => {
        if (n !== target) {
          n?.removeAttribute?.('data-studio-selected');
          n?.removeAttribute?.('data-studio-idx');
          n?.removeAttribute?.('contenteditable');
        }
      });
      selectedElsRef.current = [target];

      const tag = target.tagName.toLowerCase();
      const canInlineEdit =
        [
          'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'li', 'a', 'button',
          'strong', 'em', 'label', 'td', 'th', 'small',
        ].includes(tag) ||
        (tag === 'div' && target.children.length === 0 && (target.textContent || '').trim().length > 0);
      if (canInlineEdit && !target.querySelector('svg, img')) {
        target.setAttribute('contenteditable', 'true');
        target.focus();
      }

      refreshSelectionSnapshots();
      setAiScope('page'); // Keep top AI bar on Full Page; right panel edits the selected element!
      setInspectorTab('element');
    };

    const handleInput = (e) => {
      if (editorMode !== 'visual') return;
      if (selectedElsRef.current.length === 1 && e.target === selectedElsRef.current[0]) {
        refreshSelectionSnapshots();
        setDirty(true);
      }
    };

    const handleBlur = (e) => {
      if (editorMode !== 'visual') return;
      if (selectedElsRef.current.includes(e.target)) {
        syncFromIframe();
      }
    };

    doc.addEventListener('mouseover', handleMouseOver);
    doc.addEventListener('mouseout', handleMouseOut);
    doc.addEventListener('click', handleClick, true);
    doc.addEventListener('input', handleInput);
    doc.addEventListener('focusout', handleBlur);
  }, [editorMode, refreshSelectionSnapshots, syncFromIframe]);

  useEffect(() => {
    attachIframeListeners();
  }, [attachIframeListeners]);

  const removeSelectedAt = (idx) => {
    const el = selectedElsRef.current[idx];
    el?.removeAttribute?.('data-studio-selected');
    el?.removeAttribute?.('data-studio-idx');
    el?.removeAttribute?.('contenteditable');
    selectedElsRef.current = selectedElsRef.current.filter((_, i) => i !== idx);
    refreshSelectionSnapshots();
    if (selectedElsRef.current.length === 0) setAiScope('page');
  };

  const updateSelectedProp = (prop, value) => {
    const el = selectedElsRef.current[0];
    const win = iframeRef.current?.contentWindow;
    if (!el || !win) return;

    if (prop === 'text') setElementLabelSafely(el, value);
    else if (prop === 'src') el.setAttribute('src', value);
    else if (prop === 'alt') el.setAttribute('alt', value);
    else if (prop === 'href') el.setAttribute('href', value);
    else if (prop === 'color') el.style.color = value;
    else if (prop === 'bgColor') el.style.backgroundColor = value;
    else if (prop === 'fontSize') el.style.fontSize = value;
    else if (prop === 'fontWeight') el.style.fontWeight = value;
    else if (prop === 'borderRadius') el.style.borderRadius = value;
    else if (prop === 'objectFit') el.style.objectFit = value;

    refreshSelectionSnapshots();
    syncFromIframe();
  };

  const handleDuplicateSelected = () => {
    const el = selectedElsRef.current[0];
    if (!el || !el.parentNode) return;
    const copy = el.cloneNode(true);
    copy.removeAttribute('data-studio-selected');
    copy.removeAttribute('data-studio-idx');
    copy.removeAttribute('contenteditable');
    el.parentNode.insertBefore(copy, el.nextSibling);
    syncFromIframe();
    toast.success('Element duplicated');
  };

  const handleDeleteSelected = () => {
    const els = selectedElsRef.current;
    if (!els.length) return;
    els.forEach((el) => el?.parentNode && el.remove());
    clearSelection();
    syncFromIframe();
    toast.success(els.length > 1 ? `Removed ${els.length} elements` : 'Element removed');
  };

  const handleMoveSelected = (dir) => {
    const el = selectedElsRef.current[0];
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

  const handleSelectParent = () => {
    const el = selectedElsRef.current[0];
    const win = iframeRef.current?.contentWindow;
    if (!el || !el.parentElement || !win) return;
    const parent = el.parentElement;
    if (['html', 'body'].includes(parent.tagName.toLowerCase())) {
      toast('Already at the top-level section');
      return;
    }
    clearSelection();
    selectedElsRef.current = [parent];
    refreshSelectionSnapshots();
    setAiScope('selected');
  };

  const handleInsertBlock = (block) => {
    if (editorMode === 'code') {
      const next = html.includes('</body>')
        ? html.replace(/<\/body>/i, `\n${block.html}\n</body>`)
        : `${html}\n${block.html}`;
      handleCodeChange(next);
      toast.success(`Inserted ${block.name}`);
      return;
    }
    const doc = iframeRef.current?.contentDocument;
    if (!doc?.body) return;
    if (block.id === 'checkout') {
      doc.querySelectorAll('[data-funnel-checkout]').forEach((n) => n.remove());
    }
    const wrapper = doc.createElement('div');
    wrapper.innerHTML = block.html;
    const node = wrapper.firstElementChild;
    const anchor = selectedElsRef.current[selectedElsRef.current.length - 1];
    if (anchor && anchor.parentNode && anchor !== doc.body) {
      anchor.parentNode.insertBefore(node, anchor.nextSibling);
    } else {
      doc.body.appendChild(node);
    }
    node?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    syncFromIframe();
    toast.success(`Added ${block.name}!`);
  };

  const handleAddGoogleFont = (font) => {
    const linkTag = `<link rel="stylesheet" href="${font.href}">`;
    let current = html;
    if (editorMode === 'visual') {
      const doc = iframeRef.current?.contentDocument;
      if (doc) current = serializeCleanHtml(doc) || html;
    }
    if (current.includes(font.href)) {
      toast(`${font.label} is already added`);
      return;
    }
    const next = /<\/head>/i.test(current)
      ? current.replace(/<\/head>/i, `  ${linkTag}\n</head>`)
      : `${linkTag}\n${current}`;
    const withFontCss = /<\/head>/i.test(next)
      ? next.replace(
          /<\/head>/i,
          `  <style>body{font-family:'${font.family}',system-ui,sans-serif !important;}</style>\n</head>`
        )
      : next;
    pushHistory(withFontCss);
    setHtml(withFontCss);
    setIframeSrcDoc(withFontCss);
    setDirty(true);
    toast.success(`${font.label} applied!`);
  };

  const handleImportHtmlFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (!text || text.trim().length < 10) {
        toast.error('Selected HTML file is empty');
        return;
      }
      pushHistory(text);
      setHtml(text);
      setIframeSrcDoc(text);
      clearSelection();
      setDirty(true);
      toast.success(`Imported ${file.name} — click Save to persist`);
    } catch {
      toast.error('Could not read HTML file');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveAsTemplate = async () => {
    if (isFunnelMode) return;
    try {
      await adminApi.createThemeTemplate({
        name: `${title || entity?.title || 'HTML Page'} Template`,
        type: 'PAGE',
        category: 'HTML Studio',
        layoutMode,
        status: 'ACTIVE',
        builderData: { version: 2, pageSettings: { layoutMode }, sections: [], rawHtml: html },
      });
      toast.success('Saved copy to Theme Template Library!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save template');
    }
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
    clearSelection();
    setEditorMode(nextMode);
  };

  const handleCodeChange = (nextVal) => {
    const val = String(nextVal ?? '');
    setHtml(val);
    setIframeSrcDoc(val);
    setDirty(true);
  };

  const replaceElementWithFragment = (doc, el, fragmentHtml) => {
    const range = doc.createRange();
    range.setStartBefore(el);
    const frag = range.createContextualFragment(fragmentHtml);
    const inserted = Array.from(frag.children);
    el.parentNode?.insertBefore(frag, el);
    el.remove();
    return inserted;
  };

  const compressImageToRef = (file) =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxW = 1200;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          resolve({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name || 'pasted-image.jpg',
            mimeType: 'image/jpeg',
            data: dataUrl.replace(/^data:image\/jpeg;base64,/, ''),
            previewUrl: dataUrl,
          });
        };
        img.onerror = () => resolve(null);
        img.src = reader.result;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });

  const handleAddAiRefImages = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f && /^image\//i.test(f.type));
    if (files.length === 0) return;
    const slots = Math.max(0, 4 - aiRefImages.length);
    if (slots === 0) {
      toast.error('Maximum 4 reference images allowed per command');
      return;
    }
    const items = (await Promise.all(files.slice(0, slots).map(compressImageToRef))).filter(Boolean);
    if (items.length > 0) {
      setAiRefImages((prev) => [...prev, ...items].slice(0, 4));
      toast.success(`Attached ${items.length} reference image${items.length > 1 ? 's' : ''}`);
    }
  };

  const handleAiPaste = async (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imgFiles = items
      .filter((it) => it.kind === 'file' && /^image\//i.test(it.type))
      .map((it) => it.getAsFile())
      .filter(Boolean);
    if (imgFiles.length > 0) {
      e.preventDefault();
      await handleAddAiRefImages(imgFiles);
    }
  };

  const handleRevertAiHistory = (entry) => {
    if (!entry?.htmlBefore) return;
    const doc = iframeRef.current?.contentDocument;
    const currentNow = editorMode === 'visual' && doc ? serializeCleanHtml(doc) || html : html;
    pushHistory(currentNow);
    setHtml(entry.htmlBefore);
    setIframeSrcDoc(entry.htmlBefore);
    setIframeVersion((v) => v + 1);
    pushHistory(entry.htmlBefore);
    clearSelection();
    setDirty(true);
    setAiChatHistory((prev) => [
      ...prev.slice(-19),
      {
        id: `${Date.now()}-rev`,
        role: 'assistant',
        text: `Reverted back before: "${String(entry.text || '').slice(0, 60)}"`,
        scope: entry.scope || 'page',
        ts: new Date().toISOString(),
        htmlBefore: currentNow,
      },
    ]);
    toast.success('Reverted to the exact previous state!');
  };

  const handleAiQuickEdit = async (e, overridePrompt = '', forceScope = null) => {
    e?.preventDefault?.();
    const promptText = String(
      overridePrompt || (forceScope === 'selected' ? aiSectionInstruction : aiInstruction) || ''
    ).trim();
    if (!promptText) {
      toast.error('Please write what you want AI to change');
      return;
    }

    // Instant deterministic undo/revert when user asks to go back to the previous state
    const isRevertCommand =
      /^(?:undo|revert|go\s+back|roll\s*back|cancel\s+(?:that|last)|restore\s+previous|আগের\s*(?:অবস্থায়|অবস্থায়|মতো|মত|টা|ডিজাইন)|পূর্বের\s*অবস্থায়|পেছনে\s*যাও|বাদ\s*দাও|রিভার্ট|আনডু)/i.test(
        promptText
      );
    if (isRevertCommand) {
      const lastEditable = [...aiChatHistory].reverse().find((h) => h.role === 'user' && h.htmlBefore);
      if (lastEditable) {
        handleRevertAiHistory(lastEditable);
        setAiInstruction('');
        setAiSectionInstruction('');
        return;
      }
      if (historyRef.current.index > 0) {
        handleUndo();
        setAiInstruction('');
        setAiSectionInstruction('');
        return;
      }
    }

    const looksFullPage =
      /redesign|re-design|entire\s+page|whole\s+page|full\s+page|রি\s*ডিজাইন|রিডিজাইন|পুরো\s*পেজ|পুরা\s*পেজ|সম্পূর্ণ\s*পেজ/i.test(
        promptText
      );
    const targetScope =
      forceScope || (looksFullPage ? 'page' : selectedElsRef.current.length > 0 ? aiScope : 'page');

    const doc = iframeRef.current?.contentDocument;
    let currentHtml = html;
    if (editorMode === 'visual' && doc) {
      currentHtml = serializeCleanHtml(doc) || html;
    }

    const selectedNodes = selectedElsRef.current.filter((n) => n && n.isConnected);
    const serializeNode = (node) => {
      const c = node.cloneNode(true);
      c.removeAttribute('data-studio-selected');
      c.removeAttribute('data-studio-idx');
      c.removeAttribute('data-studio-hover');
      c.removeAttribute('contenteditable');
      return c.outerHTML;
    };

    const payload = {
      currentHtml,
      instruction: promptText,
      conversationHistory: aiChatHistory.slice(-10).map(({ role, text, scope }) => ({
        role,
        text,
        scope,
      })),
      referenceImages: aiRefImages.map(({ mimeType, data, name }) => ({
        mimeType,
        data,
        label: `Attached image: ${name}`,
      })),
      referenceUrl: aiRefUrl.trim(),
      referenceHtml: aiRefHtml.trim(),
      preferredProvider:
        aiEngine === 'groq-qwen' ? 'groq' : aiEngine === 'gemini-lite' ? 'gemini' : 'auto',
      preferredModel:
        aiEngine === 'groq-qwen'
          ? 'qwen/qwen3.8-27b'
          : aiEngine === 'gemini-lite'
          ? 'gemini-3.5-flash-lite'
          : '',
    };

    if (targetScope === 'selected' && selectedNodes.length >= 2) {
      payload.selectedHtmls = selectedNodes.map(serializeNode);
    } else if (targetScope === 'selected' && selectedNodes.length === 1) {
      const targetNode = selectedNodes[0];
      payload.selectedHtml = serializeNode(targetNode);
      try {
        const win = iframeRef.current?.contentWindow;
        if (win) {
          const cs = win.getComputedStyle(targetNode);
          const keys = [
            'display',
            'position',
            'top',
            'right',
            'bottom',
            'left',
            'zIndex',
            'margin',
            'padding',
            'width',
            'maxWidth',
            'backgroundColor',
            'backgroundImage',
            'color',
            'fontFamily',
            'fontSize',
            'fontWeight',
            'textAlign',
            'borderRadius',
            'boxShadow',
            'gridTemplateColumns',
            'gap',
            'opacity',
            'transform',
          ];
          const pairs = keys
            .map((k) => [k, cs[k]])
            .filter(([, v]) => v && v !== 'none' && v !== 'auto' && v !== 'normal' && v !== 'rgba(0, 0, 0, 0)');
          payload.selectedStyleContext = pairs.map(([k, v]) => `${k}: ${v}`).join('; ');
        }
      } catch {
        // non-fatal
      }
    }

    const attachmentsMeta = {
      imagesCount: aiRefImages.length,
      hasUrl: Boolean(aiRefUrl.trim()),
      hasHtml: Boolean(aiRefHtml.trim()),
    };

    const recordTurn = (scopeUsed, assistantText) => {
      setAiChatHistory((prev) => [
        ...prev.slice(-18),
        {
          id: `${Date.now()}-u`,
          role: 'user',
          text: promptText,
          scope: scopeUsed,
          ts: new Date().toISOString(),
          htmlBefore: currentHtml,
          attachments: attachmentsMeta,
        },
        {
          id: `${Date.now()}-a`,
          role: 'assistant',
          text: assistantText,
          scope: scopeUsed,
          ts: new Date().toISOString(),
        },
      ]);
      setAiRefImages([]);
      setAiRefUrl('');
      setAiRefHtml('');
      setAiAttachOpen(null);
    };

    setAiEditing(true);
    try {
      const res = await funnelApi.aiEditHtml(payload);

      if (res?.isBatch && Array.isArray(res.fragments) && doc && selectedNodes.length >= 2) {
        pushHistory(currentHtml);
        const nextSelected = [];
        selectedNodes.forEach((node, idx) => {
          const fragHtml = res.fragments[idx];
          if (fragHtml && node.parentNode) {
            const inserted = replaceElementWithFragment(doc, node, fragHtml);
            nextSelected.push(...inserted);
          }
        });
        selectedElsRef.current = nextSelected;
        refreshSelectionSnapshots();
        const nextClean = serializeCleanHtml(doc);
        if (nextClean) {
          setHtml(nextClean);
          pushHistory(nextClean);
        }
        setDirty(true);
        setAiSectionInstruction('');
        if (forceScope !== 'selected') setAiInstruction('');
        recordTurn('batch', `Updated ${res.fragments.length} elements via ${res.aiMeta?.model || 'AI'}`);
        toast.success(`Updated ${res.fragments.length} selected elements via ${res.aiMeta?.model || 'AI'}!`);
        return;
      }

      if (res?.isFragment && res?.fragmentHtml && selectedNodes.length === 1 && doc) {
        pushHistory(currentHtml);
        const inserted = replaceElementWithFragment(doc, selectedNodes[0], res.fragmentHtml);
        selectedElsRef.current = inserted;
        refreshSelectionSnapshots();
        const nextClean = serializeCleanHtml(doc);
        if (nextClean) {
          setHtml(nextClean);
          pushHistory(nextClean);
        }
        setDirty(true);
        setAiSectionInstruction('');
        if (forceScope !== 'selected') setAiInstruction('');
        recordTurn('selected', `Updated selected element via ${res.aiMeta?.model || 'AI'}`);
        toast.success(`Selected element updated via ${res.aiMeta?.model || 'AI'}!`);
        return;
      }

      if (res?.rawHtml) {
        pushHistory(currentHtml);
        setHtml(res.rawHtml);
        setIframeSrcDoc(res.rawHtml);
        setIframeVersion((v) => v + 1);
        pushHistory(res.rawHtml);
        clearSelection();
        setDirty(true);
        setAiInstruction('');
        recordTurn('page', `Updated full page via ${res.aiMeta?.model || 'AI'}`);
        const switchNote = res.aiMeta?.autoSwitchedFromGroq
          ? ' (auto-used Gemini for large HTML)'
          : '';
        toast.success(
          `Page updated via ${res.aiMeta?.model || 'AI'}${switchNote}! (Click Undo to revert)`
        );
      } else if (!res?.isBatch && !res?.isFragment) {
        toast.error('AI did not return updated HTML. Please try again.');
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
      if (doc) finalHtml = serializeCleanHtml(doc) || html;
    }

    setSaving(true);
    try {
      if (isFunnelMode) {
        await funnelApi.updateFunnel(id, {
          title: title.trim() || entity.title,
          renderMode: 'raw_html',
          rawHtml: finalHtml,
          seo: {
            ...(entity.seo || {}),
            metaTitle: seoTitle.trim(),
            metaDescription: seoDescription.trim(),
            ogImage: seoImage.trim(),
          },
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
          layoutMode,
          seoTitle: seoTitle.trim(),
          seoDescription: seoDescription.trim(),
          featuredImage: seoImage.trim(),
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
      <div className="flex h-[100dvh] items-center justify-center bg-[#FAF7F5] text-sm text-[#6B5B61]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#C25972]" /> Loading HTML Page Studio...
      </div>
    );
  }

  if (!entity) {
    return (
      <div className="flex h-[100dvh] flex-col items-center justify-center gap-3 bg-[#FAF7F5] px-4 text-center">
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
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#F5F1EF] text-[#1F171A]">
      {/* TOP TOOLBAR */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#E6DCDF] bg-white px-3 py-2 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none sm:gap-2.5">
          <Link
            to={isFunnelMode ? '/admin/funnels' : '/admin/pages'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E6DCDF] bg-[#FAF7F5] text-[#1F171A] hover:border-[#C25972]"
            title="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <input
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setDirty(true);
              }}
              className="w-28 min-w-0 flex-1 truncate rounded-lg border border-transparent bg-transparent px-1.5 py-0.5 text-sm font-bold text-[#1F171A] outline-none hover:border-[#E6DCDF] focus:border-[#C25972] focus:bg-[#FAF7F5] sm:w-56"
            />
            <div className="flex items-center gap-1.5 px-1.5 text-[10px] font-semibold text-[#6B5B61]">
              <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-indigo-700">HTML Studio</span>
              {dirty && <span className="text-amber-700">● Unsaved</span>}
            </div>
          </div>
        </div>

        {/* Center Mode Switcher: Desktop 2-way (Click-to-Edit | Code Editor) */}
        <div className="hidden items-center gap-1 rounded-xl border border-[#E6DCDF] bg-[#FAF7F5] p-1 md:flex">
          <button
            type="button"
            onClick={() => {
              handleModeSwitch('visual');
              setMobileView('visual');
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              editorMode === 'visual' ? 'bg-[#1F171A] text-white shadow-2xs' : 'text-[#4A3F43] hover:bg-white'
            }`}
          >
            <MousePointerClick className="h-3.5 w-3.5" /> Click-to-Edit
          </button>
          <button
            type="button"
            onClick={() => {
              handleModeSwitch('code');
              setMobileView('code');
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              editorMode === 'code' ? 'bg-[#1F171A] text-white shadow-2xs' : 'text-[#4A3F43] hover:bg-white'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" /> Code Editor
          </button>
        </div>

        {/* Center Mode Switcher: Mobile 3-way (Visual | Code | Preview) */}
        <div className="order-last flex w-full items-center gap-1 rounded-xl border border-[#E6DCDF] bg-[#FAF7F5] p-1 md:hidden">
          <button
            type="button"
            onClick={() => {
              handleModeSwitch('visual');
              setMobileView('visual');
            }}
            className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold transition ${
              mobileView === 'visual' ? 'bg-[#1F171A] text-white shadow-2xs' : 'text-[#4A3F43] hover:bg-white'
            }`}
          >
            <MousePointerClick className="h-3.5 w-3.5" /> Visual
          </button>
          <button
            type="button"
            onClick={() => {
              handleModeSwitch('code');
              setMobileView('code');
            }}
            className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold transition ${
              mobileView === 'code' ? 'bg-[#1F171A] text-white shadow-2xs' : 'text-[#4A3F43] hover:bg-white'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" /> Code
          </button>
          <button
            type="button"
            onClick={() => {
              handleModeSwitch('code');
              setMobileView('preview');
            }}
            className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold transition ${
              mobileView === 'preview' ? 'bg-[#1F171A] text-white shadow-2xs' : 'text-[#4A3F43] hover:bg-white'
            }`}
          >
            <Eye className="h-3.5 w-3.5" /> Preview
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
              <div className="absolute left-0 top-9 z-50 w-72 max-w-[calc(100vw-1.5rem)] rounded-xl border border-[#E6DCDF] bg-white p-2 shadow-xl sm:left-auto sm:right-0">
                <p className="px-2 pb-1 text-[11px] font-bold text-[#1F171A]">Saved versions</p>
                {savedRevisions.length === 0 ? (
                  <p className="px-2 py-3 text-[11px] text-[#6B5B61]">
                    Snapshots are saved automatically each time you click Save.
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
            disabled={historyMeta.index <= 0}
            title="Undo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DCDF] bg-white text-[#1F171A] hover:border-[#C25972] disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyMeta.index >= historyMeta.length - 1}
            title="Redo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6DCDF] bg-white text-[#1F171A] hover:border-[#C25972] disabled:opacity-40"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => importFileRef.current?.click()}
            title="Import .html file"
            className="hidden h-8 w-8 items-center justify-center rounded-lg border border-[#E6DCDF] bg-white text-[#1F171A] hover:border-[#C25972] md:inline-flex"
          >
            <FileUp className="h-3.5 w-3.5" />
          </button>
          <input
            ref={importFileRef}
            type="file"
            accept=".html,.htm,text/html"
            className="hidden"
            onChange={handleImportHtmlFile}
          />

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
            <Award className="h-3.5 w-3.5" />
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
              <Award className="h-4 w-4 shrink-0 text-[#C25972]" />
              <input
                type="text"
                disabled={aiEditing}
                value={aiInstruction}
                onChange={(e) => setAiInstruction(e.target.value)}
                onPaste={handleAiPaste}
                placeholder={
                  isMultiSelect && aiScope === 'selected'
                    ? `Ask AI to edit ALL ${selectedItems.length} Shift-selected elements together...`
                    : selectedInfo && aiScope === 'selected'
                    ? `Ask AI to edit ONLY selected <${selectedInfo.tag}> (paste image or type "undo")...`
                    : 'Ask AI to edit (paste screenshot, or type "undo")...'
                }
                className="w-full bg-transparent text-xs text-[#1F171A] outline-none placeholder:text-[#8E7B82] disabled:opacity-60"
              />
            </div>

            <input
              ref={aiImageInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                handleAddAiRefImages(e.target.files);
                e.target.value = '';
              }}
            />

            {selectedItems.length > 0 && (
              <div className="flex items-center gap-0.5 rounded-xl border border-[#DFC4CC] bg-white p-0.5 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setAiScope('selected')}
                  className={`rounded-lg px-2 py-1 transition ${
                    aiScope === 'selected' ? 'bg-[#C25972] text-white' : 'text-[#6B5B61] hover:bg-[#FAF7F5]'
                  }`}
                >
                  {isMultiSelect
                    ? `${selectedItems.length} Selected`
                    : `Selected <${selectedInfo?.tag}>`}
                </button>
                <button
                  type="button"
                  onClick={() => setAiScope('page')}
                  className={`rounded-lg px-2 py-1 transition ${
                    aiScope === 'page' ? 'bg-[#1F171A] text-white' : 'text-[#6B5B61] hover:bg-[#FAF7F5]'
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
                  <Award className="h-3.5 w-3.5" /> Apply AI Edit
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

          <div className="no-scrollbar mt-1.5 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:pb-0">
            <button
              type="button"
              disabled={aiEditing}
              onClick={() => aiImageInputRef.current?.click()}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition ${
                aiRefImages.length > 0
                  ? 'border-[#C25972] bg-[#C25972] text-white'
                  : 'border-[#DFC4CC] bg-white text-[#6B4E58] hover:border-[#C25972] hover:text-[#C25972]'
              }`}
            >
              <ImageIcon className="h-3 w-3" />
              Image{aiRefImages.length > 0 ? ` (${aiRefImages.length})` : ''}
            </button>
            <button
              type="button"
              disabled={aiEditing}
              onClick={() => setAiAttachOpen((v) => (v === 'url' ? null : 'url'))}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition ${
                aiRefUrl.trim() || aiAttachOpen === 'url'
                  ? 'border-[#C25972] bg-[#C25972] text-white'
                  : 'border-[#DFC4CC] bg-white text-[#6B4E58] hover:border-[#C25972] hover:text-[#C25972]'
              }`}
            >
              <Link2 className="h-3 w-3" />
              Link
            </button>
            <button
              type="button"
              disabled={aiEditing}
              onClick={() => setAiAttachOpen((v) => (v === 'html' ? null : 'html'))}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition ${
                aiRefHtml.trim() || aiAttachOpen === 'html'
                  ? 'border-[#C25972] bg-[#C25972] text-white'
                  : 'border-[#DFC4CC] bg-white text-[#6B4E58] hover:border-[#C25972] hover:text-[#C25972]'
              }`}
            >
              <Code2 className="h-3 w-3" />
              HTML
            </button>
            {aiChatHistory.length > 0 && (
              <button
                type="button"
                onClick={() => setShowAiHistory((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition ${
                  showAiHistory
                    ? 'border-[#1F171A] bg-[#1F171A] text-white'
                    : 'border-[#DFC4CC] bg-white text-[#1F171A] hover:border-[#1F171A]'
                }`}
              >
                <History className="h-3 w-3" />
                History ({Math.ceil(aiChatHistory.length / 2)})
              </button>
            )}
            <span className="mx-1 h-3 w-px shrink-0 bg-[#E8CBD3]" />
            {[
              'Translate all text into natural Bengali',
              'Change CTA button background to rich green (#16a34a)',
              'Make text bolder and increase contrast',
              'Highlight Cash on Delivery badge',
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={aiEditing}
                onClick={() => handleAiQuickEdit(null, chip)}
                className="shrink-0 rounded-full border border-[#E8CBD3] bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#6B4E58] transition hover:border-[#C25972] hover:text-[#C25972] disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>

          {aiRefImages.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {aiRefImages.map((img) => (
                <div
                  key={img.id}
                  className="group relative flex items-center gap-1.5 rounded-lg border border-[#E8CBD3] bg-white p-1 pr-2"
                >
                  <img src={img.previewUrl} alt={img.name} className="h-8 w-8 rounded object-cover" />
                  <span className="max-w-[110px] truncate text-[10px] font-semibold text-[#6B4E58]">
                    {img.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAiRefImages((prev) => prev.filter((x) => x.id !== img.id))}
                    className="ml-0.5 rounded-full bg-rose-50 p-0.5 text-rose-600 hover:bg-rose-100"
                    title="Remove image"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {aiAttachOpen === 'url' && (
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-[#DFC4CC] bg-white px-3 py-1.5">
              <Link2 className="h-3.5 w-3.5 shrink-0 text-[#C25972]" />
              <input
                type="url"
                value={aiRefUrl}
                onChange={(e) => setAiRefUrl(e.target.value)}
                placeholder="Paste reference website/section URL (https://...) for AI to follow or link..."
                className="w-full bg-transparent text-xs text-[#1F171A] outline-none placeholder:text-[#8E7B82]"
              />
              {aiRefUrl && (
                <button
                  type="button"
                  onClick={() => setAiRefUrl('')}
                  className="text-[#8E7B82] hover:text-[#1F171A]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          {aiAttachOpen === 'html' && (
            <div className="mt-2 rounded-xl border border-[#DFC4CC] bg-white p-2">
              <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-[#6B4E58]">
                <span className="inline-flex items-center gap-1">
                  <Code2 className="h-3 w-3 text-[#C25972]" /> Reference HTML / CSS Snippet
                </span>
                {aiRefHtml && (
                  <button
                    type="button"
                    onClick={() => setAiRefHtml('')}
                    className="text-rose-600 hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
              <textarea
                rows={4}
                value={aiRefHtml}
                onChange={(e) => setAiRefHtml(e.target.value)}
                placeholder="Paste HTML or CSS code here so AI can adapt, copy, or insert it..."
                className="w-full resize-y rounded-lg border border-[#EDE3E6] bg-[#FAF7F5] p-2 font-mono text-[11px] text-[#1F171A] outline-none focus:border-[#C25972]"
              />
            </div>
          )}

          {showAiHistory && aiChatHistory.length > 0 && (
            <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto rounded-xl border border-[#E8CBD3] bg-white p-2.5">
              <div className="flex items-center justify-between border-b border-[#F2E7EA] pb-1 text-[10px] font-bold text-[#6B4E58]">
                <span>AI Command History (session memory)</span>
                <button
                  type="button"
                  onClick={() => setAiChatHistory([])}
                  className="text-rose-600 hover:underline"
                >
                  Clear History
                </button>
              </div>
              {aiChatHistory.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-start justify-between gap-2 rounded-lg px-2 py-1 text-[11px] ${
                    item.role === 'user' ? 'bg-[#FDF7F8] text-[#1F171A]' : 'bg-[#F8F8F8] text-[#5B4D52]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <span className="mr-1.5 text-[9px] font-extrabold uppercase text-[#C25972]">
                      {item.role === 'user' ? 'You' : 'AI'}
                    </span>
                    <span className="break-words">{item.text}</span>
                    {item.attachments?.imagesCount > 0 && (
                      <span className="ml-1.5 rounded bg-[#E8CBD3]/60 px-1 text-[9px] font-bold text-[#6B4E58]">
                        +{item.attachments.imagesCount} img
                      </span>
                    )}
                    {item.attachments?.hasUrl && (
                      <span className="ml-1 rounded bg-[#E8CBD3]/60 px-1 text-[9px] font-bold text-[#6B4E58]">
                        +link
                      </span>
                    )}
                    {item.attachments?.hasHtml && (
                      <span className="ml-1 rounded bg-[#E8CBD3]/60 px-1 text-[9px] font-bold text-[#6B4E58]">
                        +html
                      </span>
                    )}
                  </div>
                  {item.role === 'user' && item.htmlBefore && (
                    <button
                      type="button"
                      onClick={() => handleRevertAiHistory(item)}
                      className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-[#DFC4CC] bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#C25972] hover:bg-[#C25972] hover:text-white"
                      title="Revert page to right before this command"
                    >
                      <Undo2 className="h-2.5 w-2.5" /> Revert
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MAIN WORKSPACE */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
        {editorMode === 'code' && (
          <div
            className={`${
              mobileView === 'preview' ? 'hidden md:flex' : 'flex'
            } min-h-0 w-full flex-1 flex-col border-b border-[#E6DCDF] bg-[#1E1E1E] md:h-auto md:w-[48%] md:min-w-[380px] md:flex-none md:border-b-0 md:border-r`}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[11px] font-semibold text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Code2 className="h-3.5 w-3.5 text-[#E390A3]" /> index.html (Monaco Editor)
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {Math.max(1, Math.round(html.length / 1024))} KB · Ctrl+F Search
              </span>
            </div>
            <div className="min-h-0 flex-1">
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading code editor...
                  </div>
                }
              >
                <MonacoEditor
                  height="100%"
                  defaultLanguage="html"
                  theme="vs-dark"
                  value={html}
                  onChange={handleCodeChange}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 12,
                    wordWrap: 'on',
                    automaticLayout: true,
                    tabSize: 2,
                    scrollBeyondLastLine: false,
                  }}
                />
              </Suspense>
            </div>
          </div>
        )}

        {/* LIVE PREVIEW CANVAS */}
        <div
          className={`${
            editorMode === 'code' && mobileView === 'code' ? 'hidden md:flex' : 'flex'
          } min-h-0 min-w-0 flex-1 flex-col items-center overflow-auto bg-[#EFEAE7] p-2.5 sm:p-5`}
        >
          <div
            className={`min-h-0 h-full flex-1 overflow-hidden rounded-xl border border-[#DFD4D7] bg-white shadow-md transition-all ${
              device === 'mobile' ? 'w-[390px] max-w-full' : 'w-full'
            }`}
          >
            <iframe
              key={iframeVersion}
              ref={iframeRef}
              title="HTML Studio Preview"
              srcDoc={iframeSrcDoc}
              sandbox="allow-same-origin"
              onLoad={attachIframeListeners}
              className="block h-full min-h-0 w-full border-0 bg-white"
            />
          </div>
        </div>

        {/* RIGHT INSPECTOR (Visual Mode) */}
        {editorMode === 'visual' && (
          <>
            <button
              type="button"
              onClick={() => setMobileInspectorOpen(true)}
              className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-30 inline-flex items-center gap-1.5 rounded-full bg-[#1F171A] px-4 py-2.5 text-xs font-semibold text-white shadow-xl lg:hidden"
            >
              <Layers className="h-3.5 w-3.5" /> Inspector
            </button>
            {mobileInspectorOpen && (
              <div
                className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
                onClick={() => setMobileInspectorOpen(false)}
              />
            )}
            <aside
              className={`${
                mobileInspectorOpen
                  ? 'fixed inset-y-0 right-0 z-40 flex w-[88vw] max-w-[340px] shadow-2xl lg:static lg:z-auto lg:w-80 lg:shadow-none'
                  : 'hidden lg:flex lg:w-80'
              } shrink-0 flex-col border-l border-[#E6DCDF] bg-white`}
            >
            {/* Inspector Tabs */}
            <div className="flex items-center border-b border-[#E6DCDF] bg-[#FAF7F5] p-1 text-[11px] font-bold">
              <div className="grid flex-1 grid-cols-3">
                {[
                  { id: 'element', label: 'Edit', icon: Layers },
                  { id: 'blocks', label: 'Blocks', icon: Plus },
                  { id: 'seo', label: 'SEO & Head', icon: Globe },
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setInspectorTab(t.id)}
                      className={`flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
                        inspectorTab === t.id
                          ? 'bg-white text-[#C25972] shadow-2xs'
                          : 'text-[#6B5B61] hover:text-[#1F171A]'
                      }`}
                    >
                      <Icon className="h-3 w-3" /> {t.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setMobileInspectorOpen(false)}
                title="Close Inspector"
                className="ml-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6B5B61] hover:bg-white hover:text-[#1F171A] lg:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {inspectorTab === 'blocks' && (
              <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
                <p className="text-[11px] text-[#6B5B61]">
                  Click any block to insert it {selectedInfo ? `after <${selectedInfo.tag}>` : 'at the bottom of the page'}.
                </p>
                {STUDIO_BLOCK_PRESETS.filter((b) => isFunnelMode || b.id !== 'checkout').map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => handleInsertBlock(b)}
                    className="flex w-full items-center justify-between rounded-xl border border-[#E6DCDF] bg-[#FAF7F5] px-3 py-2.5 text-left text-xs font-bold text-[#1F171A] transition hover:border-[#C25972] hover:bg-[#F9EEF1]"
                  >
                    <span>{b.name}</span>
                    <Plus className="h-3.5 w-3.5 text-[#C25972]" />
                  </button>
                ))}
              </div>
            )}

            {inspectorTab === 'seo' && (
              <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">SEO Meta Title</label>
                  <input
                    type="text"
                    value={seoTitle}
                    onChange={(e) => {
                      setSeoTitle(e.target.value);
                      setDirty(true);
                    }}
                    placeholder={title || 'Page title for Google & Facebook'}
                    className="h-9 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-3 text-xs outline-none focus:border-[#C25972] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">Meta Description</label>
                  <textarea
                    rows={3}
                    value={seoDescription}
                    onChange={(e) => {
                      setSeoDescription(e.target.value);
                      setDirty(true);
                    }}
                    placeholder="Short summary for search engines & social sharing..."
                    className="w-full rounded-xl border border-slate-200 bg-[#FAF7F5] p-2.5 text-xs outline-none focus:border-[#C25972] focus:bg-white"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-[11px] font-bold text-[#1F171A]">OG / Share Image</label>
                    <button
                      type="button"
                      onClick={() => setMediaTarget('og')}
                      className="inline-flex items-center gap-1 rounded bg-[#F9EEF1] px-1.5 py-0.5 text-[10px] font-bold text-[#C25972]"
                    >
                      <FolderOpen className="h-3 w-3" /> Media
                    </button>
                  </div>
                  <input
                    type="url"
                    value={seoImage}
                    onChange={(e) => {
                      setSeoImage(e.target.value);
                      setDirty(true);
                    }}
                    placeholder="https:// or /uploads/..."
                    className="h-9 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-3 text-[11px] outline-none focus:border-[#C25972] focus:bg-white"
                  />
                </div>

                {!isFunnelMode && (
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">Layout Mode</label>
                    <select
                      value={layoutMode}
                      onChange={(e) => {
                        setLayoutMode(e.target.value);
                        setDirty(true);
                      }}
                      className="h-9 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-2.5 text-xs outline-none focus:border-[#C25972]"
                    >
                      <option value="CANVAS">Full Canvas (No Header/Footer)</option>
                      <option value="DEFAULT">With Store Header &amp; Footer</option>
                      <option value="HEADER_ONLY">Header Only</option>
                      <option value="FOOTER_ONLY">Footer Only</option>
                    </select>
                  </div>
                )}

                <div className="border-t border-[#E6DCDF] pt-3 space-y-2">
                  <p className="flex items-center gap-1 text-[11px] font-bold text-[#1F171A]">
                    <Type className="h-3.5 w-3.5 text-[#C25972]" /> Apply Google Font
                  </p>
                  <div className="space-y-1.5">
                    {GOOGLE_FONT_PRESETS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => handleAddGoogleFont(f)}
                        className="flex w-full items-center justify-between rounded-xl border border-[#E6DCDF] bg-[#FAF7F5] px-3 py-1.5 text-[11px] font-semibold text-[#1F171A] hover:border-[#C25972]"
                      >
                        <span>{f.label}</span>
                        <span className="text-[10px] text-[#C25972]">Apply</span>
                      </button>
                    ))}
                  </div>
                </div>

                {!isFunnelMode && (
                  <button
                    type="button"
                    onClick={handleSaveAsTemplate}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E6DCDF] bg-white px-3 py-2 text-xs font-bold text-[#1F171A] hover:border-[#C25972] hover:text-[#C25972]"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" /> Save as Template
                  </button>
                )}
              </div>
            )}

            {inspectorTab === 'element' && (
              <>
                {isFunnelMode && (
                  <div className="space-y-2 border-b border-[#E6DCDF] bg-[#FAF7F5] p-3.5">
                    <label className="flex cursor-pointer items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#1F171A]">Live Order Form</p>
                        <p className="text-[10px] text-[#6B5B61]">
                          Place anywhere with <code>&lt;!-- FUNNEL_CHECKOUT --&gt;</code>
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
                        onClick={() =>
                          handleInsertBlock(STUDIO_BLOCK_PRESETS.find((b) => b.id === 'checkout'))
                        }
                        className="w-full rounded-xl border border-[#C25972] bg-white px-3 py-1.5 text-[11px] font-bold text-[#C25972] transition hover:bg-[#F9EEF1]"
                      >
                        + Place Checkout Form {selectedInfo ? `After <${selectedInfo.tag}>` : 'Here'}
                      </button>
                    )}
                  </div>
                )}

                <div className="flex-1 overflow-y-auto p-4">
                  {selectedItems.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center text-[#6B5B61]">
                      <Layers className="mb-2 h-8 w-8 text-[#D8CDD0]" />
                      <p className="text-xs font-bold text-[#1F171A]">No Element Selected</p>
                      <p className="mt-1 text-[11px] leading-relaxed">
                        Click any element to edit text, images, or colors. Hold{' '}
                        <strong>Shift + Click</strong> to select multiple elements for batch AI edit!
                      </p>
                    </div>
                  ) : isMultiSelect ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="rounded-lg bg-[#F9EEF1] px-2.5 py-1 text-[11px] font-bold text-[#C25972]">
                          {selectedItems.length} Elements Selected
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={handleDeleteSelected}
                            title="Delete selected elements"
                            className="rounded-lg border border-[#E6DCDF] p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={clearSelection}
                            className="rounded-lg border border-[#E6DCDF] px-2 py-1 text-[10px] font-semibold text-[#6B5B61] hover:text-[#1F171A]"
                          >
                            Clear
                          </button>
                        </div>
                      </div>

                      <div className="max-h-40 space-y-1 overflow-y-auto">
                        {selectedItems.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[#E6DCDF] bg-[#FAF7F5] px-2 py-1 text-[11px]"
                          >
                            <span className="min-w-0 truncate">
                              <strong className="mr-1.5 inline-block h-4 w-4 rounded-full bg-[#C25972] text-center text-[9px] leading-4 text-white">
                                {idx + 1}
                              </strong>
                              <code className="mr-1 text-[#C25972]">&lt;{item.tag}&gt;</code>
                              <span className="text-[#4A3F43]">{item.previewText}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => removeSelectedAt(idx)}
                              className="shrink-0 text-slate-400 hover:text-rose-600"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-2 rounded-2xl border border-[#E8CBD3] bg-[#FDF7F8] p-3">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#C25972]">
                          <Award className="h-3.5 w-3.5" /> Batch AI Edit ({selectedItems.length} items)
                        </p>
                        <textarea
                          rows={3}
                          disabled={aiEditing}
                          value={aiSectionInstruction}
                          onChange={(e) => setAiSectionInstruction(e.target.value)}
                          placeholder="e.g. Change all buttons to green, or tighten section spacing..."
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
                              <Loader2 className="h-3 w-3 animate-spin" /> Updating {selectedItems.length} items...
                            </>
                          ) : (
                            <>
                              <Award className="h-3 w-3" /> Apply to All {selectedItems.length} Selected
                            </>
                          )}
                        </button>
                      </div>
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
                            title="Move up"
                            className="rounded-lg border border-[#E6DCDF] p-1.5 text-[#1F171A] hover:border-[#C25972]"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveSelected('down')}
                            title="Move down"
                            className="rounded-lg border border-[#E6DCDF] p-1.5 text-[#1F171A] hover:border-[#C25972]"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={handleDuplicateSelected}
                            title="Duplicate"
                            className="rounded-lg border border-[#E6DCDF] p-1.5 text-[#1F171A] hover:border-[#C25972]"
                          >
                            <CopyPlus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={handleDeleteSelected}
                            title="Delete"
                            className="rounded-lg border border-[#E6DCDF] p-1.5 text-rose-600 hover:bg-rose-50"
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
                            <div className="mb-1 flex items-center justify-between">
                              <label className="flex items-center gap-1 text-[11px] font-bold text-[#1F171A]">
                                <ImageIcon className="h-3 w-3 text-[#C25972]" /> Image URL
                              </label>
                              <button
                                type="button"
                                onClick={() => setMediaTarget('element')}
                                className="inline-flex items-center gap-1 rounded bg-[#F9EEF1] px-2 py-0.5 text-[10px] font-bold text-[#C25972]"
                              >
                                <FolderOpen className="h-3 w-3" /> Media Library
                              </button>
                            </div>
                            <input
                              type="url"
                              value={selectedInfo.src}
                              onChange={(e) => updateSelectedProp('src', e.target.value)}
                              placeholder="https:// or /uploads/..."
                              className="h-9 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-3 text-[11px] outline-none focus:border-[#C25972] focus:bg-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">Alt Text</label>
                            <input
                              type="text"
                              value={selectedInfo.alt}
                              onChange={(e) => updateSelectedProp('alt', e.target.value)}
                              className="h-9 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-3 text-[11px] outline-none focus:border-[#C25972]"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">Radius</label>
                              <input
                                type="text"
                                value={selectedInfo.borderRadius}
                                onChange={(e) => updateSelectedProp('borderRadius', e.target.value)}
                                placeholder="12px"
                                className="h-9 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-2.5 text-[11px] outline-none focus:border-[#C25972]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">Fit</label>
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
                              Text Content {selectedInfo.hasChildIcons && <span className="text-[10px] font-normal text-emerald-700">(icons preserved)</span>}
                            </label>
                            <textarea
                              rows={3}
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
                                    #funnel-checkout
                                  </button>
                                )}
                              </div>
                              <input
                                type="text"
                                value={selectedInfo.href}
                                onChange={(e) => updateSelectedProp('href', e.target.value)}
                                className="h-9 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-3 font-mono text-[11px] outline-none focus:border-[#C25972]"
                              />
                            </div>
                          )}

                          <div className="grid grid-cols-2 gap-2.5">
                            <div>
                              <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">Text Color</label>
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
                              <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">Background</label>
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
                              <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">Font Size</label>
                              <input
                                type="text"
                                value={selectedInfo.fontSize}
                                onChange={(e) => updateSelectedProp('fontSize', e.target.value)}
                                placeholder="16px"
                                className="h-9 w-full rounded-xl border border-slate-200 bg-[#FAF7F5] px-2.5 text-[11px] outline-none focus:border-[#C25972]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-bold text-[#1F171A]">Weight</label>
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

                      {/* Single Element AI Edit Box */}
                      <div className="space-y-2 rounded-2xl border border-[#E8CBD3] bg-[#FDF7F8] p-3">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#C25972]">
                          <Award className="h-3.5 w-3.5" /> Edit Selected &lt;{selectedInfo.tag}&gt; with AI
                        </p>
                        <textarea
                          rows={2}
                          disabled={aiEditing}
                          value={aiSectionInstruction}
                          onChange={(e) => setAiSectionInstruction(e.target.value)}
                          placeholder={`Edit ONLY this <${selectedInfo.tag}>... (Hold Shift+Click to select more!)`}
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
                              <Award className="h-3 w-3" /> Apply to &lt;{selectedInfo.tag}&gt;
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </aside>
          </>
        )}
      </div>

      <MediaPickerModal
        open={Boolean(mediaTarget)}
        onClose={() => setMediaTarget('')}
        onSelect={(url) => {
          if (mediaTarget === 'element') {
            updateSelectedProp('src', url);
            toast.success('Image updated!');
          } else if (mediaTarget === 'og') {
            setSeoImage(url);
            setDirty(true);
            toast.success('OG share image updated!');
          }
        }}
      />
    </div>
  );
}
