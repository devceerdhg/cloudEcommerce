import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ClipboardPaste,
  Copy,
  EyeOff,
  GripVertical,
  Paintbrush,
  Plus,
  RotateCcw,
  ShieldCheck,
  Star,
  Trash2,
  Truck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { useAuthStore } from '../../../store/authStore';
import { sanitizeHtml } from '../../../utils/sanitizeHtml';
import { getBuilderIconComponent } from './builderPresets';
import {
  buildColumnInlineStyle,
  buildGoogleFontsUrl,
  buildSectionInlineStyle,
  buildWidgetWrapperStyle,
  generateBuilderScopedCss,
  isHiddenInPreview,
  pickResponsiveValue,
  resolveShadowCss,
} from './UniversalStyleEngine';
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
  SiteLogoWidget,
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
import { FunnelCheckoutWidget } from './FunnelCheckoutWidget';

function ShapeDividerSvg({ shape, flip = false, color = '#FAF7F5' }) {
  if (!shape || shape === 'none') return null;
  return (
    <div
      className={`pointer-events-none w-full overflow-hidden leading-none ${
        flip ? 'rotate-180' : ''
      }`}
    >
      {shape === 'wave' && (
        <svg viewBox="0 0 1200 70" preserveAspectRatio="none" className="block h-7 w-full sm:h-10">
          <path
            d="M0,32 C320,80 480,0 780,32 C1020,58 1120,24 1200,12 L1200,70 L0,70 Z"
            fill={color}
          />
        </svg>
      )}
      {shape === 'curve' && (
        <svg viewBox="0 0 1200 70" preserveAspectRatio="none" className="block h-7 w-full sm:h-10">
          <path d="M0,70 Q600,0 1200,70 L1200,70 L0,70 Z" fill={color} />
        </svg>
      )}
      {shape === 'tilt' && (
        <svg viewBox="0 0 1200 70" preserveAspectRatio="none" className="block h-6 w-full sm:h-9">
          <polygon points="0,70 1200,12 1200,70" fill={color} />
        </svg>
      )}
      {shape === 'triangle' && (
        <svg viewBox="0 0 1200 70" preserveAspectRatio="none" className="block h-6 w-full sm:h-9">
          <polygon points="0,70 600,10 1200,70" fill={color} />
        </svg>
      )}
      {shape === 'mountains' && (
        <svg viewBox="0 0 1200 80" preserveAspectRatio="none" className="block h-8 w-full sm:h-12">
          <path d="M0,80 L0,52 L190,18 L380,58 L610,8 L840,56 L1040,22 L1200,48 L1200,80 Z" fill={color} />
        </svg>
      )}
      {shape === 'zigzag' && (
        <svg viewBox="0 0 1200 36" preserveAspectRatio="none" className="block h-5 w-full sm:h-7">
          <path d="M0,36 L0,18 L50,0 L100,18 L150,0 L200,18 L250,0 L300,18 L350,0 L400,18 L450,0 L500,18 L550,0 L600,18 L650,0 L700,18 L750,0 L800,18 L850,0 L900,18 L950,0 L1000,18 L1050,0 L1100,18 L1150,0 L1200,18 L1200,36 Z" fill={color} />
        </svg>
      )}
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
      className="space-y-3 rounded-2xl border border-[#E6DCDF] bg-white p-5 sm:p-6"
    >
      {content?.formName && (
        <h3 className="font-serif text-lg font-bold text-[#1F171A]">{content.formName}</h3>
      )}
      {content?.subtitle && (
        <p className="text-xs text-[#6B5B61]">{content.subtitle}</p>
      )}
      {fields.map((f, idx) => (
        <div key={f.name || idx}>
          <label className="mb-1 block text-xs font-semibold text-[#4A3F43]">
            {f.label || f.name}
            {f.required && <span className="ml-0.5 text-[#C25972]">*</span>}
          </label>
          {f.type === 'textarea' ? (
            <textarea
              rows={3}
              required={Boolean(f.required)}
              placeholder={f.placeholder || ''}
              value={values[f.name] || ''}
              onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
              className="w-full rounded-xl border border-[#E6DCDF] px-3 py-2 text-sm outline-none focus:border-[#C25972]"
            />
          ) : (
            <input
              type={f.type || 'text'}
              required={Boolean(f.required)}
              placeholder={f.placeholder || ''}
              value={values[f.name] || ''}
              onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
              className="min-h-[44px] w-full rounded-xl border border-[#E6DCDF] px-3.5 text-sm outline-none focus:border-[#C25972]"
            />
          )}
        </div>
      ))}
      <button
        type="submit"
        disabled={submitting}
        className="min-h-[44px] w-full rounded-full bg-[#1F171A] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#C25972] disabled:opacity-60"
      >
        {submitting ? 'Submitting...' : content?.submitLabel || 'Submit'}
      </button>
    </form>
  );
}

function WidgetRenderer({
  widget,
  previewMode,
  pageId,
  pageSlug,
  isEditing,
  onUpdateContent,
  funnelContext,
}) {
  const c = widget.content || {};
  const s = widget.style || {};
  const align = pickResponsiveValue(s.align, previewMode, 'left');

  const commitText = (field, nextVal) => {
    const trimmed = String(nextVal ?? '');
    if (trimmed !== String(c[field] ?? '')) {
      onUpdateContent?.({ [field]: trimmed });
    }
  };

  const inlineCls = isEditing
    ? 'cursor-text rounded outline-none transition hover:bg-[#C25972]/5 focus:bg-[#C25972]/10 focus:ring-1 focus:ring-[#C25972]'
    : '';

  switch (widget.widgetType) {
    case 'HEADING': {
      const Tag = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(c.tag) ? c.tag : 'h2';
      const fontSize = pickResponsiveValue(s.fontSize, previewMode, '32px');
      const skin = c.skin || 'editorial';
      const isGradient = skin === 'gradient';
      const isAccentBar = skin === 'accent-bar';
      const accentColor = c.accentColor || '#C25972';
      const inner = (
        <Tag
          className={`${s.fontFamily ? '' : 'font-serif '}leading-tight tracking-tight ${
            isGradient
              ? 'bg-gradient-to-r from-[#1F171A] via-[#C25972] to-[#A44259] bg-clip-text text-transparent'
              : ''
          } ${inlineCls}`}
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
            color: isGradient ? undefined : s.color || '#1F171A',
            fontSize,
            fontWeight: s.fontWeight || '700',
            fontFamily: s.fontFamily || undefined,
            lineHeight: s.lineHeight || undefined,
            letterSpacing: s.letterSpacing || undefined,
            textTransform: s.textTransform || undefined,
            fontStyle: s.fontStyle || undefined,
          }}
        >
          {c.text || 'Heading'}
        </Tag>
      );
      return (
        <div style={{ textAlign: align }}>
          {c.eyebrow && (
            <div className={c.eyebrowBg ? 'mb-3' : 'mb-1.5'}>
              <span
                className={c.eyebrowBg ? 'inline-flex items-center gap-1.5 shadow-xs' : 'block'}
                style={{
                  color: c.eyebrowColor || '#C25972',
                  backgroundColor: c.eyebrowBg || undefined,
                  border: c.eyebrowBorder ? `1px solid ${c.eyebrowBorder}` : undefined,
                  borderRadius: c.eyebrowBg ? c.eyebrowRadius || '9999px' : undefined,
                  padding: c.eyebrowBg ? c.eyebrowPadding || '4px 14px' : undefined,
                  fontSize: c.eyebrowSize || '11px',
                  fontFamily: c.eyebrowFont || undefined,
                  fontWeight: c.eyebrowWeight || (c.eyebrowBg ? '800' : '700'),
                  letterSpacing: c.eyebrowTracking || '0.16em',
                  textTransform: c.eyebrowTransform || 'uppercase',
                }}
              >
                {c.eyebrowIcon && (() => {
                  const EIcon = getBuilderIconComponent(c.eyebrowIcon);
                  return <EIcon className="h-3.5 w-3.5 shrink-0" />;
                })()}
                <span>{c.eyebrow}</span>
              </span>
            </div>
          )}
          {c.link && !isEditing ? (
            <a href={c.link} className="hover:underline">
              {inner}
            </a>
          ) : (
            inner
          )}
          {isAccentBar && (
            <div
              className={`mt-2.5 h-1 w-14 rounded-full ${
                align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : ''
              }`}
              style={{ backgroundColor: accentColor }}
            />
          )}
        </div>
      );
    }

    case 'RICH_TEXT': {
      const fontSize = pickResponsiveValue(s.fontSize, previewMode, '15px');
      return (
        <div
          style={{
            textAlign: align,
            color: s.color || '#4A3F43',
            fontSize,
            fontFamily: s.fontFamily || undefined,
            lineHeight: s.lineHeight || undefined,
          }}
          contentEditable={isEditing}
          suppressContentEditableWarning
          onBlur={(e) => isEditing && commitText('html', sanitizeHtml(e.currentTarget.innerHTML))}
          className={`prose prose-sm max-w-none leading-relaxed [&_p]:mb-3 [&_p:last-child]:mb-0 ${inlineCls}`}
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(c.html || '<p>Click to type...</p>') }}
        />
      );
    }

    case 'IMAGE': {
      const imgWidth = c.width || s.imageWidth || '100%';
      const imgMaxWidth = c.maxWidth || s.imageMaxWidth || undefined;
      const fillHeight = Boolean(c.fillHeight);
      const BadgeIcon = c.badgeText ? getBuilderIconComponent(c.badgeIcon || 'Award') : null;
      const alignMargin =
        align === 'center' ? '0 auto' : align === 'right' ? '0 0 0 auto' : undefined;
      const img = (
        <img
          src={c.src || ''}
          alt={c.alt || ''}
          className={`block max-w-full ${fillHeight ? 'h-full w-full' : ''}`}
          style={{
            width: imgWidth,
            maxWidth: imgMaxWidth,
            height: fillHeight ? '100%' : 'auto',
            minHeight: c.minHeight || undefined,
            margin: alignMargin,
            borderRadius: s.borderRadius !== undefined && s.borderRadius !== '' ? s.borderRadius : '0px',
            border: c.border || undefined,
            boxShadow: resolveShadowCss(s.boxShadow),
            aspectRatio: c.aspectRatio && c.aspectRatio !== 'auto' ? c.aspectRatio : undefined,
            objectFit: c.objectFit || s.objectFit || 'contain',
          }}
        />
      );
      return (
        <figure className={`relative ${fillHeight ? 'h-full w-full' : ''}`} style={{ textAlign: align }}>
          {c.link && !isEditing ? (
            <a href={c.link} className={`${fillHeight ? 'block h-full w-full' : 'inline-block max-w-full'}`}>
              {img}
            </a>
          ) : (
            img
          )}
          {c.badgeText && (
            <span
              style={{
                backgroundColor: c.badgeBg || '#FFF347',
                color: c.badgeColor || '#1F3314',
              }}
              className="absolute -bottom-3 left-2 inline-flex items-center gap-1.5 rounded-2xl border-2 border-white px-4 py-2 text-xs font-extrabold shadow-lg"
            >
              {BadgeIcon && <BadgeIcon className="h-4 w-4 shrink-0" />}
              <span>{c.badgeText}</span>
            </span>
          )}
          {c.caption && (
            <figcaption className="mt-2 text-xs text-[#6B5B61]">{c.caption}</figcaption>
          )}
        </figure>
      );
    }

    case 'BUTTON': {
      const isOutline = c.variant === 'OUTLINE';
      const isGhost = c.variant === 'GHOST';
      const BtnIcon = c.icon ? getBuilderIconComponent(c.icon) : null;
      const customPad = c.customPadding || '';
      const customFontSize = c.fontSize || '';
      const customFontWeight = c.fontWeight || '';
      const sizeCls = customPad
        ? ''
        : c.size === 'LG'
        ? 'min-h-[48px] px-8 py-3.5 text-sm'
        : c.size === 'SM'
        ? 'min-h-[36px] px-4 py-1.5 text-xs'
        : 'min-h-[44px] px-6 py-2.5 text-xs';
      const baseTypeStyle = {
        ...(customPad ? { padding: customPad } : {}),
        ...(customFontSize ? { fontSize: customFontSize } : {}),
        ...(customFontWeight ? { fontWeight: customFontWeight } : {}),
        ...(c.fontFamily || s.fontFamily ? { fontFamily: c.fontFamily || s.fontFamily } : {}),
        letterSpacing: s.letterSpacing || c.letterSpacing || undefined,
        textTransform: s.textTransform || c.textTransform || undefined,
      };
      const btnStyle = isOutline
        ? {
            ...baseTypeStyle,
            borderColor: s.borderColor || s.backgroundColor || '#1F171A',
            borderWidth: s.borderWidth || '2px',
            color: s.color || s.backgroundColor || '#1F171A',
            borderRadius: s.borderRadius || '9999px',
          }
        : isGhost
        ? {
            ...baseTypeStyle,
            color: s.color || '#1F171A',
          }
        : {
            ...baseTypeStyle,
            backgroundColor: s.backgroundColor || '#1F171A',
            color: s.color || '#FFFFFF',
            borderRadius: s.borderRadius || '9999px',
            boxShadow: resolveShadowCss(s.boxShadow),
          };
      const cls = `inline-flex items-center justify-center gap-2 font-semibold transition hover:opacity-90 ${sizeCls} ${
        c.fullWidth ? 'w-full' : ''
      } ${isOutline ? 'border bg-transparent' : isGhost ? 'underline underline-offset-4' : ''}`;

      const justifyCls =
        align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start';
      const hasSecondary = Boolean(String(c.secondaryLabel || '').trim());
      const secStyle = {
        ...baseTypeStyle,
        backgroundColor: s.secondaryBg || 'rgba(255,255,255,0.1)',
        borderColor: s.secondaryBorderColor || 'rgba(255,255,255,0.6)',
        borderWidth: '2px',
        color: s.secondaryColor || '#FFFFFF',
        borderRadius: s.borderRadius || '9999px',
      };
      const secCls = `inline-flex items-center justify-center gap-2 border font-bold backdrop-blur-xs transition hover:bg-white/20 ${sizeCls}`;

      return (
        <div className={`flex flex-wrap items-center gap-3 ${justifyCls}`}>
          {isEditing ? (
            <span className={cls} style={btnStyle}>
              {BtnIcon && <BtnIcon className="h-3.5 w-3.5 shrink-0" />}
              <span
                className="cursor-text outline-none focus:ring-1 focus:ring-[#C25972]"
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
            </span>
          ) : String(c.url || '').startsWith('#') ? (
            <a
              href={c.url}
              onClick={(e) => {
                const targetId = String(c.url).slice(1);
                const el = targetId ? document.getElementById(targetId) : null;
                if (el) {
                  e.preventDefault();
                  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
              className={cls}
              style={btnStyle}
            >
              {BtnIcon && <BtnIcon className="h-3.5 w-3.5 shrink-0" />}
              <span>{c.label || 'Button'}</span>
            </a>
          ) : /^https?:\/\//i.test(String(c.url || '')) ? (
            <a href={c.url} target="_blank" rel="noreferrer" className={cls} style={btnStyle}>
              {BtnIcon && <BtnIcon className="h-3.5 w-3.5 shrink-0" />}
              <span>{c.label || 'Button'}</span>
            </a>
          ) : (
            <Link to={c.url || '/shop'} className={cls} style={btnStyle}>
              {BtnIcon && <BtnIcon className="h-3.5 w-3.5 shrink-0" />}
              <span>{c.label || 'Button'}</span>
            </Link>
          )}
          {hasSecondary &&
            (isEditing ? (
              <span className={secCls} style={secStyle}>
                <span
                  className="cursor-text outline-none focus:ring-1 focus:ring-[#C25972]"
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) => commitText('secondaryLabel', e.currentTarget.textContent)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.currentTarget.blur();
                    }
                  }}
                >
                  {c.secondaryLabel}
                </span>
              </span>
            ) : /^https?:\/\//i.test(String(c.secondaryUrl || '')) ? (
              <a href={c.secondaryUrl} target="_blank" rel="noreferrer" className={secCls} style={secStyle}>
                {c.secondaryLabel}
              </a>
            ) : (
              <Link to={c.secondaryUrl || '/campaigns'} className={secCls} style={secStyle}>
                {c.secondaryLabel}
              </Link>
            ))}
        </div>
      );
    }

    case 'ICON_BOX': {
      const BoxIcon = getBuilderIconComponent(c.icon || 'Award');
      const skin = c.skin || 'top';
      const isMinimal = skin === 'minimal';
      const isWatermarkNum = skin === 'watermark-num';
      const bgHex = s.backgroundColor || (isMinimal || isWatermarkNum ? 'transparent' : '#FAF7F5');
      const isDarkBg = bgHex.toLowerCase() === '#1f171a' || bgHex.toLowerCase() === '#0f172a';
      const customIconUrl = String(c.customIconUrl || '').trim();

      if (isWatermarkNum) {
        return (
          <div className="relative pt-12 pl-12" style={{ color: s.color || '#363636' }}>
            <span
              aria-hidden="true"
              className="pointer-events-none select-none font-extrabold leading-none"
              style={{
                position: 'absolute',
                top: '-18px',
                left: '-8px',
                fontSize: c.watermarkSize || '132px',
                color: c.watermarkColor || 'rgba(255, 155, 147, 0.14)',
                fontFamily: c.watermarkFont || undefined,
                zIndex: 0,
              }}
            >
              {c.watermarkNumber || '01.'}
            </span>
            <h4
              className={`relative z-10 mb-2 text-[22px] font-bold leading-snug ${s.fontFamily ? '' : 'font-serif'} ${inlineCls}`}
              contentEditable={isEditing}
              suppressContentEditableWarning
              onBlur={(e) => isEditing && commitText('title', e.currentTarget.textContent)}
            >
              {c.title || 'Feature One'}
            </h4>
            <p
              className={`relative z-10 text-sm leading-relaxed text-[#666666] ${inlineCls}`}
              contentEditable={isEditing}
              suppressContentEditableWarning
              onBlur={(e) => isEditing && commitText('description', e.currentTarget.textContent)}
            >
              {c.description || ''}
            </p>
          </div>
        );
      }

      return (
        <div
          style={{
            backgroundColor: bgHex,
            color: s.color || (isDarkBg ? '#FAF7F5' : '#1F171A'),
            borderRadius: s.borderRadius || (isMinimal ? '0px' : '20px'),
          }}
          className={`${isMinimal ? 'p-1' : 'border border-[#E6DCDF]/80 p-5'} ${
            skin === 'left'
              ? 'flex items-start gap-4 text-left'
              : skin === 'center'
              ? 'text-center'
              : ''
          }`}
        >
          <div
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isMinimal ? '' : 'shadow-2xs'
            } ${
              isDarkBg ? 'bg-white/10 text-[#F9EEF1]' : isMinimal ? 'bg-transparent text-[#C25972]' : 'bg-white text-[#C25972]'
            } ${skin === 'left' ? '' : 'mb-3.5'} ${skin === 'center' ? 'mx-auto' : ''}`}
            style={{
              backgroundColor: c.iconBg || undefined,
              color: c.iconColor || undefined,
            }}
          >
            {customIconUrl ? (
              <img src={customIconUrl} alt="" className="h-7 w-7 object-contain" />
            ) : (
              <BoxIcon className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            {c.badge && (
              <span className="mb-1.5 inline-block rounded-full bg-[#C25972]/15 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#C25972]">
                {c.badge}
              </span>
            )}
            <h4
              className={`text-sm font-bold ${inlineCls}`}
              contentEditable={isEditing}
              suppressContentEditableWarning
              onBlur={(e) => isEditing && commitText('title', e.currentTarget.textContent)}
            >
              {c.title || 'Feature Title'}
            </h4>
            <p
              className={`mt-1 text-xs leading-relaxed ${
                isDarkBg ? 'text-white/75' : 'text-[#6B5B61]'
              } ${inlineCls}`}
              contentEditable={isEditing}
              suppressContentEditableWarning
              onBlur={(e) => isEditing && commitText('description', e.currentTarget.textContent)}
            >
              {c.description || ''}
            </p>
          </div>
        </div>
      );
    }

    case 'VIDEO':
      return (
        <div>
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
        <div className="w-full" style={{ textAlign: align, width: '100%' }}>
          <hr
            style={{
              borderWidth: 0,
              borderStyle: c.style || 'solid',
              borderTopWidth: `${Number(c.thickness) || 1}px`,
              borderTopColor: c.color || '#E6DCDF',
              borderTopStyle: c.style || 'solid',
              width: `${Number(c.widthPct) || 100}%`,
              display: 'inline-block',
              verticalAlign: 'middle',
              margin: 0,
            }}
          />
        </div>
      );

    case 'INNER_ROW': {
      const innerCols = Array.isArray(c.columns) ? c.columns : [];
      const isStackedRow = previewMode === 'mobile';
      const innerGap = c.gap || '24px';
      const innerVAlign = c.verticalAlign || 'center';
      const innerGapPx = parseInt(innerGap, 10) || 24;
      const gapShare =
        innerCols.length > 1
          ? `${Math.round(((innerCols.length - 1) * innerGapPx) / innerCols.length)}px`
          : '0px';

      return (
        <div
          className={`mx-auto flex w-full ${
            isStackedRow ? 'flex-col' : 'flex-row flex-wrap md:flex-nowrap'
          }`}
          style={{
            gap: innerGap,
            alignItems: innerVAlign,
            maxWidth: c.maxWidth || '100%',
          }}
        >
          {innerCols.map((icol, icIdx) => {
            const childWidgets = Array.isArray(icol.widgets) ? icol.widgets : [];
            return (
              <div
                key={icol.id || icIdx}
                style={{
                  width: isStackedRow ? '100%' : `${icol.widthPct || 100 / Math.max(1, innerCols.length)}%`,
                  flex: isStackedRow
                    ? 'none'
                    : `0 0 calc(${icol.widthPct || 100 / Math.max(1, innerCols.length)}% - ${gapShare})`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: icol.widgetGap || '8px',
                }}
                className={
                  isEditing
                    ? 'min-w-0 rounded-lg border border-dashed border-[#C25972]/35 p-1.5'
                    : 'min-w-0'
                }
              >
                {childWidgets.length === 0 && isEditing && (
                  <div className="py-2 text-center text-[10px] text-[#9A8C90]">
                    Empty inner column {icIdx + 1}
                  </div>
                )}
                {childWidgets.map((cw) => (
                  <div
                    key={cw.id}
                    id={cw.advanced?.anchorId || undefined}
                    data-bid={cw.id}
                    className={cw.advanced?.cssClass || undefined}
                    style={buildWidgetWrapperStyle(cw, previewMode)}
                  >
                    <WidgetRenderer
                      widget={cw}
                      previewMode={previewMode}
                      pageId={pageId}
                      pageSlug={pageSlug}
                      isEditing={isEditing}
                      funnelContext={funnelContext}
                      onUpdateContent={(patch) => {
                        const nextCols = innerCols.map((colObj, idx2) => {
                          if (idx2 !== icIdx) return colObj;
                          return {
                            ...colObj,
                            widgets: (colObj.widgets || []).map((w2) =>
                              w2.id === cw.id
                                ? { ...w2, content: { ...(w2.content || {}), ...patch } }
                                : w2
                            ),
                          };
                        });
                        onUpdateContent?.({ columns: nextCols });
                      }}
                    />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      );
    }

    case 'HERO_SLIDER':
      return <HeroSliderWidget content={c} isEditing={isEditing} />;

    case 'TABS':
      return <TabsWidget content={c} />;

    case 'COUNTDOWN':
      return <CountdownWidget content={c} style={s} />;

    case 'FAQ':
      return <FaqWidget items={c.items || []} skin={c.skin || 'divided'} content={c} style={s} />;

    case 'TESTIMONIAL': {
      const skin = c.skin || 'classic';
      const isDark = skin === 'dark';
      const isBlush = skin === 'blush';
      const isFlat = skin === 'flat';
      const isStacked = skin === 'stacked-center';
      const isCentered = skin === 'centered';
      const starColor = c.starColor || (isFlat ? '#FF887B' : '#F59E0B');
      const cardBg =
        c.cardBg || (isDark ? '#1F171A' : isBlush ? '#F9EEF1' : '#FFFFFF');
      const avatarUrl = String(c.avatar || '').trim();

      if (isStacked) {
        const stackedDark = c.textColor === '#FFFFFF' || c.textColor === '#ffffff' || isDark;
        return (
          <div
            className="flex flex-col items-center px-8 py-12 text-center"
            style={{
              backgroundColor: cardBg,
              color: c.textColor || s.color || (stackedDark ? '#FFFFFF' : '#232326'),
              borderRadius: s.borderRadius || '0px',
              boxShadow: resolveShadowCss(s.boxShadow),
            }}
          >
            {c.quoteIconUrl && (
              <img
                src={c.quoteIconUrl}
                alt=""
                className="pointer-events-none mx-auto -mb-9 h-16 w-16 object-contain opacity-20"
                style={stackedDark ? { filter: 'brightness(0) invert(1)' } : undefined}
              />
            )}
            <p
              className={`relative z-10 mb-7 text-[15px] italic leading-relaxed ${inlineCls}`}
              contentEditable={isEditing}
              suppressContentEditableWarning
              onBlur={(e) => isEditing && commitText('quote', e.currentTarget.textContent)}
            >
              {c.quote || 'Great experience!'}
            </p>
            {avatarUrl && (
              <img
                src={avatarUrl}
                alt={c.author || 'Customer'}
                className="mb-5 h-[107px] w-[107px] rounded-full object-cover"
              />
            )}
            <p
              className={`mb-1.5 text-[18px] font-medium ${inlineCls}`}
              contentEditable={isEditing}
              suppressContentEditableWarning
              onBlur={(e) => isEditing && commitText('author', e.currentTarget.textContent)}
            >
              {c.author || 'Customer'}
            </p>
            <p
              className={`mb-5 text-[12px] uppercase tracking-wider opacity-70 ${inlineCls}`}
              contentEditable={isEditing}
              suppressContentEditableWarning
              onBlur={(e) => isEditing && commitText('role', e.currentTarget.textContent)}
            >
              {c.role || 'Verified Buyer'}
            </p>
            {c.accentBarColor && (
              <div
                className="h-[3px] w-[60px]"
                style={{ backgroundColor: c.accentBarColor }}
              />
            )}
          </div>
        );
      }
      return (
        <div
          className={`p-7 ${
            isFlat
              ? 'shadow-[0_2px_18px_rgba(0,0,0,0.03)]'
              : isDark
              ? 'rounded-2xl border border-[#36292E] text-[#FAF7F5]'
              : isBlush
              ? 'rounded-2xl border border-[#E8CBD3] text-[#1F171A]'
              : 'rounded-2xl border border-[#E6DCDF] text-[#1F171A] shadow-2xs'
          } ${isCentered ? 'text-center' : ''}`}
          style={{
            backgroundColor: cardBg,
            borderRadius: s.borderRadius || (isFlat ? '0px' : undefined),
            color: s.color || (isDark ? '#FAF7F5' : '#363636'),
            boxShadow: resolveShadowCss(s.boxShadow),
          }}
        >
          <div className={`flex gap-1 ${isCentered ? 'justify-center' : ''}`} style={{ color: starColor }}>
            {Array.from({ length: Number(c.rating) || 5 }).map((_, i) => (
              <Star key={i} className="h-3.5 w-3.5 fill-current" />
            ))}
          </div>
          <p
            className={`mt-4 text-[15px] italic leading-relaxed ${s.fontFamily ? '' : 'font-serif'} ${inlineCls}`}
            contentEditable={isEditing}
            suppressContentEditableWarning
            onBlur={(e) => isEditing && commitText('quote', e.currentTarget.textContent)}
          >
            {c.quote || 'Great experience!'}
          </p>
          <div className={`mt-5 flex items-center gap-3.5 ${isCentered ? 'justify-center' : ''}`}>
            {avatarUrl && (
              <img
                src={avatarUrl}
                alt={c.author || 'Customer'}
                className="h-[58px] w-[58px] shrink-0 rounded-full object-cover"
              />
            )}
            <div className={isCentered ? 'text-left' : ''}>
              <p
                className={`text-[15px] font-medium ${s.fontFamily ? '' : 'font-serif'} ${inlineCls}`}
                contentEditable={isEditing}
                suppressContentEditableWarning
                onBlur={(e) => isEditing && commitText('author', e.currentTarget.textContent)}
              >
                {c.author || 'Customer'}
              </p>
              <p
                className={`text-[11px] uppercase tracking-wider opacity-65 ${inlineCls}`}
                contentEditable={isEditing}
                suppressContentEditableWarning
                onBlur={(e) => isEditing && commitText('role', e.currentTarget.textContent)}
              >
                {c.role || 'Verified Buyer'}
              </p>
            </div>
          </div>
        </div>
      );
    }

    case 'PRICING': {
      const features = Array.isArray(c.features) ? c.features : [];
      const isDark = c.skin === 'dark';
      return (
        <div
          className={`relative rounded-3xl border p-6 ${
            isDark
              ? 'border-[#36292E] bg-[#1F171A] text-[#FAF7F5] shadow-md'
              : c.featured
              ? 'border-[#C25972] bg-[#FAF7F5] text-[#1F171A] shadow-sm'
              : 'border-[#E6DCDF] bg-white text-[#1F171A]'
          }`}
        >
          {c.featured && (
            <span className="mb-2 inline-block rounded-full bg-[#C25972] px-3 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
              {c.badge || 'Most Popular'}
            </span>
          )}
          <h4
            className={`text-sm font-bold ${inlineCls}`}
            contentEditable={isEditing}
            suppressContentEditableWarning
            onBlur={(e) => isEditing && commitText('title', e.currentTarget.textContent)}
          >
            {c.title || 'Plan'}
          </h4>
          <p
            className={`mt-2 font-serif text-3xl font-bold ${inlineCls}`}
            contentEditable={isEditing}
            suppressContentEditableWarning
            onBlur={(e) => isEditing && commitText('price', e.currentTarget.textContent)}
          >
            {c.price || '৳990'}
          </p>
          <p
            className={`text-[11px] opacity-70 ${inlineCls}`}
            contentEditable={isEditing}
            suppressContentEditableWarning
            onBlur={(e) => isEditing && commitText('period', e.currentTarget.textContent)}
          >
            {c.period || (isEditing ? 'Add period...' : '')}
          </p>
          <ul className="mt-4 space-y-2 text-xs opacity-90">
            {features.map((f, i) => (
              <li key={i} className="group/feat flex items-center gap-2">
                <Check className="h-3.5 w-3.5 shrink-0 text-[#C25972]" />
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
              className="mt-2 inline-flex items-center gap-1 rounded-lg border border-dashed border-[#D8CDD0] px-2.5 py-1 text-[10px] font-semibold opacity-75 hover:border-[#C25972]"
            >
              <Plus className="h-3 w-3" /> Add Feature
            </button>
          )}
          <div className="mt-5">
            {isEditing ? (
              <span
                className={`inline-flex min-h-[42px] w-full cursor-text items-center justify-center rounded-full px-4 py-2 text-xs font-semibold outline-none ${
                  isDark ? 'bg-[#C25972] text-white' : 'bg-[#1F171A] text-white'
                }`}
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) => commitText('buttonLabel', e.currentTarget.textContent)}
              >
                {c.buttonLabel || 'Choose Plan'}
              </span>
            ) : (
              <Link
                to={c.buttonUrl || '/shop'}
                className={`inline-flex min-h-[42px] w-full items-center justify-center rounded-full px-4 py-2 text-xs font-semibold ${
                  isDark
                    ? 'bg-[#C25972] text-white hover:bg-[#A44259]'
                    : 'bg-[#1F171A] text-white hover:bg-[#C25972]'
                }`}
              >
                {c.buttonLabel || 'Choose Plan'}
              </Link>
            )}
          </div>
        </div>
      );
    }

    case 'MARQUEE':
      return <MarqueeWidget content={c} style={s} />;

    case 'PRODUCT_GRID':
      return <ProductGridWidget content={c} style={s} isEditing={isEditing} />;

    case 'CATEGORY_GRID':
      return <CategoryGridWidget content={c} style={s} isEditing={isEditing} />;

    case 'PRODUCT_SPOTLIGHT':
      return <ProductSpotlightWidget content={c} isEditing={isEditing} />;

    case 'FORM':
      return (
        <FormWidget
          content={c}
          pageId={pageId}
          pageSlug={pageSlug}
          isEditing={isEditing}
        />
      );

    case 'TRUST_STRIP': {
      const items = c.items || [];
      const skin = c.skin || 'bar';
      const isDark = skin === 'dark';
      const isTiles = skin === 'tiles';
      const iconBg = s.iconBg || (isDark ? 'rgba(255,255,255,0.1)' : '#F9EEF1');
      const iconColor = s.iconColor || (isDark ? '#F9EEF1' : '#C25972');
      const borderColor = s.borderColor || (isDark ? '#36292E' : '#E6DCDF');
      const inkColor = s.color || (isDark ? '#FAF7F5' : '#1F171A');
      const mutedColor = s.mutedColor || undefined;
      return (
        <div
          style={
            isTiles
              ? undefined
              : {
                  backgroundColor: isDark ? s.backgroundColor || '#1F171A' : s.backgroundColor || '#FFFFFF',
                  borderColor,
                  color: inkColor,
                }
          }
          className={`grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4 ${
            isTiles ? '' : 'rounded-2xl border p-4'
          }`}
        >
          {items.map((it, i) => {
            const TileIcon = it.icon ? getBuilderIconComponent(it.icon) : i % 2 === 0 ? Truck : ShieldCheck;
            return (
              <div
                key={i}
                style={
                  isTiles
                    ? {
                        backgroundColor: s.backgroundColor || '#FFFFFF',
                        borderColor,
                        borderWidth: s.borderWidth || '1px',
                        color: inkColor,
                      }
                    : undefined
                }
                className={`flex items-center gap-3.5 ${
                  isTiles ? 'rounded-2xl border p-4 shadow-2xs' : ''
                }`}
              >
                <div
                  style={{ backgroundColor: iconBg, color: iconColor }}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                >
                  <TileIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{it.title}</p>
                  <p
                    style={mutedColor ? { color: mutedColor } : undefined}
                    className={`truncate text-xs ${mutedColor ? '' : 'opacity-70'}`}
                  >
                    {it.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    case 'ICON':
      return <IconWidget content={c} style={s} isEditing={isEditing} />;
    case 'ICON_LIST':
      return <IconListWidget content={c} style={s} />;
    case 'COUNTER':
      return <CounterWidget content={c} style={s} />;
    case 'PROGRESS_BAR':
      return <ProgressBarWidget content={c} style={s} />;
    case 'CTA':
      return <CtaWidget content={c} style={s} isEditing={isEditing} />;
    case 'ANIMATED_HEADLINE':
      return <AnimatedHeadlineWidget content={c} style={s} />;
    case 'SOCIAL_ICONS':
      return <SocialIconsWidget content={c} style={s} />;
    case 'SHARE_BUTTONS':
      return <ShareButtonsWidget content={c} />;
    case 'MAP':
      return <MapWidget content={c} />;
    case 'HTML':
      return <HtmlWidget content={c} />;
    case 'FACEBOOK_EMBED':
      return <FacebookEmbedWidget content={c} />;
    case 'ALERT_NOTICE':
      return <AlertNoticeWidget content={c} />;
    case 'COUPON_BOX':
      return <CouponBoxWidget content={c} />;
    case 'POSTS_GRID':
      return <PostsGridWidget content={c} isEditing={isEditing} />;
    case 'PRODUCT_CAROUSEL':
      return <ProductCarouselWidget content={c} isEditing={isEditing} />;
    case 'ADD_TO_CART':
      return <AddToCartWidget content={c} isEditing={isEditing} />;
    case 'PRODUCT_GALLERY':
      return <ProductGalleryWidget content={c} />;
    case 'CART_ICON':
      return <CartIconWidget content={c} isEditing={isEditing} />;
    case 'SITE_LOGO':
      return <SiteLogoWidget content={c} isEditing={isEditing} />;
    case 'SEARCH_BAR':
      return <SearchBarWidget content={c} isEditing={isEditing} />;
    case 'NAV_MENU':
      return <NavMenuWidget content={c} style={s} isEditing={isEditing} />;
    case 'LOGIN_BOX':
      return <LoginBoxWidget isEditing={isEditing} />;
    case 'TESTIMONIAL_CAROUSEL':
      return <TestimonialCarouselWidget content={c} />;
    case 'REVIEWS_DISPLAY':
      return <ReviewsDisplayWidget content={c} />;
    case 'CHARTS':
      return <ChartsWidget content={c} />;
    case 'ORDER_TRACKING':
      return <OrderTrackingWidget content={c} isEditing={isEditing} />;
    case 'BEFORE_AFTER':
      return <BeforeAfterWidget content={c} />;
    case 'HOTSPOT_IMAGE':
      return <HotspotImageWidget content={c} />;
    case 'COMPARISON_TABLE':
      return <ComparisonTableWidget content={c} />;
    case 'OFF_CANVAS':
      return <OffCanvasWidget content={c} />;
    case 'WHATSAPP_CHAT':
      return <WhatsAppChatWidget content={c} />;
    case 'IMAGE_GALLERY':
      return <ImageGalleryWidget content={c} />;
    case 'BREADCRUMB':
      return <BreadcrumbWidget content={c} />;
    case 'SIDEBAR':
      return <SidebarWidget content={c} />;
    case 'TOC':
      return <TocWidget content={c} />;
    case 'QUICK_ORDER':
      return (
        <QuickOrderWidget content={c} pageId={pageId} pageSlug={pageSlug} isEditing={isEditing} />
      );
    case 'FUNNEL_CHECKOUT':
      return (
        <FunnelCheckoutWidget
          content={c}
          style={s}
          funnel={funnelContext?.funnel || null}
          isEditing={isEditing}
          isPreview={Boolean(funnelContext?.isPreview)}
          submittingOrder={funnelContext?.submittingOrder || false}
          onSubmitOrder={funnelContext?.onSubmitOrder}
          onFormInteract={funnelContext?.onFormInteract}
          onOpenFunnelSetup={funnelContext?.onOpenFunnelSetup}
        />
      );
    case 'STICKY_MOBILE_BAR':
      return <StickyMobileBarWidget content={c} isEditing={isEditing} />;

    default:
      return (
        <div className="rounded-xl border border-[#E6DCDF] bg-white p-4 text-xs">
          {widget.widgetType}
        </div>
      );
  }
}

function resolveViewportMode() {
  if (typeof window === 'undefined') return 'desktop';
  if (window.innerWidth < 640) return 'mobile';
  if (window.innerWidth < 1024) return 'tablet';
  return 'desktop';
}

export function PageBuilderRenderer({
  builderData,
  pageId,
  pageSlug,
  previewMode = 'desktop',
  isEditing = false,
  funnelContext = null,
  selection = null,
  copiedStyle = null,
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
  onCopyWidgetStyle,
  onPasteWidgetStyle,
  onResetWidgetStyle,
  onAddSection,
}) {
  const [autoMode, setAutoMode] = useState(resolveViewportMode);
  useEffect(() => {
    if (previewMode !== 'auto' || typeof window === 'undefined') return undefined;
    const onResize = () => setAutoMode(resolveViewportMode());
    onResize();
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [previewMode]);
  const effectivePreviewMode = previewMode === 'auto' ? autoMode : previewMode;
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [dragOverColId, setDragOverColId] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);
  const [draggingId, setDraggingId] = useState(null);
  const [ctxMenu, setCtxMenu] = useState(null);
  const [revealedIds, setRevealedIds] = useState(() => new Set());
  const sections = Array.isArray(builderData?.sections) ? builderData.sections : [];
  const bg = builderData?.pageSettings?.background || '#FAF7F5';
  const isStacked = effectivePreviewMode === 'mobile';

  // Scroll-triggered reveal observer for sections/widgets with `animation.scrollReveal: true`
  useEffect(() => {
    if (isEditing || typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }
    const nodes = document.querySelectorAll('[data-cms-reveal="pending"]');
    if (!nodes.length) return undefined;

    const io = new IntersectionObserver(
      (entries) => {
        const newlyVisible = [];
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const bid = entry.target.getAttribute('data-bid');
            if (bid) newlyVisible.push(bid);
            io.unobserve(entry.target);
          }
        }
        if (newlyVisible.length) {
          setRevealedIds((prev) => {
            const next = new Set(prev);
            newlyVisible.forEach((id) => next.add(id));
            return next;
          });
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    nodes.forEach((el) => io.observe(el));

    // Safety fallback: reveal anything still hidden after 1.8s so content never stays stuck invisible
    const fallbackTimer = setTimeout(() => {
      const remaining = document.querySelectorAll('[data-cms-reveal="pending"]');
      if (remaining.length) {
        setRevealedIds((prev) => {
          const next = new Set(prev);
          remaining.forEach((el) => {
            const bid = el.getAttribute('data-bid');
            if (bid) next.add(bid);
          });
          return next;
        });
      }
    }, 1800);

    return () => {
      io.disconnect();
      clearTimeout(fallbackTimer);
    };
  }, [isEditing, builderData]);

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

  const scopedCss = generateBuilderScopedCss(builderData, isEditing);
  const googleFontsUrl = buildGoogleFontsUrl(builderData?.pageSettings?.googleFonts || []);

  useEffect(() => {
    if (!googleFontsUrl || typeof document === 'undefined') return undefined;
    const linkId = '__builder-dynamic-google-fonts';
    let link = document.getElementById(linkId);
    if (!link) {
      link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    if (link.getAttribute('href') !== googleFontsUrl) {
      link.setAttribute('href', googleFontsUrl);
    }
    return undefined;
  }, [googleFontsUrl]);

  // Auto-load Font Awesome 6 CSS when any builder block uses fa-* icon classes
  useEffect(() => {
    if (typeof document === 'undefined' || !builderData) return undefined;
    const hasFa = /\b(?:fas|far|fab|fa-solid|fa-regular|fa-brands)\s+fa-/i.test(
      JSON.stringify(builderData.sections || [])
    );
    if (!hasFa) return undefined;
    const faId = '__builder-fontawesome-css';
    if (!document.getElementById(faId)) {
      const faLink = document.createElement('link');
      faLink.id = faId;
      faLink.rel = 'stylesheet';
      faLink.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css';
      faLink.crossOrigin = 'anonymous';
      document.head.appendChild(faLink);
    }
    return undefined;
  }, [builderData]);
  const flushSections = Boolean(builderData?.pageSettings?.flushSections);

  return (
    <div
      className={
        isEditing
          ? flushSections
            ? 'min-h-full space-y-2 p-2 transition-all'
            : 'min-h-full space-y-4 p-4 transition-all'
          : flushSections
          ? 'w-full'
          : 'w-full space-y-6'
      }
      style={{ backgroundColor: bg }}
      onClick={() => isEditing && onSelect?.(null)}
    >
      {scopedCss && <style>{scopedCss}</style>}

      {sections.length === 0 && isEditing && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            onAddSection?.('100');
          }}
          className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D8CDD0] bg-white/70 px-6 py-16 text-center transition hover:border-[#C25972] hover:bg-white"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F9EEF1] text-[#C25972]">
            <Plus className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-bold text-[#1F171A]">
            Start building your page
          </p>
          <p className="mt-1 text-xs text-[#6B5B61]">
            Click here or pick a Ready Section Starter below, then customize every detail.
          </p>
        </div>
      )}

      {sections.map((sec, sIdx) => {
        const secHidden = isHiddenInPreview(
          sec.settings?.visibility,
          effectivePreviewMode,
          isAuthenticated,
          isEditing
        );
        if (secHidden && !isEditing) return null;

        const isSecSelected =
          isEditing && selection?.kind === 'SECTION' && selection.id === sec.id;
        const gap = sec.settings?.gap || '24px';
        const secStyle = buildSectionInlineStyle(sec, effectivePreviewMode);
        const reverseMobile = Boolean(sec.settings?.reverseMobile);
        const vAlign = sec.settings?.verticalAlign || 'stretch';

        const secRevealState =
          !isEditing &&
          sec.settings?.animation?.scrollReveal &&
          sec.settings?.animation?.entrance &&
          sec.settings.animation.entrance !== 'none'
            ? revealedIds.has(sec.id)
              ? 'in'
              : 'pending'
            : undefined;

        return (
          <section
            key={sec.id}
            id={sec.settings?.anchorId || undefined}
            data-bid={sec.id}
            data-cms-reveal={secRevealState}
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
                y: Math.min(e.clientY, window.innerHeight - 260),
                kind: 'SECTION',
                secId: sec.id,
                label: `Section ${sIdx + 1}`,
              });
            }}
            style={secStyle}
            className={`group/sec relative mx-auto w-full transition ${
              sec.settings?.cssClass || ''
            } ${secHidden && isEditing ? 'opacity-40' : ''} ${
              draggingId === sec.id ? 'opacity-40 scale-[0.99]' : ''
            } ${
              isEditing
                ? isSecSelected
                  ? 'ring-2 ring-inset ring-indigo-500/80'
                  : 'hover:ring-1 hover:ring-inset hover:ring-indigo-400/50'
                : ''
            }`}
          >
            {sec.settings?.topDivider && sec.settings.topDivider !== 'none' && (
              <div className="absolute top-0 right-0 left-0 overflow-hidden">
                <ShapeDividerSvg
                  shape={sec.settings.topDivider}
                  flip
                  color={sec.settings.dividerColor || '#FAF7F5'}
                />
              </div>
            )}

            {sec.settings?.watermark?.enabled && (
              <div
                aria-hidden="true"
                className="pointer-events-none select-none"
                style={{
                  position: 'absolute',
                  top: sec.settings.watermark.top || '0px',
                  left: sec.settings.watermark.left || '50%',
                  right: sec.settings.watermark.right || undefined,
                  bottom: sec.settings.watermark.bottom || undefined,
                  transform: sec.settings.watermark.transform || 'translateX(-50%)',
                  opacity:
                    sec.settings.watermark.opacity !== undefined
                      ? Number(sec.settings.watermark.opacity)
                      : 0.16,
                  zIndex:
                    sec.settings.watermark.zIndex !== undefined
                      ? Number(sec.settings.watermark.zIndex)
                      : 0,
                  color: sec.settings.watermark.color || '#FF9B93',
                  fontFamily: sec.settings.watermark.fontFamily || undefined,
                  fontSize: sec.settings.watermark.fontSize || '120px',
                  fontWeight: sec.settings.watermark.fontWeight || '800',
                  lineHeight: 0.9,
                  whiteSpace: 'nowrap',
                }}
              >
                {sec.settings.watermark.type === 'image' && sec.settings.watermark.image ? (
                  <img
                    src={sec.settings.watermark.image}
                    alt=""
                    style={{
                      width: sec.settings.watermark.width || '190px',
                      height: 'auto',
                      maxWidth: 'none',
                    }}
                  />
                ) : (
                  sec.settings.watermark.text || ''
                )}
              </div>
            )}

            {Array.isArray(sec.settings?.floatingLayers) && sec.settings.floatingLayers.length > 0 && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                {sec.settings.floatingLayers.map((layer, lIdx) => {
                  if (!layer || layer.enabled === false) return null;
                  if (effectivePreviewMode === 'mobile' && layer.hideOnMobile) return null;
                  const lid = layer.id || `${sec.id}_fl_${lIdx}`;
                  const lType = layer.type || 'pill';
                  const baseStyle = {
                    position: 'absolute',
                    top: layer.top || undefined,
                    right: layer.right || undefined,
                    bottom: layer.bottom || undefined,
                    left: layer.left || undefined,
                    zIndex: layer.zIndex !== undefined ? Number(layer.zIndex) : 2,
                    opacity: layer.opacity !== undefined ? Number(layer.opacity) : 0.9,
                    transform: layer.transform || (layer.rotate ? `rotate(${layer.rotate}deg)` : undefined),
                    pointerEvents: 'none',
                  };
                  if (lType === 'orb') {
                    const size = layer.size || '240px';
                    return (
                      <div
                        key={lid}
                        data-fl-id={lid}
                        className={layer.hideOnMobile ? 'hidden md:block' : ''}
                        style={{
                          ...baseStyle,
                          width: size,
                          height: size,
                          borderRadius: '9999px',
                          backgroundColor: layer.bgColor || 'rgba(59,130,246,0.28)',
                          filter: `blur(${layer.blur || '70px'})`,
                        }}
                      />
                    );
                  }
                  if (lType === 'ring') {
                    const size = layer.size || '56px';
                    return (
                      <div
                        key={lid}
                        data-fl-id={lid}
                        className={layer.hideOnMobile ? 'hidden md:block' : ''}
                        style={{
                          ...baseStyle,
                          width: size,
                          height: size,
                          borderRadius: '9999px',
                          border: `${layer.borderWidth || '2px'} ${layer.borderStyle || 'dashed'} ${layer.borderColor || 'rgba(245,158,11,0.38)'}`,
                          backgroundColor: layer.bgColor || 'transparent',
                        }}
                      />
                    );
                  }
                  if (lType === 'image' && layer.image) {
                    return (
                      <img
                        key={lid}
                        data-fl-id={lid}
                        src={layer.image}
                        alt=""
                        className={`max-w-none ${layer.hideOnMobile ? 'hidden md:block' : ''}`}
                        style={{
                          ...baseStyle,
                          width: layer.size || layer.width || '96px',
                          height: 'auto',
                        }}
                      />
                    );
                  }
                  return (
                    <span
                      key={lid}
                      data-fl-id={lid}
                      className={`select-none whitespace-nowrap ${layer.hideOnMobile ? 'hidden md:inline-flex' : 'inline-flex'} items-center justify-center`}
                      style={{
                        ...baseStyle,
                        padding: lType === 'text' ? '0' : layer.padding || '6px 13px',
                        borderRadius: lType === 'text' ? '0' : layer.borderRadius || '9999px',
                        backgroundColor: lType === 'text' ? 'transparent' : layer.bgColor || 'rgba(255,255,255,0.08)',
                        border:
                          lType === 'text'
                            ? 'none'
                            : `1px solid ${layer.borderColor || 'rgba(255,255,255,0.18)'}`,
                        color: layer.color || '#bae6fd',
                        fontFamily: layer.fontFamily || "'Inter', sans-serif",
                        fontSize: layer.fontSize || '12px',
                        fontWeight: layer.fontWeight || '600',
                        backdropFilter: lType === 'text' ? undefined : 'blur(6px)',
                        WebkitBackdropFilter: lType === 'text' ? undefined : 'blur(6px)',
                      }}
                    >
                      {layer.text || ''}
                    </span>
                  );
                })}
              </div>
            )}

            {isEditing && dropTarget?.kind === 'SECTION' && dropTarget.index === sIdx && (
              <div className="pointer-events-none absolute -top-2 right-0 left-0 z-40 h-1 rounded-full bg-[#C25972] shadow-[0_0_8px_rgba(194,89,114,0.75)]" />
            )}
            {isEditing && dropTarget?.kind === 'SECTION' && dropTarget.index === sIdx + 1 && (
              <div className="pointer-events-none absolute right-0 -bottom-2 left-0 z-40 h-1 rounded-full bg-[#C25972] shadow-[0_0_8px_rgba(194,89,114,0.75)]" />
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
                <span className="cursor-grab text-[#F9EEF1]" title="Drag to reorder section">
                  <GripVertical className="h-3 w-3" />
                </span>
                <span className="px-1 text-[#F9EEF1]">Section {sIdx + 1}</span>
                {secHidden && <EyeOff className="h-3 w-3 text-amber-300" title="Hidden on this device" />}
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

            {(() => {
              const isFlexEngine = sec.settings?.layoutEngine === 'flexbox';
              const flexDir = isFlexEngine
                ? pickResponsiveValue(sec.settings?.flexDirection, effectivePreviewMode, 'row')
                : null;
              const flexJustify = isFlexEngine ? sec.settings?.justifyContent || 'flex-start' : undefined;
              const flexAlign = isFlexEngine ? sec.settings?.alignItems || vAlign : vAlign;
              const flexWrapVal = isFlexEngine ? sec.settings?.flexWrap || 'nowrap' : undefined;
              return (
                <div
                  className={`mx-auto flex w-full ${
                    isFlexEngine
                      ? ''
                      : isStacked
                        ? reverseMobile
                          ? 'flex-col-reverse'
                          : 'flex-col'
                        : 'flex-row flex-wrap md:flex-nowrap'
                  }`}
                  style={{
                    gap,
                    ...(isFlexEngine
                      ? {
                          flexDirection: flexDir,
                          justifyContent: flexJustify,
                          alignItems: flexAlign,
                          flexWrap: flexWrapVal,
                        }
                      : { alignItems: vAlign }),
                    maxWidth:
                      sec.settings?.boxed === false && !sec.settings?.fullWidthContent
                        ? sec.settings?.maxWidth || '1240px'
                        : undefined,
                  }}
                >
                  {(sec.columns || []).map((col) => {
                    const colHidden = isHiddenInPreview(
                      col.settings?.visibility,
                      effectivePreviewMode,
                      isAuthenticated,
                      isEditing
                    );
                    if (colHidden && !isEditing) return null;
                    const isColSelected =
                      isEditing && selection?.kind === 'COLUMN' && selection.id === col.id;
                    const isDropTarget = dragOverColId === col.id;
                    const widgets = col.widgets || [];
                    const colStyle = buildColumnInlineStyle(col, sec, effectivePreviewMode);

                    return (
                      <div
                        key={col.id}
                        data-bid={col.id}
                        style={colStyle}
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
                        className={`min-w-0 transition ${colHidden && isEditing ? 'opacity-35' : ''} ${
                          isEditing
                            ? isFlexEngine
                              ? `${widgets.length === 0 ? 'min-h-[48px] border border-dashed border-slate-300/80 p-2 rounded-lg' : ''} ${
                                  isDropTarget
                                    ? 'outline-2 outline-dashed outline-indigo-500 bg-indigo-50/40'
                                    : isColSelected
                                      ? 'outline-1 outline-indigo-500 bg-indigo-50/15'
                                      : 'hover:outline-1 hover:outline-indigo-300/70'
                                }`
                              : `min-h-[56px] rounded-xl p-1.5 ${
                                  isDropTarget
                                    ? 'border border-dashed border-indigo-500 bg-indigo-50/40'
                                    : isColSelected
                                      ? 'ring-1 ring-indigo-500 bg-indigo-50/15'
                                      : widgets.length === 0
                                        ? 'border border-dashed border-slate-300/70'
                                        : 'hover:ring-1 hover:ring-indigo-300/60'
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
                      const wHidden = isHiddenInPreview(
                        w.advanced?.visibility,
                        effectivePreviewMode,
                        isAuthenticated,
                        isEditing
                      );
                      if (wHidden && !isEditing) return null;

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

                      const wrapperStyle = buildWidgetWrapperStyle(w, effectivePreviewMode);

                      return (
                        <div
                          key={w.id}
                          id={w.advanced?.anchorId || undefined}
                          data-bid={w.id}
                          style={wrapperStyle}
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
                              y: Math.min(e.clientY, window.innerHeight - 300),
                              kind: 'WIDGET',
                              secId: sec.id,
                              colId: col.id,
                              widgetId: w.id,
                              widget: w,
                              wIdx,
                              label: w.widgetType,
                            });
                          }}
                          className={`group/w relative ${w.advanced?.cssClass || ''} ${
                            wHidden && isEditing ? 'opacity-40' : ''
                          } ${draggingId === w.id ? 'opacity-35 scale-[0.98]' : ''} ${
                            isEditing
                              ? isWSelected
                                ? 'rounded-md ring-1 ring-indigo-600'
                                : 'rounded-md hover:ring-1 hover:ring-indigo-400/60'
                              : ''
                          }`}
                        >
                          {showBeforeLine && (
                            <div className="pointer-events-none absolute -top-1.5 right-0 left-0 z-40 h-1 rounded-full bg-[#C25972] shadow-[0_0_8px_rgba(194,89,114,0.75)]" />
                          )}
                          {showAfterLine && (
                            <div className="pointer-events-none absolute right-0 -bottom-1.5 left-0 z-40 h-1 rounded-full bg-[#C25972] shadow-[0_0_8px_rgba(194,89,114,0.75)]" />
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
                              <span className="cursor-grab px-0.5 text-[#F9EEF1]">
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
                            previewMode={effectivePreviewMode}
                            pageId={pageId}
                            pageSlug={pageSlug}
                            isEditing={isEditing}
                            funnelContext={funnelContext}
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
              );
            })()}

            {sec.settings?.bottomDivider && sec.settings.bottomDivider !== 'none' && (
              <div className="absolute right-0 bottom-0 left-0 overflow-hidden">
                <ShapeDividerSvg
                  shape={sec.settings.bottomDivider}
                  color={sec.settings.dividerColor || '#FAF7F5'}
                />
              </div>
            )}
          </section>
        );
      })}

      {/* RIGHT-CLICK CONTEXT MENU */}
      {isEditing && ctxMenu && (
        <div
          data-builder-ctx-menu="true"
          style={{
            top: Math.max(8, Math.min(ctxMenu.y, window.innerHeight - 310)),
            left: Math.max(8, Math.min(ctxMenu.x, window.innerWidth - 215)),
          }}
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
          className="fixed z-50 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-xs shadow-xl"
        >
          <div className="border-b border-slate-100 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#C25972]">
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
                  onCopyWidgetStyle?.(ctxMenu.widget);
                  setCtxMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-[#FAF7F5]"
              >
                <Paintbrush className="h-3.5 w-3.5 text-slate-400" /> Copy Style
              </button>
              <button
                type="button"
                disabled={!copiedStyle}
                onClick={() => {
                  onPasteWidgetStyle?.(ctxMenu.secId, ctxMenu.colId, ctxMenu.widgetId);
                  setCtxMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-[#FAF7F5] disabled:opacity-40"
              >
                <ClipboardPaste className="h-3.5 w-3.5 text-slate-400" /> Paste Style
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetWidgetStyle?.(ctxMenu.secId, ctxMenu.colId, ctxMenu.widgetId);
                  setCtxMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-slate-700 hover:bg-[#FAF7F5]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-slate-400" /> Reset Style
              </button>
              <div className="my-1 border-t border-slate-100" />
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
