import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Clock,
  Leaf,
  Mail,
  MapPin,
  MessageCircle,
  Music2,
  Phone,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { apiClient } from '../../api/axios';
import { categoryApi } from '../../api/category.api';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_CITRUS_CONFIG } from '../../utils/siteThemeDefaults';
import { getThemeIcon } from '../common/StyledControls';

const FacebookIcon = ({ className = 'h-3.5 w-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V11H7.3v3H10v8h3.5Z" />
  </svg>
);

const InstagramIcon = ({ className = 'h-3.5 w-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const YoutubeIcon = ({ className = 'h-3.5 w-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15V9l5.2 3L10 15Z" />
  </svg>
);

function PaymentBrandBadge({ name, height = 24 }) {
  const h = Math.max(18, Math.min(40, Number(height) || 24));
  const style = { height: `${h}px` };

  switch (name) {
    case 'bKash':
      return (
        <span
          style={style}
          className="inline-flex items-center gap-1 rounded-md bg-white px-2 text-[10px] font-extrabold text-[#D12053] shadow-2xs"
          title="bKash"
        >
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="#E2136E" aria-hidden="true">
            <path d="M10 1 4 9.5 11.2 12 10 1Zm1.6 11.8L4.2 10.3l2.2 6.8L11.6 12.8Zm.8-1L16 9l-2.3-4.6L12.4 11.8Z" />
          </svg>
          <span>bKash</span>
        </span>
      );
    case 'Nagad':
      return (
        <span
          style={style}
          className="inline-flex items-center gap-1 rounded-md bg-white px-2 text-[10px] font-extrabold text-[#EC1C24] shadow-2xs"
          title="Nagad"
        >
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
            <circle cx="10" cy="10" r="8" fill="#F7941D" />
            <circle cx="10" cy="10" r="4.5" fill="#EC1C24" />
          </svg>
          <span>Nagad</span>
        </span>
      );
    case 'Rocket':
      return (
        <span
          style={style}
          className="inline-flex items-center gap-1 rounded-md bg-white px-2 text-[10px] font-extrabold text-[#8C3494] shadow-2xs"
          title="Rocket"
        >
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="#8C3494" aria-hidden="true">
            <path d="M10 2c3.2 2.2 4.5 6 4.5 9.2L12 13.5v3l-2-1.2-2 1.2v-3L5.5 11.2C5.5 8 6.8 4.2 10 2Z" />
          </svg>
          <span>Rocket</span>
        </span>
      );
    case 'Visa':
      return (
        <span
          style={style}
          className="inline-flex items-center rounded-md bg-white px-2.5 text-[11px] font-black italic tracking-tight text-[#1A1F71] shadow-2xs"
          title="Visa"
        >
          VISA
        </span>
      );
    case 'Mastercard':
      return (
        <span
          style={style}
          className="inline-flex items-center gap-1 rounded-md bg-white px-2 text-[9.5px] font-bold text-slate-800 shadow-2xs"
          title="Mastercard"
        >
          <svg viewBox="0 0 24 16" className="h-3.5 w-5 shrink-0" aria-hidden="true">
            <circle cx="9" cy="8" r="6" fill="#EB001B" />
            <circle cx="15" cy="8" r="6" fill="#F79E1B" fillOpacity="0.9" />
          </svg>
          <span>Master</span>
        </span>
      );
    case 'COD':
    default:
      return (
        <span
          style={style}
          className="inline-flex items-center gap-1 rounded-md bg-white px-2 text-[10px] font-extrabold text-[#1F3314] shadow-2xs"
          title="Cash on Delivery"
        >
          <Truck className="h-3 w-3 shrink-0 text-[#5F9C3F]" />
          <span>{name}</span>
        </span>
      );
  }
}

const SOCIAL_META = [
  { key: 'facebook', label: 'Facebook', icon: FacebookIcon },
  { key: 'instagram', label: 'Instagram', icon: InstagramIcon },
  { key: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { key: 'youtube', label: 'YouTube', icon: YoutubeIcon },
  { key: 'tiktok', label: 'TikTok', icon: Music2 },
];

const GRID_CLASS_BY_COUNT = {
  1: 'lg:grid-cols-1',
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
  5: 'lg:grid-cols-5',
};

function normalizeWhatsAppUrl(raw) {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val)) return val;
  const digits = val.replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}` : '';
}

function extractSafeMapSrc(input) {
  const raw = String(input || '').trim();
  if (!raw) return '';
  // Extract src attribute if user pasted a full <iframe> snippet
  const match = raw.match(/src\s*=\s*["']([^"']+)["']/i);
  const candidate = match ? match[1].trim() : raw;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function CitrusFooter() {
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const globalLogoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const ctr = useAdminMockStore((s) => s.siteThemeConfig?.citrus) || DEFAULT_CITRUS_CONFIG;

  const { data: cmsBootstrap } = useQuery({
    queryKey: ['cms', 'public', 'bootstrap'],
    queryFn: async () => {
      try {
        const { data } = await apiClient.get('/cms/public/bootstrap');
        return data?.data || null;
      } catch {
        return null;
      }
    },
    staleTime: 60 * 1000,
  });

  const { data: catData } = useQuery({
    queryKey: ['citrus-nav-categories'],
    queryFn: () => categoryApi.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const primary = ctr.primaryColor || '#5F9C3F';
  const primaryDark = ctr.primaryDarkColor || '#45782B';
  const sun = ctr.sunColor || '#FFE134';
  const accent = ctr.accentColor || '#F5BD1E';

  const bgStart = ctr.footerBgStart || primary;
  const bgEnd = ctr.footerBgEnd || primaryDark;
  const headingColor = ctr.footerHeadingColor || sun;
  const textColor = ctr.footerTextColor || '#FFFFFF';
  const mutedColor = ctr.footerMutedColor || 'rgba(255,255,255,0.84)';
  const hoverColor = ctr.footerLinkHoverColor || sun;
  const borderColor = ctr.footerBorderColor || 'rgba(255,255,255,0.2)';
  const bottomBg = ctr.footerBottomBgColor || 'transparent';
  const bottomText = ctr.footerBottomTextColor || 'rgba(255,255,255,0.78)';
  const bottomAlign = ctr.footerBottomAlign || 'between';

  const showFooterLogo = ctr.showFooterLogo !== false;
  const effectiveLogoUrl = (ctr.footerLogoUrl || '').trim() || globalLogoUrl || '';
  const footerLogoMaxHeight = Number(ctr.footerLogoMaxHeight) || 40;
  const showFooterHotline = ctr.showFooterHotline !== false;
  const effectiveHotline = (ctr.footerHotlineText || '').trim() || ctr.hotlineText || '';
  const footerDescription = ctr.footerDescription ?? DEFAULT_CITRUS_CONFIG.footerDescription;
  const footerTagline = ctr.footerTagline ?? 'Fresh · Natural · Joyfully Pure';
  const showBottomBar = ctr.footerShowBottomBar !== false;
  const showPaymentBadges = ctr.footerShowPaymentBadges !== false;
  const paymentBadges = Array.isArray(ctr.footerPaymentBadges)
    ? ctr.footerPaymentBadges
    : ['COD', 'bKash', 'Nagad', 'Visa', 'Mastercard'];
  const paymentLogoHeight = Math.max(18, Math.min(40, Number(ctr.footerPaymentLogoHeight) || 24));
  const customPaymentImages = Array.isArray(ctr.footerCustomPaymentImages)
    ? ctr.footerCustomPaymentImages.filter((p) => p?.imageUrl)
    : [];

  const socialLinks = ctr.footerSocialLinks || {};
  const activeSocials = SOCIAL_META.map((item) => {
    const raw = socialLinks[item.key];
    const href = item.key === 'whatsapp' ? normalizeWhatsAppUrl(raw) : String(raw || '').trim();
    return { ...item, href };
  }).filter((s) => s.href);

  const columns =
    Array.isArray(ctr.footerColumns) && ctr.footerColumns.length > 0
      ? ctr.footerColumns.slice(0, 5)
      : DEFAULT_CITRUS_CONFIG.footerColumns;

  const rawCats = Array.isArray(catData?.categories)
    ? catData.categories
    : Array.isArray(catData)
    ? catData
    : [];

  const getMenuLinks = (source) => {
    if (source === 'categories') {
      return rawCats.slice(0, 6).map((cat) => ({
        id: String(cat._id),
        label: cat.name,
        url: `/category/${cat.slug}`,
      }));
    }

    if (source === 'account') {
      return [
        { id: 'acc-1', label: 'My Profile', url: '/account' },
        { id: 'acc-2', label: 'Wishlist', url: '/wishlist' },
        { id: 'acc-3', label: 'Track Order', url: '/track-order' },
        { id: 'acc-4', label: 'Sign In', url: '/login' },
      ];
    }

    const menu = cmsBootstrap?.menus?.[source];
    if (menu && Array.isArray(menu.items) && menu.items.length > 0) {
      return menu.items.map((item) => ({
        id: item.id || item.url,
        label: item.label,
        url: item.url || '/shop',
        openInNewTab: Boolean(item.openInNewTab),
      }));
    }

    if (source === 'FOOTER_POLICY') {
      return [
        { id: 'pol-1', label: 'Track Order', url: '/track-order' },
        { id: 'pol-2', label: 'Updates & News', url: '/updates' },
        { id: 'pol-3', label: 'Shop All', url: '/shop' },
      ];
    }

    return [
      { id: 'mkt-1', label: ctr.archiveTitle || 'All Fresh Items', url: '/shop' },
      { id: 'mkt-2', label: ctr.headerCtaLabel || 'Honey Deals', url: ctr.headerCtaUrl || '/campaigns' },
      { id: 'mkt-3', label: 'New Harvest', url: '/shop?sort=newest' },
      { id: 'mkt-4', label: 'Updates', url: '/updates' },
    ];
  };

  const copyrightText = String(ctr.footerCopyrightText || '© {year} {storeName}. All rights reserved.')
    .replace(/\{year\}/g, String(new Date().getFullYear()))
    .replace(/\{storeName\}/g, storeName || 'Citrus Meadow');

  const renderSocialRow = () => {
    if (activeSocials.length === 0) return null;
    return (
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {activeSocials.map(({ key, label, icon: Icon, href }) => (
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            style={{ borderColor, color: textColor }}
            className="flex h-8 w-8 items-center justify-center rounded-full border transition hover:bg-white/15"
          >
            <Icon className="h-3.5 w-3.5" />
          </a>
        ))}
      </div>
    );
  };

  const lgColsClass = GRID_CLASS_BY_COUNT[columns.length] || 'lg:grid-cols-4';

  const bottomLayoutClass =
    bottomAlign === 'center'
      ? 'flex-col items-center justify-center text-center'
      : bottomAlign === 'left'
      ? 'flex-col items-start justify-start text-left'
      : bottomAlign === 'right'
      ? 'flex-col items-end justify-end text-right'
      : 'flex-col items-center justify-between sm:flex-row';

  return (
    <footer
      style={{
        background: bgStart === bgEnd ? bgStart : `linear-gradient(180deg, ${bgStart} 0%, ${bgEnd} 100%)`,
        color: textColor,
      }}
      className="mt-auto"
    >
      <div className="mx-auto max-w-[1400px] px-4 pb-8 pt-12 sm:px-6 lg:px-8">
        <div className={`grid gap-8 sm:grid-cols-2 ${lgColsClass}`}>
          {columns.map((col) => {
            const type = col.type || 'menu';

            if (type === 'brand') {
              const showImgLogo = col.showLogo !== false && Boolean(effectiveLogoUrl);
              return (
                <div key={col.id} className="space-y-3">
                  {col.title && (
                    <h4
                      className="text-xs font-bold uppercase tracking-[0.16em]"
                      style={{ color: headingColor }}
                    >
                      {col.title}
                    </h4>
                  )}
                  <Link to="/" className="inline-flex items-center gap-2 font-serif text-2xl font-bold" style={{ color: textColor }}>
                    {showImgLogo ? (
                      <img
                        src={effectiveLogoUrl}
                        alt={storeName || 'Citrus Meadow'}
                        style={{ maxHeight: `${footerLogoMaxHeight}px` }}
                        className="w-auto max-w-[190px] object-contain"
                      />
                    ) : (
                      <>
                        <span
                          style={{ backgroundColor: sun, color: '#1F3314' }}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-xs"
                        >
                          <Leaf className="h-5 w-5" />
                        </span>
                        <span>{storeName || 'Citrus Meadow'}</span>
                      </>
                    )}
                  </Link>
                  {footerDescription && (
                    <p className="max-w-xs text-xs leading-relaxed" style={{ color: mutedColor }}>
                      {footerDescription}
                    </p>
                  )}
                  <div className="space-y-1.5 text-xs">
                    {col.showHotline !== false && showFooterHotline && effectiveHotline && (
                      <a
                        href={`tel:${String(effectiveHotline).replace(/\s+/g, '')}`}
                        className="flex items-center gap-2 font-bold transition hover:opacity-85"
                        style={{ color: headingColor }}
                      >
                        <Phone className="h-3.5 w-3.5 shrink-0" />
                        <span>{effectiveHotline}</span>
                      </a>
                    )}
                    {ctr.footerEmail && (
                      <a
                        href={`mailto:${ctr.footerEmail}`}
                        className="flex items-center gap-2 transition hover:opacity-85"
                        style={{ color: mutedColor }}
                      >
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        <span>{ctr.footerEmail}</span>
                      </a>
                    )}
                    {ctr.footerAddress && (
                      <p className="flex items-start gap-2" style={{ color: mutedColor }}>
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{ctr.footerAddress}</span>
                      </p>
                    )}
                  </div>
                  {col.showSocial !== false && renderSocialRow()}
                </div>
              );
            }

            if (type === 'menu') {
              const links = getMenuLinks(col.menuSource || 'FOOTER_QUICK');
              return (
                <div key={col.id} className="space-y-3">
                  {col.title && (
                    <h4
                      className="text-xs font-bold uppercase tracking-[0.16em]"
                      style={{ color: headingColor }}
                    >
                      {col.title}
                    </h4>
                  )}
                  <ul className="space-y-2 text-sm">
                    {links.map((lk) => {
                      const isExt = /^https?:\/\//i.test(lk.url || '');
                      return (
                        <li key={lk.id}>
                          {isExt ? (
                            <a
                              href={lk.url}
                              target={lk.openInNewTab ? '_blank' : undefined}
                              rel={lk.openInNewTab ? 'noopener noreferrer' : undefined}
                              style={{ color: textColor }}
                              onMouseEnter={(e) => { e.currentTarget.style.color = hoverColor; }}
                              onMouseLeave={(e) => { e.currentTarget.style.color = textColor; }}
                              className="opacity-90 transition hover:underline"
                            >
                              {lk.label}
                            </a>
                          ) : (
                            <Link
                              to={lk.url || '/shop'}
                              style={{ color: textColor }}
                              onMouseEnter={(e) => { e.currentTarget.style.color = hoverColor; }}
                              onMouseLeave={(e) => { e.currentTarget.style.color = textColor; }}
                              className="opacity-90 transition hover:underline"
                            >
                              {lk.label}
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            }

            if (type === 'trust') {
              const items = Array.isArray(col.items) ? col.items : [];
              return (
                <div key={col.id} className="space-y-3">
                  {col.title && (
                    <h4
                      className="text-xs font-bold uppercase tracking-[0.16em]"
                      style={{ color: headingColor }}
                    >
                      {col.title}
                    </h4>
                  )}
                  <div className="space-y-2.5 text-xs" style={{ color: mutedColor }}>
                    {items.map((item, idx) => {
                      const Icon = getThemeIcon(item.icon, ShieldCheck) || ShieldCheck;
                      const url = String(item.url || '').trim();
                      const isExt = /^https?:\/\//i.test(url);
                      const content = (
                        <>
                          <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: accent }} />
                          <span>{item.text}</span>
                        </>
                      );
                      if (url) {
                        return isExt ? (
                          <a
                            key={item.id || idx}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: mutedColor }}
                            onMouseEnter={(e) => { e.currentTarget.style.color = hoverColor; }}
                            onMouseLeave={(e) => { e.currentTarget.style.color = mutedColor; }}
                            className="flex items-start gap-2 transition hover:underline"
                          >
                            {content}
                          </a>
                        ) : (
                          <Link
                            key={item.id || idx}
                            to={url}
                            style={{ color: mutedColor }}
                            onMouseEnter={(e) => { e.currentTarget.style.color = hoverColor; }}
                            onMouseLeave={(e) => { e.currentTarget.style.color = mutedColor; }}
                            className="flex items-start gap-2 transition hover:underline"
                          >
                            {content}
                          </Link>
                        );
                      }
                      return (
                        <p key={item.id || idx} className="flex items-start gap-2">
                          {content}
                        </p>
                      );
                    })}
                  </div>
                </div>
              );
            }

            if (type === 'text') {
              return (
                <div key={col.id} className="space-y-3">
                  {col.title && (
                    <h4
                      className="text-xs font-bold uppercase tracking-[0.16em]"
                      style={{ color: headingColor }}
                    >
                      {col.title}
                    </h4>
                  )}
                  <p className="whitespace-pre-line text-xs leading-relaxed" style={{ color: mutedColor }}>
                    {col.content || ''}
                  </p>
                </div>
              );
            }

            if (type === 'social') {
              return (
                <div key={col.id} className="space-y-3">
                  {col.title && (
                    <h4
                      className="text-xs font-bold uppercase tracking-[0.16em]"
                      style={{ color: headingColor }}
                    >
                      {col.title}
                    </h4>
                  )}
                  {col.content && (
                    <p className="text-xs leading-relaxed" style={{ color: mutedColor }}>
                      {col.content}
                    </p>
                  )}
                  {renderSocialRow()}
                </div>
              );
            }

            if (type === 'map') {
              const mapSrc = extractSafeMapSrc(col.mapEmbed);
              const mapHeight = Math.max(120, Math.min(340, Number(col.mapHeight) || 160));
              const mapRadius = Math.max(0, Math.min(24, Number(col.mapRadius ?? 12)));
              return (
                <div key={col.id} className="space-y-3">
                  {col.title && (
                    <h4
                      className="text-xs font-bold uppercase tracking-[0.16em]"
                      style={{ color: headingColor }}
                    >
                      {col.title}
                    </h4>
                  )}
                  {mapSrc ? (
                    <div
                      style={{
                        borderRadius: `${mapRadius}px`,
                        borderColor,
                        height: `${mapHeight}px`,
                      }}
                      className="overflow-hidden border bg-white/10"
                    >
                      <iframe
                        src={mapSrc}
                        title={col.title || 'Store Location Map'}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        className="h-full w-full border-0"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <div
                      style={{
                        borderRadius: `${mapRadius}px`,
                        borderColor,
                        height: `${mapHeight}px`,
                        color: mutedColor,
                      }}
                      className="flex flex-col items-center justify-center gap-1.5 border border-dashed bg-white/5 px-3 text-center text-[11px]"
                    >
                      <MapPin className="h-5 w-5 opacity-60" />
                      <span>Paste a Google Maps embed URL in Footer Customizer</span>
                    </div>
                  )}
                </div>
              );
            }

            return null;
          })}
        </div>
      </div>

      {/* Bottom Copyright & Payment Method Logos Bar */}
      {showBottomBar && (
        <div
          style={{
            backgroundColor: bottomBg,
            borderColor,
            color: bottomText,
          }}
          className="border-t px-4 pb-24 pt-5 sm:px-6 md:pb-6 lg:px-8"
        >
          <div className={`mx-auto flex max-w-[1400px] gap-3 text-xs ${bottomLayoutClass}`}>
            <p>{copyrightText}</p>

            {(showPaymentBadges || footerTagline) && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {showPaymentBadges && (
                  <>
                    {paymentBadges.map((badge) => (
                      <PaymentBrandBadge key={badge} name={badge} height={paymentLogoHeight} />
                    ))}
                    {customPaymentImages.map((pm) => (
                      <img
                        key={pm.id || pm.imageUrl}
                        src={pm.imageUrl}
                        alt={pm.name || 'Payment Method'}
                        style={{ maxHeight: `${paymentLogoHeight}px` }}
                        className="w-auto rounded bg-white/95 object-contain px-1.5 py-0.5 shadow-2xs"
                      />
                    ))}
                  </>
                )}
                {footerTagline && (
                  <span className="ml-1 opacity-85">{footerTagline}</span>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </footer>
  );
}
