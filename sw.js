/* Almaniti — service worker
   - precaches the shell so the app opens with no connection
   - caches every lesson you open, so visited lessons work offline
   - caches audio the first time it is played, and answers byte ranges from the cache
     (an <audio> element asks for ranges; a cached full response has to be sliced by hand)
   - never serves a stale build after a deploy: HTML, JS, CSS and data go to the network
     first with cache revalidation, and only fall back to the cache when the network fails
*/
const VERSION = 'v2-a09b7fa188'; /* seo:stamp */
const SHELL = 'almaniti-shell-' + VERSION;
const AUDIO = 'almaniti-audio-v1';
const MEDIA = 'almaniti-media-v1';
const KEEP = [SHELL, AUDIO, MEDIA];

const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon.ico',
  './assets/css/base.css',
  './assets/css/app.css',
  './assets/css/landing.css',
  './assets/css/cards.css',
  './assets/css/trainer.css',
  './assets/css/games.css',
  './assets/css/speak.css',
  './assets/css/watch.css',
  './assets/css/prerender.css',
  './assets/fonts/fonts.css',
  './assets/js/app.js',
  './assets/js/core.js',
  './assets/js/ui.js',
  './assets/js/data.js',
  './assets/js/meta.js',
  './assets/js/srs.js',
  './assets/js/pages/home.js',
  './assets/js/pages/learn.js',
  './assets/js/pages/lesson.js',
  './assets/js/pages/speak.js',
  './assets/js/speak.js',
  './assets/js/words.js',
  './assets/js/pages/watch.js',
  './assets/js/pages/study.js',
  './assets/js/pages/exam.js',
  './assets/js/pages/me.js',
  './assets/js/pages/cards.js',
  './assets/js/pages/trainer.js',
  './assets/js/pages/games.js',
  './assets/js/pages/listen.js',
  './assets/js/pages/check.js',
  './assets/js/games/kit.js',
  './assets/js/games/bank.js',
  './assets/js/games/pairs.js',
  './assets/js/games/listen.js',
  './assets/js/games/build.js',
  './assets/js/games/blitz.js',
  './assets/js/listen.js',
  './assets/img/icon.svg',
  './assets/img/icon-192.png',
  './assets/img/icon-512.png',
  './assets/img/icon-192-maskable.png',
  './assets/img/icon-512-maskable.png',
  './assets/img/apple-touch-icon.png',
  './data/course.json',
  './data/dict.json',
  './data/exams.json',
  './data/placement.json',
  './data/site.json',
  './data/audio.json',
  './data/exam-format.json',
  './data/sources.json',
  './data/vocab.json',
  './data/trainer.json',
  './data/listening.json',
  './data/stories.json',
  './assets/img/stories/der-schluessel.jpg',
  './assets/img/stories/der-letzte-zug.jpg',
  './assets/img/stories/das-paket.jpg',
  './assets/img/stories/der-hund.jpg',
  './assets/js/pages/stories.js',
  './data/en/course.json',
  './data/en/dict.json',
  './data/en/audio.json',
  './data/en/check.json',
  './data/fr/course.json',
  './data/fr/dict.json',
  './data/fr/audio.json',
  './data/fr/placement.json',
  './data/fr/site.json',
  './data/fr/exams.json',
  './data/fr/listening.json',
  './data/fr/vocab.json',
  './data/fr/lessons/fr-a1-m01.json',
  './data/lessons/a1-m01.json',
  './learn/',
  './learn/a1/',
  './learn/a2/',
  './learn/b1/',
  './learn/b2/',
  './fr/',
  './learn/fr-a1/',
  './exam/'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    // one by one, so a single 404 cannot sink the whole install; reload bypasses the HTTP cache
    await Promise.allSettled(PRECACHE.map(url => cache.add(new Request(url, { cache: 'reload' }))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => !KEEP.includes(k)).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

const ok = res => res && res.ok && res.status === 200;

// The page must never keep its own copy of the shell: if a response leaves this worker with
// max-age, the renderer reuses it on the next load and skips both the worker and the network,
// which is exactly how a deploy ends up invisible for ten minutes.
function noStore(res) {
  if (!res) return res;
  const headers = new Headers(res.headers);
  headers.set('cache-control', 'no-store');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

function timeout(ms) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error('sw-timeout')), ms));
}

// network first, bypassing the HTTP cache, so a fresh deploy is never masked by a cached copy
// (a revalidating fetch can still hand back the bytes the browser already held)
async function networkFirst(req, cacheName, ms) {
  const cache = await caches.open(cacheName);
  const fresh = fetch(req, { cache: 'reload' }).then(res => {
    if (ok(res)) cache.put(req, res.clone()).catch(() => {});
    return noStore(res);
  });
  fresh.catch(() => {});
  try {
    return await Promise.race([fresh, timeout(ms)]);
  } catch (err) {
    const hit = await cache.match(req, { ignoreVary: true });
    if (hit) return noStore(hit);
    throw err;
  }
}

async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (ok(res)) cache.put(req, res.clone()).catch(() => {});
  return res;
}

function sliceRange(req, res) {
  const range = req.headers.get('range');
  if (!range) return res;
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m) return res;
  return res.arrayBuffer().then(buf => {
    const size = buf.byteLength;
    let start = m[1] ? parseInt(m[1], 10) : 0;
    let end = m[2] ? parseInt(m[2], 10) : size - 1;
    if (isNaN(start) || start >= size) {
      return new Response(null, { status: 416, headers: { 'content-range': 'bytes */' + size } });
    }
    if (isNaN(end) || end > size - 1) end = size - 1;
    return new Response(buf.slice(start, end + 1), {
      status: 206,
      statusText: 'Partial Content',
      headers: {
        'content-type': res.headers.get('content-type') || 'audio/mpeg',
        'content-range': 'bytes ' + start + '-' + end + '/' + size,
        'accept-ranges': 'bytes',
        'content-length': String(end - start + 1)
      }
    });
  });
}

// audio: keep the whole file, hand out ranges out of it
async function audio(req) {
  const cache = await caches.open(AUDIO);
  let full = await cache.match(req.url, { ignoreVary: true });
  if (!full) {
    const res = await fetch(req.url, { cache: 'no-cache' }); // plain GET: no range header
    if (!ok(res)) throw new Error('audio ' + res.status);
    await cache.put(req.url, res.clone());
    full = res;
  }
  return sliceRange(req, full);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (url.pathname.includes('/audio/')) {
    e.respondWith(audio(req).catch(() => new Response('', { status: 504 })));
    return;
  }

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        return await networkFirst(req, SHELL, 3500);
      } catch (err) {
        const cache = await caches.open(SHELL);
        const hit = (await cache.match(req, { ignoreVary: true })) || (await cache.match('./index.html'));
        return hit ? noStore(hit) : new Response('', { status: 504, headers: { 'content-type': 'text/plain' } });
      }
    })());
    return;
  }

  const ext = (url.pathname.match(/\.([a-z0-9]+)$/) || [])[1] || '';
  // fonts and images are content-stable: serve from cache, refresh in the background
  if (['woff2', 'png', 'jpg', 'svg', 'ico', 'webp'].includes(ext)) {
    e.respondWith(cacheFirst(req, MEDIA).catch(() => new Response('', { status: 504 })));
    return;
  }

  // html, js, css, json, webmanifest, xml: always ask the network first
  e.respondWith(networkFirst(req, SHELL, 2500).catch(() => new Response('', { status: 504 })));
});
