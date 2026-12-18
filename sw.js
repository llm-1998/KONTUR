// KONTUR Service Worker – Netz zuerst, Cache als Offline-Fallback
const CACHE = 'kontur-v1';
const ASSETS = ['./', './index.html', './manifest.json',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // Flaggen-CDN etc. normal laufen lassen
  // Navigationen (auch mit ?fr=… oder ?join=…) unter EINEM Schlüssel cachen,
  // sonst legt jeder Einladungslink einen eigenen Cache-Eintrag an.
  const key = e.request.mode === 'navigate' ? './index.html' : e.request;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) {                          // nie Fehlerseiten (404/500) konservieren
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(key, copy));
      }
      return res;
    }).catch(() =>
      caches.match(key, { ignoreSearch: true })
        .then(r => r || caches.match('./index.html'))
    )
  );
});
