// sw.js - Service Worker untuk Portal Lifting PPA
const CACHE_NAME = 'portal-lifting-v48';
const APP_ICON_URL = 'https://lh3.googleusercontent.com/d/1hQZopiZU-_bQC9aRmyZndlmEF--k4h5U';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/01-config.js',
  './js/02-notifications.js',
  './js/03-sync-supabase.js',
  './js/04-app-shell.js',
  './js/05-auth-profile.js',
  './js/06-master-data.js',
  './js/07-dashboard.js',
  './js/08-monitoring.js',
  './js/09-manpower.js',
  './js/10-order-form.js',
  './js/11-calendar-init.js',
  './js/12-p2h-tools.js',
  './assets/logo-p2h.png',
  './assets/logo-p2h-data.js'
];

// Install Event: Pre-cache aset inti terbaru (paksa ambil versi segar dari server)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.all(
        ASSETS_TO_CACHE.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => cache.add(url))
        )
      );
    }).then(() => self.skipWaiting())
  );
});

// Activate Event: Hapus seluruh cache versi lama dan segera ambil kendali tab aktif
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event: Network-First untuk aset aplikasi lokal (online selalu terbaru, offline tetap bisa dibuka)
// Permintaan non-GET & API eksternal (Supabase / Google Apps Script) diteruskan langsung tanpa di-cache
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js') || url.pathname.endsWith('/version.json')) return;

  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.ok && networkRes.type === 'basic') {
          const resClone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone)).catch(() => {});
        }
        return networkRes;
      })
      .catch(() => {
        return caches.match(req).then((cachedRes) => {
          if (cachedRes) return cachedRes;
          if (req.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        });
      })
  );
});

// Message Event: Menangani sinyal dari halaman utama (badge ikon PWA & aktivasi update)
self.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (msg.type === 'SET_BADGE' && self.navigator) {
    const count = Number(msg.count || 0);
    if (count > 0 && 'setAppBadge' in self.navigator) {
      self.navigator.setAppBadge(count).catch(() => {});
    } else if ('clearAppBadge' in self.navigator) {
      self.navigator.clearAppBadge().catch(() => {});
    }
  } else if (msg.type === 'SHOW_NOTIFICATION' && msg.payload) {
    const p = msg.payload;
    self.registration.showNotification(p.title || 'Portal Lifting PPA', {
      body: p.body || 'Ada pembaruan order.',
      icon: APP_ICON_URL,
      badge: APP_ICON_URL,
      tag: p.tag || 'portal-lifting-fg-' + Date.now(),
      vibrate: [180, 80, 180],
      data: { url: p.url || './#monitoring', no_wo: p.no_wo || '' }
    }).catch(() => {});
  }
});

// Push / Background Web Push Event (Menembus OS HP saat aplikasi ditutup total)
self.addEventListener('push', (event) => {
  let payload = {
    title: 'Ada Orderan Masuk!',
    body: 'Order baru memerlukan penugasan atau validasi.'
  };

  if (event.data) {
    try {
      payload = event.data.json();
    } catch (e) {
      payload.body = event.data.text();
    }
  }

  const extraData = (payload && typeof payload.data === 'object' && payload.data) ? payload.data : {};
  const targetUrl = extraData.url || payload.url || './#monitoring';
  const targetWo = extraData.no_wo || payload.no_wo || '';

  const options = {
    body: payload.body || 'Silakan cek portal untuk memproses order.',
    icon: payload.icon || APP_ICON_URL,
    badge: payload.badge || APP_ICON_URL,
    tag: payload.tag || (targetWo ? `wo-${targetWo}` : 'portal-lifting-alert'),
    vibrate: [200, 100, 200],
    renotify: true,
    requireInteraction: true, // Tetap menetap di bilah status HP / layar sampai di-swipe/klik user
    data: {
      url: targetUrl,
      no_wo: targetWo
    }
  };

  event.waitUntil(
    self.registration.showNotification(payload.title || 'Portal Lifting PPA', options)
  );
});

// Notification Click Event: Fokuskan tab yang terbuka atau buka PWA langsung ke detail order
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = (event.notification && event.notification.data) || {};
  const targetWo = data.no_wo || '';
  const targetUrl = targetWo
    ? `./?wo=${encodeURIComponent(targetWo)}#monitoring`
    : (data.url || './#monitoring');

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if (client.url && 'focus' in client) {
          return client.focus().then((focused) => {
            if (focused && focused.postMessage) {
              focused.postMessage({
                type: 'APP_NOTIF_CLICK',
                no_wo: targetWo,
                url: targetUrl
              });
            }
          });
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
