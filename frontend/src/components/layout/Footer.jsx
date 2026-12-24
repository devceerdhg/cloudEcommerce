import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Mail, MapPin, Phone, Truck, CheckCircle2, MessageCircle, Music2 } from 'lucide-react';
import { apiClient } from '../../api/axios';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_ROSE_CONFIG } from '../../utils/siteThemeDefaults';
import { getThemeIcon } from '../common/StyledControls';

const FacebookIcon = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V11H7.3v3H10v8h3.5Z" />
  </svg>
);

const InstagramIcon = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const YoutubeIcon = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15V9l5.2 3L10 15Z" />
  </svg>
);

const SOCIAL_ITEMS = [
  { key: 'facebook', label: 'Facebook', icon: FacebookIcon },
  { key: 'instagram', label: 'Instagram', icon: InstagramIcon },
  { key: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { key: 'youtube', label: 'YouTube', icon: YoutubeIcon },
  { key: 'tiktok', label: 'TikTok', icon: Music2 },
];

function normalizeWhatsApp(raw) {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val)) return val;
  const digits = val.replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}` : '';
}

const CURRENT_YEAR = 2026;

const GRID_CLASS_BY_COUNT = {
  1: 'lg:grid-cols-1',
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
};

function extractSafeMapSrc(input) {
  const raw = String(input || '').trim();
  if (!raw) return '';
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

function RosePaymentBadge({ id }) {
  const key = String(id || '').toLowerCase();
  switch (key) {
    case 'bkash':
      return (
        <span className="inline-flex h-7 items-center gap-1 rounded-md bg-white px-2 text-[10px] font-extrabold text-[#D12053] shadow-2xs">
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="#E2136E" aria-hidden="true">
            <path d="M10 1 4 9.5 11.2 12 10 1Zm1.6 11.8L4.2 10.3l2.2 6.8L11.6 12.8Zm.8-1L16 9l-2.3-4.6L12.4 11.8Z" />
          </svg>
          <span>bKash</span>
        </span>
      );
    case 'nagad':
      return (
        <span className="inline-flex h-7 items-center gap-1 rounded-md bg-white px-2 text-[10px] font-extrabold text-[#EC1C24] shadow-2xs">
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
            <circle cx="10" cy="10" r="8" fill="#F7941D" />
            <circle cx="10" cy="10" r="4.5" fill="#EC1C24" />
          </svg>
          <span>Nagad</span>
        </span>
      );
    case 'rocket':
      return (
        <span className="inline-flex h-7 items-center gap-1 rounded-md bg-white px-2 text-[10px] font-extrabold text-[#8C3494] shadow-2xs">
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="#8C3494" aria-hidden="true">
            <path d="M10 2c3.2 2.2 4.5 6 4.5 9.2L12 13.5v3l-2-1.2-2 1.2v-3L5.5 11.2C5.5 8 6.8 4.2 10 2Z" />
          </svg>
          <span>Rocket</span>
        </span>
      );
    case 'visa':
      return (
        <span className="inline-flex h-7 items-center rounded-md bg-white px-2.5 text-[11px] font-black italic tracking-tight text-[#1A1F71] shadow-2xs">
          VISA
        </span>
      );
    case 'mastercard':
      return (
        <span className="inline-flex h-7 items-center gap-1 rounded-md bg-white px-2 text-[9.5px] font-bold text-slate-800 shadow-2xs">
          <svg viewBox="0 0 24 16" className="h-3.5 w-5 shrink-0" aria-hidden="true">
            <circle cx="9" cy="8" r="6" fill="#EB001B" />
            <circle cx="15" cy="8" r="6" fill="#F79E1B" fillOpacity="0.9" />
          </svg>
          <span>Master</span>
        </span>
      );
    case 'sslcommerz':
      return (
        <span className="inline-flex h-7 items-center rounded-md bg-white px-2 text-[9.5px] font-extrabold text-[#0055A5] shadow-2xs">
          SSLCommerz
        </span>
      );
    case 'cod':
    default:
      return (
        <span className="inline-flex h-7 items-center gap-1 rounded-md bg-white px-2 text-[10px] font-extrabold text-[#272023] shadow-2xs">
          <Truck className="h-3 w-3 shrink-0 text-[#BA566F]" />
          <span>COD</span>
        </span>
      );
  }
}

export function Footer() {
  const storeName = useAdminMockStore((s) => s.generalSettings?.storeName || 'Maison Rose');
  const globalLogoUrl = useAdminMockStore((s) => s.generalSettings?.logoUrl || '');
  const def = useAdminMockStore((s) => s.siteThemeConfig?.default) || DEFAULT_ROSE_CONFIG;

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

  const bgStart = def.footerBgColor || '#272023';
  const bgEnd = def.footerBgEndColor || '#1A1316';
  const headingColor = def.footerHeadingColor || '#FFFFFF';
  const textColor = def.footerTextColor || '#FAF8F6';
  const mutedColor = def.footerMutedColor || '#CFC5C9';
  const hoverColor = def.footerLinkHoverColor || '#E89AB0';
  const borderColor = def.footerBorderColor || 'rgba(250,248,246,0.15)';

  const rawCols =
    Array.isArray(def.footerColumns) && def.footerColumns.length > 0
      ? def.footerColumns
      : DEFAULT_ROSE_CONFIG.footerColumns;
  const colCount = Math.max(1, Math.min(4, Number(def.footerColumnsCount) || rawCols.length));
  const columns = rawCols.slice(0, colCount);
  const gridColsClass = GRID_CLASS_BY_COUNT[columns.length] || 'lg:grid-cols-4';

  const bottomAlign = def.footerBottomAlign || 'between';
  const bottomAlignClass =
    bottomAlign === 'center'
      ? 'flex-col items-center text-center'
      : bottomAlign === 'left'
      ? 'flex-col items-start text-left'
      : bottomAlign === 'right'
      ? 'flex-col items-end text-right'
      : 'flex-col items-center justify-between text-center sm:flex-row sm:text-left';

  const resolveMenuLinks = (col) => {
    const loc = col.menuLocation || 'CUSTOM';
    if (loc !== 'CUSTOM' && Array.isArray(cmsBootstrap?.menus?.[loc]?.items) && cmsBootstrap.menus[loc].items.length > 0) {
      return cmsBootstrap.menus[loc].items.map((item) => ({
        label: item.label,
        url: item.url || item.href || '/',
      }));
    }
    return Array.isArray(col.links) ? col.links : [];
  };

  return (
    <footer
      className="mt-auto border-t antialiased"
      style={{
        background: `linear-gradient(to bottom, ${bgStart}, ${bgEnd})`,
        borderColor,
        color: textColor,
      }}
    >
      <div className="mx-auto max-w-7xl px-4 pb-28 pt-12 sm:px-6 md:pb-12 lg:px-8">
        <div className={`grid gap-10 sm:grid-cols-2 ${gridColsClass}`}>
          {columns.map((col, idx) => {
            const type = col.type || 'menu';

            if (type === 'brand') {
              const useSiteLogo = col.useSiteLogo !== false;
              const effectiveLogo = useSiteLogo ? globalLogoUrl : (col.logoUrl || '');
              const maxH = Math.max(20, Math.min(140, Number(col.logoMaxHeight) || 40));
              return (
                <div key={col.id || idx} className="space-y-3">
                  <Link to="/" className="inline-flex items-center">
                    {effectiveLogo ? (
                      <img
                        src={effectiveLogo}
                        alt={storeName}
                        style={{ maxHeight: `${maxH}px` }}
                        className="h-auto w-auto max-w-[260px] object-contain"
                      />
                    ) : (
                      <span
                        className="font-serif text-2xl font-semibold tracking-tight"
                        style={{ color: headingColor }}
                      >
                        {storeName}
                      </span>
                    )}
                  </Link>
                  {col.description && (
                    <p className="text-sm leading-relaxed" style={{ color: mutedColor }}>
                      {col.description}
                    </p>
                  )}
                  {(() => {
                    const sl = col.socialLinks || {};
                    const activeSocials = SOCIAL_ITEMS.map((item) => {
                      const raw = sl[item.key];
                      const href = item.key === 'whatsapp' ? normalizeWhatsApp(raw) : String(raw || '').trim();
                      return { ...item, href };
                    }).filter((s) => s.href);
                    if (!activeSocials.length) return null;
                    return (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {activeSocials.map((s) => {
                          const Icon = s.icon;
                          return (
                            <a
                              key={s.key}
                              href={s.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={s.label}
                              title={s.label}
                              className="flex h-9 w-9 items-center justify-center rounded-full border transition hover:scale-105"
                              style={{
                                borderColor,
                                color: textColor,
                                backgroundColor: 'rgba(255,255,255,0.08)',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.color = hoverColor;
                                e.currentTarget.style.borderColor = hoverColor;
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.color = textColor;
                                e.currentTarget.style.borderColor = borderColor;
                              }}
                            >
                              <Icon className="h-4 w-4" />
                            </a>
                          );
                        })}
                      </div>
                    );
                  })()}
                  <div className="space-y-1.5 text-xs" style={{ color: mutedColor }}>
                    {col.hotline && (
                      <a href={`tel:${col.hotline.replace(/\s+/g, '')}`} className="flex items-center gap-2 transition hover:opacity-80">
                        <Phone className="h-3.5 w-3.5 shrink-0" style={{ color: hoverColor }} />
                        <span>{col.hotline}</span>
                      </a>
                    )}
                    {col.email && (
                      <a href={`mailto:${col.email}`} className="flex items-center gap-2 transition hover:opacity-80">
                        <Mail className="h-3.5 w-3.5 shrink-0" style={{ color: hoverColor }} />
                        <span>{col.email}</span>
                      </a>
                    )}
                    {col.address && (
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: hoverColor }} />
                        <span>{col.address}</span>
                      </p>
                    )}
                  </div>
                </div>
              );
            }

            if (type === 'payments') {
              const methods = Array.isArray(col.methods) ? col.methods : [];
              const customBadges = Array.isArray(col.customBadges) ? col.customBadges.filter((b) => b?.imageUrl) : [];
              return (
                <div key={col.id || idx} className="space-y-3">
                  {col.title && (
                    <h4
                      className="text-xs font-semibold uppercase tracking-wider"
                      style={{ color: headingColor }}
                    >
                      {col.title}
                    </h4>
                  )}
                  {col.description && (
                    <p className="text-sm leading-relaxed" style={{ color: mutedColor }}>
                      {col.description}
                    </p>
                  )}
                  {(() => {
                    const sl = col.socialLinks || {};
                    const activeSocials = SOCIAL_ITEMS.map((item) => {
                      const raw = sl[item.key];
                      const href = item.key === 'whatsapp' ? normalizeWhatsApp(raw) : String(raw || '').trim();
                      return { ...item, href };
                    }).filter((s) => s.href);
                    if (!activeSocials.length) return null;
                    return (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {activeSocials.map((s) => {
                          const Icon = s.icon;
                          return (
                            <a
                              key={s.key}
                              href={s.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={s.label}
                              title={s.label}
                              className="flex h-9 w-9 items-center justify-center rounded-full border transition hover:scale-105"
                              style={{
                                borderColor,
                                color: textColor,
                                backgroundColor: 'rgba(255,255,255,0.08)',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.color = hoverColor;
                                e.currentTarget.style.borderColor = hoverColor;
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.color = textColor;
                                e.currentTarget.style.borderColor = borderColor;
                              }}
                            >
                              <Icon className="h-4 w-4" />
                            </a>
                          );
                        })}
                      </div>
                    );
                  })()}
                  {(methods.length > 0 || customBadges.length > 0) && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {methods.map((m) => (
                        <RosePaymentBadge key={m} id={m} />
                      ))}
                      {customBadges.map((b, bIdx) => (
                        <img
                          key={b.id || bIdx}
                          src={b.imageUrl}
                          alt={b.label || 'Payment badge'}
                          className="h-auto max-h-[36px] w-auto rounded object-contain bg-white/95 p-0.5"
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            if (type === 'icon-list') {
              const items = Array.isArray(col.items) ? col.items : [];
              return (
                <div key={col.id || idx} className="space-y-3">
                  {col.title && (
                    <h4
                      className="text-xs font-semibold uppercase tracking-wider"
                      style={{ color: headingColor }}
                    >
                      {col.title}
                    </h4>
                  )}
                  <ul className="space-y-2.5 text-sm" style={{ color: mutedColor }}>
                    {items.map((it, iIdx) => {
                      const Icon = getThemeIcon(it.icon || 'CheckCircle2', CheckCircle2);
                      const content = (
                        <span className="flex items-start gap-2 transition hover:opacity-85">
                          {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: hoverColor }} />}
                          <span>{it.text}</span>
                        </span>
                      );
                      return (
                        <li key={it.id || iIdx}>
                          {it.url ? (
                            /^https?:\/\//i.test(it.url) ? (
                              <a href={it.url} target="_blank" rel="noopener noreferrer">
                                {content}
                              </a>
                            ) : (
                              <Link to={it.url}>{content}</Link>
                            )
                          ) : (
                            content
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            }

            if (type === 'map') {
              const src = extractSafeMapSrc(col.mapUrl);
              return (
                <div key={col.id || idx} className="space-y-3">
                  {col.title && (
                    <h4
                      className="text-xs font-semibold uppercase tracking-wider"
                      style={{ color: headingColor }}
                    >
                      {col.title}
                    </h4>
                  )}
                  {src ? (
                    <div className="overflow-hidden rounded-xl border" style={{ borderColor }}>
                      <iframe
                        src={src}
                        title={col.title || 'Location Map'}
                        loading="lazy"
                        className="h-44 w-full border-0"
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                    </div>
                  ) : (
                    <p className="text-xs" style={{ color: mutedColor }}>
                      Add a Google Maps embed URL in Footer Customizer.
                    </p>
                  )}
                </div>
              );
            }

            // Default: 'menu'
            const links = resolveMenuLinks(col);
            return (
              <div key={col.id || idx} className="space-y-3">
                {col.title && (
                  <h4
                    className="text-xs font-semibold uppercase tracking-wider"
                    style={{ color: headingColor }}
                  >
                    {col.title}
                  </h4>
                )}
                <ul className="space-y-2.5 text-sm">
                  {links.map((lnk, lIdx) => {
                    const url = lnk.url || '/';
                    const isExternal = /^https?:\/\//i.test(url);
                    return (
                      <li key={lIdx}>
                        {isExternal ? (
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="transition"
                            style={{ color: textColor }}
                            onMouseEnter={(e) => { e.currentTarget.style.color = hoverColor; }}
                            onMouseLeave={(e) => { e.currentTarget.style.color = textColor; }}
                          >
                            {lnk.label}
                          </a>
                        ) : (
                          <Link
                            to={url}
                            className="transition"
                            style={{ color: textColor }}
                            onMouseEnter={(e) => { e.currentTarget.style.color = hoverColor; }}
                            onMouseLeave={(e) => { e.currentTarget.style.color = textColor; }}
                          >
                            {lnk.label}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>

        <div
          className={`mt-10 flex gap-3 border-t pt-6 text-xs ${bottomAlignClass}`}
          style={{ borderColor, color: mutedColor }}
        >
          <p>{def.footerBottomLeftText?.trim() || `© ${CURRENT_YEAR} ${storeName}. All rights reserved.`}</p>
          {def.footerBottomRightText?.trim() && <p>{def.footerBottomRightText}</p>}
        </div>
      </div>
    </footer>
  );
}
