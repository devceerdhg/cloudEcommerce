import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Copy,
  Globe,
  Link2,
  Mail,
  MapPin,
  MessageCircle,
  Play,
  Share2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getBuilderIconComponent } from './builderPresets';

export function IconWidget({ content = {}, style = {}, isEditing = false }) {
  const size = Number(content.size) || 36;
  const Icon = getBuilderIconComponent(content.icon || 'Sparkles');
  const skin = content.skin || 'rounded';
  const radius =
    skin === 'circle' ? '9999px' : skin === 'plain' ? '0px' : style.borderRadius || '20px';

  const badge = (
    <div
      className={`inline-flex items-center justify-center transition ${
        skin === 'outline' ? 'border-2' : skin === 'plain' ? '' : 'shadow-2xs'
      }`}
      style={{
        width: skin === 'plain' ? 'auto' : `${size + 32}px`,
        height: skin === 'plain' ? 'auto' : `${size + 32}px`,
        borderRadius: radius,
        backgroundColor:
          skin === 'plain' || skin === 'outline'
            ? 'transparent'
            : style.backgroundColor || '#F9EEF1',
        borderColor: skin === 'outline' ? style.color || '#C25972' : undefined,
        color: style.color || '#C25972',
      }}
    >
      <Icon style={{ width: `${size}px`, height: `${size}px` }} />
    </div>
  );

  return (
    <div style={{ textAlign: style.align?.desktop || 'center' }}>
      {content.link && !isEditing ? <a href={content.link}>{badge}</a> : badge}
      {content.caption && (
        <p className="mt-2 text-xs font-semibold text-[#1F171A]">{content.caption}</p>
      )}
    </div>
  );
}

export function IconListWidget({ content = {}, style = {} }) {
  const Icon = getBuilderIconComponent(content.icon || 'Check');
  const skin = content.skin || 'classic';
  const items = Array.isArray(content.items) && content.items.length
    ? content.items
    : [
        '100% authentic curated products',
        'Inside Dhaka 24–48 hours delivery',
        'Cash on Delivery nationwide',
        '7-day hassle-free exchange',
      ];

  return (
    <ul
      className={
        skin === 'cards'
          ? 'grid gap-2.5 sm:grid-cols-2'
          : skin === 'divided'
          ? 'divide-y divide-[#E6DCDF] rounded-2xl border border-[#E6DCDF] bg-white px-4'
          : 'space-y-2.5'
      }
      style={{ color: style.color || '#1F171A' }}
    >
      {items.map((text, idx) => (
        <li
          key={idx}
          className={`flex items-start gap-2.5 text-sm ${
            skin === 'cards'
              ? 'rounded-xl border border-[#E6DCDF] bg-white p-3 shadow-2xs'
              : skin === 'divided'
              ? 'py-3'
              : ''
          }`}
        >
          <span
            className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
            style={{
              backgroundColor: style.backgroundColor || '#F9EEF1',
              color: content.iconColor || '#C25972',
            }}
          >
            <Icon className="h-3 w-3" />
          </span>
          <span className="leading-snug">{typeof text === 'string' ? text : text.text}</span>
        </li>
      ))}
    </ul>
  );
}

export function CounterWidget({ content = {}, style = {} }) {
  const target = Number(content.target) || 12500;
  const [val, setVal] = useState(0);
  const skin = content.skin || 'card';
  const Icon = content.icon ? getBuilderIconComponent(content.icon) : null;

  useEffect(() => {
    let start = 0;
    const step = Math.max(1, Math.ceil(target / 30));
    const timer = setInterval(() => {
      start += step;
      if (start >= target) {
        setVal(target);
        clearInterval(timer);
      } else {
        setVal(start);
      }
    }, 30);
    return () => clearInterval(timer);
  }, [target]);

  const skinCls =
    skin === 'dark'
      ? 'border-[#36292E] bg-[#1F171A] text-[#FAF7F5]'
      : skin === 'blush'
      ? 'border-[#E8CBD3] bg-[#F9EEF1] text-[#1F171A]'
      : 'border-[#E6DCDF] bg-white text-[#1F171A] shadow-2xs';

  return (
    <div
      className={`rounded-2xl border p-6 text-center ${skinCls}`}
      style={style.backgroundColor ? { backgroundColor: style.backgroundColor } : undefined}
    >
      {Icon && (
        <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#C25972]/15 text-[#C25972]">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <p
        className="font-serif text-4xl font-bold tracking-tight"
        style={{
          color:
            style.color || (skin === 'dark' ? '#FAF7F5' : '#C25972'),
        }}
      >
        {content.prefix || ''}
        {val.toLocaleString()}
        {content.suffix ?? '+'}
      </p>
      <p className="mt-1.5 text-xs font-bold uppercase tracking-wider opacity-75">
        {content.label || 'Happy Customers'}
      </p>
      {content.subtitle && <p className="mt-1 text-[11px] opacity-65">{content.subtitle}</p>}
    </div>
  );
}

export function ProgressBarWidget({ content = {}, style = {} }) {
  const pct = Math.max(0, Math.min(100, Number(content.percent) || 78));
  const height = Number(content.barHeight) || 12;
  return (
    <div className="space-y-1.5 rounded-2xl border border-[#E6DCDF] bg-white p-4">
      <div className="flex items-center justify-between text-xs font-bold text-[#1F171A]">
        <span>{content.label || 'Limited Stock Claimed'}</span>
        <span style={{ color: style.backgroundColor || '#C25972' }}>{pct}%</span>
      </div>
      <div
        className="w-full overflow-hidden rounded-full bg-[#F3E9EC]"
        style={{ height: `${height}px` }}
      >
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{
            width: `${pct}%`,
            backgroundColor: style.backgroundColor || '#C25972',
          }}
        />
      </div>
      {content.note && <p className="text-[11px] text-[#6B5B61]">{content.note}</p>}
    </div>
  );
}

export function CtaWidget({ content = {}, style = {}, isEditing = false }) {
  const skin = content.skin || 'centered';
  const isSplit = skin === 'split';
  const isFramed = skin === 'framed';

  const bgColor =
    style.backgroundColor || (isSplit ? '#F9EEF1' : isFramed ? '#FAF7F5' : '#1F171A');
  const txtColor =
    style.color || (isSplit || isFramed ? '#1F171A' : '#FAF7F5');

  return (
    <div
      className={`relative overflow-hidden rounded-3xl px-6 py-10 sm:px-10 sm:py-12 ${
        isFramed ? 'border-2 border-[#1F171A]' : 'border border-[#E6DCDF]/40'
      }`}
      style={{
        backgroundColor: bgColor,
        color: txtColor,
        backgroundImage: content.bgImage
          ? `linear-gradient(rgba(31,23,26,0.68), rgba(31,23,26,0.68)), url(${content.bgImage})`
          : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div
        className={
          isSplit
            ? 'flex flex-col items-start justify-between gap-6 md:flex-row md:items-center'
            : 'mx-auto max-w-2xl text-center'
        }
      >
        <div className={isSplit ? 'max-w-xl' : ''}>
          {content.eyebrow && (
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C25972]">
              {content.eyebrow}
            </p>
          )}
          <h3 className="mt-1.5 font-serif text-3xl font-bold leading-tight sm:text-4xl">
            {content.title || 'Upgrade Your Everyday Style'}
          </h3>
          <p className="mt-2.5 text-xs leading-relaxed opacity-80 sm:text-sm">
            {content.subtitle ||
              'Order today and enjoy fast nationwide delivery with Cash on Delivery.'}
          </p>
        </div>

        <div className={`flex flex-wrap items-center gap-3 ${isSplit ? 'shrink-0' : 'mt-6 justify-center'}`}>
          {isEditing ? (
            <span className="rounded-full bg-[#C25972] px-7 py-3 text-xs font-bold text-white shadow-sm">
              {content.primaryLabel || 'Shop Now'}
            </span>
          ) : String(content.primaryUrl || '').startsWith('#') ? (
            <a
              href={content.primaryUrl}
              onClick={(e) => {
                const el = document.getElementById(String(content.primaryUrl).slice(1));
                if (el) {
                  e.preventDefault();
                  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
              className="rounded-full bg-[#C25972] px-7 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#A44259]"
            >
              {content.primaryLabel || 'Shop Now'}
            </a>
          ) : (
            <Link
              to={content.primaryUrl || '/shop'}
              className="rounded-full bg-[#C25972] px-7 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#A44259]"
            >
              {content.primaryLabel || 'Shop Now'}
            </Link>
          )}
          {content.secondaryLabel &&
            (String(content.secondaryUrl || '').startsWith('#') && !isEditing ? (
              <a
                href={content.secondaryUrl}
                onClick={(e) => {
                  const el = document.getElementById(String(content.secondaryUrl).slice(1));
                  if (el) {
                    e.preventDefault();
                    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className="rounded-full border border-current/30 px-6 py-3 text-xs font-semibold transition hover:bg-black/5"
              >
                {content.secondaryLabel}
              </a>
            ) : (
              <Link
                to={isEditing ? '#' : content.secondaryUrl || '/campaigns'}
                className="rounded-full border border-current/30 px-6 py-3 text-xs font-semibold transition hover:bg-black/5"
              >
                {content.secondaryLabel}
              </Link>
            ))}
        </div>
      </div>
    </div>
  );
}

export function AnimatedHeadlineWidget({ content = {}, style = {} }) {
  const words = Array.isArray(content.words) && content.words.length
    ? content.words
    : ['Timeless', 'Elegant', 'Handcrafted'];
  const [idx, setIdx] = useState(0);
  const skin = content.skin || 'underline';

  useEffect(() => {
    const id = setInterval(() => setIdx((c) => (c + 1) % words.length), 2200);
    return () => clearInterval(id);
  }, [words.length]);

  const highlightCls =
    skin === 'pill'
      ? 'rounded-full bg-[#F9EEF1] px-4 py-0.5 text-[#C25972]'
      : skin === 'gradient'
      ? 'bg-gradient-to-r from-[#1F171A] via-[#C25972] to-[#A44259] bg-clip-text text-transparent'
      : 'border-b-2 border-[#C25972] text-[#C25972]';

  return (
    <h2
      className="font-serif text-3xl font-bold leading-tight sm:text-5xl"
      style={{
        color: style.color || '#1F171A',
        textAlign: style.align?.desktop || 'center',
      }}
    >
      {content.prefix || 'Jewelry That Feels'}{' '}
      <span className={`inline-block transition-all ${highlightCls}`}>
        {words[idx % words.length]}
      </span>{' '}
      {content.suffix || ''}
    </h2>
  );
}

export function SocialIconsWidget({ content = {}, style = {} }) {
  const links = content.links || {
    facebook: 'https://facebook.com',
    instagram: 'https://instagram.com',
    youtube: 'https://youtube.com',
    whatsapp: 'https://wa.me/',
    email: 'mailto:support@example.com',
  };
  const skin = content.skin || 'circle';
  const items = [
    { key: 'facebook', icon: Globe, label: 'Facebook' },
    { key: 'instagram', icon: Camera, label: 'Instagram' },
    { key: 'youtube', icon: Play, label: 'YouTube' },
    { key: 'whatsapp', icon: MessageCircle, label: 'WhatsApp' },
    { key: 'email', icon: Mail, label: 'Email' },
  ].filter((it) => links[it.key]);

  return (
    <div
      className="flex flex-wrap items-center gap-2.5"
      style={{
        justifyContent:
          style.align?.desktop === 'left'
            ? 'flex-start'
            : style.align?.desktop === 'right'
            ? 'flex-end'
            : 'center',
      }}
    >
      {items.map(({ key, icon: Icon, label }) => (
        <a
          key={key}
          href={links[key]}
          target="_blank"
          rel="noreferrer"
          title={label}
          className={`flex items-center justify-center gap-1.5 border border-[#E6DCDF] transition hover:border-[#C25972] hover:text-[#C25972] ${
            skin === 'pills'
              ? 'rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-[#1F171A]'
              : skin === 'dark'
              ? 'h-10 w-10 rounded-full bg-[#1F171A] text-white'
              : 'h-10 w-10 rounded-full bg-white text-[#1F171A]'
          }`}
        >
          <Icon className="h-4 w-4" />
          {skin === 'pills' && <span>{label}</span>}
        </a>
      ))}
    </div>
  );
}

export function ShareButtonsWidget({ content = {} }) {
  const url = typeof window !== 'undefined' ? window.location.href : '';
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied to clipboard');
    } catch {
      toast.error('Could not copy link');
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B5B61]">
        <Share2 className="h-3.5 w-3.5" /> {content.label || 'Share:'}
      </span>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noreferrer"
        className="rounded-full border border-[#E6DCDF] bg-white px-3.5 py-1.5 text-[11px] font-semibold text-[#1F171A] hover:border-[#C25972]"
      >
        Facebook
      </a>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noreferrer"
        className="rounded-full border border-[#E6DCDF] bg-white px-3.5 py-1.5 text-[11px] font-semibold text-[#1F171A] hover:border-[#C25972]"
      >
        WhatsApp
      </a>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1 rounded-full bg-[#1F171A] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#C25972]"
      >
        <Link2 className="h-3 w-3" /> Copy Link
      </button>
    </div>
  );
}

export function MapWidget({ content = {} }) {
  const query = encodeURIComponent(content.address || 'Dhaka, Bangladesh');
  const height = Number(content.height) || 300;
  const src =
    content.embedUrl ||
    `https://maps.google.com/maps?q=${query}&t=&z=13&ie=UTF8&iwloc=&output=embed`;
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E6DCDF] bg-white">
      <iframe
        src={src}
        title="Store Location Map"
        style={{ height: `${height}px` }}
        className="w-full border-0"
        loading="lazy"
      />
      {content.address && (
        <div className="flex items-center gap-2 border-t border-[#E6DCDF] px-4 py-3 text-xs text-[#4A3F43]">
          <MapPin className="h-4 w-4 shrink-0 text-[#C25972]" />
          <span>{content.address}</span>
        </div>
      )}
    </div>
  );
}

export function HtmlWidget({ content = {} }) {
  const safeHtml = String(
    content.html ||
      '<div style="padding:18px;border:1px dashed #E6DCDF;border-radius:16px;background:#FAF7F5;font-size:12px;text-align:center;color:#6B5B61;">Custom HTML / Embed Block</div>'
  )
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  const handleClick = (e) => {
    const anchor = e.target?.closest?.('a[href^="#"]');
    if (!anchor) return;
    const href = anchor.getAttribute('href') || '';
    const targetId = href.slice(1);
    if (!targetId) return;
    const targetEl =
      document.getElementById(targetId) ||
      (targetId === 'funnel-checkout' ? document.querySelector('[data-funnel-checkout]') : null);
    if (targetEl) {
      e.preventDefault();
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      className="w-full max-w-full overflow-x-auto [&_iframe]:max-w-full [&_img]:h-auto [&_img]:max-w-full"
      onClick={handleClick}
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}

export function FacebookEmbedWidget({ content = {} }) {
  const pageUrl = encodeURIComponent(content.pageUrl || 'https://www.facebook.com/facebook');
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E6DCDF] bg-white">
      <iframe
        src={`https://www.facebook.com/plugins/page.php?href=${pageUrl}&tabs=timeline&width=500&height=340&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true`}
        title="Facebook Page"
        className="h-[340px] w-full border-0"
        loading="lazy"
      />
    </div>
  );
}

export function AlertNoticeWidget({ content = {} }) {
  const tone = content.tone || 'INFO';
  const styles =
    tone === 'SUCCESS'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
      : tone === 'WARNING'
      ? 'border-amber-200 bg-amber-50 text-amber-900'
      : tone === 'DARK'
      ? 'border-[#1F171A] bg-[#1F171A] text-[#FAF7F5]'
      : 'border-[#E8CBD3] bg-[#F9EEF1] text-[#1F171A]';

  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-xs ${styles}`}>
      <div className="flex items-start gap-2.5">
        {tone === 'SUCCESS' ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        ) : (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C25972]" />
        )}
        <div>
          {content.title && <p className="font-bold">{content.title}</p>}
          <p className="mt-0.5 opacity-85">
            {content.message || 'Free delivery inside Dhaka on orders over ৳2,000.'}
          </p>
        </div>
      </div>
      {content.actionLabel && (
        <Link
          to={content.actionUrl || '/shop'}
          className="rounded-full bg-[#C25972] px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#A44259]"
        >
          {content.actionLabel}
        </Link>
      )}
    </div>
  );
}

export function CouponBoxWidget({ content = {} }) {
  const code = content.code || 'WELCOME10';
  const skin = content.skin || 'dashed';
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Coupon "${code}" copied!`);
    } catch {
      toast.error('Could not copy coupon');
    }
  };
  const isDark = skin === 'dark';
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-4 ${
        isDark
          ? 'border border-[#36292E] bg-[#1F171A] text-[#FAF7F5]'
          : 'border-2 border-dashed border-[#C25972]/60 bg-[#F9EEF1] text-[#1F171A]'
      }`}
    >
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#C25972]">
          {content.label || 'Exclusive Voucher'}
        </p>
        <p className="text-sm font-bold">
          {content.title || 'Get 10% Off Your First Order'}
        </p>
        {content.expiry && <p className="mt-0.5 text-[11px] opacity-70">{content.expiry}</p>}
      </div>
      <button
        type="button"
        onClick={handleCopy}
        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-mono text-xs font-bold transition ${
          isDark
            ? 'bg-[#C25972] text-white hover:bg-[#A44259]'
            : 'bg-[#1F171A] text-white hover:bg-[#C25972]'
        }`}
      >
        <span>{code}</span>
        <Copy className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
