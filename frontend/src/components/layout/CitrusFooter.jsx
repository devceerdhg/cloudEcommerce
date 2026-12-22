import { Link } from 'react-router-dom';
import { Leaf, Phone, ShieldCheck, Truck } from 'lucide-react';
import { useAdminMockStore } from '../../store/adminMockStore';
import { DEFAULT_CITRUS_CONFIG } from '../../utils/siteThemeDefaults';

export function CitrusFooter() {
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName);
  const logoUrl = useAdminMockStore((s) => s.generalSettings.logoUrl);
  const ctr = useAdminMockStore((s) => s.siteThemeConfig?.citrus) || DEFAULT_CITRUS_CONFIG;

  const primary = ctr.primaryColor || '#5F9C3F';
  const primaryDark = ctr.primaryDarkColor || '#45782B';
  const sun = ctr.sunColor || '#FFE134';
  const accent = ctr.accentColor || '#F5BD1E';
  const showFooterLogo = ctr.showFooterLogo !== false;
  const showFooterHotline = ctr.showFooterHotline !== false;
  const footerDescription =
    ctr.footerDescription ??
    'Bright, sun-ripened organic essentials harvested cleanly and delivered fresh across all 64 districts of Bangladesh.';
  const footerTagline = ctr.footerTagline ?? 'Fresh · Natural · Joyfully Pure';
  const footerCol1Title = ctr.footerCol1Title || 'Market';
  const footerCol2Title = ctr.footerCol2Title || 'Account';
  const footerCol3Title = ctr.footerCol3Title || 'Guarantee';
  const footerGuarantee1 = ctr.footerGuarantee1 || 'Fast nationwide home delivery';
  const footerGuarantee2 = ctr.footerGuarantee2 || 'COD, bKash, Nagad & Card accepted';

  return (
    <footer
      style={{ background: `linear-gradient(180deg, ${primary} 0%, ${primaryDark} 100%)` }}
      className="mt-auto text-white"
    >
      <div className="mx-auto max-w-[1400px] px-4 pb-28 pt-14 sm:px-6 md:pb-12 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center gap-2 font-serif text-2xl font-bold text-white">
              {showFooterLogo && logoUrl ? (
                <img
                  src={logoUrl}
                  alt={storeName || 'Citrus Meadow'}
                  className="h-9 max-w-[160px] rounded-lg bg-white/95 object-contain px-2 py-1"
                />
              ) : (
                <span
                  style={{ backgroundColor: sun, color: '#1F3314' }}
                  className="flex h-9 w-9 items-center justify-center rounded-xl shadow-xs"
                >
                  <Leaf className="h-5 w-5" />
                </span>
              )}
              <span>{storeName || 'Citrus Meadow'}</span>
            </Link>
            {footerDescription && (
              <p className="max-w-xs text-xs leading-relaxed text-white/85">
                {footerDescription}
              </p>
            )}
            {showFooterHotline && ctr.hotlineText && (
              <p className="inline-flex items-center gap-2 text-xs font-bold" style={{ color: sun }}>
                <Phone className="h-3.5 w-3.5" />
                <span>{ctr.hotlineText}</span>
              </p>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.16em]" style={{ color: sun }}>
              {footerCol1Title}
            </h4>
            <ul className="space-y-2 text-sm text-white/90">
              <li><Link to="/shop" className="transition hover:underline">{ctr.archiveTitle || 'All Fresh Items'}</Link></li>
              <li><Link to={ctr.headerCtaUrl || '/campaigns'} className="transition hover:underline">{ctr.headerCtaLabel || 'Honey Deals'}</Link></li>
              <li><Link to="/shop?sort=newest" className="transition hover:underline">New Harvest</Link></li>
              <li><Link to="/updates" className="transition hover:underline">Updates</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.16em]" style={{ color: sun }}>
              {footerCol2Title}
            </h4>
            <ul className="space-y-2 text-sm text-white/90">
              <li><Link to="/account" className="transition hover:underline">My Profile</Link></li>
              <li><Link to="/wishlist" className="transition hover:underline">Wishlist</Link></li>
              <li><Link to="/track-order" className="transition hover:underline">Track Order</Link></li>
              <li><Link to="/login" className="transition hover:underline">Sign In</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.16em]" style={{ color: sun }}>
              {footerCol3Title}
            </h4>
            <div className="space-y-2 text-xs text-white/90">
              <p className="flex items-center gap-2">
                <Truck className="h-4 w-4 shrink-0" style={{ color: accent }} />
                {footerGuarantee1}
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: accent }} />
                {footerGuarantee2}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/20 pt-6 text-xs text-white/75 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} {storeName || 'Citrus Meadow'}. All rights reserved.</p>
          {footerTagline && <p>{footerTagline}</p>}
        </div>
      </div>
    </footer>
  );
}
