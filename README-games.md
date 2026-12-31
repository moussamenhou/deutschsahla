# DeutschSahla — الألعاب (Practice games)

Eight short, scored practice games built on the content already in the repo:
`data/dict.json` and the lessons in `data/lessons/` (vocabulary, `order`
exercises, `fill` exercises, grammar examples and the lesson dialogs). No new
content was written for the games and nothing under `data/` was touched.

The first four are the original set (`pairs`, `listen`, `build`, `blitz`).
The four after them, `spell`, `cloze`, `memory`, `dialog`, are the games
workshop's first wave; the section **The workshop's four** at the end of this
file documents them, and everything above it still describes the first four
exactly as it did.

Everything is plain ES modules + one stylesheet. No build step, no dependencies.

## Files

| File | What it is |
| --- | --- |
| `assets/js/games/kit.js` | Round chrome (header, time bar, result card), local score storage, countdown, audio clip player |
| `assets/js/games/bank.js` | Derives the game pools from `dict.json` and the lesson files |
| `assets/js/games/pairs.js` | Game 1 — matching pairs |
| `assets/js/games/listen.js` | Game 2 — listening quiz |
| `assets/js/games/build.js` | Game 3 — word building |
| `assets/js/games/blitz.js` | Game 4 — der/die/das rapid fire |
| `assets/js/games/spell.js` | Game 5, hear the word and build it from letter tiles |
| `assets/js/games/cloze.js` | Game 6, finish the sentence (the lessons' own fill exercises) |
| `assets/js/games/memory.js` | Game 7, the sentence empties out, name the word that went missing |
| `assets/js/games/dialog.js` | Game 8, put a real lesson dialog back in order |
| `assets/js/pages/games.js` | `#/play` index + route factory |
| `assets/css/games.css` | All game styling (tokens from `base.css`, gold accent only) |
| `index.html` | One added `<link>` for `games.css` |
| `assets/js/app.js` | Two routes, one import |
| `assets/js/ui.js` | `#/play` entry in the desktop nav and the phone tab bar |
| `assets/js/pages/home.js` | One footer link |
| `sw.js` | Cache version bumped to `almaniti-v2`, game files added to `SHELL` |
| `screenshots/` | Documentation only — safe to drop before deploying |

## Routes

```
#/play            index (four cards, best score and play count per game)
#/play/pairs      matching pairs
#/play/listen     listening quiz
#/play/build      word building
#/play/blitz      der/die/das rapid fire
#/play/spell      spelling from audio
#/play/cloze      finish the sentence
#/play/memory     the word that went missing
#/play/dialog     put the conversation in order
```

An unknown game id falls back to the index. Every page uses the existing
`shell()` from `ui.js`, so the top bar, tab bar, theme toggle and RTL layout
come from the app, not from the games.

## The four rounds

| Game | Round | Scoring |
| --- | --- | --- |
| مطابقة | 6 pairs, 12 tiles, 75 s | +100 a pair, −15 a mismatch (floored at 0), clear-all bonus of 5 × seconds left |
| سمع واختار | 8 items, 11 s each (88 s max) | +100, plus up to +60 for speed; alternates "pick the word" and "pick the meaning" |
| رتّب الجملة | 5 sentences, 18 s each (90 s max) | +150 first try (+up to 50 speed), +75 after a retry; the grammar rule appears after every sentence |
| der/die/das | 60 s, as many cards as you can | +50 with a streak bonus up to +50, −20 for a wrong tap; keyboard `1` = صحيح, `2` = خطأ |

Every round ends on a result card: score, correct/total, time, XP earned, best
score, and the list of what was missed (German + Arabic + the correction where
one applies). "عاود الجولة" restarts in place without a page reload.

## Data mapping

* **pairs** — `dict.json`, filtered to entries with a short German word and a
  short Arabic gloss, unique on both sides.
* **listen** — `dict.json` ∩ `audio.json` (all 817 words have a clip; the filter
  runs anyway), played through `assets/audio/v/*.mp3`. Distractors prefer the
  same part of speech or theme.
* **build** — lesson `exercises` of type `order` first (48, they carry the Arabic
  prompt), then `grammar.examples` (194), filtered to 3–9 words, de-duplicated.
  Each sentence carries its lesson's grammar title and tip.
* **blitz** — three card kinds from `dict.json`: article check (495 nouns), plural
  check (417 nouns with a plural), meaning check (all words).

## Storage

Scores live under the key `almaniti.games.v1`, separate from the app's
`almaniti.v1` state so nothing in the existing profile can be disturbed:

```json
{"v":1,
 "best":{"pairs":{"score":964,"right":6,"total":6,"seconds":2,"at":"2026-12-30"}},
 "plays":{"pairs":1},
 "last":{"pairs":{"score":964,"right":6,"total":6,"seconds":2,"missed":[...],"at":"2026-12-30"}}}
```

XP is paid into the existing progress system with `addXp()` from `core.js`
(`max(4, round(score / 12))` per round), so ranks, streaks and badges keep
working. The header XP only refreshes on the next page render; the result card
shows the XP earned for that round.

## Design notes

* One accent: the site gold (`--gold`). German text uses the existing `.de`
  class (LTR isolate, Inter) and carries `lang="de"` for hyphenation.
* No confetti, no mascots, no emoji in the game UI. Numbers are tabular Latin.
* Dark theme comes free from the tokens in `base.css`.
* `prefers-reduced-motion` is respected by the existing global rule.
* Nothing is sent anywhere: the games read static JSON and write localStorage.

## Install

Copy the files over the repo root, keep the paths, then deploy as usual. If the
service worker is live, `almaniti-v2` replaces `almaniti-v1` on the next visit;
audio is still cached on first play, unchanged.

## Verification done

Ran in headless Chrome against a local static server, at 1280×900 and 360/390
wide, light and dark:

* all four routes render, no console or page errors, no failed requests;
* a build sentence can be assembled, checked, and reveals the right grammar rule;
  a wrong order marks the misplaced words; the next sentence loads;
* keyboard answers register in blitz, streak and score move;
* a full pairs board can be cleared and produces a result card; replay resets it;
* a listen item offers four distinct options with exactly one correct;
* best score, play count and misses persist in `almaniti.games.v1`;
* `#/play/nope` falls back to the index.

## The workshop's four

Same chrome, same storage, same XP: only the mechanic and the skill are new.
Each round reads its items out of the course files, so a corrected sentence or a
new dialog shows up in the game without the game being touched.

| Game | Round | What it trains | Scoring |
| --- | --- | --- | --- |
| `spell` | 5 words, 22 s each | writing a word from its sound, including ä ö ü ß (é è ê à ç on the French site) | +100 clean + up to +40 for speed; a word finished after a wrong letter pays 30 |
| `cloze` | 6 sentences, 15 s each | the verb form or the word the sentence needs, with the lesson's own bracket hint | +100 + up to +50 for speed |
| `memory` | 5 sentences, 13 s each | holding a whole German sentence in the head while its words disappear | +120 + up to +40 for speed |
| `dialog` | 3 dialogs, 35 s each | who answers what, across four consecutive lines of a real dialog | +150 clean + up to +50 for speed; a dialog finished after a wrong tap pays 60 |

**Data.** `bank.js` grew four pools, all derived: `spellPool()` (dictionary words
that are one Latin word of 4–10 letters and have a clip), `gaps()` (the lessons'
`fill` exercises with exactly one gap and a bracket hint), `dialogs()` (lesson
dialogs of 4+ lines), and the existing `sentences()` for the memory round. No
item text is authored in the games.

**Wrong answers can never be right by accident.** In `spell` the tray holds the
word's own letters plus three decoys. In `cloze` the bracket names the verb or
the meaning, so a form of another word is wrong by the instruction, and the
distractors share the answer's capital letter and length class so the item is
not given away. In `memory` the gap is never the first word and the two decoys
are words that do not appear in the sentence. In `dialog` the four lines are a
consecutive window of one dialog and the pool hides who is speaking.

**Verified** in headless Chrome against a local server at 390×844 and 320×640,
light and dark, on `/de/`, `/fr/` and `/en/`: all eight routes render, every
round can be played to its result card, replay starts a fresh round, no console
error and no failed request; the letter slots stay on one line at 320 px wide.

## One thing to look at (not changed)

The phone tab bar is `position:fixed`, but `#app` carries `.fade-in`, whose
`animation: fi … both` leaves a computed `transform: matrix(1,0,0,1,0,0)`.
That transform makes `#app` the containing block, so the tab bar sits at the
bottom of the document instead of the bottom of the screen — on every page, not
just the games. It is easy to confirm: open any page on a phone and scroll.

A one-line fix, if you want it: in `assets/css/app.css`, drop the transform from
the `fi` keyframes (animate `opacity` only), or remove `both` from
`animation:fi .35s var(--ease) both`. I left it alone because it changes every
page in the app, which is outside this delivery.
