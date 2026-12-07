/* Service worker của trang cổng: chỉ lưu đệm trang cổng và dọn bộ đệm của bản cũ.
   Mỗi ứng dụng zh/, ja/, ko/ có service worker riêng với phạm vi hẹp hơn. */
const VERSION = 'flash-portal-v1';
const CORE = ['./', './index.html', './shared/style.css?v=6', './zh/icons/favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k === 'hanflash-v4' || (k.startsWith('flash-portal-') && k !== VERSION)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const rel = url.pathname.slice(new URL('./', self.registration.scope).pathname.length);
  if (!(rel === '' || rel === 'index.html' || rel.startsWith('shared/'))) return;
  e.respondWith(fetch(e.request).then(res => {
    const copy = res.clone();
    caches.open(VERSION).then(c => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match(e.request)));
});
