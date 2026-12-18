import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  GripVertical,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Truck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import {
  CategoryGridWidget,
  CountdownWidget,
  FaqWidget,
  HeroSliderWidget,
  MarqueeWidget,
  ProductGridWidget,
  ProductSpotlightWidget,
  TabsWidget,
} from './LiveWidgets';
import {
  AlertNoticeWidget,
  AnimatedHeadlineWidget,
  CounterWidget,
  CouponBoxWidget,
  CtaWidget,
  FacebookEmbedWidget,
  HtmlWidget,
  IconListWidget,
  IconWidget,
  MapWidget,
  ProgressBarWidget,
  ShareButtonsWidget,
  SocialIconsWidget,
} from './BasicProWidgets';
import {
  AddToCartWidget,
  CartIconWidget,
  ChartsWidget,
  LoginBoxWidget,
  NavMenuWidget,
  OrderTrackingWidget,
  PostsGridWidget,
  ProductCarouselWidget,
  ProductGalleryWidget,
  ReviewsDisplayWidget,
  SearchBarWidget,
  TestimonialCarouselWidget,
} from './DynamicStoreWidgets';
import {
  BeforeAfterWidget,
  BreadcrumbWidget,
  ComparisonTableWidget,
  HotspotImageWidget,
  ImageGalleryWidget,
  OffCanvasWidget,
  QuickOrderWidget,
  SidebarWidget,
  StickyMobileBarWidget,
  TocWidget,
  WhatsAppChatWidget,
} from './InteractiveProWidgets';

function pickResponsive(val, mode = 'desktop') {
  if (val && typeof val === 'object' && !Array.isArray(val)) {
    if (mode === 'mobile') return val.mobile ?? val.tablet ?? val.desktop ?? '';
    if (mode === 'tablet') return val.tablet ?? val.desktop ?? val.mobile ?? '';
    return val.desktop ?? val.tablet ?? val.mobile ?? '';
  }
  return val ?? '';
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

function WidgetRenderer({ widget, previewMode, pageId, pageSlug, isEditing, onUpdateContent }) {
  const c = widget.content || {};
  const s = widget.style || {};
  const align = pickResponsive(s.align, previewMode) || 'left';
  const margin = widget.advanced?.margin || '0 0 12px 0';

  const commitText = (field, nextVal) => {
    const trimmed = String(nextVal ?? '');
    if (trimmed !== String(c[field] ?? '')) {
      onUpdateContent?.({ [field]: trimmed });
    }
  };

  const inlineCls = isEditing
    ? 'cursor-text rounded outline-none transition hover:bg-[#B76E79]/5 focus:bg-[#B76E79]/10 focus:ring-1 focus:ring-[#B76E79]'
    : '';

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
          className={`font-serif leading-tight tracking-tight ${inlineCls}`}
          contentEditable={isEditing}
          suppressContentEditableWarning
          onBlur={(e) => isEditing && commitText('text', e.currentTarget.textContent)}
          onKeyDown={(e) => {
            if (isEditing && e.key === 'Enter') {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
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
          contentEditable={isEditing}
          suppressContentEditableWarning
          onBlur={(e) => isEditing && commitText('html', e.currentTarget.innerHTML)}
          className={`prose prose-sm max-w-none leading-relaxed [&_p]:mb-3 [&_p:last-child]:mb-0 ${inlineCls}`}
          dangerouslySetInnerHTML={{ __html: c.html || '<p>Click to type...</p>' }}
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
            <span
              className={`${cls} cursor-text outline-none focus:ring-2 focus:ring-[#B76E79]`}
              style={btnStyle}
              contentEditable
              suppressContentEditableWarning
              onBlur={(e) => commitText('label', e.currentTarget.textContent)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  e.currentTarget.blur();
                }
              }}
            >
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
          <h4
            className={`text-sm font-bold ${inlineCls}`}
            contentEditable={isEditing}
            suppressContentEditableWarning
            onBlur={(e) => isEditing && commitText('title', e.currentTarget.textContent)}
          >
            {c.title || 'Feature Title'}
          </h4>
          <p
            className={`mt-1 text-xs leading-relaxed text-[#6B5E62] ${inlineCls}`}
            contentEditable={isEditing}
            suppressContentEditableWarning
            onBlur={(e) => isEditing && commitText('description', e.currentTarget.textContent)}
          >
            {c.description || ''}
          </p>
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

    case 'HERO_SLIDER':
      return (
        <div style={{ margin }}>
          <HeroSliderWidget content={c} isEditing={isEditing} />
        </div>
      );

    case 'TABS':
      return (
        <div style={{ margin }}>
          <TabsWidget content={c} />
        </div>
      );

    case 'COUNTDOWN':
      return (
        <div style={{ margin }}>
          <CountdownWidget content={c} style={s} />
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
          <p
            className={`mt-3 text-sm italic leading-relaxed text-[#1F171A] ${inlineCls}`}
            contentEditable={isEditing}
            suppressContentEditableWarning
            onBlur={(e) => isEditing && commitText('quote', e.currentTarget.textContent)}
          >
            {c.quote || 'Great experience!'}
          </p>
          <p
            className={`mt-3 text-xs font-bold text-[#1F171A] ${inlineCls}`}
            contentEditable={isEditing}
            suppressContentEditableWarning
            onBlur={(e) => isEditing && commitText('author', e.currentTarget.textContent)}
          >
            {c.author || 'Customer'}
          </p>
          <p
            className={`text-[11px] text-[#6B5E62] ${inlineCls}`}
            contentEditable={isEditing}
            suppressContentEditableWarning
            onBlur={(e) => isEditing && commitText('role', e.currentTarget.textContent)}
          >
            {c.role || 'Verified Buyer'}
          </p>
        </div>
      );

    case 'PRICING': {
      const features = Array.isArray(c.features) ? c.features : [];
      return (
        <div
          style={{ margin }}
          className={`rounded-2xl border p-6 ${
            c.featured
              ? 'border-[#B76E79] bg-[#FAF7F5] shadow-sm'
              : 'border-[#EAE2E4] bg-white'
          }`}
        >
          <h4
            className={`text-sm font-bold text-[#1F171A] ${inlineCls}`}
            contentEditable={isEditing}
            suppressContentEditableWarning
            onBlur={(e) => isEditing && commitText('title', e.currentTarget.textContent)}
          >
            {c.title || 'Plan'}
          </h4>
          <p
            className={`mt-2 font-serif text-3xl font-bold text-[#1F171A] ${inlineCls}`}
            contentEditable={isEditing}
            suppressContentEditableWarning
            onBlur={(e) => isEditing && commitText('price', e.currentTarget.textContent)}
          >
            {c.price || '৳990'}
          </p>
          <p
            className={`text-[11px] text-[#6B5E62] ${inlineCls}`}
            contentEditable={isEditing}
            suppressContentEditableWarning
            onBlur={(e) => isEditing && commitText('period', e.currentTarget.textContent)}
          >
            {c.period || (isEditing ? 'Add period...' : '')}
          </p>
          <ul className="mt-4 space-y-2 text-xs text-[#4A3F43]">
            {features.map((f, i) => (
              <li key={i} className="group/feat flex items-center gap-2">
                <Check className="h-3.5 w-3.5 shrink-0 text-[#B76E79]" />
                <span
                  className={`flex-1 ${inlineCls}`}
                  contentEditable={isEditing}
                  suppressContentEditableWarning
                  onBlur={(e) => {
                    if (!isEditing) return;
                    const next = [...features];
                    next[i] = e.currentTarget.textContent || '';
                    onUpdateContent?.({ features: next });
                  }}
                >
                  {f}
                </span>
                {isEditing && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const next = features.filter((_, idx) => idx !== i);
                      onUpdateContent?.({ features: next });
                    }}
                    className="rounded p-0.5 text-rose-500 opacity-0 hover:bg-rose-50 group-hover/feat:opacity-100"
                    title="Remove feature"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </li>
            ))}
          </ul>
          {isEditing && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onUpdateContent?.({ features: [...features, 'New feature item'] });
              }}
              className="mt-2 inline-flex items-center gap-1 rounded-lg border border-dashed border-[#D8CDD0] px-2.5 py-1 text-[10px] font-semibold text-[#6B5E62] hover:border-[#B76E79] hover:text-[#1F171A]"
            >
              <Plus className="h-3 w-3" /> Add Feature
            </button>
          )}
          <div className="mt-5">
            <span
              className="inline-flex w-full cursor-text items-center justify-center rounded-full bg-[#1F171A] px-4 py-2 text-xs font-semibold text-white outline-none"
              contentEditable={isEditing}
              suppressContentEditableWarning
              onBlur={(e) => isEditing && commitText('buttonLabel', e.currentTarget.textContent)}
            >
              {c.buttonLabel || 'Choose Plan'}
            </span>
          </div>
        </div>
      );
    }

    case 'MARQUEE':
      return (
        <div style={{ margin }}>
          <MarqueeWidget content={c} style={s} />
        </div>
      );

    case 'PRODUCT_GRID':
      return (
        <div style={{ margin }}>
          <ProductGridWidget content={c} isEditing={isEditing} />
        </div>
      );

    case 'CATEGORY_GRID':
      return (
        <div style={{ margin }}>
          <CategoryGridWidget content={c} isEditing={isEditing} />
        </div>
      );

    case 'PRODUCT_SPOTLIGHT':
      return (
        <div style={{ margin }}>
          <ProductSpotlightWidget content={c} isEditing={isEditing} />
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

    case 'ICON':
      return <div style={{ margin }}><IconWidget content={c} style={s} /></div>;
    case 'ICON_LIST':
      return <div style={{ margin }}><IconListWidget content={c} style={s} /></div>;
    case 'COUNTER':
      return <div style={{ margin }}><CounterWidget content={c} style={s} /></div>;
    case 'PROGRESS_BAR':
      return <div style={{ margin }}><ProgressBarWidget content={c} style={s} /></div>;
    case 'CTA':
      return <div style={{ margin }}><CtaWidget content={c} style={s} isEditing={isEditing} /></div>;
    case 'ANIMATED_HEADLINE':
      return <div style={{ margin }}><AnimatedHeadlineWidget content={c} style={s} /></div>;
    case 'SOCIAL_ICONS':
      return <div style={{ margin }}><SocialIconsWidget content={c} /></div>;
    case 'SHARE_BUTTONS':
      return <div style={{ margin }}><ShareButtonsWidget content={c} /></div>;
    case 'MAP':
      return <div style={{ margin }}><MapWidget content={c} /></div>;
    case 'HTML':
      return <div style={{ margin }}><HtmlWidget content={c} /></div>;
    case 'FACEBOOK_EMBED':
      return <div style={{ margin }}><FacebookEmbedWidget content={c} /></div>;
    case 'ALERT_NOTICE':
      return <div style={{ margin }}><AlertNoticeWidget content={c} /></div>;
    case 'COUPON_BOX':
      return <div style={{ margin }}><CouponBoxWidget content={c} /></div>;
    case 'POSTS_GRID':
      return <div style={{ margin }}><PostsGridWidget content={c} isEditing={isEditing} /></div>;
    case 'PRODUCT_CAROUSEL':
      return <div style={{ margin }}><ProductCarouselWidget content={c} isEditing={isEditing} /></div>;
    case 'ADD_TO_CART':
      return <div style={{ margin }}><AddToCartWidget content={c} isEditing={isEditing} /></div>;
    case 'PRODUCT_GALLERY':
      return <div style={{ margin }}><ProductGalleryWidget content={c} /></div>;
    case 'CART_ICON':
      return <div style={{ margin }}><CartIconWidget isEditing={isEditing} /></div>;
    case 'SEARCH_BAR':
      return <div style={{ margin }}><SearchBarWidget content={c} isEditing={isEditing} /></div>;
    case 'NAV_MENU':
      return <div style={{ margin }}><NavMenuWidget content={c} isEditing={isEditing} /></div>;
    case 'LOGIN_BOX':
      return <div style={{ margin }}><LoginBoxWidget isEditing={isEditing} /></div>;
    case 'TESTIMONIAL_CAROUSEL':
      return <div style={{ margin }}><TestimonialCarouselWidget content={c} /></div>;
    case 'REVIEWS_DISPLAY':
      return <div style={{ margin }}><ReviewsDisplayWidget content={c} /></div>;
    case 'CHARTS':
      return <div style={{ margin }}><ChartsWidget content={c} /></div>;
    case 'ORDER_TRACKING':
      return <div style={{ margin }}><OrderTrackingWidget content={c} isEditing={isEditing} /></div>;
    case 'BEFORE_AFTER':
      return <div style={{ margin }}><BeforeAfterWidget content={c} /></div>;
    case 'HOTSPOT_IMAGE':
      return <div style={{ margin }}><HotspotImageWidget content={c} /></div>;
    case 'COMPARISON_TABLE':
      return <div style={{ margin }}><ComparisonTableWidget content={c} /></div>;
    case 'OFF_CANVAS':
      return <div style={{ margin }}><OffCanvasWidget content={c} /></div>;
    case 'WHATSAPP_CHAT':
      return <div style={{ margin }}><WhatsAppChatWidget content={c} /></div>;
    case 'IMAGE_GALLERY':
      return <div style={{ margin }}><ImageGalleryWidget content={c} /></div>;
    case 'BREADCRUMB':
      return <div style={{ margin }}><BreadcrumbWidget content={c} /></div>;
    case 'SIDEBAR':
      return <div style={{ margin }}><SidebarWidget content={c} /></div>;
    case 'TOC':
      return <div style={{ margin }}><TocWidget content={c} /></div>;
    case 'QUICK_ORDER':
      return (
        <div style={{ margin }}>
          <QuickOrderWidget content={c} pageId={pageId} pageSlug={pageSlug} isEditing={isEditing} />
        </div>
      );
    case 'STICKY_MOBILE_BAR':
      return <div style={{ margin }}><StickyMobileBarWidget content={c} isEditing={isEditing} /></div>;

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
  onReorderSection,
  onDuplicateSection,
  onDeleteSection,
  onMoveWidget,
  onDuplicateWidget,
  onDeleteWidget,
  onUpdateWidgetContent,
  onAddSection,
}) {
  const [dragOverColId, setDragOverColId] = useState(null);
  const [dropTarget, setDropTarget] = useState(null); // { kind: 'WIDGET', colId, index } | { kind: 'SECTION', index }
  const [draggingId, setDraggingId] = useState(null);
  const [ctxMenu, setCtxMenu] = useState(null); // { x, y, kind: 'SECTION' | 'WIDGET', secId, colId, widgetId, wIdx, label }
  const sections = Array.isArray(builderData?.sections) ? builderData.sections : [];
  const bg = builderData?.pageSettings?.background || '#FAF7F5';
  const isStacked = previewMode === 'mobile';

  useEffect(() => {
    if (!ctxMenu) return undefined;
    const close = () => setCtxMenu(null);
    const onPointerDown = (e) => {
      if (e.target.closest?.('[data-builder-ctx-menu="true"]')) return;
      close();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    window.addEventListener('blur', close);
    window.addEventListener('dragstart', close, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('blur', close);
      window.removeEventListener('dragstart', close, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [ctxMenu]);

  const clearDragState = () => {
    setDragOverColId(null);
    setDropTarget(null);
    setDraggingId(null);
  };

  const handleColDragOver = (e, colId, widgetsCount) => {
    if (!isEditing) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColId !== colId) setDragOverColId(colId);
    if (!dropTarget || dropTarget.kind !== 'WIDGET' || dropTarget.colId !== colId) {
      setDropTarget({ kind: 'WIDGET', colId, index: widgetsCount });
    }
  };

  const handleColDrop = (e, secId, colId, explicitIndex) => {
    if (!isEditing) return;
    e.preventDefault();
    e.stopPropagation();
    const targetIndex =
      explicitIndex !== undefined
        ? explicitIndex
        : dropTarget?.kind === 'WIDGET' && dropTarget.colId === colId
        ? dropTarget.index
        : undefined;
    clearDragState();
    const raw = e.dataTransfer.getData('application/json');
    if (!raw) return;
    try {
      const payload = JSON.parse(raw);
      if (payload.source === 'SECTION' && payload.sectionId) {
        return;
      }
      onDropWidget?.(payload, secId, colId, targetIndex);
    } catch {
      // ignore invalid drag data
    }
  };

  const handleSectionDragOver = (e, sIdx) => {
    if (!isEditing) return;
    if (!e.dataTransfer.types.includes('application/x-builder-section')) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const before = e.clientY < rect.top + rect.height / 2;
    const nextIdx = before ? sIdx : sIdx + 1;
    if (dropTarget?.kind !== 'SECTION' || dropTarget.index !== nextIdx) {
      setDropTarget({ kind: 'SECTION', index: nextIdx });
    }
  };

  const handleSectionDrop = (e, sIdx) => {
    if (!isEditing) return;
    if (!e.dataTransfer.types.includes('application/x-builder-section')) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const before = e.clientY < rect.top + rect.height / 2;
    const targetIdx =
      dropTarget?.kind === 'SECTION' ? dropTarget.index : before ? sIdx : sIdx + 1;
    const raw = e.dataTransfer.getData('application/json');
    clearDragState();
    if (!raw) return;
    try {
      const payload = JSON.parse(raw);
      if (payload.source === 'SECTION' && payload.sectionId) {
        onReorderSection?.(payload.sectionId, targetIdx);
      }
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
            onDragOver={(e) => handleSectionDragOver(e, sIdx)}
            onDrop={(e) => handleSectionDrop(e, sIdx)}
            onDragEnd={clearDragState}
            onClick={(e) => {
              if (!isEditing) return;
              e.stopPropagation();
              onSelect?.({ kind: 'SECTION', id: sec.id });
            }}
            onContextMenu={(e) => {
              if (!isEditing) return;
              e.preventDefault();
              e.stopPropagation();
              onSelect?.({ kind: 'SECTION', id: sec.id });
              setCtxMenu({
                x: Math.min(e.clientX, window.innerWidth - 210),
                y: Math.min(e.clientY, window.innerHeight - 240),
                kind: 'SECTION',
                secId: sec.id,
                label: `Section ${sIdx + 1}`,
              });
            }}
            style={secStyle}
            className={`group/sec relative mx-auto w-full transition ${
              draggingId === sec.id ? 'opacity-40 scale-[0.99]' : ''
            } ${
              isEditing
                ? isSecSelected
                  ? 'ring-2 ring-[#B76E79]'
                  : 'hover:ring-1 hover:ring-[#B76E79]/60'
                : ''
            }`}
          >
            {isEditing && dropTarget?.kind === 'SECTION' && dropTarget.index === sIdx && (
              <div className="pointer-events-none absolute -top-2 right-0 left-0 z-40 h-1 rounded-full bg-[#B76E79] shadow-[0_0_8px_rgba(183,110,121,0.75)]" />
            )}
            {isEditing && dropTarget?.kind === 'SECTION' && dropTarget.index === sIdx + 1 && (
              <div className="pointer-events-none absolute right-0 -bottom-2 left-0 z-40 h-1 rounded-full bg-[#B76E79] shadow-[0_0_8px_rgba(183,110,121,0.75)]" />
            )}
            {isEditing && (
              <div
                draggable
                onDragStart={(e) => {
                  e.stopPropagation();
                  setDraggingId(sec.id);
                  e.dataTransfer.setData('application/x-builder-section', sec.id);
                  e.dataTransfer.setData(
                    'application/json',
                    JSON.stringify({ source: 'SECTION', sectionId: sec.id })
                  );
                  e.dataTransfer.effectAllowed = 'move';
                }}
                className={`absolute -top-3 left-3 z-20 flex items-center gap-0.5 rounded-lg bg-[#1F171A] px-1.5 py-0.5 text-[10px] font-semibold text-white shadow transition ${
                  isSecSelected
                    ? 'opacity-100'
                    : 'pointer-events-none opacity-0 group-hover/sec:pointer-events-auto group-hover/sec:opacity-100'
                }`}
                onClick={(e) => e.stopPropagation()}
              >
                <span className="cursor-grab text-[#D4A5A5]" title="Drag to reorder section">
                  <GripVertical className="h-3 w-3" />
                </span>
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
                    onDragOver={(e) => handleColDragOver(e, col.id, widgets.length)}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget)) {
                        setDragOverColId((cur) => (cur === col.id ? null : cur));
                      }
                    }}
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
                      const showBeforeLine =
                        isEditing &&
                        dropTarget?.kind === 'WIDGET' &&
                        dropTarget.colId === col.id &&
                        dropTarget.index === wIdx;
                      const showAfterLine =
                        isEditing &&
                        wIdx === widgets.length - 1 &&
                        dropTarget?.kind === 'WIDGET' &&
                        dropTarget.colId === col.id &&
                        dropTarget.index === widgets.length;
                      return (
                        <div
                          key={w.id}
                          draggable={isEditing && !isWSelected}
                          onDragStart={(e) => {
                            if (!isEditing) return;
                            e.stopPropagation();
                            setDraggingId(w.id);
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
                          onDragEnd={clearDragState}
                          onDragOver={(e) => {
                            if (!isEditing) return;
                            if (e.dataTransfer.types.includes('application/x-builder-section')) return;
                            e.preventDefault();
                            e.stopPropagation();
                            const rect = e.currentTarget.getBoundingClientRect();
                            const before = e.clientY < rect.top + rect.height / 2;
                            const nextIdx = before ? wIdx : wIdx + 1;
                            if (dragOverColId !== col.id) setDragOverColId(col.id);
                            if (
                              dropTarget?.kind !== 'WIDGET' ||
                              dropTarget.colId !== col.id ||
                              dropTarget.index !== nextIdx
                            ) {
                              setDropTarget({ kind: 'WIDGET', colId: col.id, index: nextIdx });
                            }
                          }}
                          onDrop={(e) => {
                            if (!isEditing) return;
                            if (e.dataTransfer.types.includes('application/x-builder-section')) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            const before = e.clientY < rect.top + rect.height / 2;
                            handleColDrop(e, sec.id, col.id, before ? wIdx : wIdx + 1);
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
                          onContextMenu={(e) => {
                            if (!isEditing) return;
                            e.preventDefault();
                            e.stopPropagation();
                            onSelect?.({
                              kind: 'WIDGET',
                              id: w.id,
                              sectionId: sec.id,
                              columnId: col.id,
                            });
                            setCtxMenu({
                              x: Math.min(e.clientX, window.innerWidth - 210),
                              y: Math.min(e.clientY, window.innerHeight - 240),
                              kind: 'WIDGET',
                              secId: sec.id,
                              colId: col.id,
                              widgetId: w.id,
                              wIdx,
                              label: w.widgetType,
                            });
                          }}
                          className={`group/w relative transition ${
                            draggingId === w.id ? 'opacity-35 scale-[0.98]' : ''
                          } ${
                            isEditing
                              ? isWSelected
                                ? 'rounded-lg ring-2 ring-[#1F171A]'
                                : 'rounded-lg hover:ring-1 hover:ring-[#1F171A]/40'
                              : ''
                          }`}
                        >
                          {showBeforeLine && (
                            <div className="pointer-events-none absolute -top-1.5 right-0 left-0 z-40 h-1 rounded-full bg-[#B76E79] shadow-[0_0_8px_rgba(183,110,121,0.75)]" />
                          )}
                          {showAfterLine && (
                            <div className="pointer-events-none absolute right-0 -bottom-1.5 left-0 z-40 h-1 rounded-full bg-[#B76E79] shadow-[0_0_8px_rgba(183,110,121,0.75)]" />
                          )}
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
                            onUpdateContent={(patch) =>
                              onUpdateWidgetContent?.(sec.id, col.id, w.id, patch)
                            }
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

      {/* RIGHT-CLICK CONTEXT MENU */}
      {isEditing && ctxMenu && (
        <div
          data-builder-ctx-menu="true"
          style={{
            top: Math.max(8, Math.min(ctxMenu.y, window.innerHeight - 250)),
            left: Math.max(8, Math.min(ctxMenu.x, window.innerWidth - 205)),
          }}
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
          className="fixed z-50 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-xs shadow-xl"
        >
          <div className="border-b border-slate-100 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#B76E79]">
            {ctxMenu.label}
          </div>
          {ctxMenu.kind === 'WIDGET' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  onSelect?.({
                    kind: 'WIDGET',
                    id: ctxMenu.widgetId,
                    sectionId: ctxMenu.secId,
                    columnId: ctxMenu.colId,
                  });
                  setCtxMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-[#FAF7F5]"
              >
                Edit Widget
              </button>
              <button
                type="button"
                onClick={() => {
                  onDuplicateWidget?.(ctxMenu.secId, ctxMenu.colId, ctxMenu.widgetId);
                  setCtxMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-[#FAF7F5]"
              >
                <Copy className="h-3.5 w-3.5 text-slate-400" /> Duplicate
              </button>
              <button
                type="button"
                onClick={() => {
                  onMoveWidget?.(ctxMenu.secId, ctxMenu.colId, ctxMenu.wIdx, -1);
                  setCtxMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-[#FAF7F5]"
              >
                <ArrowUp className="h-3.5 w-3.5 text-slate-400" /> Move Up
              </button>
              <button
                type="button"
                onClick={() => {
                  onMoveWidget?.(ctxMenu.secId, ctxMenu.colId, ctxMenu.wIdx, 1);
                  setCtxMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-[#FAF7F5]"
              >
                <ArrowDown className="h-3.5 w-3.5 text-slate-400" /> Move Down
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={() => {
                  onDeleteWidget?.(ctxMenu.secId, ctxMenu.colId, ctxMenu.widgetId);
                  setCtxMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left font-semibold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Widget
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  onAddSection?.('100');
                  setCtxMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-[#FAF7F5]"
              >
                <Plus className="h-3.5 w-3.5 text-slate-400" /> Add Section
              </button>
              <button
                type="button"
                onClick={() => {
                  onDuplicateSection?.(ctxMenu.secId);
                  setCtxMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-[#FAF7F5]"
              >
                <Copy className="h-3.5 w-3.5 text-slate-400" /> Duplicate Section
              </button>
              <button
                type="button"
                onClick={() => {
                  onMoveSection?.(ctxMenu.secId, -1);
                  setCtxMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-[#FAF7F5]"
              >
                <ArrowUp className="h-3.5 w-3.5 text-slate-400" /> Move Up
              </button>
              <button
                type="button"
                onClick={() => {
                  onMoveSection?.(ctxMenu.secId, 1);
                  setCtxMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-[#FAF7F5]"
              >
                <ArrowDown className="h-3.5 w-3.5 text-slate-400" /> Move Down
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={() => {
                  onDeleteSection?.(ctxMenu.secId);
                  setCtxMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left font-semibold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Section
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
