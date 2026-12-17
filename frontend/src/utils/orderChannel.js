/**
 * Derive clean order channel & ad attribution metadata from an Order's
 * attribution, funnel, and appliedCampaigns fields.
 */
export function getOrderChannelInfo(order) {
  const attr = order?.attribution || {};
  const utmSource = String(attr.utmSource || '').trim();
  const utmMedium = String(attr.utmMedium || '').trim();
  const utmCampaign = String(attr.utmCampaign || '').trim();
  const utmContent = String(attr.utmContent || '').trim();
  const utmTerm = String(attr.utmTerm || '').trim();
  const referrer = String(attr.referrer || '').trim();
  const landingPage = String(attr.landingPage || '').trim();

  const srcLower = utmSource.toLowerCase();
  const medLower = utmMedium.toLowerCase();
  const refLower = referrer.toLowerCase();

  const isPaidMedium = ['cpc', 'ppc', 'paid', 'paidsocial', 'paid_social', 'ads', 'ad'].includes(
    medLower
  );

  let channel = 'Website';
  let tone = 'slate'; // slate | blue | sky | amber | emerald | pink | violet

  if (
    attr.fbclid ||
    attr.fbc ||
    (['fb', 'facebook', 'ig', 'instagram', 'meta'].includes(srcLower) &&
      (isPaidMedium || Boolean(utmContent || utmCampaign)))
  ) {
    channel = srcLower === 'ig' || srcLower === 'instagram' ? 'Instagram Ads' : 'Meta Ads';
    tone = 'blue';
  } else if (attr.gclid || (srcLower === 'google' && isPaidMedium)) {
    channel = 'Google Ads';
    tone = 'amber';
  } else if (attr.ttclid || (srcLower === 'tiktok' && isPaidMedium)) {
    channel = 'TikTok Ads';
    tone = 'pink';
  } else if (
    ['fb', 'facebook', 'ig', 'instagram', 'meta'].includes(srcLower) ||
    refLower.includes('facebook.com') ||
    refLower.includes('fb.com') ||
    refLower.includes('instagram.com')
  ) {
    channel =
      srcLower === 'ig' || srcLower === 'instagram' || refLower.includes('instagram.com')
        ? 'Instagram'
        : 'Facebook';
    tone = 'sky';
  } else if (srcLower === 'google' || refLower.includes('google.')) {
    channel = 'Google';
    tone = 'emerald';
  } else if (srcLower === 'tiktok' || refLower.includes('tiktok.com')) {
    channel = 'TikTok';
    tone = 'pink';
  } else if (utmSource) {
    channel = utmSource.charAt(0).toUpperCase() + utmSource.slice(1);
    tone = 'violet';
  } else if (order?.funnel?.slug || order?.funnel?.title || landingPage.includes('/lp/')) {
    channel = 'Funnel';
    tone = 'violet';
  }

  const adName = utmContent || utmTerm || '';
  const campaignName =
    utmCampaign ||
    order?.funnel?.title ||
    order?.funnel?.slug ||
    order?.appliedCampaigns?.[0]?.title ||
    '';

  const toneClasses = {
    blue: 'border-blue-200 bg-blue-50 text-blue-700',
    sky: 'border-sky-200 bg-sky-50 text-sky-700',
    amber: 'border-amber-200 bg-amber-50 text-amber-700',
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    pink: 'border-pink-200 bg-pink-50 text-pink-700',
    violet: 'border-violet-200 bg-violet-50 text-violet-700',
    slate: 'border-slate-200 bg-slate-100 text-slate-700',
  };

  return {
    channel,
    tone,
    badgeClass: toneClasses[tone] || toneClasses.slate,
    adName,
    campaignName,
    utmSource,
    utmMedium,
  };
}
