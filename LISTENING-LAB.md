# Listening lab — integration notes

`مختبر السمع` adds ear training to DeutschSahla on top of the audio the site already
has. A learner hears a sentence or a word, types or picks the meaning, and is
shown exactly what they missed. Nothing is recorded again: every drill plays an
existing mp3 from `assets/audio/v/`, resolved through the existing
`data/audio.json` map.

Routes:

| route | page |
| --- | --- |
| `#/listen` | lab home: level, pace, both modes, review queue, history, replay rules |
| `#/listen/dictate` | dictation session (10 items). `?w=1` = review queue only |
| `#/listen/ear` | ear training session (10 items). `?w=1` = review queue only |
| `#/listen/result` | result of the last session |

## Install

1. Copy the files in this zip over the repo, keeping the paths.
2. Nothing else to run: no build step, no new audio, no changes to
   `data/lessons/`, `data/audio.json`, `data/dict.json` or any German copy.
3. `index.html` is unchanged (no new stylesheet or script tag: `app.js` imports
   the new page module).

The zip contains only new or changed files. `MANIFEST.json` lists a sha256 and a
byte count for each one. `screenshots/` is evidence for the review, not part of
the app.

## Files

New:

| file | what |
| --- | --- |
| `assets/js/listen.js` | lab engine: pool, session building, word marking, replay counting, review queue, pace, result storage. No DOM, so it can be tested on its own. |
| `assets/js/pages/listen.js` | the four routes: index, dictation session, ear session, result |
| `data/listening.json` | the item index (generated, 200 KB) |
| `build/listening.py` | generator for `data/listening.json` |
| `LISTENING-LAB.md` | this file |

Changed:

| file | change |
| --- | --- |
| `assets/js/app.js` | four routes |
| `assets/js/core.js` | `listen` block in the default state, two icons (`ear`, `replay`), three badges |
| `assets/js/data.js` | `listening()` loader |
| `assets/js/ui.js` | `السمع` in the desktop nav **and** in the tab bar |
| `assets/css/app.css` | `/* listening lab */` block at the end + tab bar is now 6 columns |
| `assets/js/pages/home.js` | landing nav link + one feature card |
| `assets/js/pages/lesson.js` | "تمرّن على السمع" link next to the dialogue translation toggle |
| `assets/js/pages/me.js` | a small "مختبر السمع" card on the progress page |
| `sw.js` | new files added to the offline shell list |

## Data

`data/listening.json`:

```json
{ "v": 1, "built": "2026-12-30", "counts": {...},
  "sent":  [["Guten Morgen! Wie geht es Ihnen?", "صباح الخير! كيف حالك؟", "a1", "a1-m01-l1", "vex"], ...],
  "words": [["die Stelle", "الوظيفة / المنصب", "b1", ""], ...] }
```

* `sent` = 1145 sentences: lesson dialogue lines (565), grammar example
  sentences (191), vocabulary example sentences (389).
* `words` = 844 words: 635 lesson vocabulary words (with a level) + 209
  dictionary words that carry no level (`level: ""`).
* Every row was checked against `data/audio.json` at build time, so each one has
  an mp3. Rows without audio, without an Arabic translation, with a `___` gap or
  with mixed Arabic in the German text were dropped.

Audio file names are **not** stored in the index. At runtime the lab calls the
existing `audioUrl()` from `core.js`, so `data/audio.json` stays the single
source for the audio map and the index stays small.

Regenerate after lesson or dictionary changes:

```bash
python3 build/listening.py     # rewrites data/listening.json, prints the counts
```

## How a session works

* 10 items. Up to 3 of them come from the review queue (most missed first), the
  rest are fresh random items from the chosen level. The last 40 items are
  remembered so they do not come straight back.
* **Dictation**: the sentence plays, the learner types it, then sees the German
  with every word marked (heard / missed), the Arabic, what they typed with
  extra words marked, and the missed words as chips. Marking is an LCS alignment
  over normalised word keys, so word order and length differences are handled.
  Case and punctuation are ignored; a missing umlaut or `ß` is reported as a
  spelling note, not as a word the learner failed to hear.
* **Ear training**: a word or a sentence plays, four Arabic meanings, no
  translation before the answer. Distractors are taken from the same level and,
  for words, prefer the same kind (a noun with its article stays with nouns).
* **Replay, honestly**: the first listen and one replay are free. From the third
  listen every play is counted and shown (`تسميعات: 3`) on the item and in the
  result. An item answered right only after three or more listens is still saved
  to the review queue, because the ear did not catch it the first time.
* **Pace**: 0.75× / 0.9× / 1× / 1.15×, stored in the profile and applied to every
  play. The `+` chip steps up one rung; a result of 80% or more offers to step
  up and start the next session.
* **Result**: score, how many items were caught on the first listen / after one
  replay / after 3+, the missed items with their audio and the missed words, then
  the review queue, the step-up offer and the next actions.
* XP: 3 per caught item, +10 for a clean session. Badges: `ودن مفتوحة` (first
  session), `عشر جلسات سمع` (10 sessions), `ودن حادة` (a 100% session).

State lives in the existing `almaniti.v1` store under `listen`:

```
listen: {pace, level, kind, weak:{key:{mode,de,ar,level,lesson,words,n,last,plays}},
         recent:[key], last:{...}, stats:{dict:{n,caught,total},ear:{...}},
         best:{dict,ear}, hist:[...]}
```

`weak` is the review queue, keyed `d:<normalised sentence>` or `w:<normalised
word>`, one entry per item with its missed words and how many times it was
missed. It is what makes missed words come back.

## Limits worth knowing

* The audio is one voice (`de-DE-KatjaNeural`, generated at `-8%` in
  `build/audio.py`), so "1×" is already a calm pace and 1.15× is close to natural
  speed.
* Dictionary words carry no level in `data/dict.json`, so they only join sessions
  when the learner picks `كل المستويات`. Guessing a level for them would have
  been invented data.
* Ear-training distractors are picked by level and word kind, not by meaning
  similarity: some options are easy to eliminate by grammar alone.
* The lab reads `data/listening.json` and `data/audio.json` only. It never writes
  to the course data.

## Cache

`sw.js` gets `./assets/js/listen.js`, `./assets/js/pages/listen.js` and
`./data/listening.json` added to `SHELL`. The cache version `V` was **not**
bumped on purpose: bumping it deletes the cached audio (34 MB) and every learner
would download it again. The fetch handler is network-first for data and assets,
so the new files land without a version change.

## Verification

Checked in headless Chrome (430×932 and 1280×1000) against a local static server:

* full dictation session, 10 items, correction on every item, result page
* review-queue session (`?w=1`, 7 items) and the empty queue case
* full ear-training session (90%) including the pace step-up card
* no console errors or uncaught exceptions in any of those runs

`screenshots/` holds: `01` lab home (desktop), `02` **a dictation item being
corrected**, `03`/`04` **the result**, `05` ear training correction, `06` lab home
(mobile), `07` review-queue session, `08`/`09` ear result with the pace step-up,
`10` the lab card on the progress page, `11` the landing nav.
