import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Sparkles, ShieldCheck } from 'lucide-react';
import { campaignApi } from '../../api/campaign.api';
import { getCampaignTheme, summarizeCampaignRules } from '../../utils/campaignThemes';
import { CampaignCountdown } from '../../components/campaign/CampaignCountdown';

export function CampaignsListPage() {
  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ['campaigns', 'active'],
    queryFn: () => campaignApi.getActiveCampaigns(),
  });

  return (
    <div className="space-y-8">
      <div className="border-b border-line pb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-rose-brand">
          Exclusive Promotions
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-ink sm:text-4xl">
          Active Campaigns &amp; Deals
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Limited-time discounts, BOGO offers, curated bundles, and conditional unlock specials.
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-3xl bg-line/60" />
          ))}
        </div>
      ) : campaigns.length === 0 ? (
        <div className="rounded-3xl border border-line bg-white p-12 text-center">
          <Sparkles className="mx-auto h-10 w-10 text-rose-brand" />
          <h2 className="mt-3 font-serif text-2xl font-semibold text-ink">
            No Active Campaigns Right Now
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Explore our full catalog for everyday curated essentials.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3 text-xs font-semibold uppercase tracking-wider text-canvas hover:bg-rose-brand"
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
                className="group relative flex min-h-[290px] flex-col justify-between overflow-hidden rounded-3xl border border-line bg-ink p-6 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg sm:p-8"
              >
                <img
                  loading="lazy"
                  src={bannerImg}
                  alt={camp.title}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50 transition duration-500 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/25" />

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                  <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${t.badge}`}>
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
                  <h2 className="font-serif text-2xl font-semibold text-white sm:text-3xl">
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
                          className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs"
                        >
                          <ShieldCheck className="h-3 w-3" /> {chip}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="pt-1">
                    <span className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider ${t.ctaBtn}`}>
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
