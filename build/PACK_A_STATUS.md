# Pack A — interface copy to Fusha

## Handover gate (required, every delta)

    python3 build/gate_delta.py <delta.zip>        # or: --dir /workspace/almaniti
    # gate: N js parsed, M json parsed, 0 failures

node --check on every .js and a JSON load on every .json, inside the zip that is about to
leave. It caught nothing in the split delta (that one had a duplicate const, found by
opening the site instead), so it is now part of the checklist and the delta message says
it passed.

## Structure and copy stay in separate deltas

The split delta carried two copy fixes (the learn.js heading logic and the French A1
description) inside a structural change, and both files are being rewritten by the content
packs right now. From here: a structural delta touches structure only, a copy delta touches
copy only, so a copy regression never forces a structural rollback.

Method: read every string, not just the flagged ones. Rewrite in place, file by file,
exact-string replacement. No blanket token substitution: غير/باش/حتى/شي/من are MSA too.

Source list: build/ui_strings.json — 676 distinct Arabic strings in assets/js, with
occurrence counts and the files each appears in. Regenerate with the snippet in the run
notes if the shell changes.

Rules: licence and source lines keep their meaning exactly; missing-content notices stay
honest and say so in Fusha; German/English/French lesson content is untouched; counts are
never invented.

## Progress

assets/js: all 25 modules at zero on build/darija_count.py AND on the read for
non-marker Darija (اللي، بغيت، خاصك، عندو، حيت، هادو، فهاد، منين، مورا، والو،
كتبتي، سمعتي، عرفتي، ولات، بحال، كيبقى، كيتسجل). 18 routes render with no console
errors. Gate: 30 js + 131 json, 0 failures.

- [x] assets/js/ui.js — nav, tabbar, theme labels, the French "not yet in French" notices,
      XP tooltip. 0 Darija markers left.
- [x] assets/js/meta.js — page titles, descriptions, level copy, home/OG tags. "من A1 إلى C1" throughout.
- [x] build/seo_pages.py — text nodes rewritten; de/learn, de/learn/a1…c1, de/exam, fr/learn regenerated
- [x] the Arabic in de/index.html, en/index.html, fr/index.html, index.html (chooser); each site's title now names its own language

Done in this run, outside the pack: the three false claims about the language of
instruction (fr and en course descriptions, me.js French provenance line) and the
"من A1 +" fragment in learn.js.

## State at handover

- assets/js: 0 on build/darija_count.py, and read for the words the counter cannot see.
- 18 app routes + chooser + prerendered page families verified in headless Chrome, 0 console errors.
- Delta sent: almaniti-delta-fusha-ui.zip, sha256 69138af951ecff2c5bf591734ef494c67da291caf873c6eee9f787bad2b990b2,
  48 files, gate 30 js / 0 json / 0 failures.
- Left, and not mine: the content packs (de/data/lessons, en/data, fr/data plus prose). Known Darija still on a
  page from those files: "الماكلة" in fr/data/course.json module titles; "كل واحدة فدقيقة", "34 سؤال، من A1 حتى C1",
  "خطة على قد وقتك" in de/data/site.json; trainer and dictionary strings in de/data/trainer.json and de/data/dict.json.
- Queued after the French and prose pack: the ten films' burned-in subtitles, cue text to Fusha then re-render.

## Content pack merges

| pack | files | merged | verified | notes |
|---|---|---|---|---|
| English course | 42 (en/data/**) | yes | sha256 of the zip, all 42 manifest hashes, all parse, all in set | site.json taken from the pack as instructed; 2 x "مورا" in en-a1-m03 fixed to "بعد" |
| French + prose | 22 (fr/data/** + 5 de/data prose) | yes | same checks, all in set | de/data/stories.json is SUBTITLE INPUT — merged only, not edited |
| lessons | pending | | | de/data/lessons, 3,298 flagged strings, may need splitting at 19 MB |
| dictionary / vocab / listening | pending | | | de/data only, 903 strings |

Decisions from main, not to be revisited: "مازال" stays as written (spelling convention);
the trainer.json glosses and the six stories.json "عندها قال" go back to the packs, not to me.

## Fixes that came out of reading the sites

- meta.js: the tab title and shared card now come from the site's language on every route
  (home, learn, dict, cards, play, listen, stories, trainer, watch). Verified on 18 site/route
  combinations after render.
- listen.js: the listening index was requested at data/fr/listening.json from inside /fr/
  (404). Now follows the site. French 340 sentences, German 1274 items.
- pages/listen.js: a site with no listening data says so plainly in Arabic instead of
  blaming the connection (English today).

## Divergence to resolve before the next merge

The prose pack's fix delta (stories.json, trainer.json, exams.json) goes to the publisher
after my en-fr content delta. My tree holds the pre-fix copies of those three files.
Procedure before merging anything else:

    # fetch the published copies and take main's version, never re-cut from my own
    curl -s https://moussamenhou.github.io/deutschsahla/de/data/<name>.json -o de/data/<name>.json
    # for stories, trainer, exams — then diff against my copy and report the delta if any

## Next structural piece: English prerendered pages (blocked)

/en/learn/ is 404 today; German has its full set and French has two pages. Do this after the
lessons pack lands, because the pages are generated from course data.

Plan, so it is a short job next time:
- build/seo_pages.py: give level_page() a language parameter (page label, exam name) instead of
  the hardcoded "دروس الألمانية" and "تحضير telc"; it already takes (base, lv, course).
- add en_home_page() beside fr_home_page(), reading en/data/course.json and en/data/dict.json,
  with base = PROD + 'en/' and output under en/learn/.
- write en/learn/index.html + en/learn/<level>/index.html for en-a1, en-a2, en-b1.
- chrome_top/chrome_bottom with flat=True (English has no prerendered exam/ or learn/ subpages
  beyond these), worker registration pointing at the Pages root as the other sites do.
- add the paths to sitemap() and regenerate; verify each page opens, canonical is
  /almaniti/en/learn/…, and no link points at a directory that does not exist.

## Done: English prerendered pages

en/learn/ + en/learn/en-a1|en-a2|en-b1, generated by build/seo_pages.py from en/data.
Two bugs fixed on the way: level pages counted all 72 lessons (flat module list, needed
filtering by level id), and the h1 repeated the language ("A1 — الإنجليزية · الإنجليزية").
Delta: almaniti-delta-en-seo.zip, sha256 f53485cebf70c8a6dea3e35b24e51670dbc788b4eab94832958b81d304ace919.

## Open gap for the packs

de/data/course.json was never assigned to any pack: 8 "ديال" and 9 "شنو" left, and it feeds
the German level pages and course cards, so they show on /de/learn/. en and fr course.json are
clean. Same position as dict/vocab/listening: nobody's set.

## Next, in order (main's instruction)

1. Pull main's de/data/lessons before any merge (the lessons pack is going live).
2. After the dictionary pack: regenerate de/data/listening.json with build/listening.py and
   confirm the counts stay 1,145 sentences / 844 words before shipping; then read a handful
   of the regenerated lines and confirm they are Fusha.
3. Then hold.

## Fixes after the split showed its seams (all shipped)

- Films and covers: data paths are site-relative, media stays at the Pages root. One resolver,
  data.media(), used by pages/watch.js and pages/stories.js. stories.json untouched.
  Verified locally: 10 of 10 covers render, film loads to readyState 4, both 200.
- en/data/vocab.json: built by build/make_vocab_en.py (675 cards, 192 per level, 21 themes,
  615 with examples). The English cards page deals cards instead of erroring.
- A missing data file is no longer reported as a connection problem: 404 gets its own notice
  ("هذا القسم غير متوفر في هذا الموقع بعد"), network failures keep the connection message.

## Nobody owns these yet

- build/make_vocab_fr.py theme labels are Darija (ماكلة، لبسة، سكن) and they reach the French
  cards page. The English script I wrote uses Fusha labels.
- de/data/course.json: 8 "ديال", 9 "شنو"; feeds the German level pages and course cards.

## Build scripts after the split

- make_vocab_fr.py: paths were still data/fr/… (pre-split); fixed to fr/data/. Theme labels
  now Fusha (خدمة→عمل, ناس→أشخاص, ماكلة→طعام, لبسة→ملابس). Regeneration verified identical
  except the labels: 426 cards, 22 themes, 236 with examples, 0 field differences elsewhere.
- make_vocab_en.py: new, builds en/data/vocab.json (675 cards, 192 per level, 21 themes,
  615 with examples). Provenance line names itself.
- seo_pages.py: English pages built (en/learn/ + en-a1, en-a2, en-b1), sitemap entries added.

## Delta log (most recent last)

- almaniti-delta-en-seo-and-vocab.zip 2a3cdd14… — English pages, French deck labels, provenance.
- almaniti-delta-media-vocab.zip efc14c56… — media resolver, en vocab, honest 404 notice.
- almaniti-delta-listen-notice.zip 3f91382c… — listening notice where a site has no data.
- almaniti-delta-fusha-content-en-fr.zip 81b9e0a5… — English + French/prose merges, per-site titles.
- almaniti-delta-en-seo.zip f53485ce… — superseded by en-seo-and-vocab.

## Per-site state (srs) and the reading pass

- srs.js: three buckets — srs (de), srsEn, srsFr — deck, queue, session and day counter
  all inside the site's own object. Before this, English wrote into the German bucket and
  /de/ dealt English words after a visit to /en/. Verified in one browser: de→alt,
  en→a lot of, fr→beau, twice round.
- Progress pages read back into Fusha, including the things a token list cannot see:
  Moroccan weekday short forms (اثن، ثلا، أرب، خمي، جمع), ar-MA month names (دجنبر),
  and «هادا الأسبوع / مازال ما جربتي / ما محددش / سميتك». fmtDate in core.js now uses
  Fusha month and weekday tables, so a locale cannot bring the Moroccan names back.
- build/listening.py: paths under de/data/, LEVELS a1–c1. Output on the current tree is
  byte-identical to the live file (1,917 sentences, 1,279 words).
- Tree synced from the host: de/data/lessons (56), de/data/dict.json, de/data/vocab.json.

## Rule that keeps proving itself

The token counter is a progress bar. Every pass that stopped at zero missed strings that a
read caught: اللي/بغيت/فهاد in the first pass, مدموج/جاوبت/صعيبة in the second, and the
weekday and month names in the third. Read the rendered page, then trust it.

## Final interface sweep (done)

- «النقط فـ 14 يوم» → «النقاط في آخر 14 يوماً» (me.js). The «فـ» prefix was the only one left.
- Eight «أحسن» (Darija comparative) → «أفضل» across me.js, games.js, listen.js, speak.js,
  trainer.js. Grep for both is now empty across assets/js.
- Tree gate: 30 js, 132 json, 0 failures.

## Waiting on main

- The ten films' subtitle re-render (main hands it over).
- The final build/listening.py run, once lessons and prose are confirmed clean.

## Dictionary parity (done)

- study.js: the add-to-cards button was excluded for English by `${getLang()==='en'?'':…}`.
  Removed. Every row on every site now carries it: de 1279, en 676, fr 426.
- Verified the add lands in the right deck: "hello" added on /en/#/dict → srsEn 1 card,
  srs 0, srsFr 0; English queue 8 → 9. No console errors.
- Same file: theme chips back to Fusha (أشخاص، طعام، ملابس، عمل) and the cards link's
  missing `>` closed.

## Delta log: listen-en (English listening index + audio path fix)
- `en/data/listening.json` built by `build/listening_en.py` from `en/data/audio.json`, `en/data/lessons/*.json`, `en/data/dict.json`: 1,145 sentences / 675 words, shape identical to de/fr.
- Defect found during playback proof: after the three-site split `audioUrl()` was document-relative, so every clip request went to `/<site>/assets/audio/v/...` and 404'd on /de/, /en/ and /fr/. Fixed to resolve from the site root in `assets/js/core.js`.
- Copy: one Darija sentence in `en-a1-m03.json`, Moroccan month names in `en/data/dict.json` (+ `vocab.json` regenerated); per-site voice/spell labels in `pages/listen.js`.
- Delta: `/downloads/almaniti-delta-listen-en.zip`, 9 files, 0 deletions, zip sha256 begins 397b0d1324844c5b, gate "3 js parsed, 4 json parsed, 0 failures". Sent to main for forwarding to the publisher (publisher not reachable from a task agent).

## Live: commit b9164e0 (listen-en)
- /en/data/listening.json 200, counts 1145 / 675, sw v2-68ffa5322a.
- Playback proven on all three sites from the root clip folder: /en/ dictate 2.44s of 2.54s, /de/ 2.42s of 7.82s, /fr/ 1.87s of 1.87s, plus the dictionary button on each. No 4xx.

## Delta: fusha-js (JS strings)
- `/downloads/almaniti-delta-fusha-js.zip`, 15 files, 0 deletions, zip sha256 begins 6ea364259fa7f75b, gate "15 js parsed, 0 json parsed, 0 failures", sw v2-bd05b9bb13.
- Fixed every Darija string in assets/js: audio toasts, listening result screen (شديتي/سمعتو/وحدة/ولا), speak buttons and mic errors, achievement badges (ودن، فامتحان), trainer chips, watch film error, cards chips, عاود -> أعد across pages and games.
- Procedure that paid off: diff each file against the live host before cutting, so a delta cannot revert published work.

## Delta: fusha-content (stages 1-3)
- `/downloads/almaniti-delta-fusha-content.zip`, 68 files (59 data + 9 regenerated learn pages), 0 deletions, zip sha256 begins 18c509cb5741e9a6, gate "0 js parsed, 59 json parsed, 0 failures".
- Cut from the LIVE copies of every file, not from my tree: my local a1-m05.json was older than the host («يفيق/ينوض» vs «يستيقظ»), so a tree-based delta would have put Darija back.
- German-grounded decisions: telc C1 is a Paarprüfung -> «16 دقيقة (في ثنائيات)»; "Die Frist ist der dreißigste November" -> «الموعد النهائي هو الثلاثون من نوفمبر»; «könnten = يمكنني».
- Stage 4 list (84 strings, نهار/مشكل/الخدمة/الكرا/السومة/فلوس/سالا/تقدر/تهدر) written by hand in `/downloads/almaniti-content-sweep-stage4.md`, not applied.
- Film translation sample `/downloads/almaniti-film-der-eistee-review.md`: der-eistee, 13 beats, German/current/proposed.

## Standing procedure learned today
Cut deltas from the live host's copy of each file, never from the tree: the tree lags live in ways a backup diff cannot see. Regenerate SEO pages after data changes; the service worker is network-first for navigations, so changed HTML reaches users without a stamp move.

## Delta: films-ar (ten films, Arabic subtitles)
- `/downloads/almaniti-delta-films-ar.zip`, 1 file (de/data/stories.json), zip sha256 begins 4e0521a879a7e4b0, gate "0 js parsed, 1 json parsed, 0 failures".
- 53 beats repaired, four titles changed (der-hund, der-eistee, die-erste-schicht, der-falsche-koffer), translation_ar and transcript_de rebuilt from the beats.
- Finding: only der-eistee was machine translation; the other nine are good Fusha with wrong-field words (Küche as مكتبة, Fahrkarte as محفظة, Feuerwehr as الحماية المدنية, «الكونفيتر», «Es ist kaputt» as خسارة).
- Handoff for the burn-in: `/downloads/almaniti-burnin-ten-films.md` and `.json` (132 beats with index/start/end/ar, plus the four covers to redraw).
- Do not push the films until the videos are re-rendered: page and video must ship together.

## Delta: prerender-assets (the unstyled prerendered pages)
- `/downloads/almaniti-delta-prerender-assets.zip`, 15 files (build/seo_pages.py + 14 pages), zip sha256 begins 0885ad0b2ccc76cd.
- Cause: head() built every asset URL from the language base, so /de/learn/a1/ asked for /de/assets/... and got 404 on fonts.css and prerender.css. Fixed with root_of(base) for fonts, prerender, favicon, icons, manifest, og:image, twitter:image, and the JSON-LD logo.
- Verified by fetching every referenced URL (all 200) and by rendering the page: Tajawal font applied, h1 40px, full layout.
- Cut from live copies so it carries none of the pending content-sweep changes.

## Delta: fusha-content4 (stage 4)
- `/downloads/almaniti-delta-fusha-content4.zip`, 57 files (49 data + 8 regenerated learn/exam pages), 3,035,548 bytes of patch, zip sha256 begins 4b5956412231bd55, gate "0 js parsed, 49 json parsed, 0 failures".
- Listing of every changed leaf: `/downloads/almaniti-stage4-current-proposed.md` (165 leaves, JSON path + current + proposed).
- Rules applied: نهار -> يوم (dates, every day), مشكل -> مشكلة with agreement, الخدمة -> العمل only where the German headword is job/work (resolved from en/data/dict.json), الأجل سالا -> المدة انتهت (German: Die Frist ist abgelaufen), الكرا/السومة -> الإيجار, الأنونس -> الإعلان, فلوس -> مال, تقدر/تهدر/شفت/دارت/كتجي/جاو/هادا/قدّمتي/اقترحتي.
- Left alone: 16 correct-MSA hits (منتصف النهار، جزء من النهار، خدمة العملاء، طلب خدمة، خدمة Reinigung، الشكوى من خدمة).
- Found while cutting: the live /de/learn/a1/ page and the live de/data/course.json disagree on the first module description; regenerated pages follow the data.

## Delta: fusha-content4 re-cut (main's five corrections)
- zip sha256 begins d1dff7b7e0d24e56, 57 files, gate "0 js parsed, 49 json parsed, 0 failures", listing 166 leaves.
- course.json now carries the page's wording («أول الكلمات التي تحتاجها…») so data is the single source; pages regenerated from it.
- «أكبر مشكلة كانت المال»، «تشتكي من مشكلة تقنية»، «حوار في يوم عادي»، «دون أن يتصاعد الأمر».

## Delta: fusha-final (last dialect spots)
- `/downloads/almaniti-delta-fusha-final.zip`, 15 files, zip sha256 begins c7712c5303f9f667, gate "0 js parsed, 15 json parsed, 0 failures", listing 21 leaves (`/downloads/almaniti-final-current-proposed.md`).
- تشكي -> تشتكي, التيليفون -> الهاتف, المشكل -> المشكلة with agreement, including the copies in exams, listening, trainer and vocab.
- «بلا» is classical Fusha: removed from the dialect lists and left untouched.
- Open items reported to main: النهار headword, fr noon wording, two «فـ» prefixes (cert page + learn page generator), placement sizes de 34 / en 18 / fr 12, listening inventory de 1917 / en 1145 / fr 340, films German-only, prerendered pages need seo run in the same push, speech scoring Chrome-only, certificate is internal-only.

## Delta: cleanup (open items 1-3)
- `/downloads/almaniti-delta-cleanup.zip`, 28 files (22 data incl. the fusha-final set, me.js, seo_pages.py, sw.js, 3 learn pages), zip sha256 begins 275eafed41d2df84, gate "2 js parsed, 22 json parsed, 0 failures".
- "day" gloss النهار -> اليوم in dict/listening/vocab; French noon ظهراً + «هل نأكل؟» + «بعد المساء»; «فمستوى» -> «في مستوى», «فالقاموس» -> «في القاموس» (3 places in the generator).
- sw.js stamp v2-f50f0eef2e (me.js is a shell file).
- Standing: بلا is classical Fusha, never flagged. Content depth (placement sizes, listening inventory, films German-only) is the owner's decision, not mine to fix.

## Delta: cleanup, re-cut (bonsoir في المساء)
- zip sha256 begins 97b9a1cf27e1516c, 28 files, gate "2 js parsed, 22 json parsed, 0 failures", listing 32 leaves.
- «bonsoir بعد المساء» -> «bonsoir في المساء»; «bonjour للصباح والنهار» untouched.
- Holding: no further cuts until main returns with the owner's answer on content depth (placement sizes, listening inventory, films German-only).

## Delta: lesson-fallback
- `/downloads/almaniti-delta-lesson-fallback.zip`, 2 files (assets/js/pages/lesson.js, sw.js), zip sha256 begins 4ae9fc39e6cc1d40, gate "2 js parsed, 0 json parsed, 0 failures", stamp v2-1f7443f889.
- Module id -> first lesson; unknown id -> «لم نجد هذا الدرس» + way back; the invented `<prefix>-m01` fallback that produced a 404 and the false «هذا القسم غير متوفر» is gone.
- Verified by rendering: de a1-m06 (0/9), fr fr-a1-m06 (0/8), en en-a1-m03 (0/9), fr real lesson (0/8), fr unknown («لم نجد هذا الدرس»).
- Lesson learned: node --check is not enough for this file; the first patch dropped the `les` declaration and every lesson page threw. Render the route.

## Delta (HELD, publisher frozen): clarity-404
- `/downloads/almaniti-delta-clarity.zip`, 8 files, zip sha256 begins 3bb05d3053d809eb, gate "7 js parsed, 0 json parsed, 0 failures", stamp v2-cdcd63afa1.
- 404 route in app.js (unknown route rendered home on /de/ and «القسم غير متوفر» on /en//fr/); sources fallback to ../de/data/sources.json (en/fr showed no references); four Darija strings (وريني عاوتاني، صاوب ليا خطة، تصاوبت الخطة، ما عرفتش).
- Clarity: four-skill strip on home (Hören/Lesen/Schreiben/Sprechen -> listen/learn/exam/speak) + skill words in the listen and speak kickers; CSS in landing.css.
- Audit method that worked: render every route on a 390x844 viewport with a fresh profile, watch 4xx + pageerrors, read the first lines; timing artifacts (de home) need a 2s wait.

### clarity2 (supersedes clarity; sha 396e6128c0c4692e, gate "9 js parsed, 0 json parsed, 0 failures", stamp v2-ae60ef6723)
- Skill strip: was a 2x2 RTL grid (row 2 read Schreiben then Sprechen, looked swapped). Now one row per skill, numbered 1-4, top-to-bottom = exam order. Measured y: 501/553/605/657 on all three sites.
- /en/ and /fr/ had NO opening page: router sent `#/` to the path dashboard, so a stranger saw 0/72 lessons and nothing saying what the site is. learnIndex('home') now renders a first screen from site.tagline + level range + skill strip.
- Schreiben row on en/fr carries «قريباً» (their exam surface has no mock exams yet).
- Regression caught by rendering: intro block built unconditionally read a null site object -> `#/learn` threw «تعذّر تحميل هذه الصفحة» on all three. Fixed (`!isLanding?'':...`), re-verified de 3695 / en 2664 / fr 1117 chars.
- de `#/` sometimes measures 17 chars at a 2.5s wait; it needs 4s. Not a defect.
- Deep-route sweep (all three sites, fresh profile, 390x844): every sub-route renders real content, no pageerrors. Harness lesson: routes collected from `a[href]` start with `#`, so strip it before building `${base}/#${route}` or you get `##/...` -> 404 and a false defect.
- /en/ was serving German speech practice and German telc exams with no notice; the notice map was hardcoded to French. Now DE_ONLY covers en and fr (ui.js deOnlyNotice). de verified unaffected.
- clarity2 re-cut: sha d9a78fc87eb64c74, gate "9 js parsed, 0 json parsed, 0 failures", stamp v2-f3557729b0.

## Stories ten (PUSHED TO PUBLISHER, 12:03 UTC)
- `/downloads/almaniti-delta-stories-ten.zip`, 11 files (de/data/stories.json + 10 covers), zip sha256 begins 2e3a4d26a0c22d24, gate "0 js parsed, 1 json parsed, 0 failures". mp4s NOT in the delta: publisher places them.
- Built by `build/build_story_entries.py` from the film agent's own files: manifest (ids/levels/durations/covers/sha256), text pack (titles, vocab, beats de+ar, credits), voice lines (voiced German), beat-times (measured cue times, start_s/end_s ordered by i). Refuses to write on any mismatch; strips `<short pause>` tags; transcript/translation are the pack's own beats joined.
- stories.json 10 -> 20 films, count/updated bumped. Local render: 20 tiles, no broken covers, film page shows beat 1 and 1/12.
- Wake `wakeschedule-01MB3DE1XFB0AYX5G97N8EMMCN` (15 min) watches the live stories.json for >10 films.

## Support block (HELD with clarity)
- No page, no route (the #/support route was built then removed; it now 404s). One line: free, no signup, no ads, supporter is a partner in the reward, WhatsApp +212639766974.
- de: `.foot-support` in the landing footer. en/fr: same line at the bottom of the opening page (they have no footer). Number isolated `<bdi dir="ltr">` or an Arabic line puts the + at the wrong end.

## Stories ten LIVE (verified 12:20 UTC)
- Host stories.json: 20 films, count 20, updated 2026-12-30. All 20 covers + 20 videos 200; the ten new mp4 byte sizes match the manifest exactly.
- Played live: der-morgenkaffee readyState 4, 53.84 s, 720x1280; der-schluessel (old) 118.74 s. No page errors, no 4xx.
- Live stamp unchanged v2-4ef8792b5b (data-only delta; json is network-first, media is new filenames).
- Verification recipe that worked: HEAD every cover+video from stories.json, then puppeteer on the live URL with el.play() and readyState/duration, and compare duration to the manifest.

## Spec mandate (13 sections, Telegram 310924709/310924720) — phases
- Phase 1 DONE (delta `almaniti-delta-phase1.zip` sha b666f7803cc7ab04, held): dashboard at #/me + real time-on-task (`days[d].m`, 30s steps, visible+active only), daily goal, tasks, 8-week calendar, week/month stats, level card with the 3 modules around your position.
- Phase 2 IN PROGRESS: dict levels derived from lesson vocab (`build/add_dict_levels.py`: de 787/1279, en 496/676, fr 154/426), level/type/topic filters (topics folded), favorites, `#/dict/quiz` (ar<->de, 10 q, wrong words -> cards). REMAINING: personal lists, learned/forgotten/difficult stats from review history, then cut the phase-2 delta.
- Phase 3 lessons (translation, error correction, matching, writing types, end-of-lesson assessment), Phase 4 skills, Phase 5 exams (Goethe = format practice only, never fabricated papers), Phase 6 design/perf/a11y.
- Honesty rules the parent set: no AI correction simulation (label local checks), no fabricated Goethe papers, never imply accounts or sync.

## Overflow rule (learned the hard way, 30 Dec)
- `grid-template-columns:1fr` = `minmax(auto,1fr)`: the column cannot shrink below the widest row's min-content, so one wide row makes the WHOLE page wider than the viewport (doc scrollWidth > clientWidth). Use `minmax(0,1fr)` for any grid holding user content, and cap long cells (`max-width:34%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap`).
- A `<button>`/`.btn` never wraps: a long filename inside it pushed /sources to 358 at 320px. `.list-plain .btn{max-width:100%;white-space:normal;overflow-wrap:anywhere}`.
- Measuring recipe: `document.documentElement.scrollWidth` vs `clientWidth` per route, then walk for `el.scrollWidth>el.clientWidth` and inspect the widest child (harness `/workspace/ovf4.mjs <routes> <width>`).
- State 1 Jan: 20 routes × 3 sites at 390 and at 320, all equal, zero overflow.

## Phase 2 DONE (delta almaniti-delta-phase2.zip, sha 58131ccf6f80afe5, gate "11 js parsed, 3 json parsed, 0 failures", stamp v2-d2c1247240, HELD; supersedes phase1)
- Dict data: `level` + `taughtIn` per word derived from the lesson that teaches it (`build/add_dict_levels.py`); words no lesson teaches keep none and the page says so.
- Dict page: level/type filters + topics folded, favourites, personal lists (create, add-what-is-shown, «القائمة فقط», remove per row), `#/dict/quiz` (ar<->de, 10 q, wrong words -> cards).
- Stats (#/cards/progress): known/learning/remaining + per level/topic + forgotten (lapses>=1) + hard (lapses>=2) + hard words list, all from the SRS record.
- Layout rule enforced: no truncation in dict rows (headword line, then gloss + plural together, uniform 72px rows); `minmax(0,1fr)` in every content grid.
- Stats page unit fixed: one unit = distinct word (headline, legend, level rows, forgotten/hard). Was 3 entries vs 2 words for the same «متقنة». Ring shows «<1%» instead of 0% when there is at least one mastered word.
- phase2 delta re-cut: sha 93c927ad375a8b10, gate "11 js parsed, 3 json parsed, 0 failures", stamp v2-14852921fd.
- Phase 3 plan (writing is the risky one): prompt + required points + word count + hidden model answer; checklist check (points present, verb-second, capitalised nouns, greeting/closing), labelled in Arabic as a checklist that cannot judge style, never a grade.
- Stats page made a partition: each distinct word sits in the lowest level that teaches it, plus a «بلا مستوى بعد» row for dictionary words no lesson teaches. Verified sums on the rendered page: de 2/1279, legend 1279, column 185+144+141+165+152+492=1279; en 675 and fr 426 likewise.
- Ring shows «أقل من 1%» in words (a bare "<" flips to "1%<" in an Arabic line - symbol bidi again).
- phase2 delta final: sha f21fc8310095d80e, gate "11 js parsed, 3 json parsed, 0 failures", stamp v2-bf1aa0a1b9.
- LESSON: never send a screenshot whose build differs from the delta, and put the page's own totals in the report (headline, legend sum, column sum).
- Ring: one decimal at every value («0.2%», «50.0%», «100.0%»), no special case; inner disc widened 46->62px inside a 74px ring because 100.0% clipped. Verified rendered at 2/640/1279 known, no clipping, no overflow.
- phase2 delta final: sha b83f7ed7118a41cd, gate "11 js parsed, 3 json parsed, 0 failures", stamp v2-09c37b2d2f.
- Phase 3 next: translation + matching + error-correction exercise types, writing task (prompt, required points, word count, hidden model answer, checklist that states what it cannot judge), mistakes kept for review.

## Phase 3 in progress (on top of live 4ed9a05)
- Language names: `langAr()` in data.js is now the only source. Fixed me.js dashboard heading, study.js quiz button + lead + option hint, plan-page stories card (also stale count, now de-only). Swept all pages; check.js/lesson.js/listen.js are correct as they stand.
- Dict page: «بلا مستوى» chip (filters) + line «787 … و492 … تُكمل العدد 1279»; verified de 787+492, en 496+180, fr 154+272.
- Writing task: live word count (verified 0->12), «لا تصحيح آلي للنص», honest paragraph, model stays hidden. The «المطلوب نحو N» line matches 17 tasks by regex but is NOT yet seen rendered - harness could not advance past task 1. Verify next.
- STILL TODO: translation + matching + error-correction exercise types; mistakes review list.
- Runtime parse check that actually catches template-literal breakage: `node --input-type=module -e "import('./file.js')"`. `node --check` passed a file the browser rejected with "Unexpected token '}'".

## Phase 3 first cut HELD (almaniti-delta-phase3.zip, sha acd8ec64c1a6ebff, gate "9 js parsed, 0 json parsed, 0 failures", stamp v2-d42dd80c64, on top of live 4ed9a05)
- Writing task: sentences counted (`.!?؟`), word target from the prompt, caveat moved under the self-check list, «لا تصحيح آلي للنص» above the box. Verified 0→12 words / 0→3 sentences.
- New `#/translate/<lesson>`: drills the lesson's own dialogue ar→de, match against the lesson sentence after case/punctuation/ß normalization, answer always shown, missed lines saved.
- New `#/mistakes`: saved mistakes with de/ar/date/lesson link + clear. Verified end to end.
- Lesson page: entry card «ترجم حوار هذا الدرس».
- Still open: matching (word↔meaning) and error-correction exercise types.
- Harness lesson: the trainer's write part needs a click on «ابدأ التدريب» before the textarea exists, and lesson files are per MODULE (`lessons/a1-m01.json`), not per lesson id.

## Phase 3 COMPLETE (delta almaniti-delta-phase3.zip, sha a4a4258e8a0f095e, gate "10 js parsed, 0 json parsed, 0 failures", stamp v2-37247702e5, cut against live 4ed9a05)
- Mistakes list now stores the typed line («كتبت: …» struck through) and IS the error-correction exercise: retype correctly, checked by the same match, right removes it (verified 1 -> 0 + empty state).
- `#/match`: 6 pairs per round from the dict, level filter, tap-tap matching, wrong flashes without scoring, round summary «6 أزواج في 7 محاولة» + next round. Verified by playing.
- Overflow proof: 22 routes x 3 sites at 320 and at 390, every route equal to the viewport, zero overflow, no page errors.
- Phase 4 next: Hören (speed, synced transcript, optional Arabic, comprehension), Lesen (graded texts + vocab/grammar notes), Schreiben beyond the trainer, Sprechen to B1/B2 role plays. Phase 5 exams, phase 6 design/perf/a11y.

## Phase 4 in progress (order: Sprechen -> Hören -> Lesen -> Schreiben)
- Sprechen DONE: trainer speak tasks now record via MediaRecorder (live timer, playback blob, «أعد التسجيل»), honest disabled state + text when the browser cannot record, no automatic judgement of speech. Verified with fake mic.
- Match round summary scrolls into view + 6rem bottom margin: measured summary 524-624, toast 723, tabbar 769 (no overlap).
- Mistakes empty state: real card + 3 entry actions.
- NEXT: Hören (German text in step with audio, explicit show/hide), Lesen (graded texts from stories with vocab/grammar notes), Schreiben beyond the trainer.

## Phase 4 — cut against 5c0f0d4 (delta 459944cabefb, 24 files, 0 deletions)

- Sprechen trainer: MediaRecorder record + playback blob + «أعد التسجيل», honest disabled state when the browser cannot record. No automatic judgement anywhere.
- Matching round summary (#mt-sum) with scrollIntoView, no overlap with the toast or tabbar; mistakes page empty state with three real entry actions.
- Language names: translate.js heading and placeholder, match.js lead, lesson.js entry card, games/pairs.js hint, games/build.js note now come from langAr()/langIn() or an explicit de/en/fr map.
- games/bank.js `latLang()` returned 'fr' or 'de' only, so /en/ fell through to German wording and lang="de"; now returns 'en'. blitz.js skips the gender round when the deck carries no articles (the English deck has no gender and no plural column), which was drawing an empty word with a guaranteed "false".
- Hören: transcript toggle («اعرض النص» / «أخفِ النص») in both listening modes, showing exactly the string the audio speaks plus the Arabic line. Opening it is recorded, the item is not counted as heard, the verdict says so, and the result page lists those items.
- Lesen: #/read shelf (20 story texts, 3,108 words) and #/read/<id> reader — paragraph by paragraph, per-paragraph and global translation toggle, the story's own vocabulary with audio, 3 questions built only from that text's vocabulary, score stored per text.
- Schreiben: #/write workshop — all 30 trainer write tasks, drafts saved in the browser, word and sentence counters, model answer + checklist, copy; a card stating plainly that nothing corrects grammar automatically.
- Support block: 199 DH removed (it gated nothing; `site.premium` was read only as display text), #/premium is now «ادعم DeutschSahla» with 50/100/200 + «مبلغ آخر» over WhatsApp, CIH and Mastercard named, PAY_LINK in assets/js/support.js as the single line for a provider later.
- Latin level-code lists joined with « · » instead of «و» (home.js x3, exam.js x2): the waw between Latin codes is drawn by a Latin fallback and reads as a "g".
- Proof: 32 routes x 3 sites x 320/390, zero overflow, no page errors. sw.js stamp v2-37247702e5 -> v2-31158c14fd.
- Screenshots: /downloads/shots9/{read-de,write-de,horen-transcript-de,support-de-open,support-fr-320,home-support-de2}.png
- Bidi fix (caught by the parent in write-de.png): every field where the learner types German now carries dir="ltr" — write.js, trainer.js, exam.js, check.js, lesson.js and translate.js (sentence + correction). listen.js already had it. The Arabic label, counters and saved marker stay RTL around the field. Proof: a three-sentence German paragraph typed at 390, full stop at the end of the last line (shots9/write-ltr.png, shots9/translate-ltr.png).
- Final phase-4 delta: /downloads/almaniti-delta-phase4.zip sha256 4e8a55259d65…7ad3, 25 files, 0 deletions, 401,097 bytes, base a4a4258e8a0f095e, gate "20 js parsed, 3 json parsed, 0 failures", sw stamp v2-e6f6061841.

## Phase 5 — exam centre (cut against a4b1946; delta 09e78a6a500e, 3 files, 0 deletions)

- Per-part clocks: each part gets its own stored deadline on first open, big clock = part, small = whole exam. At zero the part locks (inputs disabled, notice shown, interval cleared) and stays locked on re-entry. Verified: 19:59 -> 19:57, forced expiry -> 00:00 with 40/40 buttons disabled and still 00:00 two seconds later.
- History: every run stored (max 60) in store.s.examHistory with points, objective right/max, per-part detail and timed-out parts. Exam index has «سجل المحاولات» (best vs last per model + a table of recent runs); the result page compares to the previous run.
- Honesty: index card (models on telc structure, not official papers, no certificate, no examiner); per-card chips «نموذج DeutschSahla» + «بنية مستوحاة من telc» replacing «بنية telc الرسمية»; Schreiben/Sprechen «بلا رقم» with a stored self-check that never enters a total; model-scale chip labelled as the model's scale, not a verdict. No Goethe material or claim anywhere.
- Proof: 31 routes x 3 sites x 320/390 clean. sw stamp v2-e6f6061841 -> v2-577cf3a05d.
- Titles (parent's call): «نموذج امتحان telc …» -> «نموذج على شكل telc …» in de/data/exams.json (5), assets/js/meta.js (2), de/exam/index.html (5 h3 + 5 in JSON-LD). Grep before 17 occurrences / 3 files, after 0. The history card now resolves the title from the current exam data by id, so a run stored before the rename cannot reprint the old string.
- Final phase-5 delta: /downloads/almaniti-delta-phase5.zip sha256 13407dddf203…719, 6 files, 0 deletions, 292,438 bytes, base 4e8a5525…58e8 (the phase-4 zip live as a4b1946), gate "3 js parsed, 1 json parsed, 0 failures", sw stamp v2-ba40aa44a4.
- Wrapping (parent's review): dates are one unbreakable token (`<bdi class="nb">`) in the history rows, the last-attempt line and the previous-attempt chip; a title is wrapped from "telc" to the end in one `.nb` span, so «نموذج على شكل telc A1» breaks as «نموذج على شكل» / «telc A1». Applied through one helper in the index cards, the history card (summary + full list), the result hero and the run breadcrumb. Measured at 320 and 390: every date one line high, every model token one line and inside its box, scrollWidth == clientWidth.
- Final phase-5 delta: /downloads/almaniti-delta-phase5.zip sha256 ccab27f04826…a9e2, 6 files, 0 deletions, 293,014 bytes, base 4e8a5525…58e8, gate "3 js parsed, 1 json parsed, 0 failures", sw stamp v2-a47dbc0f85.

## Phase 6 — design and speed, first cut (cut against cd1c9b2; delta 0ab528ea13cb, 13 files)

- Bottom bar: 8 items in a 5-column grid (and 6 columns from games.css) -> five targets: الرئيسية، المسار، البطاقات، الامتحان، المزيد. New #/more page groups the other twelve destinations. Non-tab routes light «المزيد». Labels nowrap+ellipsis, `repeat(5,minmax(0,1fr))` in both files. Measured 320 and 390: five labels 12px tall (one line), bar 63px, no overflow.
- Result heroes: chips had no dark-surface styling (light-theme grey on navy); now rgb(244,246,250) 12.8px on a .14 light surface with border, wrapping; summary line raised from .75 to .94 alpha in exam, listen, check, me, trainer.
- Speed (390x844 DPR2, CPU 4x, cache off, local server): dict first row >15000ms -> 2090ms (chunked 80-row rendering + one delegated listener instead of 1200); dict to the 400 cap 618ms; home 2887 -> ~1873ms (home code unchanged, variance, real cost is stats() fetching 120 lesson files); tab transition 60-73ms.
- NOT done in this delta: type scale, spacing rhythm, one card style, dark-mode parity. Analysis recorded in the report; needs its own cut.
- Final phase-6 delta: /downloads/almaniti-delta-phase6.zip sha256 0ab528ea13cb…546b, base ccab27f0…a9e2, gate "11 js parsed, 0 json parsed, 0 failures", sw stamp v2-8bae757d41.
- Screenshots: shots9/p6-before-*.png and p6-after-*.png (six screens at 390), p6-dark-*.png, p6-tabbar-320.png, p6-hero-after.png.
- Landing page had no tabbar at all (home() returns its own markup, never the shell) — the parent's «المزيد lit on home» was actually a crop taken on #/me, where المزيد is correct. Fixed: home carries the bar with الرئيسية lit, plus footer clearance. Checked by DOM on all five: / -> الرئيسية, /learn -> المسار, /cards -> البطاقات, /exam -> الامتحان, /more -> المزيد (and /me, /dict light المزيد as children of it).
- Withdrew the home 2.8s -> 1.8s comparison: home's code was unchanged in that delta; the 120-lesson stats() preload is its own next change and gets its own measured number.
- Final phase-6 delta: /downloads/almaniti-delta-phase6.zip sha256 47fca1624e2e…1351, 14 files, 0 deletions, 313,179 bytes, base ccab27f0…a9e2, gate "12 js parsed, 0 json parsed, 0 failures", sw stamp v2-c334d8d254.
- Screenshot rule, learned the hard way: a Puppeteer `clip` is in document coordinates, so it grabs mid-page, not the viewport. For anything fixed (the bar) take a viewport screenshot and crop the image, at DPR 3, and caption the route and width.
- `.chip` had no white-space, so «14 دقيقة» wrapped inside the pill at 320. Now `.chip{white-space:nowrap;max-width:100%}` with the result hero's disclaimer chips keeping `white-space:normal` explicitly. Chip measured 28px tall vs 17.88px line-height = one line at 320 and 390.
- Final phase-6 delta: /downloads/almaniti-delta-phase6.zip sha256 70c1c758bf43…b189, 15 files, 0 deletions, 322,581 bytes, base ccab27f0…a9e2, gate "12 js parsed, 0 json parsed, 0 failures", sw stamp v2-5440396048. Overflow re-swept after the chip change: 29 routes x 3 sites x 320/390 clean.

## Phase 7 — installable app + download page (cut against 9c56938; delta 0493b4d05375, 12 files)

- Manifest: the three screenshots pointed at `assets/img/...` relative to the manifest, so they 404'd inside /de/ and Chrome's install sheet had no pictures. Fixed to `../assets/...` on all three; name and short_name now «DeutschSahla»; every icon/screenshot checked on disk for real pixel size against its claim.
- Verified in the browser, not from the manifest: Page.getAppManifest errors [], scope /almaniti/de/; 8/8 icon+screenshot URLs 200 with the right content-type; SW 1 registration activated and controlling; beforeinstallprompt fired and captured; offline reload renders 7 sections + the bar, no dino.
- #/download page: Android install button using the captured prompt (raced against 8s so it cannot hang; falls back to the manual route with a toast), iOS never shows a button and spells out share -> «إضافة إلى الشاشة الرئيسية», desktop gives the address-bar route; installed state says «مثبَّت بالفعل». Linked from #/more, the home hero and the footer.
- No APK: this box has a JRE and no Android SDK/gradle/adb/emulator, so nothing could be built or proven; the page says there is no APK from us instead of offering a dead button.
- Open question for the parent: three installs share the label «DeutschSahla»; offering the language suffix back if wanted.
- Final phase-7 delta: /downloads/almaniti-delta-phase7.zip sha256 0493b4d0…c551, base 70c1c758…b189, gate "7 js parsed, 0 json parsed, 0 failures", sw stamp v2-2891912221.

## Phase 8 — first-paint splash + critical path cut (+ design pass carried) — delta d2c83ecb929b, 32 files, base 0493b4d0

- Splash: inline style+markup in the head of de/en/fr index.html; navy #0A1730, mark drawing in gold, «DeutschSahla» + DeutschSahla, gold sweep bar; leaves on `almaniti:ready` (dispatched after the first mount) with a 420ms minimum and a 3.5s hard ceiling plus an error listener; reduced motion honoured; cold start only; ships inside the cached HTML so it works offline. Measured: present at opacity 1 at 120ms (320 and 390); off at 2.4s (4x CPU) / 2.8-3.0s (6x); 1.1s with app.js blocked.
- Weight: first visit 1,954,056 -> 1,093,379 bytes (-44%); data 902KB -> 248KB; lesson files 242KB -> 12KB. Home now paints from course.json+site.json and fills numbers from an idle callback (stats/exams/audio manifest after paint). SW precache 13 -> 4 files per site; cache entries 141 -> 119. Render timing unchanged within noise (2,181 -> 2,441ms single samples at 4x); not claimed as a win.
- Design pass carried in the same delta (it was already in the tree when the splash request arrived): radius + spacing tokens, type sizes in the classes, near-solid tab bar with hairline, hardcoded gold -> token. BEFORE screenshots exist (shots9/dp-before-*.png, 24 of them); AFTER set still owed.
- Delta: /downloads/almaniti-delta-phase8.zip sha256 d2c83ecb…5a68, base 0493b4d0…c551, gate "20 js parsed, 0 json parsed, 0 failures", sw stamp v2-d08abfd9ec.

## Phase 9 — home counts computed at build time (cut against the live phase-8 build d2c83ecb)

- Why: home's idle callback called `D.stats()`, which fetches `dict.json`, `exams.json`, `placement.json` and all 56 lesson files to print five numbers, plus `D.exams()` and the audio manifest for two more. Measured on de, that idle work was 60 requests / 1,549,722 B raw / 416,282 B gzip (lessons 896,961 raw, dict 268,110, exams 164,542, placement 9,374, audio.json 210,735) and took 354 ms after paint.
- Now: `build/build_stats.py` reads `course.json` + the ready modules' lesson files + `dict.json` + `exams.json` + `placement.json` + `audio.json` and writes `<site>/data/stats.json` (de 403 B, en 339 B, fr 321 B). It mirrors `data.js`'s `stats()` field for field: same union of normalised headwords, same exercise sum (ex + quiz + exam items + placement questions), same minutes (lesson minutes + round(examItems*0.8)). Home's idle callback fetches that one file: 1 request, 343 B on the wire, and no `D.exams()` and no audio manifest at all.
- Numbers identical, checked in the browser rather than assumed: rendered strip de = 120 / 1279 / 1370 / 39 and words 1279, exams 5, audio 3423, exam levels (A1 · A2 · B1 · B2 · C1); the same page then ran the old `D.stats()` and got 120 / 1279 / 1370 / 39 / 1279 / 5. en 72 lessons / 676 words / 666 exercises / 19 hours, fr 20 / 426 / 172 / 5 hours, computed by the builder from the same files.
- First-visit total unchanged within noise: 1,093,379 -> 1,093,685 B (+306, which is the counts file plus request bookkeeping). The earlier 1,093,379 was measured before the idle fetches had landed, so this is not a first-visit win and is not reported as one; the win is that the screen stops pulling 1.5 MB of data it never displays.
- `sw.js`: `data/stats.json` added to PER_SITE so the counts are there offline; VERSION v2-65b128622d. Verified: SW activated, offline reload renders the strip 120 / 1279 / 1370 / 39, words 1279, bar present.
- en and fr home pages have no stats strip at all today (different hero, 0 `[data-st]` nodes), so their counts files are shipped but unused; said out loud rather than implied.
- Gate on the tree: "37 js parsed, 136 json parsed, 0 failures".

## Hotfix — gold token (cut against live 34368e2; base.css only)

- The publisher found the CTA dark and the tab bar's active svg stroke missing on the live build. Cause: my design pass left `--gold:var(--gold);` in `assets/css/base.css` line 13 — the token pointed at itself, so every `var(--gold)` (110 uses) computed empty. My tree's file was byte-identical to live, so the bug shipped from the design pass, not from the handover.
- Fix: `--gold:#C99B2E;`, the value live computed before the push (rgb(201,155,46)) and the literal already used by `--gold-soft` and `--sh-gold` in the same file. `--gold` is defined once for both themes; dark does not override it.
- Verified on the live site itself, before and after injecting the corrected token: CTA and second CTA bg rgba(0,0,0,0) -> rgb(201,155,46); tab active svg stroke none -> rgb(201,155,46); .kicker::before bg transparent -> rgb(201,155,46) at 26px. Local tree with the file fixed, light and dark: same. `.tabbar a.on{color:var(--ink)}` keeps the active label ink by design; the gold is the svg stroke plus the 2px ::before bar.
- Delta: /downloads/almaniti-hotfix-gold.zip sha256 16e2d521eec7…2ddf, 4,019 bytes, 1 file, 0 deletions, base 34368e2, gate "0 js parsed, 0 json parsed, 0 failures". Phase 9's delta does not contain base.css, so the two do not overlap.

## Level picker rebuilt (unshipped; waiting on the user's five images)

- His spec (Telegram 314444797): A1..C1 as big cards, each card's background is that level's image, blurred, and choosing a level reveals Hören/Lesen/Schreiben/Sprechen as smaller cards.
- Built: `levelCards()` in assets/js/ui.js renders the picker on both `#/` and `#/learn` (the old ladder and lv-cells are gone); `skillCards()` puts the four sections on `#/learn/<level>` (2x2, 136x168 at 320, 171x168 at 390). Level card 353x186 at 390, 283x188 at 320. No overflow, no page errors, 3 sites x 4 routes at 320.
- The picture is a real `<img>` (decorative, alt=""), inset -9% and scaled 1.18, object-fit cover, `filter:blur(16px) saturate(1.06)`; scrim .70 / .38@36% / .74@72% / .91. Path comes from assets/js/levelart.js keyed by level NAME (de uses a1..c1, en en-a1, fr fr-a1; the same five files serve all three). Missing file = navy card, no broken image.
- Contrast measured, not assumed: five stand-in fields (white, gold, grey, navy, red), text hidden, pixel bands sampled at 390. Worst case (pure white) top band 6.03:1, bottom 11.64:1; gold 6.90/12.94; grey 10.30/15.24; navy 17.47/10.24. Top stop was raised .62 -> .70 because .62 measured 4.77:1.
- Files wanted: assets/img/level/{a1,a2,b1,b2,c1}.webp, 800x500, WebP q70, <45KB, navy ground + gold light, no text, no faces, one centred subject. Lazy-loaded, out of precache, out of splash/hero. Test fields deleted; the folder does not exist yet.
- `#/learn` no longer lists every module under every level (the level page owns them). Flagged to main in case he wants them back.
- Gate: "38 js parsed, 136 json parsed, 0 failures". Not shipped.

### Level images arrived and installed (unshipped, delta cut against live 34368e2 + gold hotfix)

- Files: assets/img/level/{a1,a2,b1,b2,c1}.webp, all 800x500 WebP, 14,480 / 24,926 / 26,314 / 37,910 / 41,562 bytes. sha256 a51498432977 / 18245a12fcad / 2986b6d209d0 / 455b8c171c90 / 6bae7c8d2022 (first 12).
- Treatment tuned against the real art: blur 16px was too much (subjects vanished into colour fields) -> 12px. The first scrim (.70 / .38 / .74 / .91) failed on A1: its doorway light sits exactly under the level code and the band average fell to 1.41:1, so the top stop went to .80 with a .55 shoulder at 22% and the picture shows from 22% to 74%.
- Measured with the real images, worst single pixel in the text bands (corners excluded), text hidden: 390 code row A1 6.87, A2 7.57, B1 7.87, B2 9.89, C1 14.52; meta row 14.39 / 13.93 / 14.95 / 13.15 / 15.63. 320: A2 7.46, B1 8.03, B2 9.74, C1 14.65; the 320 A1 sample caught the card before its image decoded (18.19, i.e. pure navy), so the 390 figure is the one that counts for A1. Worst overall 6.87:1 where small text needs 4.5:1.
- Muddy check, edge energy of the raw files: a1 8.0, a2 11.8, b1 3.6, b2 14.7, c1 8.9. B1 is the flattest (two speech bubbles on a sky) and reads as one gold blob at card size; B2 and C1 keep structure through the blur. Nothing unreadable, B1 is the weakest as a picture.
- Screenshots: /downloads/lv/final-{320,390}-{light,dark}.png (viewport crops of the picker, fixed bar hidden during capture).

### Level cards, second pass: let the pictures show (live base 71a8925)

- His note: «نقصو يبانو تصاور شوية» — lighten it so each picture reads as its scene. Blur 12 -> 6px, card min-height 11.6 -> 12.4rem (198px at 390), and the scrim rebuilt around where the text actually sits: code + tag 8-26% of the card, title 43-65%, description 66-76%, counts 79-91%.
- New scrim: a corner shadow `radial-gradient(120% 95% at 92% 12%, .52 -> .30 38% -> 0 66%)` under the level code, over a vertical ramp `.87 0% / .70 22% / .10 28% / .10 38% / .66 43% / .68 66% / .70 78% / .82 94% / .90 100%`. The clear window is 28-38% of the card; everything the text touches is dark.
- Contrast, worst single pixel per text region, measured with the real images at 320 and 390 (text hidden, images forced to decode):
  small text (tag, description, counts): worst 8.10:1, needs 4.5:1
  large text (level code, title): worst 6.05:1, needs 3:1
  Per card at 390: A1 6.92 / A2 8.68 / B1 6.05 / B2 8.73 / C1 10.32 (code), and 11.15 / 8.64 / 8.10 / 8.87 / 12.45 (description and counts).
- The first attempt at blur 6 with a wider window failed: A1 and B1 put the level code at 2.64:1 and 2.65:1 because their brightest light sits at the top-right corner, which is exactly where the code is in RTL. The corner shadow is what fixed it without touching the middle.
- Window luminance (proof the picture is now visible): 390 A1 rgb(30,37,54), A2 (21,31,49), B1 (100,87,59), B2 (51,54,57), C1 (76,65,53) — before this pass the same band sat at 10-20 grey.
- Screenshots: /downloads/lv/light-{320,390}-{light,dark}.png.

## Icon set (00:00 UTC pass) — 10 pictures, unshipped

- Allowance: 10 images a day, and this used all 10. Generated in the approved style: flat vector on navy #0A1730, one gold #C99B2E light from the upper right, warm off-white #F7F4EC line work, flat fills, no text, no faces, one centred object, square.
- Shipped as 112x112 WebP (2x a 56px display), 842-1988 bytes each, 14,294 bytes for all ten: hoeren, lesen, schreiben, sprechen (the four sections), then dict, stories, games, placement, download, plan.
- Keyed by ROUTE in assets/js/iconart.js, not by the icon glyph: #/read, #/stories and #/sources all draw the book, so a glyph-keyed map would have put the wrong picture on two rows. `iconImg(href)` returns the <img> (alt Arabic, loading=lazy, decoding=async, width/height set) and an empty string when there is none, so the svg stays as the fallback.
- Shown at 56px on the four section cards (#/learn/<level>) and 44px in the #/more rows. Nothing added to the SW precache, nothing in the splash or the hero.
- Verified at 320 and 390, light and dark: 4/4 section images and 10/10 #/more images decode, zero horizontal overflow, no page errors.
- Still flat gold svg tiles: لوحة التحكم (#/me), الدعم والشكر (#/premium), المصادر والتراخيص (#/sources) — the allowance is spent; they need three more pictures tomorrow.

## Round 31 Dec (1): two Darija guide pages + hreflang + sitemap; section cards tell the truth

- Guides: `build/guides.py` turns the two approved drafts (copied into build/drafts/) into static pages at de/guides/sprachniveau-visum/ and de/guides/telc-maroc/, in the site's own static shell (same header, footer, fonts, prerender.css). Every table, the callout, the internal links and the sources block are the drafts' own; nothing was rewritten. FAQPage + BreadcrumbList JSON-LD on both (3 and 4 questions), canonical, OG/Twitter tags.
- hreflang: added to de/, en/ and fr/ index.html between the three sites with x-default on /de/, marker-guarded so a rebuild replaces it. Note: the page language is Arabic on all three; the hreflang codes follow the URL segment (/de/ = the German course), which is what was asked.
- Sitemap: both guide URLs added.
- Verified at 390 and 320, light and dark: 2 tables + 1 callout + 7 h2 on the visa guide, 1 table + 1 callout + 5 h2 on the telc guide, JSON-LD parses as FAQPage+BreadcrumbList on both, zero horizontal overflow, no page errors. `.prose`, `.callout` and `.tbl` styles added to prerender.css, scoped so learn/ and exam/ are untouched.
- Section cards on #/learn/<level> now say what is actually behind each skill on that site, from the build-time counts: de Hören 1 917 / Lesen 20 / Schreiben 30 / Sprechen 1 917; en and fr Hören+Sprechen only, with Lesen and Schreiben rendered as non-links saying «غير متوفر بعد» instead of promising a lab that opens on an empty shelf. The Schreiben card no longer claims «تمارين تصحح نفسها» (the writing workshop says itself that no machine reads your German), and the landing strip stops marking writing «قريباً» wherever the site really has writing tasks.
- build_stats.py also writes `skills` into each data/stats.json (listen/speak from listening.json sentences, read from stories with a transcript, write from the trainer's write parts).

## Round 31 Dec (2): root forwards to /de/, en+fr hidden, guide table fixed, hreflang dropped

- Root index.html is now a door: meta refresh 0 to ./de/, `location.replace('./de/' + location.hash)` so a deep link like /#/learn/a1 lands on /de/#/learn/a1, canonical to /de/, robots noindex, and a plain visible link that works with JS off. The language picker is gone. The manifest link and the service worker registration are kept, and sw.js VERSION was bumped to v2-6c5cc707df so returning visitors do not keep the old root shell in the precache.
- The DE/EN/FR switcher is removed from the app's topbar (it was the only place in the app that linked the three sites).
- /en/ and /fr/ stay in the repo, unlinked and now `noindex,follow`. The stale shim at /learn/fr-a1/ that forwards into /fr/ is noindexed too. Sitemap dropped from 18 to 10 URLs: no en/, no fr/, no hash routes; the two guides are in it.
- hreflang removed from all three index.html files, as asked: these are not translations of one page. Each page keeps its own canonical.
- Guide table at narrow widths: under 360px the table stops being a table. Each row becomes a card and each cell prints its column header above the value from data-label. Type stays at body size (16px, not shrunk). At 390 the table is a table, and .tbl still scrolls inside itself if a future table is wider. Verified at 320 and 390, light and dark: zero horizontal overflow on the page, the callout renders with its gold ground.
- Breadcrumb: the middle crumb «الأدلة» is a label, not a link, because there is no /guides/ index page and a 404 in a breadcrumb is worse than a label.
- Verified: root lands on /de/ with title «DeutschSahla | تعلّم الألمانية…», zero `[data-lang]` nodes and zero links to /en/ or /fr/ in the rendered page; /almaniti/#/learn/a1 lands on /de/#/learn/a1 and renders the level page.

### Counter + service worker weight (same round)

- assets/js/counter.js: abacus.jasoncameron.dev, no account, no key, no cookie. One count per session via a sessionStorage flag, so a refresh or a back-navigation does not inflate it; the flag never leaves the browser. Fetched on requestIdleCallback after the page has painted, with a 4s AbortController; on any failure (down, slow, bad JSON, private mode with no sessionStorage) the element stays hidden and nothing renders. Nothing is shown that was not just received: no cached number, no placeholder.
- Placed in the footer line that already existed on /de/ («© … DeutschSahla · DeutschSahla · زيارات: 4 · صُنع للمتعلمين العرب في ألمانيا»). Nothing new on the page.
- Verified: the endpoint answers 200 `{"value":n}` with `access-control-allow-origin: *`; in the rendered page the footer reads «زيارات: 4» and the wrapper unhides only after the number arrives.
- sw.js: en and fr shells are no longer precached (PRECACHE_LANGS = ['de']); site detection still knows all three so an old /en/ link still works. That removes en's 445,339 B course.json plus its site/stats/index from every install. VERSION v2-133acf4c21.
- Door proof, served the way Pages serves it (repo root at /almaniti/): /almaniti/ lands on /almaniti/de/ with the German home's title and h1; /almaniti/#/learn/a1 lands on /almaniti/de/#/learn/a1 and renders the level page with its four section cards. The earlier 404 screenshot was taken against a preview server whose root did not contain the repo — my error, not the forwarder's.

### Guide footers carry the same count; generator sitemap fixed

- The two guide pages now carry the same quiet «زيارات: n» in the footer line that already held the links: same service, same sessionStorage gate, same fail-silent rule, inline so a static page needs no module. Verified in the rendered page: «زيارات: 5», no page errors.
- build/seo_pages.py would have put en/ and fr/ back in the sitemap on its next run; its path list now emits the German pages and the two guides only.
- SEO sweep of the 19 built pages: every indexable page has one h1 and its own title; the eight legacy shims (/learn/, /exam/, /learn/a1…c1/, /learn/fr-a1/) already carry noindex,follow and a canonical to the /de/ page, so their repeated title cannot compete in search. The app shell /de/index.html has no static h1 — the h1 is rendered by the app; every crawlable counterpart under /de/learn/ and /de/exam/ has one.

### Shell title and description

- /de/index.html carried a generic `<title>DeutschSahla — تعلّم الألمانية</title>` while its own og:title was specific. Title is now «DeutschSahla — تعلّم الألمانية بالعربية من A1 إلى C1 (120 درساً)» (60 chars) and the description names the real numbers: 120 lessons, a 1 279-word dictionary with pronunciation, 5 timed mock exams, free, no signup, works offline. og: and twitter: descriptions follow the same text. The app still overwrites title/description per route at runtime; this is what a crawler and a no-JS visitor get.
- No static h1 was added to the shell (main's call: the app draws its own h1, a second one would be worse than none).
- Hero backdrop: I built the slot, then reverted it. `.hero` already owns `::before` (two radial gold/blue glows) and `::after` (an overlay) in landing.css, and appending a second set silently replaced the glow — a regression I caught by reading computed styles before shipping. The picture will go in as its own element next round, not by overriding those pseudo-elements. app.css is back to byte-identical with the live file. assets/js/heroart.js is in the tree as the data slot, not yet shipped.

## 04:34 UTC - hero h1 stop (investigated, NOT shipped)
- Report from main: h1 line 2 renders «إلى C1. بالعربية.» with the stop between C1 and بالعربية.
- Cause: not a bidi bug. That stop is sentence 1's own full stop; in RTL a stop after a Latin run
  renders to the left of the run = end of sentence 1. It only looks stranded because sentence 2
  continues on the same line. <bdi> around C1 changes nothing (per-character rects identical).
- Two fixes measured, both element shots DPR3 at 320 + 390 in /downloads/lv/:
  B «إلى C1 بالعربية.» (delete the one stop): box 353x77 / 283x67, identical to current, colours unchanged.
  C <br> before بالعربية: correct stop, but hero grows to 3 lines (116 at 390, 101 at 320).
- Decision with main. Tree left at the live markup; no delta cut.

## 04:39 UTC - hero h1 stop: B shipped as delta (almaniti-delta-h1stop.zip)
- assets/js/pages/home.js: `<em>إلى C1</em>. بالعربية.` -> `<em>إلى C1</em> بالعربية.` (one char removed).
- Real page /de/ measured: line 2 glyph order left->right ". ةيبرعلاب C1 ىلإ" = «إلى C1 بالعربية.» with the single
  stop at the line end. h1 box 353x77 at 390, 283x67 at 320 (unchanged), scrollWidth-clientWidth = 0 both.
- Delta: /downloads/almaniti-delta-h1stop.zip sha256 709fd79490bae1003e46e5d3f2e8d92e53248981deb6ed7f98363485a206e6f8
  gate_delta.py: 1 js parsed, 0 failures. zip content diffed clean against the tree.

## 04:39 UTC - bidi sweep (static + rendered), no other instance of the h1 defect
- Static: 75 built .html + .js/.md app strings, pattern Latin|digit + optional closing tags + . ، ! ؟ + Arabic
  => 96 matches: 12 period-after-latin, 69 comma-midclause, 15 numeral-heading. Full list:
  /downloads/almaniti-bidi-sweep.md
- Rendered at 390 on de/, de/learn/, de/learn/a1/, de/exam/, both guides, fr/learn/: 35 of them on screen,
  0 where the punctuation is separated from its Latin run by a line break, 3 commas landing at a line end
  (ordinary line breaking, not bidi).
- Nothing fixed: in all 12 period cases the stop is a real sentence boundary, so the one-character deletion
  would merge two sentences. Only the h1 was a two-word tagline where the merge was unambiguous.

## 05:16 UTC - cut 1 of the Lesen/Schreiben round: 12 reading texts + 14 writing tasks
- New data (de/en/fr, same German corpus like stories.json):
  data/reading.json  12 texts (A1 6, A2 6), each 91-173 words, 4-5 paragraphs with the Arabic
                     translation per paragraph and a 9-10 term glossary with example sentences.
  data/writing.json  14 tasks (A1 2, A2 2, C1 10), each prompt + Redemittel + model answer + 5-7 line self-check.
- Builders: build/reading.py and build/writing.py validate before writing (id shape, level band,
  every paragraph in both languages, glossary >= 8 and term present in the text, model inside the
  level's word band, no telc/certificate/correction claim, no invented audio or video).
  Sources: build/drafts/reading/*.json, build/drafts/writing/*.json.
- Wiring: data.js gains reading()/writing(); read.js merges the written texts with the story
  transcripts into the shelf it already had (same rendering: paragraph translation + glossary check)
  and only shows "شاهد القصة" when the entry actually has a video; write.js appends the workshop's
  own tasks after the trainer's mock-exam ones, deduped by id.
- stats.json recomputed by build_stats.py, which now counts both sources:
  de read 20 -> 32, write 30 -> 44. en read 0 -> 12, write 0 -> 14. fr read 0 -> 12, write 0 -> 14.
- sw.js: read.js and write.js were missing from SHELL_FILES in build/seo_pages.py, so a deploy that
  only touched them would not have moved the cache stamp. Added, stamp now v2-c68b478c0c.
- Verified in the browser at 390 and 320: shelf 32 cards with نص مكتوب/قصة chips, a written A1 text
  opens with 4 paragraphs, 9 glossary terms, 3 self-check questions and no story button, a story text
  still offers شاهد القصة, writing shelf 44 tasks with an A1..C1 group each, C1 model + 7 checks
  render, scrollWidth-clientWidth = 0 on #/read, #/read/a1-mein-morgen, #/write at both widths.

## Ratio, recorded here at the parent's request (31 Dec)
50 reading texts and 50 writing tasks will sit beside 1917 listening items once cut 2 lands. That is
not parity by item count and must never be presented as if it were: listening items are single
sentences, a reading text is 90-430 words, a writing task is a graded piece of work. Parity by count
would mean thousands of texts, which would be padding rather than depth. What must not be faked is
readiness: a level will not read as ready for reading or writing until it has its own texts and tasks.

## Known gap, next round's first item
The four section cards on a level page (#/learn/<level>) show SITE-WIDE counts from stats.json, so
/de/learn/c1 says "32 نصاً" although none of the 32 is a C1 text. The shelf itself is honest (it
names the levels that exist), but the card is not level-specific yet. Fix in cut 2: per-level counts
in stats.json and skillCards().

## 05:19 UTC - three corrections folded into the same cut (parent's call, not deferred)
1. Per-level counts. stats.json gains byLevel: {A1..C1: {listen, speak, read, write}} and
   skillCards({skills, level, byLevel}) now counts THAT level. Verified: /de/learn/a1 reads
   «9 نصوص · 10 مهام · 376 جملة بالصوت», /de/learn/b2 and /de/learn/c1 read «غير متوفر بعد» on
   Lesen (non-link, no promise) and «7 مهام» / «10 مهام» on Schreiben. A story labelled A2-B1
   counts in both A2 and B1, so the per-level read column sums to more than the site total; the
   code says so where it splits the label.
2. Arabic count forms. core.js gains arCount(n,{one,two,few,many}) and every dynamic count uses it:
   «9 مفردات» (was «9 مفردة»), «10 مهام», «9 نصوص», «12 نصاً», «0 كلمة · 0 جملة» in the draft counter.
3. Language: a1-das-neue-zimmer now uses der Karton (text + glossary), w-c1-kuendigung says
   «Falls Sie einen Nachweis benötigen, lege ich eine Kopie meiner Meldebescheinigung gern bei.»
   instead of presenting it as a rule.
Stamp moved to v2-fd4a8e8b6d. Overflow still 0 on #/read, #/write, #/learn/* at 390 and 320.

## 05:34 UTC - cut 2: B1/B2/C1 reading + B1/B2 writing
- reading.json now 24 texts: A1 6, A2 6, B1 4 (183-199 words), B2 4 (244-293), C1 4 (326-406).
  Every text has 5-6 paragraphs, per-paragraph Arabic, and 10-12 glossary terms from its own words.
  No statistics, studies or sources are invented in any of them; where a text argues, it argues.
- writing.json now 20 tasks: every level has 10. New: B1 3 (course enquiry, forum post, trip report),
  B2 3 (late-delivery complaint, mini-job application, statement on phones at school).
- stats: de read 32 -> 44, write 44 -> 50. byLevel: B2 read 4, C1 read 4, every level write 10.
- sw.js: reading.json and writing.json are cached on first open, so a corpus change has to move the
  cache stamp. They are now in SHELL_FILES; stamp v2-5b054be9c9.
- Writing half exercised end to end in the browser (the publisher had not): typed a draft into a C1
  task, counter read «10 كلمات · 1 جملة», opened the model (1081 chars, 7 checks), reloaded the page,
  and the draft and counter were still there. Screenshot: /downloads/lv/write-draft-after-reload-390.png
- Verified after the rebuild: shelf 44 cards, C1 text 6 paragraphs / 11 glossary / 3 questions and no
  story button, B2 text 5 paragraphs, write shelf 50 tasks in five groups of exactly 10, B2 model opens
  with 6 checks, level pages read «4 نصوص · 10 مهام» for B2 and C1. Overflow 0 at 390 and 320.

## 05:37 UTC - the shelf heading defect, and two content calls
- The lead joined level codes with an Arabic waw: «(A1 وA2 وB1...)». Between Latin runs the waw
  renders as an isolated glyph that reads as a "g", so the first line on /read said
  «(A1g A2g B1g B2g C1g)». Joined with « · » now, and the pixels were re-checked after the fix
  (/downloads/lv/read-lead-fixed.png, element shot at DPR3): «(A1 · A2 · B1 · B2 · C1)».
  This is why a screenshot must be READ, not just taken: my earlier check compared the JSON string,
  which contained a correct waw, and I did not read the glyph in the image.
  Swept the rest of the app for the same join: the only other Latin-list-with-waw is trainer.js:213
  («A1 و A2 ليس فيهما Sprachbausteine»), which is prose with spaces around the waw and reads correctly;
  left as it is.
- b2-pfand-und-mehrweg: «kann je nach Kommune dazu führen» instead of stating it as fact.
- b2-die-wohnungssuche: the «mehrere Dutzend Anfragen» claim is gone; the sentence is now the
  narrator's impression («Ich habe den Eindruck, dass …»).
- Draft proof retaken as an element shot of the task itself after a reload: typed German text,
  «24 كلمة · 3 جمل» and «محفوظ» in one frame (/downloads/lv/write-draft-proof.png). The earlier
  screenshot was a viewport shot that had scrolled away from the task, which proved nothing.

## Rule added 05:38 - never join Latin codes with an Arabic waw
An Arabic waw (و) between two Latin runs renders as an isolated glyph that reads as a "g" at 390px.
«(A1 وA2 وB1)» shipped on /read and looked like «(A1g A2g B1g)» while the source string was correct.
Join Latin codes with « · » (or a spaced word like «و» inside prose, never between codes).
Any new list of level codes, exam part codes or language codes must use a separator that cannot be
confused with a letter, and the rendered line must be read in a screenshot, not only compared as a string.

## 05:44 UTC - exam provenance (ids, honest labels, lighter band)
- build/exams.py writes an id (telc-a1-hoeren-t1-1), src ('trainer'|'exam') and srcId on every objective
  item: 254 items, 180 from the trainer bank, 74 fresh (all C1). Nothing was dropped.
- exam.js shows it twice: a chip on the shelf card («30 من 30 سؤالاً من بنك التدريب» / «أسئلتها خاصة بها»)
  and a line above the first question in the paper itself.
- The navy .callout at the top of #/exam is replaced by .ex-trainer-link, a gold-soft card with a ghost
  button: same words, far less weight.
- Correction recorded: the Teil splits were already correct. telc's own tables say B1 and B2 are
  Lesen 3 / Sprachbausteine 2 / Hören 3 / Schreiben 1 / Sprechen 3, and C1 Hochschule is
  Lesen 3 / Sprachbausteine 1 / Hören 3 / Schreiben 1 / Sprechen 2 - all three match our papers.
  My earlier claim that B1/B2 compress five Lesen Teile was recall, not a source, and was wrong.

## 05:46 UTC - 10 new lessons (2 per level) and the floating vocabulary
- New modules, one per level, written to the same depth as the existing ones: a1-m13 (عند الطبيب وكم
  الساعة), a2-m13 (في البنك ومكتب البريد), b1-m13 (مقابلة العمل والمكالمات), b2-m13 (الاجتماعات وإبداء
  الرأي), c1-m13 (الكتابة الأكاديمية: الربط والتحفّظ). Each module: 2 lessons, 3 goals, 8 vocabulary
  items with plural/example/Arabic, a grammar block with a table, a 6-line dialogue, 6 exercises with a
  reason each, 3 quiz items. Lessons per level: 24 -> 26. Modules 56 -> 61.
- build/lessons.py validates all of that before writing, and puts every new word into dict.json with its
  level and its taughtIn module. It also adopts an existing floating entry instead of adding a twin.
- build/dictmap.py attacks the 492: a floating word whose theme has a clear home (a module already
  teaching >=3 words of that theme) is appended to that module's lesson list and gets a level and a
  module. 182 words mapped that way. The 307 that remain are verbs (91), adjectives (50), the 'other'
  bucket (100), prepositions (25), question words (12) and 29 thematic leftovers: these have no
  thematic home, and pushing 91 verbs into whichever module teaches most verbs would invent a level
  for each of them. They stay in the dictionary, visible and filterable, until there is a per-word
  decision. That decision is with the parent.
- dict: 1279 -> 1307 entries, of which 1000 now carry a level and a module (was 787).
- sw.js: course.json, dict.json and the lesson files now move the cache stamp (they are cached on first
  open, so a content change would otherwise leave returning visitors on the old course). Stamp v2-745c7559f9.
- Verified in the browser at 390: /de/learn/a1 reads «26 درس», the new B1 lesson renders with its goals,
  8 vocabulary items, grammar table, dialogue and exercises, overflow 0.

## 05:50 UTC - Arabic count forms swept site-wide, honesty card compressed
- core.js gains NOUN (14 nouns, each with one/two/few/many forms) and arN(n,key). Every hand-built
  «number + noun» string in the app now goes through it: 21 files changed by the sweep, plus manual
  fixes in meta.js, listen.js (عنصر), me.js (نقطة), study.js (two filter counts).
  Lesson facts now read «15 دقيقة · 8 كلمات · 9 تمارين» and the section heads «8 كلمات», «6 تمارين»,
  «3 أسئلة». A rendered-page check flagged every count in the 3-10 range whose noun stayed singular.
- #/exam honesty card: the three lines stay, the long form sits behind a «المزيد» toggle that opens in
  place (aria-expanded wired, label flips to «أقل»). Height 284 -> 165 at 390 and 138 at 320; with the
  trainer link and page head tightened below 380px, the first paper card starts at 651 at 390 (was 774)
  and at 546 at 320, so it is on the first screen at both widths. Overflow 0.
- Copy: A1 subtitle is «Start Deutsch 1 · بنية telc، لا ورقة رسمية · نموذج DeutschSahla» and the other four
  subtitles gained «· نموذج DeutschSahla»; the dash above the first question is a full stop.

## 05:51 UTC - three fixes after the first live look
- The «المزيد» toggle now swaps: collapsed shows the three short lines, expanded hides them and shows
  the three long ones, and the label flips back to «المزيد». Verified by clicking it twice in the browser.
- The exam subtitle no longer gets uppercased: .tag carries text-transform:uppercase, so the brand came
  out as TELC. The subtitle has its own class (.ex-sub, text-transform:none) and the A1 name is written
  in natural case («Start Deutsch 1»), brand lowercase everywhere.
- a1-m13-l1 goal 2 was «تقول ما يؤلمك بصيغة mir tut … weh» - a German construction split into two Latin
  runs inside Arabic, the same class as the waw. It is now a whole sentence in one run:
  «تقول ما يؤلمك بجملة كاملة: Mir tut der Kopf weh.»
- Build order matters and is now recorded here: build/lessons.py rewrites lesson files from the drafts,
  so build/dictmap.py must run AFTER it, or the mapped vocabulary disappears from the lessons.

## 05:59 UTC - count suffixes and the double tanwin
- exam.js appended a second tanwin after arN(...,'question'): «30 سؤالاًاً» in three places (the shelf chip
  and both branches of the provenance line). The noun table was right; the templates were not. Fixed.
- home.js had the case the parent predicted, twice: `${arN(lvNames(soon),'module')}ها` in the status line
  and again in the FAQ answer. Two faults in one: the argument was a string of level names, not a number,
  and the noun took a ـها suffix («وحدةها» at 11 and up). Both sentences now say «…: وحداتها مبنية» with
  no count at all, which is what they meant.
- Audited every other place a count noun could take a suffix: no remaining arN call followed by ـها/ـه/ـهم,
  and no template expression followed by an Arabic possessive. The one «وحدها» on /listen and /speak is the
  ordinary word for "alone", not a count.
- build/audit_counts.mjs is the rendered check, now covering the whole family: «اًاً», «ةها», «ةه», and any
  count in the 3-to-10 range whose noun stayed singular. Ran it over 16 routes at 390: clean.
