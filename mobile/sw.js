'use strict';

const revision = 'development-v1';
const cachePrefix = 'perekyp-mobile:' + self.registration.scope + ':';
const cacheName = cachePrefix + revision;
const startPage = new URL('./', self.registration.scope).href;
const shell = [
  './', './phone.css', './pwa.js', './manifest.webmanifest',
  './icon-180.png', './icon-192.png', './icon-512.png',
  './grandma.webp', './lofts.webp',
  '../icons.css', '../style.css', '../market.js', '../shift.js', '../ui.js', '../game.js',
  '../assets/products.webp', '../assets/extras.webp',
  '../assets/fonts/golostext.woff', '../assets/fonts/russoone.ttf', '../assets/fonts/tabler.woff'
].map(path => new URL(path, startPage).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(shell.map(url => new Request(url, { cache: 'reload' })))
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(cachePrefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const isStartPage = request.mode === 'navigate' &&
    (url.origin + url.pathname === startPage || url.origin + url.pathname === startPage + 'index.html');
  if (!isStartPage && !shell.includes(request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cacheKey = isStartPage ? startPage : request;
    if (revision === 'development-v1') {
      try {
        const fresh = await fetch(request);
        if (fresh.ok) await cache.put(cacheKey, fresh.clone());
        return fresh;
      } catch {
        return (await cache.match(cacheKey)) || Response.error();
      }
    }
    return (await cache.match(cacheKey)) || fetch(request);
  })());
});
