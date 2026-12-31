# DeutschSahla — discovery and install patch

Drop-in patch for `moussamenhou/almaniti` (GitHub Pages, static, Arabic RTL, hash-routed SPA).
Nothing here touches `data/lessons`, the German content, or the app's existing CSS. The only
existing files changed are `index.html` (head only), `manifest.webmanifest`, `sw.js` and a 4-line
edit in `assets/js/app.js`.

Site: https://moussamenhou.github.io/deutschsahla/
Everything in this patch assumes that base path. If the repo is ever renamed, change `PROD_BASE`
in `build/seo_pages.py` and rerun it.

---

## 1. Install

Copy the files in the zip into the repo, keeping the paths. Then:

```bash
python3 build/seo_pages.py     # regenerates the static pages, sitemap, JSON-LD, SW version stamp
git add -A && git commit -m "SEO + installable PWA"
git push
```

`build/seo_pages.py` only reads `data/*.json`. Run it again after any change to a shell file
(`index.html`, `assets/css/*`, `assets/js/*`, `manifest.webmanifest`): it re-stamps the service
worker with a hash of the shell, which is what gives a deploy a fresh cache.

Files in the patch:

| File | New/changed | Why |
| --- | --- | --- |
| `index.html` | changed (head + JSON-LD block) | title, description, canonical, robots, OG/Twitter, icons, manifest, JSON-LD graph |
| `assets/js/meta.js` | new | per-view title/description/canonical/OG for every route |
| `assets/js/app.js` | changed (4 lines) | imports `applyMeta`, calls it per route, registers the SW with `updateViaCache:'none'` |
| `manifest.webmanifest` | changed | real icons, maskable icons, screenshots, shortcuts, description, id/scope |
| `sw.js` | changed | offline shell, cached lessons, cached audio with byte ranges, no-stale-build strategy |
| `assets/img/icon-192.png` `icon-512.png` `icon-192-maskable.png` `icon-512-maskable.png` `apple-touch-icon.png` `favicon-16.png` `favicon-32.png` `favicon-48.png` `favicon.ico` | new | the icon set the manifest and `<head>` point at (the old `icon-192.png`/`icon-512.png` did not exist: 404) |
| `assets/img/og-cover.png` | new | 1200×630 social card, built from the app's own colours, logo and wording |
| `assets/img/screenshots/` | new | manifest screenshots (1080×1920 ×2, 1920×1080 ×1) |
| `assets/css/prerender.css` | new | styles for the generated pages only; the app never loads it |
| `learn/index.html`, `learn/a1|a2|b1|b2/index.html`, `exam/index.html` | new (generated) | real, crawlable pages for the routes that carry search intent |
| `sitemap.xml`, `robots.txt` | new (generated) | |
| `build/seo_pages.py` | new | generator for the pages above + JSON-LD + SW stamp |
| `build/pwa_assets.mjs` | new | generator for the icons and the cover (needs node + puppeteer-core + Chrome; output is committed, so you never have to run it) |
| `SHA256SUMS.txt` / `SHA256SUMS.json` | new | sha256 per file in this patch |

The `app.js` diff, in case the design workshop is editing the same file:

```diff
 import {progressPage,planPage,placementPage,premiumPage,certPage,sourcesPage} from './pages/me.js';
+import {applyMeta} from './meta.js';
@@
   const path=hash.split('?')[0];
+  applyMeta(path);
@@
-  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
+  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{}));
```

---

## 2. Discovery — what search engines can and cannot see

### The structural problem

The app is one document (`index.html`) and every view lives after the `#`. A fragment is not a URL
to a crawler: `/#/learn/a1` is the same URL as `/`. So before this patch the site had exactly one
indexable URL, with one title and one description, and no content in the HTML — the whole page is
built by JavaScript after load.

### What this patch fixes without a rewrite

1. **Real pages at real paths** for the routes that carry the search intent:
   - `/learn/` — the whole path, A1 → B2, with counts pulled from `data/course.json`
   - `/learn/a1/` … `/learn/b2/` — one page per level: outline, every module, every lesson title
     and its German phrase, the level's numbers, and a link into the app
   - `/exam/` — the four telc mock exams with their parts, minutes, points and pass mark

   These are generated HTML with real text: they render with JavaScript off, they can be
   canonicalised, sitemapped and shared. Each one carries its own `<title>`, description,
   canonical, OG/Twitter card, JSON-LD `Course` (level pages) or `ItemList` of `LearningResource`
   (exam page), and a `BreadcrumbList`.

2. **`index.html`** — a title and description written for the queries people actually type
   (Arabic: تعلّم الألمانية بالعربية، من الصفر، تحضير telc، A1 إلى B2; German terms appear in the
   generated pages: "Deutsch A1 für Arabischsprachige", "telc Prüfungstraining"), plus
   `robots` (`index,follow,max-image-preview:large`), canonical, the full Open Graph and
   `summary_large_image` Twitter set, favicons, apple-touch-icon, and a JSON-LD graph:
   `WebSite` + `EducationalOrganization` + `Course` with `hasPart` for the four levels,
   `offers` at 0 MAD, `hasCourseInstance` online, `teaches`, `educationalLevel`.

3. **Per-view metadata in the app** (`assets/js/meta.js`) — every route now sets its own title,
   description, canonical, `og:*` and `twitter:*` (level routes read their numbers from
   `data/course.json`; lesson routes read the lesson title). This is what the tab, the bookmark and
   a shared in-app link show. It is not what a crawler indexes.

4. **`sitemap.xml`** (7 URLs) and **`robots.txt`** with the sitemap line.

### What remains invisible, and why

- **The hash routes themselves.** `/#/learn/a1`, `/#/dict`, `/#/lesson/…` are not separate URLs.
  Google strips the fragment, so it can only ever see the document at `/`. No amount of metadata
  changes that; it needs routing without `#` (History API) plus a 404 fallback, which is a rewrite
  and out of scope here.
- **In-app content that only exists after JavaScript runs**: the dictionary (817 words), the
  vocabulary cards, exam questions, progress, the placement test. Google does render JavaScript, so
  the home view is seen in its rendered form, but there is no per-item URL to rank, and the data
  arrives as `fetch()` of JSON files, which is weaker evidence than HTML.
- **Individual lessons.** There are 96 of them; they are not given their own pages here on purpose
  (96 near-identical pages that duplicate the app's own content invites thin-content problems, and
  the level pages already answer the queries). If you want them later, the generator is one flag
  away: add a loop over `data/lessons/*.json` in `build/seo_pages.py` and list them in the sitemap.
- **Language alternates.** There is no German-language version of the pages, so there is no
  `hreflang` pair. German queries are served by German sentences inside the Arabic pages, which is
  honest but will not outrank German-language sites.
- **Ranking.** This patch makes the site indexable and legible. It does not buy rankings. Expect
  days to weeks before the new URLs are indexed, longer for the competitive queries
  ("تعلم الألمانية", "telc B1").

### After you deploy

1. Google Search Console → add the property, verify (the repo is already yours on GitHub, so the
   HTML-file or DNS method both work), submit `sitemap.xml`.
2. Bing Webmaster Tools → same sitemap.
3. Rich Results Test on `/learn/a1/` and `/` — the `Course` graph should validate with no errors.
4. Card validators: Telegram, WhatsApp and Facebook debuggers, on `/` — they should show
   `og-cover.png`. (Telegram caches aggressively; add `?v=2` to the URL when you re-test.)
5. Ask Google to re-index `/` once.

---

## 3. Install — what changed and why

The manifest and a service worker already existed. Neither worked:

- `manifest.webmanifest` pointed at `assets/img/icon-192.png` and `icon-512.png`, and **those files
  did not exist** (404). Chrome will not offer an install without a real 192 and 512 icon, so the
  app was never installable.
- `start_url` was `./`, which is right, but there was no `id`, no maskable icon, no screenshots and
  no shortcuts, so even a forced install got a generic tile.
- `sw.js` was network-first for everything with a single cache name. It worked online and degraded
  offline, but it re-downloaded all audio after every deploy, and it could not answer the byte-range
  requests an `<audio>` element sends, so cached audio was unreliable offline.

### The manifest now

`name` / `short_name` (DeutschSahla), `description`, `lang: ar`, `dir: rtl`, `id` and `scope` `./`,
`start_url` `./`, `display: standalone` (+ `minimal-ui` fallback), `background_color` /
`theme_color` `#0A1730`, `categories`, five icons (192/512 `any`, 192/512 `maskable` with the
artwork inside the 80 % safe zone, plus the SVG), three screenshots (`narrow` ×2, `wide` ×1) and
three shortcuts (المسار، البطاقات، الامتحان).

Icons and the social cover are generated from the app's own `assets/img/icon.svg`, colours
(`#0A1730`, `#D8A62B`, `#F5F1E6`) and fonts, by `build/pwa_assets.mjs`.

### The service worker now

- **Versioned caches.** `almaniti-shell-<version>` (precached shell + static pages, dropped on
  activate), `almaniti-audio-v1` (kept across deploys, so a lesson you already played stays
  offline), `almaniti-media-v1` (fonts, icons, images).
- **Precache at install** with `cache:'reload'` (bypasses the HTTP cache), one URL at a time with
  `allSettled`, so a single 404 cannot sink the install; `skipWaiting` + `clients.claim`, so a
  deploy takes over on the next navigation.
- **Audio**: the first play fetches the whole file, stores it, and then answers the `<audio>`
  element's `Range` requests with a hand-built `206` slice (`content-range`, `accept-ranges`). This
  is the part that makes offline audio actually work in Chrome and Safari.
- **Lessons**: `data/lessons/*.json` are network-first, cached on first open — so every lesson you
  visit works offline, without precaching 96 files.
- **No stale build.** This is the bug I found and fixed while testing, and it is worth knowing
  about: with a plain network-first worker, a deploy still did not reach the user. The worker
  returned the fresh CSS, but it passed the server's `cache-control: max-age=600` through, so the
  renderer kept its own copy and served it on the next load **without asking the worker or the
  network** — ten minutes of old CSS after a deploy, and a real mismatch between new HTML and old
  assets. Two changes fix it: the worker fetches with `cache:'reload'` (never a revalidated copy)
  and returns responses with `cache-control: no-store` (the worker owns caching, not the browser).
  Verified by deploying four different CSS files in a row and reloading after each: every change
  appeared on the first reload (see §5).

Offline, what works: the app opens, the shell and fonts render, the four static pages open, the
course outline, dictionary, exams and placement test are there (they are precached), every lesson
you have opened opens, and audio you have played plays — including seek, because of the range
handling. What does not work: audio you never played, and lessons you never opened (they need one
online visit first). That is the honest tradeoff of not shipping 37 MB of audio in the precache.

---

## 4. Measurements — first load on a throttled phone

Chrome 159, CDP network emulation 1.6 Mbps down / 750 kbps up / 150 ms RTT, 4× CPU slowdown,
412×823 at 1.75 DPR, empty cache, served with gzip like GitHub Pages.

| | before | after |
| --- | --- | --- |
| bytes over the wire | **216 KB** | **220 KB** |
| requests | 76 | 77 |
| first paint | 496 ms | 512 ms |
| app rendered (first content in `#app`) | 2634 ms | 2609 ms |
| DOMContentLoaded | 1096 ms | 1180 ms |
| load event | 1209 ms | 1213 ms |
| main-thread long tasks (blocking ms) | 214 ms | 201 ms |

So: **+4 KB, +1 request, no measurable time change.** The +4 KB is the bigger `<head>` (+1.3 KB of
metadata and JSON-LD), the manifest (+0.5 KB), the favicon (+1.7 KB). The cover image, the manifest
screenshots and the icons above 192 px are never requested by the page.

Where the first load actually goes, unchanged by this patch: `data/audio.json` 46 KB, two Cairo
fonts 63 KB, `data/exams.json` 24 KB, `data/dict.json` 14 KB, the JS modules 44 KB. If you want a
faster first paint later, that is the list to attack (audio.json is loaded on startup by
`core.js` and is only needed when the user taps play; splitting it per level would cut ~40 KB).

---

## 5. Verification log

Everything below was run against a local server that serves the repo at `/almaniti/` with GitHub
Pages-style headers (gzip, `max-age=600`), in Chrome 159 over CDP.

| Check | Result |
| --- | --- |
| manifest parses | `Page.getAppManifest` → `errors: []`, name `DeutschSahla — تعلّم الألمانية من A1 إلى B2` |
| installability | `Page.getInstallabilityErrors` → `[]` (no errors) |
| every icon resolves | 192 / 512 / 192-maskable / 512-maskable / svg → all `200` |
| service worker | active, scope `/almaniti/`, 63 URLs precached |
| lesson online | `#/lesson/a1-m01-l1` renders, title `السلام والتعريف بالاسم — درس ألمانية A1` |
| audio cached on play | 1 file in `almaniti-audio-v1` after one tap |
| **offline: reload** | app opens, background `rgb(250,248,242)` (CSS applied), lesson content present, `navigator.onLine === false` |
| **offline: lesson** | vocabulary and audio buttons present from cache |
| **offline: audio** | `fetch` → `200 audio/mpeg`; `<audio>` → `canplaythrough` |
| **offline: seek** | `Range: bytes=0-1023` → `206`, `content-range: bytes 0-1023/8205`, 1024 bytes |
| **no stale build** | four CSS deploys in a row, each visible on the first reload (was: invisible for 10 min before the `no-store` fix) |
| static pages | `/learn/`, `/learn/a1|a2|b1|b2/`, `/exam/` render with JS off, own title/canonical/JSON-LD |

**Not done, and worth doing once on a phone:** a real home-screen install. This environment has no
installable Chrome UI and this Chrome build exposes no `PWA.install` CDP domain, so the install was
verified through installability (manifest parse, no installability errors, icons resolving, SW
active) rather than by tapping Install. On a phone: open the site, menu → "Install app" / "Add to
Home Screen", confirm the launcher shows the navy/gold A tile and the name DeutschSahla, then turn on
airplane mode and open a lesson you have already visited.

---

## 6. Regenerating

```bash
python3 build/seo_pages.py                    # pages, sitemap, robots, index.html JSON-LD, SW stamp
python3 build/seo_pages.py --base http://localhost:8101/ --out /tmp/preview   # local preview
node build/pwa_assets.mjs                     # icons + cover (needs puppeteer-core + Chrome)
```

`build/seo_pages.py` writes between the `<!-- seo:jsonld:start -->` / `<!-- seo:jsonld:end -->`
markers in `index.html` and rewrites the one `const VERSION = '…'; /* seo:stamp */` line in `sw.js`.
It touches nothing else. If you edit the `<head>` by hand, keep the markers.

Bump `almaniti-audio-v1` / `almaniti-media-v1` only if the audio files themselves change.
