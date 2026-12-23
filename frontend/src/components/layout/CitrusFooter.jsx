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

const TRUST_ICONS = {
  truck: Truck,
  shield: ShieldCheck,
  phone: Phone,
  mail: Mail,
  map: MapPin,
  clock: Clock,
};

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

export function CitrusFooter() {
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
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

  const showFooterLogo = ctr.showFooterLogo !== false;
  const showFooterHotline = ctr.showFooterHotline !== false;
  const footerDescription = ctr.footerDescription ?? DEFAULT_CITRUS_CONFIG.footerDescription;
  const footerTagline = ctr.footerTagline ?? 'Fresh · Natural · Joyfully Pure';
  const showBottomBar = ctr.footerShowBottomBar !== false;
  const showPaymentBadges = ctr.footerShowPaymentBadges !== false;
  const paymentBadges = Array.isArray(ctr.footerPaymentBadges)
    ? ctr.footerPaymentBadges
    : ['COD', 'bKash', 'Nagad', 'Visa', 'Mastercard'];

  const socialLinks = ctr.footerSocialLinks || {};
  const activeSocials = SOCIAL_META.map((item) => {
    const raw = socialLinks[item.key];
    const href = item.key === 'whatsapp' ? normalizeWhatsAppUrl(raw) : String(raw || '').trim();
    return { ...item, href };
  }).filter((s) => s.href);

  // Use flexible footerColumns if present, else fallback to the classic 4 columns
  const columns =
    Array.isArray(ctr.footerColumns) && ctr.footerColumns.length > 0
      ? ctr.footerColumns.slice(0, 5)
      : [
          { id: 'col-brand', type: 'brand', title: '', showLogo: true, showHotline: true, showSocial: true },
          { id: 'col-market', type: 'menu', title: ctr.footerCol1Title || 'Market', menuSource: 'FOOTER_QUICK' },
          { id: 'col-account', type: 'menu', title: ctr.footerCol2Title || 'Account', menuSource: 'account' },
          {
            id: 'col-trust',
            type: 'trust',
            title: ctr.footerCol3Title || 'Guarantee',
            items: [
              { id: 't1', icon: 'truck', text: ctr.footerGuarantee1 || 'Fast nationwide home delivery' },
              { id: 't2', icon: 'shield', text: ctr.footerGuarantee2 || 'COD, bKash, Nagad & Card accepted' },
            ],
          },
        ];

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

    // Default fallback links if selected CMS menu is empty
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
                    {col.showLogo !== false && showFooterLogo && logoUrl ? (
                      <img
                        src={logoUrl}
                        alt={storeName || 'Citrus Meadow'}
                        className="h-9 max-w-[170px] rounded-lg bg-white/95 object-contain px-2 py-1"
                      />
                    ) : (
                      <>
                        <span
                          style={{ backgroundColor: sun, color: '#1F3314' }}
                          className="flex h-9 w-9 items-center justify-center rounded-xl shadow-xs"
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
                    {col.showHotline !== false && showFooterHotline && ctr.hotlineText && (
                      <a
                        href={`tel:${String(ctr.hotlineText).replace(/\s+/g, '')}`}
                        className="flex items-center gap-2 font-bold transition hover:opacity-85"
                        style={{ color: headingColor }}
                      >
                        <Phone className="h-3.5 w-3.5 shrink-0" />
                        <span>{ctr.hotlineText}</span>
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
                      return (
                        <p key={item.id || idx} className="flex items-start gap-2">
                          <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: accent }} />
                          <span>{item.text}</span>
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

            return null;
          })}
        </div>
      </div>

      {/* Bottom Copyright & Payment Badges Bar */}
      {showBottomBar && (
        <div
          style={{
            backgroundColor: bottomBg,
            borderColor,
            color: bottomText,
          }}
          className="border-t px-4 pb-24 pt-5 sm:px-6 md:pb-6 lg:px-8"
        >
          <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-3 text-xs sm:flex-row">
            <p className="text-center sm:text-left">{copyrightText}</p>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {showPaymentBadges &&
                paymentBadges.map((badge) => (
                  <span
                    key={badge}
                    style={{ borderColor, color: textColor }}
                    className="rounded-md border bg-white/10 px-2 py-0.5 text-[10px] font-bold tracking-wide"
                  >
                    {badge}
                  </span>
                ))}
              {footerTagline && (
                <span className="ml-1 opacity-85">{footerTagline}</span>
              )}
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
