import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  GripVertical,
  LayoutGrid,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Truck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';

function pickResponsive(val, mode = 'desktop') {
  if (val && typeof val === 'object' && !Array.isArray(val)) {
    if (mode === 'mobile') return val.mobile ?? val.tablet ?? val.desktop ?? '';
    if (mode === 'tablet') return val.tablet ?? val.desktop ?? val.mobile ?? '';
    return val.desktop ?? val.tablet ?? val.mobile ?? '';
  }
  return val ?? '';
}

function FaqWidget({ items = [] }) {
  const [openIdx, setOpenIdx] = useState(0);
  return (
    <div className="divide-y divide-[#EAE2E4] overflow-hidden rounded-2xl border border-[#EAE2E4] bg-white">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={idx}>
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? -1 : idx)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-[#1F171A] hover:bg-[#FAF7F5]"
            >
              <span>{item.q || 'Question'}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#6B5E62] transition-transform ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-4 pb-4 text-sm leading-relaxed text-[#6B5E62]">
                {item.a || ''}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function FormWidget({ content, pageId, pageSlug, isEditing }) {
  const [values, setValues] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const fields = Array.isArray(content?.fields) ? content.fields : [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isEditing) {
      toast('Form submission is disabled inside editor preview');
      return;
    }
    setSubmitting(true);
    try {
      await adminApi.submitPublicCmsForm({
        pageId,
        pageSlug,
        formId: content?.formId || 'page-form',
        formName: content?.formName || 'Contact Form',
        fields: values,
      });
      setSubmitted(true);
      setValues({});
      toast.success('Thank you! Your message has been sent.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit form');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
        <Check className="mx-auto h-6 w-6 text-emerald-600" />
        <p className="mt-2 text-sm font-semibold text-emerald-900">Submission received!</p>
        <p className="mt-1 text-xs text-emerald-700">We will get back to you shortly.</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-2xl border border-[#EAE2E4] bg-white p-5"
    >
      {content?.formName && (
        <h3 className="text-base font-semibold text-[#1F171A]">{content.formName}</h3>
      )}
      {fields.map((f, idx) => (
        <div key={f.name || idx}>
          <label className="mb-1 block text-xs font-medium text-[#4A3F43]">
            {f.label || f.name}
            {f.required && <span className="ml-0.5 text-[#B76E79]">*</span>}
          </label>
          {f.type === 'textarea' ? (
            <textarea
              rows={3}
              required={Boolean(f.required)}
              value={values[f.name] || ''}
              onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
              className="w-full rounded-xl border border-[#EAE2E4] px-3 py-2 text-sm outline-none focus:border-[#B76E79]"
            />
          ) : (
            <input
              type={f.type || 'text'}
              required={Boolean(f.required)}
              value={values[f.name] || ''}
              onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
              className="min-h-[40px] w-full rounded-xl border border-[#EAE2E4] px-3 text-sm outline-none focus:border-[#B76E79]"
            />
          )}
        </div>
      ))}
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-full bg-[#1F171A] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#B76E79] disabled:opacity-60"
      >
        {submitting ? 'Submitting...' : content?.submitLabel || 'Submit'}
      </button>
    </form>
  );
}

function WidgetRenderer({ widget, previewMode, pageId, pageSlug, isEditing }) {
  const c = widget.content || {};
  const s = widget.style || {};
  const align = pickResponsive(s.align, previewMode) || 'left';
  const margin = widget.advanced?.margin || '0 0 12px 0';

  const wrapStyle = {
    margin,
    textAlign: align,
  };

  switch (widget.widgetType) {
    case 'HEADING': {
      const Tag = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(c.tag) ? c.tag : 'h2';
      const fontSize = pickResponsive(s.fontSize, previewMode) || '32px';
      const inner = (
        <Tag
          className="font-serif leading-tight tracking-tight"
          style={{
            color: s.color || '#1F171A',
            fontSize,
            fontWeight: s.fontWeight || '700',
          }}
        >
          {c.text || 'Heading'}
        </Tag>
      );
      return (
        <div style={wrapStyle}>
          {c.link && !isEditing ? (
            <a href={c.link} className="hover:underline">
              {inner}
            </a>
          ) : (
            inner
          )}
        </div>
      );
    }

    case 'RICH_TEXT': {
      const fontSize = pickResponsive(s.fontSize, previewMode) || '15px';
      return (
        <div
          style={{
            ...wrapStyle,
            color: s.color || '#4A3F43',
            fontSize,
          }}
          className="prose prose-sm max-w-none leading-relaxed [&_p]:mb-3 [&_p:last-child]:mb-0"
          dangerouslySetInnerHTML={{ __html: c.html || '' }}
        />
      );
    }

    case 'IMAGE': {
      const img = (
        <img
          src={c.src || ''}
          alt={c.alt || ''}
          className="w-full"
          style={{
            borderRadius: s.borderRadius || '16px',
            aspectRatio: s.aspectRatio || 'auto',
            objectFit: s.objectFit || 'cover',
          }}
        />
      );
      return (
        <figure style={wrapStyle}>
          {c.link && !isEditing ? (
            <a href={c.link}>{img}</a>
          ) : (
            img
          )}
          {c.caption && (
            <figcaption className="mt-2 text-xs text-[#6B5E62]">{c.caption}</figcaption>
          )}
        </figure>
      );
    }

    case 'BUTTON': {
      const isOutline = c.variant === 'OUTLINE';
      const isGhost = c.variant === 'GHOST';
      const sizeCls =
        c.size === 'LG'
          ? 'px-8 py-3.5 text-sm'
          : c.size === 'SM'
          ? 'px-4 py-1.5 text-xs'
          : 'px-6 py-2.5 text-xs';
      const btnStyle = isOutline
        ? {
            borderColor: s.backgroundColor || '#1F171A',
            color: s.backgroundColor || '#1F171A',
            borderRadius: s.borderRadius || '9999px',
          }
        : isGhost
        ? { color: s.color || '#1F171A' }
        : {
            backgroundColor: s.backgroundColor || '#1F171A',
            color: s.color || '#FFFFFF',
            borderRadius: s.borderRadius || '9999px',
          };
      const cls = `inline-flex items-center justify-center font-semibold transition hover:opacity-90 ${sizeCls} ${
        isOutline ? 'border bg-transparent' : isGhost ? 'underline underline-offset-4' : ''
      }`;
      return (
        <div style={wrapStyle}>
          {isEditing ? (
            <span className={cls} style={btnStyle}>
              {c.label || 'Button'}
            </span>
          ) : (
            <Link to={c.url || '/shop'} className={cls} style={btnStyle}>
              {c.label || 'Button'}
            </Link>
          )}
        </div>
      );
    }

    case 'ICON_BOX':
      return (
        <div
          style={{
            margin,
            backgroundColor: s.backgroundColor || '#FAF7F5',
            color: s.color || '#1F171A',
            borderRadius: s.borderRadius || '16px',
          }}
          className="border border-[#EAE2E4] p-5"
        >
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#B76E79] shadow-xs">
            <Sparkles className="h-5 w-5" />
          </div>
          <h4 className="text-sm font-bold">{c.title || 'Feature Title'}</h4>
          <p className="mt-1 text-xs leading-relaxed text-[#6B5E62]">{c.description || ''}</p>
        </div>
      );

    case 'VIDEO':
      return (
        <div style={wrapStyle}>
          <div
            className="overflow-hidden bg-slate-900"
            style={{
              borderRadius: s.borderRadius || '16px',
              aspectRatio: c.aspectRatio || '16/9',
            }}
          >
            {c.url ? (
              <iframe
                src={c.url}
                title={c.title || 'Video'}
                className="h-full w-full"
                allowFullScreen
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Add a video embed URL
              </div>
            )}
          </div>
        </div>
      );

    case 'SPACER':
      return <div style={{ height: `${Number(c.height) || 32}px` }} />;

    case 'DIVIDER':
      return (
        <div style={{ margin, textAlign: align }}>
          <hr
            style={{
              borderStyle: c.style || 'solid',
              borderTopWidth: `${Number(c.thickness) || 1}px`,
              borderColor: c.color || '#EAE2E4',
              width: `${Number(c.widthPct) || 100}%`,
              display: 'inline-block',
            }}
          />
        </div>
      );

    case 'COUNTDOWN':
      return (
        <div
          style={{
            margin,
            backgroundColor: s.backgroundColor || '#1F171A',
            color: s.color || '#FFFFFF',
            borderRadius: s.borderRadius || '16px',
          }}
          className="p-5 text-center"
        >
          <p className="text-[11px] font-bold uppercase tracking-widest opacity-80">
            {c.title || 'Limited Offer Ends In'}
          </p>
          <div className="mt-3 flex justify-center gap-3">
            {['02', '14', '36', '48'].map((n, i) => (
              <div key={i} className="min-w-[54px] rounded-xl bg-white/10 px-2.5 py-2">
                <p className="text-xl font-bold">{n}</p>
                <p className="text-[9px] uppercase opacity-70">
                  {['Days', 'Hrs', 'Min', 'Sec'][i]}
                </p>
              </div>
            ))}
          </div>
        </div>
      );

    case 'FAQ':
      return (
        <div style={{ margin }}>
          <FaqWidget items={c.items || []} />
        </div>
      );

    case 'TESTIMONIAL':
      return (
        <div
          style={{ margin }}
          className="rounded-2xl border border-[#EAE2E4] bg-white p-5 shadow-2xs"
        >
          <div className="flex gap-0.5 text-amber-500">
            {Array.from({ length: Number(c.rating) || 5 }).map((_, i) => (
              <Star key={i} className="h-3.5 w-3.5 fill-current" />
            ))}
          </div>
          <p className="mt-3 text-sm italic leading-relaxed text-[#1F171A]">
            &ldquo;{c.quote || 'Great experience!'}&rdquo;
          </p>
          <p className="mt-3 text-xs font-bold text-[#1F171A]">{c.author || 'Customer'}</p>
          <p className="text-[11px] text-[#6B5E62]">{c.role || 'Verified Buyer'}</p>
        </div>
      );

    case 'PRICING':
      return (
        <div
          style={{ margin }}
          className={`rounded-2xl border p-6 ${
            c.featured
              ? 'border-[#B76E79] bg-[#FAF7F5] shadow-sm'
              : 'border-[#EAE2E4] bg-white'
          }`}
        >
          <h4 className="text-sm font-bold text-[#1F171A]">{c.title || 'Plan'}</h4>
          <p className="mt-2 font-serif text-3xl font-bold text-[#1F171A]">
            {c.price || '৳990'}
          </p>
          {c.period && <p className="text-[11px] text-[#6B5E62]">{c.period}</p>}
          <ul className="mt-4 space-y-2 text-xs text-[#4A3F43]">
            {(c.features || []).map((f, i) => (
              <li key={i} className="flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-[#B76E79]" />
                {f}
              </li>
            ))}
          </ul>
          <div className="mt-5">
            <span className="inline-flex w-full items-center justify-center rounded-full bg-[#1F171A] px-4 py-2 text-xs font-semibold text-white">
              {c.buttonLabel || 'Choose Plan'}
            </span>
          </div>
        </div>
      );

    case 'MARQUEE':
      return (
        <div
          style={{
            margin,
            backgroundColor: s.backgroundColor || '#B76E79',
            color: s.color || '#FFFFFF',
          }}
          className="overflow-hidden rounded-xl px-4 py-2.5 text-center text-[11px] font-bold tracking-wider"
        >
          {c.text || 'FREE DELIVERY • CASH ON DELIVERY • EASY RETURNS'}
        </div>
      );

    case 'PRODUCT_GRID':
      return (
        <div
          style={{ margin }}
          className="rounded-2xl border border-dashed border-[#D8CDD0] bg-[#FAF7F5] p-5"
        >
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-sm font-bold text-[#1F171A]">
              {c.title || 'Featured Products'}
            </h4>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#6B5E62]">
              {c.filter || 'FEATURED'} • {c.limit || 4} items
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: Math.min(Number(c.limit) || 4, 4) }).map((_, i) => (
              <div key={i} className="rounded-xl border border-[#EAE2E4] bg-white p-2.5">
                <div className="aspect-square rounded-lg bg-[#F1EAE8]" />
                <div className="mt-2 h-2.5 w-3/4 rounded bg-[#EAE2E4]" />
                <div className="mt-1.5 h-2 w-1/3 rounded bg-[#EAE2E4]" />
              </div>
            ))}
          </div>
        </div>
      );

    case 'CATEGORY_GRID':
      return (
        <div
          style={{ margin }}
          className="rounded-2xl border border-dashed border-[#D8CDD0] bg-[#FAF7F5] p-5"
        >
          <div className="mb-3 flex items-center gap-2">
            <LayoutGrid className="h-4 w-4 text-[#B76E79]" />
            <h4 className="text-sm font-bold text-[#1F171A]">
              {c.title || 'Shop by Category'}
            </h4>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: Math.min(Number(c.limit) || 4, 4) }).map((_, i) => (
              <div
                key={i}
                className="flex flex-col items-center rounded-xl border border-[#EAE2E4] bg-white p-4"
              >
                <div className="h-10 w-10 rounded-full bg-[#F5ECEE]" />
                <span className="mt-2 text-xs font-medium text-[#6B5E62]">
                  Category {i + 1}
                </span>
              </div>
            ))}
          </div>
        </div>
      );

    case 'FORM':
      return (
        <div style={{ margin }}>
          <FormWidget
            content={c}
            pageId={pageId}
            pageSlug={pageSlug}
            isEditing={isEditing}
          />
        </div>
      );

    case 'TRUST_STRIP': {
      const items = c.items || [];
      return (
        <div
          style={{ margin }}
          className="grid gap-3 rounded-2xl border border-[#EAE2E4] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {items.map((it, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FAF7F5] text-[#B76E79]">
                {i % 2 === 0 ? (
                  <Truck className="h-4 w-4" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
              </div>
              <div>
                <p className="text-xs font-bold text-[#1F171A]">{it.title}</p>
                <p className="text-[11px] text-[#6B5E62]">{it.desc}</p>
              </div>
            </div>
          ))}
        </div>
      );
    }

    default:
      return (
        <div style={wrapStyle} className="rounded-xl border border-[#EAE2E4] bg-white p-4 text-xs">
          {widget.widgetType}
        </div>
      );
  }
}

export function PageBuilderRenderer({
  builderData,
  pageId,
  pageSlug,
  previewMode = 'desktop',
  isEditing = false,
  selection = null,
  onSelect,
  onDropWidget,
  onMoveSection,
  onDuplicateSection,
  onDeleteSection,
  onMoveWidget,
  onDuplicateWidget,
  onDeleteWidget,
  onAddSection,
}) {
  const [dragOverColId, setDragOverColId] = useState(null);
  const sections = Array.isArray(builderData?.sections) ? builderData.sections : [];
  const bg = builderData?.pageSettings?.background || '#FAF7F5';
  const isStacked = previewMode === 'mobile';

  const handleColDragOver = (e, colId) => {
    if (!isEditing) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColId !== colId) setDragOverColId(colId);
  };

  const handleColDrop = (e, secId, colId) => {
    if (!isEditing) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOverColId(null);
    const raw = e.dataTransfer.getData('application/json');
    if (!raw) return;
    try {
      const payload = JSON.parse(raw);
      onDropWidget?.(payload, secId, colId);
    } catch {
      // ignore invalid drag data
    }
  };

  return (
    <div
      className={isEditing ? 'min-h-full space-y-4 p-4 transition-all' : 'w-full space-y-6'}
      style={{ backgroundColor: bg }}
      onClick={() => isEditing && onSelect?.(null)}
    >
      {builderData?.pageSettings?.customCss && (
        <style>{builderData.pageSettings.customCss}</style>
      )}

      {sections.length === 0 && isEditing && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            onAddSection?.('100');
          }}
          className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D8CDD0] bg-white/70 px-6 py-16 text-center transition hover:border-[#B76E79] hover:bg-white"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FAF7F5] text-[#B76E79]">
            <Plus className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-bold text-[#1F171A]">
            Start building your page
          </p>
          <p className="mt-1 text-xs text-[#6B5E62]">
            Click here to add your first section, then drag widgets from the left panel.
          </p>
        </div>
      )}

      {sections.map((sec, sIdx) => {
        const isSecSelected =
          isEditing && selection?.kind === 'SECTION' && selection.id === sec.id;
        const secBg = sec.settings?.background || {};
        const padding = pickResponsive(sec.settings?.padding, previewMode) || '36px 24px';
        const maxWidth = sec.settings?.boxed ? sec.settings?.maxWidth || '1280px' : '100%';
        const gap = sec.settings?.gap || '24px';

        const secStyle = {
          backgroundColor: secBg.type === 'color' ? secBg.color || '#FFFFFF' : 'transparent',
          backgroundImage:
            secBg.type === 'image' && secBg.image ? `url(${secBg.image})` : undefined,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          padding,
          borderRadius: sec.settings?.borderRadius || '0px',
          maxWidth,
        };

        return (
          <section
            key={sec.id}
            onClick={(e) => {
              if (!isEditing) return;
              e.stopPropagation();
              onSelect?.({ kind: 'SECTION', id: sec.id });
            }}
            style={secStyle}
            className={`group/sec relative mx-auto w-full transition ${
              isEditing
                ? isSecSelected
                  ? 'ring-2 ring-[#B76E79]'
                  : 'hover:ring-1 hover:ring-[#B76E79]/60'
                : ''
            }`}
          >
            {isEditing && (
              <div
                className={`absolute -top-3 left-3 z-20 flex items-center gap-0.5 rounded-lg bg-[#1F171A] px-1.5 py-0.5 text-[10px] font-semibold text-white shadow transition ${
                  isSecSelected
                    ? 'opacity-100'
                    : 'pointer-events-none opacity-0 group-hover/sec:pointer-events-auto group-hover/sec:opacity-100'
                }`}
                onClick={(e) => e.stopPropagation()}
              >
                <span className="px-1 text-[#D4A5A5]">Section {sIdx + 1}</span>
                <button
                  type="button"
                  title="Move Section Up"
                  onClick={() => onMoveSection?.(sec.id, -1)}
                  className="rounded p-1 hover:bg-white/15"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Move Section Down"
                  onClick={() => onMoveSection?.(sec.id, 1)}
                  className="rounded p-1 hover:bg-white/15"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Duplicate Section"
                  onClick={() => onDuplicateSection?.(sec.id)}
                  className="rounded p-1 hover:bg-white/15"
                >
                  <Copy className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Delete Section"
                  onClick={() => onDeleteSection?.(sec.id)}
                  className="rounded p-1 text-rose-300 hover:bg-rose-500/30"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            )}

            <div
              className={`flex w-full ${isStacked ? 'flex-col' : 'flex-row flex-wrap md:flex-nowrap'}`}
              style={{ gap }}
            >
              {(sec.columns || []).map((col) => {
                const isColSelected =
                  isEditing && selection?.kind === 'COLUMN' && selection.id === col.id;
                const isDropTarget = dragOverColId === col.id;
                const widgets = col.widgets || [];

                return (
                  <div
                    key={col.id}
                    style={{
                      width: isStacked ? '100%' : `${col.widthPct || 100}%`,
                      flex: isStacked ? 'none' : `0 0 calc(${col.widthPct || 100}% - ${
                        (sec.columns?.length || 1) > 1 ? '12px' : '0px'
                      })`,
                    }}
                    onClick={(e) => {
                      if (!isEditing) return;
                      e.stopPropagation();
                      onSelect?.({ kind: 'COLUMN', id: col.id, sectionId: sec.id });
                    }}
                    onDragOver={(e) => handleColDragOver(e, col.id)}
                    onDragLeave={() => setDragOverColId((cur) => (cur === col.id ? null : cur))}
                    onDrop={(e) => handleColDrop(e, sec.id, col.id)}
                    className={`min-w-0 transition ${
                      isEditing
                        ? `min-h-[64px] rounded-xl border border-dashed p-2 ${
                            isDropTarget
                              ? 'border-[#B76E79] bg-[#B76E79]/10'
                              : isColSelected
                              ? 'border-[#B76E79] bg-[#B76E79]/5'
                              : 'border-[#D8CDD0]/70 hover:border-[#B76E79]/60'
                          }`
                        : ''
                    }`}
                  >
                    {widgets.length === 0 && isEditing && (
                      <div className="flex h-full min-h-[48px] items-center justify-center text-[11px] text-[#9A8C90]">
                        Drop widget here
                      </div>
                    )}

                    {widgets.map((w, wIdx) => {
                      const isWSelected =
                        isEditing && selection?.kind === 'WIDGET' && selection.id === w.id;
                      return (
                        <div
                          key={w.id}
                          draggable={isEditing}
                          onDragStart={(e) => {
                            if (!isEditing) return;
                            e.stopPropagation();
                            e.dataTransfer.setData(
                              'application/json',
                              JSON.stringify({
                                source: 'CANVAS',
                                widgetId: w.id,
                                fromSectionId: sec.id,
                                fromColumnId: col.id,
                              })
                            );
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onClick={(e) => {
                            if (!isEditing) return;
                            e.stopPropagation();
                            onSelect?.({
                              kind: 'WIDGET',
                              id: w.id,
                              sectionId: sec.id,
                              columnId: col.id,
                            });
                          }}
                          className={`group/w relative transition ${
                            isEditing
                              ? isWSelected
                                ? 'rounded-lg ring-2 ring-[#1F171A]'
                                : 'rounded-lg hover:ring-1 hover:ring-[#1F171A]/40'
                              : ''
                          }`}
                        >
                          {isEditing && (
                            <div
                              className={`absolute -top-2.5 right-1 z-30 flex items-center gap-0.5 rounded-md bg-[#1F171A] px-1 py-0.5 text-white shadow transition ${
                                isWSelected
                                  ? 'opacity-100'
                                  : 'pointer-events-none opacity-0 group-hover/w:pointer-events-auto group-hover/w:opacity-100'
                              }`}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="cursor-grab px-0.5 text-[#D4A5A5]">
                                <GripVertical className="h-3 w-3" />
                              </span>
                              <button
                                type="button"
                                onClick={() => onMoveWidget?.(sec.id, col.id, wIdx, -1)}
                                className="rounded p-0.5 hover:bg-white/15"
                              >
                                <ArrowUp className="h-2.5 w-2.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onMoveWidget?.(sec.id, col.id, wIdx, 1)}
                                className="rounded p-0.5 hover:bg-white/15"
                              >
                                <ArrowDown className="h-2.5 w-2.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDuplicateWidget?.(sec.id, col.id, w.id)}
                                className="rounded p-0.5 hover:bg-white/15"
                              >
                                <Copy className="h-2.5 w-2.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteWidget?.(sec.id, col.id, w.id)}
                                className="rounded p-0.5 text-rose-300 hover:bg-rose-500/30"
                              >
                                <Trash2 className="h-2.5 w-2.5" />
                              </button>
                            </div>
                          )}

                          <WidgetRenderer
                            widget={w}
                            previewMode={previewMode}
                            pageId={pageId}
                            pageSlug={pageSlug}
                            isEditing={isEditing}
                          />
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
