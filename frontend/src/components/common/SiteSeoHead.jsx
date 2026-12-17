import { useEffect } from 'react';
import { useAdminMockStore } from '../../store/adminMockStore';

function upsertMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!href) {
    if (el && rel === 'canonical') el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function SiteSeoHead() {
  const gs = useAdminMockStore((s) => s.generalSettings);

  useEffect(() => {
    if (!gs) return;
    const storeName = gs.storeName || 'Maison Rose';
    const tagline = gs.tagline || 'Everyday Essentials & Modern Living';
    const title = gs.seoTitle || `${storeName} — ${tagline}`;
    const desc = gs.seoDescription || tagline;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const canonical = gs.canonicalUrl ? gs.canonicalUrl.replace(/\/+$/, '') : origin;

    document.title = title;

    // Favicon
    upsertLink('icon', gs.faviconUrl || '/favicon.svg');
    if (gs.faviconUrl) {
      upsertLink('apple-touch-icon', gs.faviconUrl);
    }

    // Standard SEO
    upsertMeta('name', 'description', desc);
    upsertMeta('name', 'keywords', gs.seoKeywords || '');
    upsertMeta('name', 'robots', gs.robotsMeta || 'index, follow');
    upsertMeta('name', 'google-site-verification', gs.googleSiteVerification || '');
    upsertMeta('name', 'facebook-domain-verification', gs.facebookDomainVerification || '');

    // Canonical
    if (canonical) {
      upsertLink('canonical', canonical);
    }

    // Open Graph
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', storeName);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', desc);
    upsertMeta('property', 'og:url', canonical);
    upsertMeta('property', 'og:image', gs.ogImageUrl || gs.logoUrl || '');

    // Twitter
    upsertMeta('name', 'twitter:card', gs.ogImageUrl ? 'summary_large_image' : 'summary');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', desc);
    upsertMeta('name', 'twitter:image', gs.ogImageUrl || gs.logoUrl || '');
    upsertMeta('name', 'twitter:site', gs.twitterHandle || '');

    // Structured Data (Organization & WebSite)
    const ldJson = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: storeName,
      description: desc,
      url: canonical || undefined,
      potentialAction: canonical
        ? {
            '@type': 'SearchAction',
            target: `${canonical}/shop?q={search_term_string}`,
            'query-input': 'required name=search_term_string',
          }
        : undefined,
    };
    let script = document.getElementById('site-schema-jsonld');
    if (!script) {
      script = document.createElement('script');
      script.id = 'site-schema-jsonld';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(ldJson);
  }, [gs]);

  return null;
}
