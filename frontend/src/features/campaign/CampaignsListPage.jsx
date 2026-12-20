import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Tag, ShieldCheck } from 'lucide-react';
import { campaignApi } from '../../api/campaign.api';
import { useAdminMockStore } from '../../store/adminMockStore';
import { getThemePageMeta } from '../../utils/themePageStyles';
import { getCampaignTheme, summarizeCampaignRules } from '../../utils/campaignThemes';
import { CampaignCountdown } from '../../components/campaign/CampaignCountdown';

export function CampaignsListPage() {
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const meta = getThemePageMeta(activeTheme);
  const isDefaultOrFashion = activeTheme === 'default' || activeTheme === 'fashion';
  const isFashion = activeTheme === 'fashion';

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ['campaigns', 'active'],
    queryFn: () => campaignApi.getActiveCampaigns(),
  });

  return (
    <div className="space-y-8">
      <div className={isDefaultOrFashion ? 'border-b border-line pb-5' : meta.heroHeaderClass}>
        <p className={isDefaultOrFashion ? meta.eyebrowClass : meta.heroEyebrowClass}>
          {meta.brandLabel} · Exclusive Promotions
        </p>
        <h1 className={`mt-1 ${isDefaultOrFashion ? `text-3xl sm:text-4xl ${meta.headingClass}` : meta.heroTitleClass}`}>
          Active Campaigns &amp; Deals
        </h1>
        <p className={`mt-1.5 text-xs sm:text-sm ${isDefaultOrFashion ? 'text-ink-muted' : meta.heroMetaClass}`}>
          Limited-time discounts, BOGO offers, combo bundles, and special deals.
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className={`h-64 animate-pulse bg-line/60 ${isFashion ? 'rounded-none' : 'rounded-3xl'}`} />
          ))}
        </div>
      ) : campaigns.length === 0 ? (
        <div className={`p-12 text-center ${meta.cardClass}`}>
          <div className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center ${meta.emptyIconClass}`}>
            <Tag className="h-7 w-7" />
          </div>
          <h2 className={`text-2xl ${meta.headingClass}`}>
            No Active Campaigns Right Now
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Explore our full catalog for everyday essentials.
          </p>
          <Link
            to="/shop"
            className={`mt-6 inline-flex items-center gap-2 px-7 py-3 text-xs font-semibold uppercase tracking-wider transition ${meta.buttonPrimary}`}
          >
            Browse Shop <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {campaigns.map((camp) => {
            const theme = getCampaignTheme(camp.design?.themeId);
            const t = theme.tokens;
            const bannerImg = camp.design?.bannerImageUrl || theme.defaultBanner;
            const chips = summarizeCampaignRules(camp);

            return (
              <Link
                key={camp._id}
                to={`/campaign/${camp.slug}`}
                className={`group relative flex min-h-[290px] flex-col justify-between overflow-hidden border border-line bg-ink p-6 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg sm:p-8 ${
                  isFashion ? 'rounded-none' : activeTheme === 'marketplace' ? 'rounded-xl' : 'rounded-3xl'
                }`}
              >
                <img
                  loading="lazy"
                  src={bannerImg}
                  alt={camp.title}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50 transition duration-500 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/25" />

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                  <span className={`${isFashion ? 'rounded-none' : 'rounded-full'} px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${t.badge}`}>
                    {camp.design?.badgeText || camp.campaignType}
                  </span>
                  {camp.design?.showCountdown !== false && camp.endsAt && (
                    <CampaignCountdown
                      endsAt={camp.endsAt}
                      label="Ends"
                      styleVariant="MINIMAL"
                    />
                  )}
                </div>

                <div className="relative z-10 space-y-3 pt-8">
                  <h2 className={`text-2xl text-white sm:text-3xl ${isFashion ? 'font-serif font-normal' : 'font-serif font-semibold'}`}>
                    {camp.design?.headline || camp.title}
                  </h2>
                  {(camp.design?.subheadline || camp.description) && (
                    <p className="line-clamp-2 text-xs text-white/80 sm:text-sm">
                      {camp.design?.subheadline || camp.description}
                    </p>
                  )}

                  {chips.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {chips.slice(0, 3).map((chip) => (
                        <span
                          key={chip}
                          className={`inline-flex items-center gap-1 bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs ${isFashion ? 'rounded-none' : 'rounded-full'}`}
                        >
                          <ShieldCheck className="h-3 w-3" /> {chip}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="pt-1">
                    <span className={`inline-flex items-center gap-2 px-5 py-2 text-xs font-bold uppercase tracking-wider ${isFashion ? 'rounded-none' : 'rounded-full'} ${t.ctaBtn}`}>
                      <span>{camp.design?.ctaText || 'Explore Offer'}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
