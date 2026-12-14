// EMONEY Phase 29 Network-First Service Worker (prevents stale index.pck on iPhone/iPad Safari!)
const CACHE_PREFIX = 'EMONEY-sw-cache-';
const CACHE_NAME = CACHE_PREFIX + 'p29-network-first';
const OFFLINE_URL = 'index.offline.html';

self.addEventListener('install', (event) => {
	self.skipWaiting();
	event.waitUntil(
		caches.open(CACHE_NAME).then((cache) => cache.addAll([OFFLINE_URL]).catch(() => {}))
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches.keys()
			.then((keys) => Promise.all(
				keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k))
			))
			.then(() => self.clients.claim())
	);
});

self.addEventListener('fetch', (event) => {
	if (event.request.method !== 'GET') return;
	event.respondWith((async () => {
		try {
			const netResp = await fetch(event.request, { cache: 'no-cache' });
			if (netResp && netResp.ok && event.request.url.startsWith(self.location.origin)) {
				const cache = await caches.open(CACHE_NAME);
				cache.put(event.request, netResp.clone()).catch(() => {});
			}
			return netResp;
		} catch (err) {
			const cached = await caches.match(event.request);
			if (cached) return cached;
			if (event.request.mode === 'navigate') {
				const off = await caches.match(OFFLINE_URL);
				if (off) return off;
			}
			throw err;
		}
	})());
});
