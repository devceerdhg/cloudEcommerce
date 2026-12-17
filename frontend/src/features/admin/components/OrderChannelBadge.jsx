import { FlaskConical, Globe, ShieldCheck, Zap } from 'lucide-react';
import { getOrderChannelInfo } from '../../../utils/orderChannel';

function PlatformLogo({ platform }) {
  if (platform === 'facebook') {
    return (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="11" fill="#1877F2" />
        <path
          d="M15.12 12.88l.44-2.88h-2.76V8.13c0-.79.39-1.56 1.63-1.56h1.26V4.12s-1.14-.2-2.24-.2c-2.29 0-3.78 1.38-3.78 3.89V10H7.14v2.88h2.53v6.97a10.2 10.2 0 003.13 0v-6.97h2.32z"
          fill="#fff"
        />
      </svg>
    );
  }
  if (platform === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="6" fill="#E4405F" />
        <circle cx="12" cy="12" r="4.2" fill="none" stroke="#fff" strokeWidth="1.8" />
        <circle cx="17.2" cy="6.8" r="1.1" fill="#fff" />
      </svg>
    );
  }
  if (platform === 'google') {
    return (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M21.6 12.23c0-.71-.06-1.4-.18-2.06H12v3.9h5.38a4.6 4.6 0 01-2 3.02v2.5h3.23c1.89-1.74 2.99-4.3 2.99-7.36z"
        />
        <path
          fill="#34A853"
          d="M12 22c2.7 0 4.96-.9 6.61-2.41l-3.23-2.5c-.9.6-2.04.96-3.38.96-2.6 0-4.8-1.76-5.58-4.12H3.08v2.58A9.99 9.99 0 0012 22z"
        />
        <path
          fill="#FBBC05"
          d="M6.42 13.93A5.99 5.99 0 016.1 12c0-.67.12-1.32.32-1.93V7.49H3.08A9.99 9.99 0 002 12c0 1.61.39 3.14 1.08 4.51l3.34-2.58z"
        />
        <path
          fill="#EA4335"
          d="M12 5.95c1.47 0 2.79.5 3.82 1.5l2.87-2.87C16.95 2.97 14.7 2 12 2a9.99 9.99 0 00-8.92 5.49l3.34 2.58c.78-2.36 2.98-4.12 5.58-4.12z"
        />
      </svg>
    );
  }
  if (platform === 'tiktok') {
    return (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#111827" />
        <path
          d="M14.8 6.5c.4 1.1 1.3 1.9 2.4 2.1v2a4.6 4.6 0 01-2.4-.7v4.3a3.8 3.8 0 11-3.8-3.8c.2 0 .5 0 .7.1v2a1.8 1.8 0 101.1 1.7V6.5h2z"
          fill="#fff"
        />
      </svg>
    );
  }
  if (platform === 'funnel') {
    return <Zap className="h-3.5 w-3.5 shrink-0 text-violet-600" />;
  }
  if (platform === 'admin') {
    return <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-slate-600" />;
  }
  if (platform === 'pixel_test') {
    return <FlaskConical className="h-3.5 w-3.5 shrink-0 text-amber-600" />;
  }
  return <Globe className="h-3.5 w-3.5 shrink-0 text-slate-500" />;
}

export function OrderChannelBadge({ order, compact = false }) {
  const ch = getOrderChannelInfo(order);
  const subLabel = ch.adName ? `Ad: ${ch.adName}` : ch.campaignName;

  const tooltip = [
    ch.channel,
    ch.adName ? `Ad: ${ch.adName}` : '',
    ch.campaignName ? `Campaign: ${ch.campaignName}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const pillTone = ch.isPaid
    ? 'border-blue-200 bg-blue-50/90 text-blue-700'
    : ch.platform === 'pixel_test'
      ? 'border-amber-200 bg-amber-50 text-amber-700'
      : ch.platform === 'funnel'
        ? 'border-violet-200 bg-violet-50 text-violet-700'
        : 'border-slate-200 bg-white text-slate-600';

  const showShortCode =
    ch.platform === 'admin' || ch.platform === 'pixel_test' || ch.platform === 'other';

  return (
    <div className={compact ? 'inline-flex items-center gap-1' : 'flex flex-col items-start gap-1'}>
      <span
        title={tooltip}
        className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-bold leading-none shadow-2xs ${pillTone}`}
      >
        <PlatformLogo platform={ch.platform} />
        {ch.isPaid && (
          <span className="rounded bg-blue-600 px-1 py-0.5 text-[9px] font-extrabold tracking-wide text-white">
            AD
          </span>
        )}
        {showShortCode && <span className="pr-0.5 font-semibold">{ch.channel}</span>}
      </span>
      {!compact && subLabel && (
        <p title={tooltip} className="max-w-[155px] truncate text-[11px] text-slate-500">
          {subLabel}
        </p>
      )}
    </div>
  );
}
