const INTERNAL_META_TOOL_HOSTS = [
  'eventsmanager.facebook.com',
  'business.facebook.com',
  'adsmanager.facebook.com',
  'developers.facebook.com',
];

function getReferrerHost(referrer) {
  if (!referrer) return '';
  try {
    return new URL(referrer).hostname.toLowerCase();
  } catch {
    return String(referrer).toLowerCase();
  }
}

/**
 * Derive accurate order channel & ad attribution metadata from an Order's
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
  const refHost = getReferrerHost(referrer);
  const lpLower = landingPage.toLowerCase();

  const isPaidMedium = ['cpc', 'ppc', 'paid', 'paidsocial', 'paid_social', 'ads', 'ad'].includes(
    medLower
  );

  const isInternalMetaTool = INTERNAL_META_TOOL_HOSTS.some((h) => refHost.includes(h));
  const sourceUpper = String(order?.source || '').trim().toUpperCase();
  const hasManualHistory =
    Array.isArray(order?.statusHistory) &&
    order.statusHistory.some((h) => /manual order created from admin/i.test(String(h?.note || '')));
  const isAdminOrder =
    sourceUpper === 'ADMIN_MANUAL' ||
    (srcLower === 'admin' && medLower === 'manual') ||
    hasManualHistory;
  const isRealFbReferrer =
    !isInternalMetaTool &&
    (refHost === 'facebook.com' ||
      refHost.endsWith('.facebook.com') ||
      refHost === 'fb.com' ||
      refHost.endsWith('.fb.com'));
  const isRealIgReferrer =
    !isInternalMetaTool &&
    (refHost === 'instagram.com' || refHost.endsWith('.instagram.com'));

  let platform = 'website'; // facebook | instagram | google | tiktok | funnel | admin | pixel_test | other | website
  let channel = 'Website';
  let isPaid = false;

  if (isAdminOrder) {
    platform = 'admin';
    channel = 'Admin';
  } else if (refHost.includes('eventsmanager.facebook.com')) {
    platform = 'pixel_test';
    channel = 'Pixel Test';
  } else if (
    attr.fbclid ||
    (['fb', 'facebook', 'meta'].includes(srcLower) &&
      (isPaidMedium || Boolean(utmContent || utmTerm || utmCampaign)))
  ) {
    platform = 'facebook';
    channel = 'Meta Ads';
    isPaid = true;
  } else if (
    ['ig', 'instagram'].includes(srcLower) &&
    (isPaidMedium || Boolean(utmContent || utmTerm || utmCampaign))
  ) {
    platform = 'instagram';
    channel = 'Instagram Ads';
    isPaid = true;
  } else if (attr.gclid || (srcLower === 'google' && isPaidMedium)) {
    platform = 'google';
    channel = 'Google Ads';
    isPaid = true;
  } else if (attr.ttclid || (srcLower === 'tiktok' && isPaidMedium)) {
    platform = 'tiktok';
    channel = 'TikTok Ads';
    isPaid = true;
  } else if (['ig', 'instagram'].includes(srcLower) || isRealIgReferrer) {
    platform = 'instagram';
    channel = 'Instagram';
  } else if (['fb', 'facebook', 'meta'].includes(srcLower) || isRealFbReferrer) {
    platform = 'facebook';
    channel = 'Facebook';
  } else if (srcLower === 'google' || refHost.includes('google.')) {
    platform = 'google';
    channel = 'Google';
  } else if (srcLower === 'tiktok' || refHost.includes('tiktok.com')) {
    platform = 'tiktok';
    channel = 'TikTok';
  } else if (utmSource) {
    platform = 'other';
    channel = utmSource.charAt(0).toUpperCase() + utmSource.slice(1);
    isPaid = isPaidMedium;
  } else if (order?.funnel?.slug || order?.funnel?.title || lpLower.includes('/lp/')) {
    platform = 'funnel';
    channel = 'Funnel';
  }

  const adName = utmContent || utmTerm || '';
  const campaignName =
    (isPaid || utmSource ? utmCampaign : '') ||
    order?.funnel?.title ||
    order?.funnel?.slug ||
    order?.appliedCampaigns?.[0]?.title ||
    '';

  return {
    platform,
    channel,
    isPaid,
    adName,
    campaignName,
    utmSource,
    utmMedium,
  };
}
