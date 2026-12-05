/* Offline cache for the TV image page.
   After the first online visit, the page and the image are served from the
   device even with no internet connection. When online, the cached copies
   are refreshed in the background so updates still arrive. */
var CACHE = 'tv-image-v2';
var IMAGE_URL = 'https://github.com/devendrapoonia/tv-image/releases/download/v1/image.jpg';

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) {
        return cache.addAll(['./', 'index.html']).then(function () {
          // Cross-origin image: fetch + put (cache.add rejects opaque responses).
          return fetch(new Request(IMAGE_URL, { mode: 'no-cors' }))
            .then(function (resp) { return cache.put(IMAGE_URL, resp); })
            .catch(function () {});
        });
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          return key === CACHE ? undefined : caches.delete(key);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (cached) {
      var network = fetch(req).then(function (response) {
        if (response && (response.ok || response.type === 'opaque')) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return response;
      }).catch(function () { return cached; });
      return cached || network;
    })
  );
});
