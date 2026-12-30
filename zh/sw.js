/* HánFlash service worker — lưu đệm để dùng ngoại tuyến.
   Đổi VERSION mỗi khi phát hành để người dùng nhận bản mới. */
/* Mỗi ứng dụng chỉ dọn bộ đệm mang tiền tố của chính nó, để không xóa bộ đệm ngoại tuyến của hai ứng dụng còn lại (cùng tên miền). */
const VERSION = 'hanflash-zh-v69';
const CORE = [
  './', './index.html', '../shared/style.css?v=10', './learn.css?v=4', '../shared/journey/journey.css?v=r2', './journey-play.css?v=s27', './dictation.css?v=13', './mastery.css?v=1', './js/data.js?v=5', './js/learn-data.js?v=2', './js/mastery-data.js?v=1', './js/app.js?v=21', './js/sync.js?v=r8', './js/learn.js?v=r12', './js/ai-tutor.js?v=4', '../shared/journey/journey-art.js?v=1', './js/journey-icons.js?v=a1', './js/saga-assets.js?v=4', './js/journey.js?v=s28', './js/journey-play.js?v=s17', './js/journey-test.js?v=s4', './js/readers.js?v=1', './js/listening-data.js?v=1', './js/dictation.js?v=11', './js/mastery.js?v=2', './js/pitch-viz.js?v=2', './js/dev-tools.js?v=7', './data/saga.json?v=s7', './data/readers.json?v=1', './data/yt-lessons.json?v=2', './data/dict/meta.json', './img/worlds/w1.webp', './img/worlds/w2.webp', './img/worlds/w3.webp', './img/worlds/w4.webp',
  './vendor/hanzi-writer.min.js', './data/hsk.json', './data/work.json', './data/chars.json',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/favicon-32.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => (k.startsWith('hanflash-zh-') || k === 'hanflash-v4') && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === location.origin;
  if (sameOrigin && url.pathname.endsWith('/js/ai-tutor-config.js')) {
    e.respondWith(fetch(req).catch(() => new Response('window.HF_AI_CONFIG=window.HF_AI_CONFIG||{};', { headers: { 'Content-Type': 'application/javascript' } })));
    return;
  }
  const cdn = /fonts\.(googleapis|gstatic)\.com$|cdn\.jsdelivr\.net$/.test(url.hostname);
  if (!sameOrigin && !cdn) return;
  if (url.pathname.includes('/api/')) return; // API từ điển: luôn lấy từ máy chủ

  // Trang HTML: ưu tiên mạng để luôn có bản mới, mất mạng thì dùng bản lưu.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put('./index.html', copy));
      return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }

  // Tài nguyên tĩnh, phông chữ, dữ liệu nét chữ: lấy từ bộ đệm, cập nhật ngầm.
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
