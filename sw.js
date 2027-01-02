/* DeutschSahla — service worker, one per site, root scope
   The site is now three sites: /de/, /en/, /fr/, each carrying only its own data/.
   This one worker serves all three, and every cache name carries the language of the
   URL that filled it, so a page can only ever write into its own language's cache:
   the cache name is derived from the request's own path, never from a stored setting.
   - precaches the chooser and each site's shell, so any of them opens with no connection
   - caches every lesson you open, per language
   - caches audio the first time it is played, and answers byte ranges from the cache
   - never serves a stale build after a deploy: HTML, JS, CSS and data go to the network
     first with cache revalidation, and only fall back to the cache when the network fails
*/
const VERSION = 'v2-6c0f427e8e'; /* seo:stamp */
const ROOT = new URL('./', self.location).pathname; /* /almaniti/ */
/* en and fr are still served if someone has an old link, but they are unlinked and
   noindexed, so their shells are not precached any more: that was en's 445KB
   course.json on every install for pages nobody can reach. */
const LANGS = ['de', 'en', 'fr'];
const PRECACHE_LANGS = ['de'];
const shellName = lang => 'almaniti-shell-' + lang + '-' + VERSION;
const AUDIO = 'almaniti-audio-v2';
const MEDIA = 'almaniti-media-v2';
const KEEP = [AUDIO, MEDIA, shellName('root'), ...PRECACHE_LANGS.map(shellName)];

/* which site a request belongs to, taken from its own path */
function siteOf(pathname) {
  for (const l of LANGS) if (pathname.startsWith(ROOT + l + '/')) return l;
  return 'root';
}

/* shell:start — generated from build/shell/*.json by build/stamp_sw.py; do not edit by hand */
const SHARED = [
  /* core · build/shell/00-core.json */
  './manifest.webmanifest',
  './favicon.ico',
  './assets/css/base.css',
  './assets/css/app.css',
  './assets/css/landing.css',
  './assets/css/cards.css',
  './assets/css/trainer.css',
  './assets/css/speak.css',
  './assets/css/watch.css',
  './assets/css/work.css',
  './assets/css/prerender.css',
  './assets/fonts/fonts.css',
  './assets/js/app.js',
  './assets/js/core.js',
  './assets/js/ui.js',
  './assets/js/data.js',
  './assets/js/meta.js',
  './assets/js/srs.js',
  './assets/js/speak.js',
  './assets/js/words.js',
  './assets/js/listen.js',
  './assets/js/pages/home.js',
  './assets/js/pages/learn.js',
  './assets/js/pages/lesson.js',
  './assets/js/pages/speak.js',
  './assets/js/pages/watch.js',
  './assets/js/pages/work.js',
  './assets/js/pages/study.js',
  './assets/js/pages/exam.js',
  './assets/js/pages/me.js',
  './assets/js/pages/cards.js',
  './assets/js/pages/trainer.js',
  './assets/js/pages/listen.js',
  './assets/js/pages/check.js',
  './assets/js/pages/stories.js',
  './assets/img/icon.svg',
  './assets/img/icon-192.png',
  './assets/img/icon-512.png',
  './assets/img/icon-192-maskable.png',
  './assets/img/icon-512-maskable.png',
  './assets/img/apple-touch-icon.png',
  './assets/js/counter.js',
  './assets/js/support.js',
  './assets/js/wafloat.js',
  './assets/js/iconart.js',
  './assets/js/levelart.js',
  './assets/js/pages/contact.js',
  './assets/js/pages/download.js',
  './assets/js/pages/match.js',
  './assets/js/pages/more.js',
  './assets/js/pages/read.js',
  './assets/js/pages/translate.js',
  './assets/js/pages/write.js',
  /* games · build/shell/10-games.json */
  './assets/css/games.css',
  './assets/js/pages/games.js',
  './assets/js/games/kit.js',
  './assets/js/games/bank.js',
  './assets/js/games/pairs.js',
  './assets/js/games/listen.js',
  './assets/js/games/build.js',
  './assets/js/games/blitz.js',
  './assets/js/games/spell.js',
  './assets/js/games/cloze.js',
  './assets/js/games/memory.js',
  './assets/js/games/dialog.js',
  /* stories · build/shell/30-stories.json */
  './assets/css/stories.css',
  /* road · build/shell/40-road.json */
  './assets/css/road.css',
  './assets/js/spine.js',
  './assets/js/pages/road.js',
  './de/road/index.html',
  /* build · build/shell/build.json */
  './assets/js/metrics.js',
  './assets/js/exercise.js',
  './assets/js/quickstart.js',
  './assets/js/keep.js',
  './assets/js/progress.js',
  './assets/js/pages/quick.js',
  './assets/js/pages/restore.js',
  /* seo.json · build/shell/seo.json */
  './de/start/index.html',
  './de/lessons/index.html',
  './de/grammatik/index.html',
  './de/wortschatz/index.html',
  './de/stories/index.html',
  './de/exam/index.html',
  './de/feed.xml',
  './assets/css/prerender.css',
  './de/exam/a1/index.html',
  './de/exam/a2/index.html',
  './de/exam/b1/index.html',
  './de/exam/b2/index.html',
  './de/exam/c1/index.html',
  './de/lesson/a1-m01-l1/index.html',
  './de/lesson/a1-m01-l2/index.html',
  './de/lesson/a1-m02-l1/index.html',
  './de/lesson/a1-m02-l2/index.html',
  './de/lesson/a1-m03-l1/index.html',
  './de/lesson/a1-m03-l2/index.html',
  './de/lesson/a1-m04-l1/index.html',
  './de/lesson/a1-m04-l2/index.html',
  './de/lesson/a1-m05-l1/index.html',
  './de/lesson/a1-m05-l2/index.html',
  './de/lesson/a1-m06-l1/index.html',
  './de/lesson/a1-m06-l2/index.html',
  './de/lesson/a1-m07-l1/index.html',
  './de/lesson/a1-m07-l2/index.html',
  './de/lesson/a1-m08-l1/index.html',
  './de/lesson/a1-m08-l2/index.html',
  './de/lesson/a1-m09-l1/index.html',
  './de/lesson/a1-m09-l2/index.html',
  './de/lesson/a1-m10-l1/index.html',
  './de/lesson/a1-m10-l2/index.html',
  './de/lesson/a1-m11-l1/index.html',
  './de/lesson/a1-m11-l2/index.html',
  './de/lesson/a1-m12-l1/index.html',
  './de/lesson/a1-m12-l2/index.html',
  './de/lesson/a1-m13-l1/index.html',
  './de/lesson/a1-m13-l2/index.html',
  './de/lesson/a2-m01-l1/index.html',
  './de/lesson/a2-m01-l2/index.html',
  './de/lesson/a2-m02-l1/index.html',
  './de/lesson/a2-m02-l2/index.html',
  './de/lesson/a2-m03-l1/index.html',
  './de/lesson/a2-m03-l2/index.html',
  './de/lesson/a2-m04-l1/index.html',
  './de/lesson/a2-m04-l2/index.html',
  './de/lesson/a2-m05-l1/index.html',
  './de/lesson/a2-m05-l2/index.html',
  './de/lesson/a2-m06-l1/index.html',
  './de/lesson/a2-m06-l2/index.html',
  './de/lesson/a2-m07-l1/index.html',
  './de/lesson/a2-m07-l2/index.html',
  './de/lesson/a2-m08-l1/index.html',
  './de/lesson/a2-m08-l2/index.html',
  './de/lesson/a2-m09-l1/index.html',
  './de/lesson/a2-m09-l2/index.html',
  './de/lesson/a2-m10-l1/index.html',
  './de/lesson/a2-m10-l2/index.html',
  './de/lesson/a2-m11-l1/index.html',
  './de/lesson/a2-m11-l2/index.html',
  './de/lesson/a2-m12-l1/index.html',
  './de/lesson/a2-m12-l2/index.html',
  './de/lesson/a2-m13-l1/index.html',
  './de/lesson/a2-m13-l2/index.html',
  './de/lesson/b1-m01-l1/index.html',
  './de/lesson/b1-m01-l2/index.html',
  './de/lesson/b1-m02-l1/index.html',
  './de/lesson/b1-m02-l2/index.html',
  './de/lesson/b1-m03-l1/index.html',
  './de/lesson/b1-m03-l2/index.html',
  './de/lesson/b1-m04-l1/index.html',
  './de/lesson/b1-m04-l2/index.html',
  './de/lesson/b1-m05-l1/index.html',
  './de/lesson/b1-m05-l2/index.html',
  './de/lesson/b1-m06-l1/index.html',
  './de/lesson/b1-m06-l2/index.html',
  './de/lesson/b1-m07-l1/index.html',
  './de/lesson/b1-m07-l2/index.html',
  './de/lesson/b1-m08-l1/index.html',
  './de/lesson/b1-m08-l2/index.html',
  './de/lesson/b1-m09-l1/index.html',
  './de/lesson/b1-m09-l2/index.html',
  './de/lesson/b1-m10-l1/index.html',
  './de/lesson/b1-m10-l2/index.html',
  './de/lesson/b1-m11-l1/index.html',
  './de/lesson/b1-m11-l2/index.html',
  './de/lesson/b1-m12-l1/index.html',
  './de/lesson/b1-m12-l2/index.html',
  './de/lesson/b1-m13-l1/index.html',
  './de/lesson/b1-m13-l2/index.html',
  './de/lesson/b2-m01-l1/index.html',
  './de/lesson/b2-m01-l2/index.html',
  './de/lesson/b2-m01-l3/index.html',
  './de/lesson/b2-m02-l1/index.html',
  './de/lesson/b2-m02-l2/index.html',
  './de/lesson/b2-m02-l3/index.html',
  './de/lesson/b2-m03-l1/index.html',
  './de/lesson/b2-m03-l2/index.html',
  './de/lesson/b2-m03-l3/index.html',
  './de/lesson/b2-m04-l1/index.html',
  './de/lesson/b2-m04-l2/index.html',
  './de/lesson/b2-m04-l3/index.html',
  './de/lesson/b2-m05-l1/index.html',
  './de/lesson/b2-m05-l2/index.html',
  './de/lesson/b2-m05-l3/index.html',
  './de/lesson/b2-m06-l1/index.html',
  './de/lesson/b2-m06-l2/index.html',
  './de/lesson/b2-m06-l3/index.html',
  './de/lesson/b2-m07-l1/index.html',
  './de/lesson/b2-m07-l2/index.html',
  './de/lesson/b2-m07-l3/index.html',
  './de/lesson/b2-m08-l1/index.html',
  './de/lesson/b2-m08-l2/index.html',
  './de/lesson/b2-m08-l3/index.html',
  './de/lesson/b2-m13-l1/index.html',
  './de/lesson/b2-m13-l2/index.html',
  './de/lesson/c1-m01-l1/index.html',
  './de/lesson/c1-m01-l2/index.html',
  './de/lesson/c1-m02-l1/index.html',
  './de/lesson/c1-m02-l2/index.html',
  './de/lesson/c1-m03-l1/index.html',
  './de/lesson/c1-m03-l2/index.html',
  './de/lesson/c1-m04-l1/index.html',
  './de/lesson/c1-m04-l2/index.html',
  './de/lesson/c1-m05-l1/index.html',
  './de/lesson/c1-m05-l2/index.html',
  './de/lesson/c1-m06-l1/index.html',
  './de/lesson/c1-m06-l2/index.html',
  './de/lesson/c1-m07-l1/index.html',
  './de/lesson/c1-m07-l2/index.html',
  './de/lesson/c1-m08-l1/index.html',
  './de/lesson/c1-m08-l2/index.html',
  './de/lesson/c1-m09-l1/index.html',
  './de/lesson/c1-m09-l2/index.html',
  './de/lesson/c1-m10-l1/index.html',
  './de/lesson/c1-m10-l2/index.html',
  './de/lesson/c1-m11-l1/index.html',
  './de/lesson/c1-m11-l2/index.html',
  './de/lesson/c1-m12-l1/index.html',
  './de/lesson/c1-m12-l2/index.html',
  './de/lesson/c1-m13-l1/index.html',
  './de/lesson/c1-m13-l2/index.html',
  './de/story/das-fenster/index.html',
  './de/story/das-paket/index.html',
  './de/story/der-brief-der-nie-ankam/index.html',
  './de/story/der-eistee/index.html',
  './de/story/der-falsche-koffer/index.html',
  './de/story/der-handschuh-im-schnee/index.html',
  './de/story/der-hund/index.html',
  './de/story/der-kiosk-am-bahnhof/index.html',
  './de/story/der-letzte-zug/index.html',
  './de/story/der-mann-der-die-uhren-reparierte/index.html',
  './de/story/der-markt-am-samstag/index.html',
  './de/story/der-morgenkaffee/index.html',
  './de/story/der-regenschirm/index.html',
  './de/story/der-schluessel/index.html',
  './de/story/der-umzug/index.html',
  './de/story/die-erste-schicht/index.html',
  './de/story/die-fahrkarte/index.html',
  './de/story/die-frau-im-dritten-stock/index.html',
  './de/story/die-katze-im-hof/index.html',
  './de/story/die-muendliche-pruefung/index.html',
  './de/story/die-suppe-fuer-herrn-krause/index.html',
  './de/story/die-torte/index.html',
  './de/story/die-waesche-auf-dem-dach/index.html',
  './de/story/im-bus/index.html',
  './de/story/omas-rezept/index.html',
  './de/wortschatz/a/index.html',
  './de/wortschatz/b/index.html',
  './de/wortschatz/d/index.html',
  './de/wortschatz/e/index.html',
  './de/wortschatz/f/index.html',
  './de/wortschatz/g/index.html',
  './de/wortschatz/h/index.html',
  './de/wortschatz/k/index.html',
  './de/wortschatz/l/index.html',
  './de/wortschatz/m/index.html',
  './de/wortschatz/n/index.html',
  './de/wortschatz/p/index.html',
  './de/wortschatz/r/index.html',
  './de/wortschatz/s/index.html',
  './de/wortschatz/t/index.html',
  './de/wortschatz/u/index.html',
  './de/wortschatz/v/index.html',
  './de/wortschatz/w/index.html',
  './de/wortschatz/z/index.html',
  './sitemap.xml'
];
/* shell:end */

/* what each site precaches on top of the shared shell: only its own data */
/* only what the first screen needs. The dictionary, the exams, the stories, the
   trainer and the audio manifest are megabytes a visitor has not asked for yet;
   they are cached the first time they are actually opened (see the fetch handler),
   which is exactly what the download page promises: offline for what you opened. */
const PER_SITE = ['index.html', 'manifest.webmanifest', 'data/site.json', 'data/course.json', 'data/stats.json'];

const PRECACHE = [
  './',
  './index.html',
  ...SHARED,
  ...PRECACHE_LANGS.flatMap(l => PER_SITE.map(f => './' + l + '/' + f))
];



self.addEventListener('install', e => {
  e.waitUntil((async () => {
    // every URL goes into the cache of the site its own path belongs to; a 404 cannot sink the install
    const jobs = PRECACHE.map(async url => {
      const name = shellName(siteOf(new URL(url, self.location).pathname));
      const cache = await caches.open(name);
      return cache.add(new Request(url, { cache: 'reload' }));
    });
    await Promise.allSettled(jobs);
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
    /* the network will still answer, just later than our patience: a slow file must
       arrive late, never turn into a 504 page for the learner */
    return fresh;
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

  const site = siteOf(url.pathname);
  const SHELL = shellName(site);

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        return await networkFirst(req, SHELL, 3500);
      } catch (err) {
        const cache = await caches.open(SHELL);
        const fallback = site === 'root' ? './index.html' : './' + site + '/index.html';
        const hit = (await cache.match(req, { ignoreVary: true })) || (await cache.match(fallback));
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
