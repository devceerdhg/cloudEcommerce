// Lightweight PWA service worker: network-first for HTML/API, cache-first for static hashed assets + Web Push.
const CACHE_NAME = 'shopbd-static-v5';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(['/manifest.json', '/favicon.svg']).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin')) return;

  if (
    request.destination === 'style' ||
    request.destination === 'script' ||
    request.destination === 'font' ||
    url.pathname.startsWith('/assets/')
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request)
            .then((res) => {
              if (res && res.ok) {
                const copy = res.clone();
                caches
                  .open(CACHE_NAME)
                  .then((cache) => cache.put(request, copy))
                  .catch(() => {});
              }
              return res;
            })
            .catch(() => Response.error())
      )
    );
    return;
  }

  // Network-first for HTML navigations and other same-origin GET requests; never resolve undefined.
  event.respondWith(
    fetch(request).catch(async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (request.mode === 'navigate') {
        const homeCached = await caches.match('/');
        if (homeCached) return homeCached;
        return new Response('Offline or network interrupted. Please reload the page.', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }
      return Response.error();
    })
  );
});

const ACK_URL = '/api/v1/tracking/push-ack';

function ackDelivery(payload) {
  if (!payload || !payload.ack) return Promise.resolve();
  return fetch(ACK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ack: payload.ack, tag: payload.tag || '' }),
    keepalive: true,
  }).catch(() => {});
}

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: 'Admin Alert', body: event.data ? event.data.text() : '' };
  }

  const title = payload.title || 'Admin Notification';
  const baseOptions = {
    body: payload.body || '',
    tag: payload.tag || 'admin-alert',
    renotify: true,
    requireInteraction: Boolean(payload.requireInteraction),
    vibrate: [200, 100, 200, 100, 300],
    timestamp: payload.timestamp || Date.now(),
    data: { url: payload.url || '/admin/orders', tag: payload.tag || '' },
  };

  // A push MUST always end in a visible notification. If the rich version fails
  // (bad icon option etc.) fall back progressively so the alert is never dropped.
  const show = async () => {
    const attempts = [
      { ...baseOptions, icon: payload.icon || '/favicon.svg', badge: payload.badge || '/favicon.svg' },
      { ...baseOptions, icon: payload.icon || '/favicon.svg' },
      { body: baseOptions.body, tag: baseOptions.tag, data: baseOptions.data },
    ];
    let lastErr = null;
    for (const opts of attempts) {
      try {
        await self.registration.showNotification(title, opts);
        return;
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr;
  };

  event.waitUntil(Promise.all([show(), ackDelivery(payload)]));
});

self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const oldOptions = event.oldSubscription && event.oldSubscription.options;
        const applicationServerKey =
          (event.newSubscription && event.newSubscription.options && event.newSubscription.options.applicationServerKey) ||
          (oldOptions && oldOptions.applicationServerKey);
        if (!event.newSubscription && applicationServerKey) {
          await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
        }
      } catch {
        // the admin app re-syncs the subscription on its next load
      }
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      clients.forEach((c) => c.postMessage({ type: 'PUSH_SUBSCRIPTION_CHANGED' }));
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/admin/orders';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes('/admin') && 'focus' in client) {
          if ('navigate' in client) {
            client.navigate(targetUrl).catch(() => {});
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
