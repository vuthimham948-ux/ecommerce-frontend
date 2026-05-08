var CACHE_NAME = 'iphone-store-v1';
var URLS_TO_CACHE = [
    '/',
    '/index.html',
    '/css/style.css',
    '/css/products.css',
    '/css/cart.css',
    '/css/pages.css',
    '/js/utils.js',
    '/js/products.js',
    '/js/cart.js',
    '/js/api.js',
    '/js/admin.js',
    '/js/app.js',
    '/manifest.json'
];

self.addEventListener('install', function (e) {
    e.waitUntil(
        caches.open(CACHE_NAME).then(function (cache) {
            return cache.addAll(URLS_TO_CACHE);
        })
    );
    self.skipWaiting();
});

self.addEventListener('activate', function (e) {
    e.waitUntil(
        caches.keys().then(function (names) {
            return Promise.all(
                names.filter(function (n) { return n !== CACHE_NAME; })
                    .map(function (n) { return caches.delete(n); })
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', function (e) {
    if (e.request.url.indexOf('/assets/images/') !== -1) {
        e.respondWith(
            caches.match(e.request).then(function (cached) {
                return cached || fetch(e.request).then(function (res) {
                    return caches.open(CACHE_NAME).then(function (cache) {
                        cache.put(e.request, res.clone());
                        return res;
                    });
                });
            })
        );
        return;
    }
    e.respondWith(
        caches.match(e.request).then(function (response) {
            return response || fetch(e.request);
        })
    );
});
