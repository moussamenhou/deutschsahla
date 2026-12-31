# SEO delta — what makes the 130 lessons, the films and the dictionary findable

Companion to `README-INTEGRATOR.md` and `build/seo_pages.py`. This delta does not touch the
app's JS, the German content, or the existing generated pages' copy. It adds pages, and it
rewrites the sitemap so the pages are advertised.

## Run order

```bash
python3 build/seo_pages.py       # the ten pages that already existed
python3 build/seo_lessons.py     # this delta: pages, sitemap, nav, static home block
python3 build/gate_delta.py --dir .
```

`build/seo_lessons.py` is idempotent: run it as often as you like. It reads only
`de/data/*.json`, and it is the last writer of `sitemap.xml`.

## What it writes

| Path | Count | Why |
| --- | --- | --- |
| `de/start/` | 1 | the A1 30-day plan, built from the real module order. Targets the biggest query ("تعلّم الألمانية من الصفر") with something no competitor has: a schedule that links every lesson |
| `de/lessons/` | 1 | every lesson with its real title, level, minutes, grouped by level and module |
| `de/lesson/<id>/` | 130 | one page per lesson: goals, vocabulary with plural and example, the grammar rule with its table, the dialogue, every exercise with its answer and the reason |
| `de/grammatik/` | 1 | the 130 grammar topics by level, each pointing at the lesson that teaches it |
| `de/wortschatz/` | 1 | dictionary hub, one letter per link |
| `de/wortschatz/<l>/` | 19 | the words under a letter, each pointing at the lesson that teaches it. Only letters with 30 words or more get a page; the five thin ones (c, j, o, q, i) have their 57 words printed on the hub, because a page whose whole content is four words is a shell |
| `de/stories/` | 1 | the 25 films |
| `de/story/<slug>/` | 25 | one page per film with its full German transcript and a VideoObject |
| `de/exam/<level>/` | 5 | one page per telc mock: parts, minutes, points, pass mark, FAQ |
| `de/feed.xml` | 1 | RSS for the films, so a new one is discoverable the day it lands |

Structured data: `LearningResource` + `BreadcrumbList` on each lesson, `VideoObject` on each
film, `DefinedTermSet` on each letter page, `HowTo` on the plan, `FAQPage` on each exam page,
`CollectionPage`/`ItemList` on the hubs. Each lesson's `LearningResource.isPartOf` points at
the `Course` node the level page already publishes, so the graph is one graph.

## What it changes in existing files

- `sitemap.xml` — regenerated, 10 URLs to 194.
- `de/index.html` — a readable, linked block inside `<div id="app">`. The shell ships an empty
  `#app`, so a crawler that does not run the app sees a blank page at the site's strongest URL.
  The app replaces the block on its first render; the splash covers it until then, so no one sees it.
- `de/learn/*/index.html`, `de/learn/index.html`, `de/exam/index.html`, `de/guides/*/index.html` —
  the section nav (`lessons`, `grammatik`, `wortschatz`, `stories`) and, on the level pages only,
  lesson links repointed from `#/lesson/<id>` to the real `lesson/<id>/` pages.
- `assets/css/prerender.css` — styles for the new page types, plus two variables that were
  referenced but never defined (`--gold-ink`, `--paper-2`), so the guide pages' link colour and
  table header background now actually apply.
- `assets/js/meta.js` — one function, `staticFor()`, and two lines that use it: every app view
  that has a generated static page now declares that page as its canonical. See below.
- `build/shell/seo.json` — new. A plain JSON list of the paths this workshop owns, for
  `build/stamp_sw.py` to union into the worker's static SHELL. See below.

**Not touched:** `sw.js` and `build/seo_pages.py`. The worker's version stamp and its SHELL are
`build/stamp_sw.py`'s job at land time, not this delta's. `sitemap.xml` is still written here,
because this script is its last writer and nobody else writes it.

## build/shell/seo.json: what this workshop owns

`build/seo_lessons.py` writes it on every run, from the same dict it just wrote to disk, so it
cannot drift from the files it describes. It is a **plain JSON array of path strings**, relative
to the site root, 188 entries, hubs first:

```json
["de/start/index.html", "de/lessons/index.html", "de/grammatik/index.html",
 "de/wortschatz/index.html", "de/stories/index.html", "de/exam/index.html",
 "de/feed.xml", "assets/css/prerender.css", "de/exam/a1/index.html", "…"]
```

Everything this script writes is in the list, not only the hubs, because the app promises to
work with no connection and the failure this manifest prevents is a page that is correct,
exists, and never reaches the shell. They are text pages of about 25 KB that gzip to a few KB
each. The eight hubs come first, so a lander that wants a lighter install can slice a prefix
rather than filter.

`build/stamp_sw.py` unions this into the worker's static list and restamps VERSION. This delta
does not touch `sw.js`, does not touch `build/seo_pages.py`, and never restamps.

## One address per lesson (the deconfliction)

The app is one document at `/de/` with hash routes. A fragment is not a URL a search engine
indexes, so the app lesson was never a second address; but the app was declaring
`canonical = /de/` for every lesson view, which pointed the wrong way once static lesson pages
existed. `staticFor()` fixes that: `/lesson/<id>` → `/de/lesson/<id>/`, `/watch/<id>` →
`/de/story/<id>/`, `/learn/<level>` → `/de/learn/<level>/`, `/exam/telc-<level>` →
`/de/exam/<level>/`, `/dict` → `/de/wortschatz/`, `/stories` and `/watch` → `/de/stories/`.

Result: one indexable address per lesson, and the app agrees with the static page about which
one it is. The static page is the document; the app is the experience behind the button.

## Chrome on a phone: one nav row, not two

Hub pages (`start`, `lessons`, `grammatik`, `wortschatz`, `stories`, `exam`, `learn` and the
levels) carry the section nav under the breadcrumb, because there it is the only way across
sections. Leaf pages (a lesson, a film, an exam level) put the same nav at the **bottom**:
the breadcrumb already says where you are, and two stacked rows before the first line of
content is a lot of chrome on a 390px screen. The links still exist for a crawler.

## Verification tags, when he sends them

Prepared as one command, not an investigation. `--google-verification` and
`--bing-verification` take the `content` value from his tag and write the tag into both the
Pages root `index.html` (which a URL-prefix property is verified against) and `de/index.html`,
replacing an older one if present:

```bash
python3 build/seo_lessons.py --google-verification 'THE_CONTENT_VALUE'
python3 build/seo_lessons.py --bing-verification 'THE_CONTENT_VALUE'
```

The steps he follows are in `HIS-STEPS.md` at the repo root.

## If `de/index.html` is overwritten

The build workshop edits the same site, and `de/index.html` is the file most likely to be
touched by both. The insert is a single `<section id="seo-home">` block inside `<div id="app">`,
and `inject_home()` skips it when it is already there, so re-running `build/seo_lessons.py`
re-applies it without duplicating it. Assume it gets overwritten at least once: after any
regeneration of that file, run `python3 build/seo_lessons.py` again and check the run prints
`de/index.html static block: inserted`.

## Not in this delta, on purpose

- No new marketing copy. Every page is built from data that already existed.
- No per-word dictionary pages. 1.307 words is 1.307 pages, and the dictionary already answers
  the query at the letter level. `germanhof.com` runs 5.101 per-word pages; that is a decision
  for later, with its own risk.
- Nothing about Search Console, Bing, or a custom domain: all three need his account or his money.
