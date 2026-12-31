# DeutschSahla — Part Trainer (تدريب على الأجزاء)

A trainer that drills **one exam part at a time** for all four levels (A1, A2, B1, B2), next to the
existing full mocks. Short runs, instant Arabic feedback, exam pace per item, and a score for the
part at the end.

خلاصة بالعربية: هاد الإضافة كتخلي المتعلم يدرب جزء واحد (سمع، قراءة، قواعد، كتابة، محادثة) بلا ما يدوز
امتحان كامل. دريل من 5 حتى 10 أسئلة، تصحيح فوري مع سبب الجواب بالعربية، مؤقت بالإيقاع ديال الامتحان
بلا رسوب، ونقطة الجزء فالنهاية مع أضعف الأجزاء. التقدم كيتسجل فالمتصفح وكيبقى من بعد الريفريش.

Everything here is additive. No existing page, route, data file, audio file or German content was
changed except the four small edits listed under *Changed files*.

---

## 1. Where the routes go

Registered in `assets/js/app.js`, inside the existing `routes` array. **Order matters**: the
`/result` route must come before the run route, and the run route before the level route.

| Route | Page | What it shows |
| --- | --- | --- |
| `#/trainer` | `trainerIndex` | levels, drills done, weakest parts |
| `#/trainer/<level>` | `trainerLevel` | the parts of that level (`a1`, `a2`, `b1`, `b2`) |
| `#/trainer/<level>/<part>` | `trainerRun` | the drill itself (`hoeren`, `lesen`, `sprachbausteine`, `schreiben`, `sprechen`) |
| `#/trainer/<level>/<part>/result` | `trainerResult` | score of the last run for that part |

Entry points: the exam index (`#/exam`) now has a card at the top linking to `#/trainer`, and every
trainer page links back to its level and to the full mock. The bottom tab bar still points at
`#/exam`; the trainer highlights that tab (`shell(..., {active:'exam'})`).

## 2. Files

### New

| Path | Size | What it is |
| --- | --- | --- |
| `data/trainer.json` | 174 KB | the drill bank: per level, per part, every item and task, the pace and the part intros. Loaded lazily, only on trainer routes. |
| `data/trainer-new.json` | 89 KB | the items written for the trainer, as authored (input for the build script). |
| `build/make_trainer.py` | 12 KB | generator: merges `exam-format.json` + `exams.json` + `trainer-new.json` → `trainer.json`, validates every item. |
| `assets/js/pages/trainer.js` | 39 KB | the four pages (index, level, run, result). |
| `assets/css/trainer.css` | 4 KB | trainer-only styling; reuses the site tokens and existing classes. |

### Changed (4 small edits)

| Path | Edit |
| --- | --- |
| `assets/js/app.js` | imports the four page functions and adds the four routes (before `#/me`). |
| `assets/js/data.js` | one line: `export const trainer=()=>getJSON('data/trainer.json');` |
| `assets/js/pages/exam.js` | one card added at the top of the exam index, linking to `#/trainer`. Delete it if you want the trainer reachable only by URL. |
| `index.html` | one line: `<link rel="stylesheet" href="assets/css/trainer.css">` after `landing.css`. |

Nothing else in the repo is touched: no lesson data, no audio, no `exams.json`, no `exam-format.json`,
no `sw.js`, no fonts.

## 3. What it needs

* **`data/trainer.json`** — the only runtime dependency. If it 404s the trainer pages throw the app's
  normal error page; the rest of the site is unaffected.
* **No build step, no npm, no new libraries.** `trainer.js` is a plain ES module like the other pages.
* **No new storage keys.** Progress lives in the existing store (`localStorage` key `almaniti.v1`) under
  `s.trainer = {runs:[], byPart:{}, size:{}}`, created lazily on first use, so old saves keep working.
  The in-progress drill lives in `sessionStorage` under `almaniti.trainer.run` and is deleted when a run
  finishes.
* **Audio.** Items taken from the mocks keep their `say` text and use `data/audio.json` exactly like the
  exam page (`hasAudio` is computed in the build by matching the normalised text against the manifest).
  The new listening items have no audio file, so the play button falls back to the browser's German
  voice (`speechSynthesis`, `de-DE`) and the UI says so. No audio files were added.
* **Content size.** 320 items/tasks: 198 reused from the four mocks, 122 written for the trainer.

## 4. Integration steps

1. Copy the five new files to the same paths.
2. Apply the four changed files (or just the diff: 4 routes + 1 import in `app.js`, 1 loader line in
   `data.js`, 1 `<a class="callout">` block in `exam.js`, 1 `<link>` in `index.html`).
3. Deploy. `#/trainer` is live immediately; nothing else changes on the site.
4. Optional — offline: add `'./assets/js/pages/trainer.js'`, `'./assets/css/trainer.css'` and
   `'./data/trainer.json'` to the `SHELL` array in `sw.js`. Without it the trainer still works: the
   service worker's network-first handler caches them on first visit.
5. Optional — navigation: add `{href:'#/trainer',label:'التدريب',icon:'target',id:'trainer'}` to `NAV`
   (desktop) and/or `TABS` (mobile, which already has five entries) in `assets/js/ui.js`, and pass
   `{active:'trainer'}` from the trainer pages instead of `{active:'exam'}`.
6. Optional — progress page: the numbers for a "التدريب" block on `#/me` are
   `store.s.trainer.byPart['<level>:<part>'] = {runs, last, best, at}`.

## 5. How a drill behaves

* **Run size.** Objective parts: 5, 8 or 10 items (default 8). Schreiben: 1–3 tasks (default 2).
  Sprechen: 1–3 tasks (default 3). The choice is remembered per part type.
  *Writing 5–10 essays in one sitting is not a drill, so productive parts use 1–3 tasks instead of
  5–10 items — the only place this deviates from the brief.*
* **Pace.** One countdown per item, taken from the official minutes in `exam-format.json`
  (A1 Hören 80 s, A1 Lesen 100 s, B1 Hören 90 s, B1 Lesen 180 s, B2 Hören 60 s, B2 Lesen 150 s,
  Schreiben 1800 s per task, Sprechen 300 s per task). B1 Lesen + Sprachbausteine share one 90-minute
  block in the real exam, so it is split 60/30 there (180 s / 90 s per item).
* **No hard fail.** When the countdown hits zero the bar turns red and a line appears: keep going, the
  item is only flagged as over time. Nothing auto-submits and nothing is graded as a fail.
* **Instant feedback.** On answering: the right option turns green, a wrong pick turns red, and an
  Arabic explanation of why the right answer is right appears, plus the German transcript for listening
  items. Every item is locked once answered.
* **Productive parts.** The learner writes in a textarea (autosaved in the session) or speaks and records
  on their phone, then reveals the model answer and ticks a short self-check list. That list is the
  score, and the result page labels it as self-assessed.
* **After the run.** Score for that part (%), which items were missed with the correct answer and the
  reason, the pace actually kept versus the exam pace, the weakest parts of that level, and a full
  answer list. The "weakest part" claim is only made once two parts of that level have a score (and
  "weakest overall" once three parts across levels do); before that the page says so instead.
* **Progress.** Every finished run is stored locally, survives reload, and is capped at 120 runs. A
  reload in the middle of a drill resumes at the same item with a fresh clock; `ابدا من جديد` throws
  the run away and starts over.
* **XP.** A finished run calls the existing `addXp` (2 XP per correct answer, 12 for a productive run),
  so the streak, the daily XP chart and the badges on `#/me` keep working.

## 6. Content and the telc line

* The structure (parts, Teile, item counts, minutes, points, pass marks) comes only from
  `data/exam-format.json`, which already documents its source (telc's official pages and Übungstest 1).
* The items are ours: 198 reused from `data/exams.json` and 122 written for this trainer
  (`data/trainer-new.json`, per level: 6 Hören, 6 Lesen, 8–10 Sprachbausteine, 6 Schreiben,
  3–4 Sprechen). Nothing is copied from a telc exam.
* **A1 and A2 have no Sprachbausteine in the official structure.** The trainer still offers grammar
  drills there, but the part is marked `إضافي` on the level page with a line saying it is not part of
  the A1/A2 exam. Remove it by dropping the `EXTRA` entries in `build/make_trainer.py` if you would
  rather not show it at all.
* The notice already used by the site (`data/exam-format.json` → `notice`) is repeated at the bottom of
  the trainer index and result pages.

## 7. Regenerating the data

```bash
python3 build/make_trainer.py     # from the repo root
```

It reads `data/exam-format.json`, `data/exams.json` and `data/trainer-new.json`, checks every item
(unique ids, answer index inside the options, a `why` on every item, a `say` on every listening item,
title/prompt/model on every task) and writes `data/trainer.json` minified. If a check fails it prints
the problems and exits non-zero without writing. Add items by editing `trainer-new.json` and re-running
it; the mock items are picked up automatically.

## 8. Tested

Chrome, desktop 1280×1000 and mobile 390×844, Arabic RTL, light and dark theme: index → level → drill →
result, a full objective drill (8 items), a writing drill with the model and self-check, a speaking
drill, skipping an item, reloading mid-drill, restarting a drill, and the result page after a reload.
Also applied to a clean clone of `moussamenhou/almaniti` (only these files) with no console errors.
Screenshots are in `screenshots/`.
