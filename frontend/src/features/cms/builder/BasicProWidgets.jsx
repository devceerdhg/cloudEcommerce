import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  Link2,
  Mail,
  MapPin,
  MessageCircle,
  Play,
  Share2,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';

export function IconWidget({ content = {}, style = {} }) {
  const size = Number(content.size) || 40;
  return (
    <div style={{ textAlign: style.align?.desktop || 'center' }}>
      <div
        className="inline-flex items-center justify-center rounded-2xl shadow-2xs"
        style={{
          width: `${size + 28}px`,
          height: `${size + 28}px`,
          backgroundColor: style.backgroundColor || '#FAF7F5',
          color: style.color || '#B76E79',
        }}
      >
        <Sparkles style={{ width: `${size}px`, height: `${size}px` }} />
      </div>
    </div>
  );
}

export function IconListWidget({ content = {}, style = {} }) {
  const items = Array.isArray(content.items) ? content.items : [
    '100% authentic curated products',
    'Inside Dhaka 24–48 hours delivery',
    'Cash on Delivery nationwide',
    '7-day hassle-free exchange',
  ];
  return (
    <ul className="space-y-2.5 text-sm" style={{ color: style.color || '#1F171A' }}>
      {items.map((text, idx) => (
        <li key={idx} className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F5ECEE] text-[#B76E79]">
            <Check className="h-3 w-3" />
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

  return (
    <div
      className="rounded-2xl border border-[#EAE2E4] bg-white p-5 text-center shadow-2xs"
      style={{ backgroundColor: style.backgroundColor || '#FFFFFF' }}
    >
      <p
        className="font-serif text-4xl font-bold tracking-tight"
        style={{ color: style.color || '#B76E79' }}
      >
        {content.prefix || ''}
        {val.toLocaleString()}
        {content.suffix || '+'}
      </p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-[#6B5E62]">
        {content.label || 'Happy Customers'}
      </p>
    </div>
  );
}

export function ProgressBarWidget({ content = {}, style = {} }) {
  const pct = Math.max(0, Math.min(100, Number(content.percent) || 78));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-semibold text-[#1F171A]">
        <span>{content.label || 'Stock Remaining / Progress'}</span>
        <span>{pct}%</span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-[#EFE6E8]">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{
            width: `${pct}%`,
            backgroundColor: style.backgroundColor || '#B76E79',
          }}
        />
      </div>
      {content.note && <p className="text-[11px] text-[#6B5E62]">{content.note}</p>}
    </div>
  );
}

export function CtaWidget({ content = {}, style = {}, isEditing = false }) {
  return (
    <div
      className="rounded-3xl px-6 py-10 text-center sm:px-10 sm:py-12"
      style={{
        backgroundColor: style.backgroundColor || '#1F171A',
        color: style.color || '#FFFFFF',
      }}
    >
      {content.eyebrow && (
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D4A5A5]">
          {content.eyebrow}
        </p>
      )}
      <h3 className="mt-2 font-serif text-3xl font-bold leading-tight sm:text-4xl">
        {content.title || 'Upgrade Your Everyday Style'}
      </h3>
      <p className="mx-auto mt-2 max-w-xl text-xs opacity-80 sm:text-sm">
        {content.subtitle || 'Order today and enjoy fast nationwide delivery with Cash on Delivery.'}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {isEditing ? (
          <span className="rounded-full bg-[#B76E79] px-7 py-2.5 text-xs font-bold text-white">
            {content.primaryLabel || 'Shop Now'}
          </span>
        ) : (
          <Link
            to={content.primaryUrl || '/shop'}
            className="rounded-full bg-[#B76E79] px-7 py-2.5 text-xs font-bold text-white hover:opacity-90"
          >
            {content.primaryLabel || 'Shop Now'}
          </Link>
        )}
        {content.secondaryLabel && (
          <Link
            to={isEditing ? '#' : content.secondaryUrl || '/campaigns'}
            className="rounded-full border border-white/30 px-6 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
          >
            {content.secondaryLabel}
          </Link>
        )}
      </div>
    </div>
  );
}

export function AnimatedHeadlineWidget({ content = {}, style = {} }) {
  const words = Array.isArray(content.words) && content.words.length
    ? content.words
    : ['Timeless', 'Elegant', 'Handcrafted'];
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setIdx((c) => (c + 1) % words.length), 2200);
    return () => clearInterval(id);
  }, [words.length]);

  return (
    <h2
      className="font-serif text-3xl font-bold leading-tight sm:text-5xl"
      style={{
        color: style.color || '#1F171A',
        textAlign: style.align?.desktop || 'center',
      }}
    >
      {content.prefix || 'Jewelry That Feels'}{' '}
      <span className="inline-block border-b-2 border-[#B76E79] text-[#B76E79] transition-all">
        {words[idx]}
      </span>{' '}
      {content.suffix || ''}
    </h2>
  );
}

export function SocialIconsWidget({ content = {} }) {
  const links = content.links || {
    facebook: 'https://facebook.com',
    instagram: 'https://instagram.com',
    youtube: 'https://youtube.com',
    whatsapp: 'https://wa.me/',
    email: 'mailto:support@example.com',
  };
  const items = [
    { key: 'facebook', icon: Globe, label: 'Facebook' },
    { key: 'instagram', icon: Camera, label: 'Instagram' },
    { key: 'youtube', icon: Play, label: 'YouTube' },
    { key: 'whatsapp', icon: MessageCircle, label: 'WhatsApp' },
    { key: 'email', icon: Mail, label: 'Email' },
  ].filter((it) => links[it.key]);

  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5">
      {items.map(({ key, icon: Icon, label }) => (
        <a
          key={key}
          href={links[key]}
          target="_blank"
          rel="noreferrer"
          title={label}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#EAE2E4] bg-white text-[#1F171A] transition hover:border-[#B76E79] hover:bg-[#FAF7F5] hover:text-[#B76E79]"
        >
          <Icon className="h-4 w-4" />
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
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B5E62]">
        <Share2 className="h-3.5 w-3.5" /> {content.label || 'Share:'}
      </span>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noreferrer"
        className="rounded-full border border-[#EAE2E4] bg-white px-3.5 py-1.5 text-[11px] font-semibold text-[#1F171A] hover:border-[#B76E79]"
      >
        Facebook
      </a>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noreferrer"
        className="rounded-full border border-[#EAE2E4] bg-white px-3.5 py-1.5 text-[11px] font-semibold text-[#1F171A] hover:border-[#B76E79]"
      >
        WhatsApp
      </a>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1 rounded-full bg-[#1F171A] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#B76E79]"
      >
        <Link2 className="h-3 w-3" /> Copy Link
      </button>
    </div>
  );
}

export function MapWidget({ content = {} }) {
  const query = encodeURIComponent(content.address || 'Dhaka, Bangladesh');
  const src = content.embedUrl || `https://maps.google.com/maps?q=${query}&t=&z=13&ie=UTF8&iwloc=&output=embed`;
  return (
    <div className="overflow-hidden rounded-2xl border border-[#EAE2E4] bg-white">
      <iframe
        src={src}
        title="Store Location Map"
        className="h-72 w-full border-0"
        loading="lazy"
      />
      {content.address && (
        <div className="flex items-center gap-2 border-t border-[#EAE2E4] px-4 py-3 text-xs text-[#4A3F43]">
          <MapPin className="h-4 w-4 shrink-0 text-[#B76E79]" />
          <span>{content.address}</span>
        </div>
      )}
    </div>
  );
}

export function HtmlWidget({ content = {} }) {
  return (
    <div
      className="w-full"
      dangerouslySetInnerHTML={{
        __html: content.html || '<div style="padding:16px;border:1px dashed #ccc;border-radius:12px;font-size:12px;text-align:center;">Custom HTML / Embed Block</div>',
      }}
    />
  );
}

export function FacebookEmbedWidget({ content = {} }) {
  const pageUrl = encodeURIComponent(content.pageUrl || 'https://www.facebook.com/facebook');
  return (
    <div className="overflow-hidden rounded-2xl border border-[#EAE2E4] bg-white">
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
      : 'border-[#E6CFD4] bg-[#FAF7F5] text-[#1F171A]';

  return (
    <div className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs ${styles}`}>
      {tone === 'SUCCESS' ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
      ) : (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B76E79]" />
      )}
      <div>
        {content.title && <p className="font-bold">{content.title}</p>}
        <p className="mt-0.5 opacity-85">
          {content.message || 'Free delivery inside Dhaka on orders over ৳2,000.'}
        </p>
      </div>
    </div>
  );
}

export function CouponBoxWidget({ content = {} }) {
  const code = content.code || 'WELCOME10';
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Coupon "${code}" copied!`);
    } catch {
      toast.error('Could not copy coupon');
    }
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-[#B76E79]/60 bg-[#FAF7F5] px-5 py-4">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#B76E79]">
          {content.label || 'Exclusive Coupon'}
        </p>
        <p className="text-sm font-bold text-[#1F171A]">
          {content.title || 'Get 10% Off Your First Order'}
        </p>
      </div>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-2 rounded-xl bg-[#1F171A] px-4 py-2 font-mono text-xs font-bold text-white hover:bg-[#B76E79]"
      >
        <span>{code}</span>
        <Copy className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
