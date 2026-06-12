// Déa Accessoires — Service Worker v1
const CACHE = 'dea-v1';

// Files to cache for offline use
const PRECACHE = [
  './doudouche_v2.html',
  './manifest.json',
  'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;1,400&family=Inter:wght@300;400;500;600&family=Dancing+Script:wght@600&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/zxing-js/0.19.1/zxing.min.js'
];

// Install — cache shell
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(cache => {
      return Promise.allSettled(PRECACHE.map(url => cache.add(url).catch(() => null)));
    }).then(() => self.skipWaiting())
  );
});

// Activate — clean old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch — cache-first for app files, network-first for data
self.addEventListener('fetch', e => {
  // Skip non-GET and cross-origin API calls
  if (e.request.method !== 'GET') return;

  e.respondWith(
    caches.match(e.request).then(cached => {
      const networkFetch = fetch(e.request)
        .then(response => {
          if (response && response.status === 200 && response.type !== 'opaque') {
            const clone = response.clone();
            caches.open(CACHE).then(c => c.put(e.request, clone));
          }
          return response;
        })
        .catch(() => cached); // offline fallback

      // Cache-first for app assets, network-first otherwise
      const url = e.request.url;
      const isAsset = url.includes('fonts.googleapis') || url.includes('cdnjs') || url.endsWith('.html') || url.endsWith('.json');
      return isAsset ? (cached || networkFetch) : (networkFetch || cached);
    })
  );
});
