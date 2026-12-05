// sw.js - Service Worker untuk Portal Lifting PPA
const CACHE_NAME = 'portal-lifting-v7';
const APP_ICON_URL = 'https://lh3.googleusercontent.com/d/1hQZopiZU-_bQC9aRmyZndlmEF--k4h5U';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json'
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
  }
});

// Push / Notification Trigger Event
self.addEventListener('push', (event) => {
  let data = { title: 'Ada Orderan Masuk!', body: 'Order baru memerlukan penugasan atau validasi.' };

  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body || 'Silakan cek portal untuk memproses order.',
    icon: APP_ICON_URL,
    badge: APP_ICON_URL,
    tag: 'portal-lifting-alert', // Menggantikan notifikasi lama agar tidak menumpuk
    renotify: true,
    requireInteraction: true, // Memastikan notifikasi tetap menetap di bilah status HP / layar sampai di-swipe/klik user
    data: { url: data.url || './#monitoring' }
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'Ada Orderan Masuk!', options)
  );
});

// Notification Click Event
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './#monitoring';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if (client.url && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
