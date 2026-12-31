# «الطريق» — the spine delta

The road to Germany becomes the structure of DeutschSahla instead of a slogan on it.
Five stages, each one linked to the thing that actually does it:

| | stage | what carries it |
|---|---|---|
| 01 | تعلّم الألمانية | `/de/learn` — 130 lessons, films, stories, games, dictionary, plan |
| 02 | أثبت المستوى | `/de/exam` (5 timed telc mock papers), `/de/placement`, the two guides |
| 03 | ابنِ الملف | Bewerbung Sahla (CV free, letter 50 DH) and Sahla (letter matched to a real job ad) |
| 04 | تحضّر المقابلة | Sahla: 33 interview questions, model German answers, practice with measured feedback |
| 05 | توصل وتخدم | `/de/work` (Ausbildung, Wege, Firmen, Leben) and the visa guide |

Sahla and Bewerbung Sahla were orphan sites. They are stages 03 and 04 now, explained in
Darija, with the price said out loud.

## Files

**New, no collision with anything on the stack:**

| path | what |
|---|---|
| `assets/js/spine.js` | the five stages as data: what you can do in each, what it unlocks, the links, the honesty note, and every requirement with its source URL and check date. Also the level table. |
| `assets/js/pages/road.js` | one renderer, three uses: `roadIndex` (`#/road`), `stagePage` (`#/road/<stage>`), and `roadRows()` / `levelReasons()` which the landing imports. |
| `assets/css/road.css` | new stylesheet, loaded after `landing.css`. Redefines no existing class. |
| `build/patch_spine.py` | the edits below, with an assertion on every anchor. Run it on a clean tree: it fails loudly rather than writing a file that half-matches. |

**Edits, all through `build/patch_spine.py`:**

| file | the edit | anchor |
|---|---|---|
| `assets/js/app.js` | one import, two routes | after `import home from './pages/home.js';` and after `[/^\/?$/,home],` |
| `assets/js/ui.js` | `'road'` added to `MORE_IDS` only. NAV, topbar, tabbar and `shell` untouched. | the `MORE_IDS` array |
| `assets/js/meta.js` | `OTHER.road` so the tab title and shared card are honest on the new routes | `const OTHER = {` |
| `de/index.html`, `en/index.html`, `fr/index.html` | one `<link>` for `road.css` | the `landing.css` link |
| `assets/js/pages/home.js` | the hero copy, the rail, one nav link, the steps section replaced by the five stages, the level-reason table, the demo panel moved into «جرّب الآن», one footer link | see below |
| `build/seo_lessons.py` | the `HOME_BLOCK` literal only — the static block a crawler and a no-JS visitor read | `HOME_BLOCK = '''` |
| `build/shell/40-road.json` | new sixth manifest: `road.css`, `spine.js`, `pages/road.js` | — |

`en` and `fr` get the stylesheet because the route table is shared: a visitor on those
sites can reach `#/road`, and it must not render unstyled. Only `/de/` links to it.

## What the integrator still has to do

1. **Run `python3 build/stamp_sw.py` once.** The sixth manifest is in
   (`build/shell/40-road.json`) and the generator is proven: 263 shell files from 6
   manifests. The delta deliberately carries no `sw.js` and no `VERSION` line, so
   `--check` reports stale until that command runs — which is the lander's normal step.
2. **The prerender list**, if `#/road` should have a static URL. I did not touch
   `build/seo_pages.py` or `build/seo_lessons.py`.
3. **The sitemap**, same reason. I did not touch `sitemap.xml`.

## The landing is two files, and both had to change

`build/seo_lessons.py` owns the static block inside `#app` in `de/index.html`: the h1, one
paragraph, a list and the level pills that a crawler and a no-JS visitor read. The moment
JavaScript runs, `app.js` replaces that block with what `pages/home.js` returns. Two
different sentences for one page.

So both changed, and they were compared side by side afterwards:

- static h1: «تعلّم الألمانية بالعربية، والطريق كامل حتى العمل في ألمانيا»
- visible h1: «من «بغيت نتعلم الألمانية» حتى «وصلت لألمانيا وخدمت»»

Different words for different readers, same five stages in the same order, and the same
sentence under both: this is not just a German course. The static block also keeps every
internal link the old one had (start, lessons, grammar, dictionary, stories), because
dropping them would have cost those pages their link from the home page.

`inject_home()` returns `already` when the block is present, so the template alone would
not have updated a served file: `de/index.html` is replaced in the same patch, with the
counts read out of the block that was there.

## Kept on purpose

- `quickStartHTML` and `mountQuickStart` in the hero: the build workshop's front door,
  which opens the lesson the reader is actually on. The road sits above it, not instead.
- The four-skill strip. It moves below the road door and stays: the skills were asked for
  by name, and the hero's lead got shorter instead.
- `sw.js` is not in this delta. The manifest is. `python3 build/stamp_sw.py` unions it and
  restamps; the lander runs that, as it always does.

## The honesty ledger

Every requirement on these pages was read from an official page on **31 December 2026**,
and the page prints the source and the date next to the claim.

| claim | source |
|---|---|
| Ausbildung visa: **B1 minimum**; certificate from Goethe, telc, ÖSD, TestDaF (B2+) or ECL; **not older than 12 months** at application; lower level allowed if a language course precedes the training; **1.048 €/month brutto** funding | [German Embassy Rabat — vocational training visa](https://rabat.diplo.de/ma-de/service/05-visaeinreise/2714734-2714734) |
| Spouse reunification: **A1**, certificate from an ALTE-certified provider with an office in Morocco — currently Goethe and ÖSD | [German Embassy Rabat — spousal reunification](https://rabat.diplo.de/ma-de/service/visa/2597582-2597582) |
| Chancenkarte: **A1 German or B2 English** minimum, **6 points**, **1.091 €/month** (2026); language points B2=3, B1=2, A2=1 | [Bundesagentur für Arbeit — Die Chancenkarte (§ 20a)](https://www.arbeitsagentur.de/vor-ort/zav/working-and-living-in-germany/newsletter-iss/02-2026/chancenkarte) |

**Left out, not softened.** The level table has no C1 row. No official page we read
requires C1 for any of those three routes, so there is no row claiming one. The course
still goes to C1; only the visa reason for it is unsourced, so it is absent.

**Said out loud, not buried.** Stage 03 carries «فيه جزء مؤدى», not «مجاني». The CV is
free; the letter is 50 DH once. A visitor who finds that out after building the file is a
visitor who was misled.

**Nothing invented.** No student numbers, no testimonials, no accredited certificate, no
visa promise. Stage 02 says in its own note that DeutschSahla gives no certificate and
that the real one comes only from a recognised exam centre. Stage 05 says the decision is
the embassy's and the employer's, not a website's.

## Verify it

```bash
python3 -m http.server 8137          # from the repo root
# /de/#/road            the road
# /de/#/road/learn      a stage, with the level table
# /de/#/road/file       a stage with a paid part, said out loud
```

Checked at 390 and 1440: the road page, a stage page, and the existing landing, level
page and exam centre (no regression from the route, nav or stylesheet edits).

---

# The static road page (`de/road/`)

`#/road` is a hash route, so the page that makes the argument was the one page a crawler
could not see. `de/road/index.html` is the same road, server-rendered.

| path | what |
|---|---|
| `build/road_data.py` | reads the five stages, the levels, the sources and the check date out of `assets/js/spine.js`. Strict: it raises rather than returning a partial list. |
| `build/seo_pages.py` | `road_page()` builds the page from that data with the same `head()`/`chrome_top()`/`chrome_bottom()` the other generated pages use; `main()` writes `de/road/index.html`. |
| `build/seo_lessons.py` | one line: `de/road/` in the sitemap paths. `seo_lessons` owns the final sitemap, so the path belongs there. |
| `build/check_road.py` | the drift guard. |
| `build/shell/40-road.json` | `de/road/index.html` added, so the worker carries it. |

## The guard is not optional

```bash
python3 build/check_road.py
```

It fails when the page and `spine.js` disagree about the five stage ids, their order, their
titles, their numbers, the first thing each unlocks, any cited source, the check date, or
when the page carries a certificate or visa claim the app does not make. Two copies of the
same five stages that disagree is worse than no static page, because the wrong one is the
one a stranger reads first.

## Regenerating

```bash
python3 build/seo_pages.py       # writes de/road/index.html with the other generated pages
python3 build/seo_lessons.py     # sitemap + the section nav on every generated page
python3 build/check_road.py      # must pass before this goes anywhere
python3 build/stamp_sw.py        # the worker: 264 shell files, 6 manifests
```

`seo_pages.py` alone does not reproduce the tree: `seo_lessons.py` runs after it and adds
the section nav and repoints the lesson links. That was measured, not assumed — running
both stages against the tip reproduces all 13 of `seo_pages.py`'s HTML pages byte for byte.
