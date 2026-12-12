import { useEffect } from 'react';
import { useAdminMockStore } from '../../../store/adminMockStore';

function upsertMeta(attr, key, content) {
  if (!content) return null;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  const created = !el;
  const prevContent = el ? el.getAttribute('content') : null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
  return () => {
    if (created) el.remove();
    else if (prevContent !== null) el.setAttribute('content', prevContent);
  };
}

export function ProductSeo({ product, displayPrice, currentStock, selectedVariant, primaryImage }) {
  const storeName = useAdminMockStore((s) => s.generalSettings?.storeName || 'Maison Rose');

  useEffect(() => {
    if (!product) return undefined;

    const prevTitle = document.title;
    const plainDesc = String(product.description || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 160);
    const pageUrl = window.location.href;
    const title = `${product.title} — ${storeName}`;

    document.title = title;

    const cleanups = [
      upsertMeta('name', 'description', plainDesc),
      upsertMeta('property', 'og:type', 'product'),
      upsertMeta('property', 'og:title', title),
      upsertMeta('property', 'og:description', plainDesc),
      upsertMeta('property', 'og:image', primaryImage),
      upsertMeta('property', 'og:url', pageUrl),
      upsertMeta('name', 'twitter:card', 'summary_large_image'),
      upsertMeta('name', 'twitter:title', title),
      upsertMeta('name', 'twitter:description', plainDesc),
      upsertMeta('name', 'twitter:image', primaryImage),
    ].filter(Boolean);

    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.title,
      image: (product.images || []).map((i) => i.url).filter(Boolean),
      description: plainDesc,
      sku: selectedVariant?.sku || product.sku,
      brand: {
        '@type': 'Brand',
        name: product.brand || storeName,
      },
      offers: {
        '@type': 'Offer',
        url: pageUrl,
        priceCurrency: 'BDT',
        price: Number(displayPrice || 0),
        availability:
          currentStock > 0
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
      },
      ...(product.ratingsCount > 0
        ? {
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: Number(product.ratingsAvg || 0).toFixed(1),
              reviewCount: Number(product.ratingsCount || 0),
            },
          }
        : {}),
    };

    let ldEl = document.getElementById('product-jsonld');
    if (!ldEl) {
      ldEl = document.createElement('script');
      ldEl.id = 'product-jsonld';
      ldEl.type = 'application/ld+json';
      document.head.appendChild(ldEl);
    }
    ldEl.textContent = JSON.stringify(schema);

    return () => {
      document.title = prevTitle;
      cleanups.forEach((fn) => fn());
      document.getElementById('product-jsonld')?.remove();
    };
  }, [product, displayPrice, currentStock, selectedVariant, primaryImage, storeName]);

  return null;
}
