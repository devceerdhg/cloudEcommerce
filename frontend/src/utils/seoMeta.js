function upsertMeta(selector, attrs) {
  let el = document.querySelector(selector);
  const existed = Boolean(el);
  const prevContent = el?.getAttribute('content') || '';
  if (!el) {
    el = document.createElement('meta');
    Object.entries(attrs).forEach(([k, v]) => {
      if (k !== 'content') el.setAttribute(k, v);
    });
    document.head.appendChild(el);
  }
  el.setAttribute('content', attrs.content);
  return { el, existed, prevContent };
}

export function extractFallbackSeoFromHtml(rawHtml = '') {
  const html = String(rawHtml || '');
  if (!html) return {};
  const title = html.match(/<title[^>]*>([^<]{2,140})<\/title>/i)?.[1]?.trim() || '';
  const description =
    html
      .match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{2,260})["']/i)?.[1]
      ?.trim() ||
    html
      .match(/<meta[^>]+content=["']([^"']{2,260})["'][^>]+name=["']description["']/i)?.[1]
      ?.trim() ||
    '';
  const image = html.match(/<img[^>]+src=["']((?:https?:\/\/|\/uploads\/)[^"']+)["']/i)?.[1] || '';
  return { title, description, image };
}

/**
 * Sets document.title, meta description, and Open Graph tags cleanly,
 * returning a cleanup function that restores the previous values on unmount.
 */
export function applySeoMeta({ title = '', description = '', image = '', type = 'website' } = {}) {
  if (typeof document === 'undefined') return () => {};
  const prevTitle = document.title;
  const restored = [];

  if (title) {
    document.title = title;
    restored.push(
      upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title })
    );
  }
  if (description) {
    restored.push(
      upsertMeta('meta[name="description"]', { name: 'description', content: description })
    );
    restored.push(
      upsertMeta('meta[property="og:description"]', {
        property: 'og:description',
        content: description,
      })
    );
  }
  if (image) {
    const absImage =
      image.startsWith('/uploads/') && typeof window !== 'undefined'
        ? `${window.location.origin}${image}`
        : image;
    restored.push(
      upsertMeta('meta[property="og:image"]', { property: 'og:image', content: absImage })
    );
  }
  if (type) {
    restored.push(upsertMeta('meta[property="og:type"]', { property: 'og:type', content: type }));
  }

  return () => {
    document.title = prevTitle;
    restored.forEach(({ el, existed, prevContent }) => {
      if (!existed) el.remove();
      else el.setAttribute('content', prevContent);
    });
  };
}
