# The A1 course: what it is, and the one thing it was missing

Written down so the next person does not "fix" what is not broken.

## Measured facts (read from `de/data/`, not estimated)

| | |
|---|---|
| A1 modules | 13 (26 lessons, 387 minutes of content) |
| Shape of a lesson | 14–18 minutes · 8–16 words · 6 exercises (2 multiple choice, 2 gap-fill, 2 sentence-order) · 3 quiz items · a 6-line dialogue |
| Exercise prompts in A1 | 236, of which **236 distinct** — the level never recycles an item |
| Module 13 | looks like a repeat of modules 2 and 10 by title; it is a **review**, not a duplicate: 4 of 8 words overlap with the earlier lessons, and **0** exercises do |

Two changes that look helpful and are not:

- **Do not merge or delete module 13.** It is the level's revision. Its overlap in vocabulary is the point.
- **Do not add variety for its own sake** (rotate the exercise order, drop a new type in every fourth lesson). A learner spots the pattern again within one lesson, and nothing has been asked of them that was not asked before.

## The finding: the demand never rises

Measured across all 26 A1 lessons (and the same in A2):

- every multiple choice has **exactly 3 options**, from lesson 1 to lesson 26;
- every gap-fill answer is a **single word**, and from module 3 on that word is usually **in the vocabulary list printed above it** — so the exercise can be answered by scrolling up and copying;
- the sentence-order item is 4–7 words and does not get longer as the level goes on;
- the only lesson that differs is module 13, which is all multiple choice.

So nothing in A1 asks the learner to *produce* German. Recognition is asked in every module; production is asked in none. That is the quit point, not the sameness of the shape.

## The fix that was cut

From **module 6 on**, every lesson ends with one extra item: `type: 'produce'`. The Arabic of one line from the lesson's own dialogue is shown and the learner writes the German. The shortest line is chosen so the first attempt is winnable, the answer is normalised (`norm()` in `core.js`) so punctuation and case do not punish, and a wrong answer prints the sentence.

It is built from data the lesson already has (`dialog[].de` / `.ar`), so no lesson JSON changed and no content was written. Modules 1–5 stay recognition-only on purpose: production before the basics is a different way to lose a beginner.

## Two checks that need a real phone, not this sandbox

1. **The reminder.** At the end of a lesson: «أضف تذكيراً يومياً» downloads `deutschsahla-reminder.ics`. On iOS: open it from Files → it should offer to add a daily event at the chosen time, whose notes carry the next lesson's link.
2. **The installed app after the route split.** Every route now loads its own module. Install the site to the home screen, then open a lesson you have opened before, with the phone in airplane mode.

## A trap in this codebase: generic data attributes on the document

`app.js` delegates clicks from `document`, and it used to own a bare `[data-reveal]`
selector for the home page's demo rows. Any new control that used the same attribute
name was silently caught by that handler first: the button still did its own job, but the
page threw `Cannot read properties of null (reading 'classList')` on every press, because
the handler expects a `.demo-row` above the button.

The handler is now scoped (`.demo-row [data-reveal]`), but the lesson stands: before
naming a new control `data-*`, grep `app.js` for the attribute. The lesson's answer button
is `data-show-answer` for this reason.

## The hours on the home page are generated, never typed

«ساعة دروس مكتوبة» comes from `de/data/stats.json`, which `build/build_stats.py` writes
from the lesson files themselves: it is the sum of every lesson's `minutes`. Run
`python3 build/build_stats.py de en fr` after touching any lesson file.

It is deliberately **lessons only**. It used to add `round(exam items × 0.8)` — a made-up
48 seconds per exam question — which put 42 hours on the page while the level cards added
up to 38.6, and nobody could say where the extra 203 minutes came from. The papers publish
their own durations (75 / 80 / 150 / 140 / 200 minutes), so those live in
`stats.json` as `examMinutes` and are counted as exam time, not as lesson content.

The level cards' hours are computed too: `data.js` sums each level's lesson minutes and
rounds to one decimal (6.5 / 7.2 / 7.4 / 7.8 / 9.7 = 38.6). The `hours` values stored in
`course.json` (6.0 / 6.7 / 6.8 / 7.2 / 9.1 = 35.8) are stale leftovers that nothing reads
at runtime — do not copy them anywhere, and do not "fix" the cards to match them.

Two rules from that:

- never type a number on a page that a generator can compute;
- if a headline figure is a sum of different kinds of content, say what kinds.

## The offline shell: emit a manifest, do not edit the worker

No workshop edits `sw.js` or `build/seo_pages.py` any more. A file can be correct and
still never reach the offline shell, because nobody added a line to a list in a file they
do not own — and that failure is silent.

So each workshop emits a manifest of the paths it owns. This one is
`build/shell/build.json`:

```json
{ "owner": "build", "paths": [ "assets/js/metrics.js", "assets/js/exercise.js", ... ] }
```

`paths` is the key the reader takes: repo-relative, no leading `./`. `owner` and `note` are
optional and end up as a comment in the generated block.

`python3 build/stamp_sw.py` runs once after every delta is applied: it unions every
`build/shell/*.json` into the worker's `SHELL` list and restamps `VERSION`. `seo_pages.py`
reads the same union instead of a hardcoded list. The reader also accepts a bare JSON array, and it walks `app.js`'s static import graph on
top of the union — so a module that is correct but unlisted is caught instead of silently
never cached. The list stays static inside the worker on purpose: a
worker that fetches a manifest during install has put a network dependency in the one
moment it must work without one.

**Existing gaps, for whoever writes that generator.** The hand-kept list in `sw.js` today
is missing three modules that `app.js` imports statically: `assets/js/wafloat.js`,
`assets/js/counter.js` and `assets/js/support.js`. A cold offline start with no network
still boots because the runtime cache picks them up after one online visit, but a fresh
install that goes offline before visiting home will fail on them. A generator that walks
the static import graph of `app.js` would have found all three; a hand list did not.

## The exam attempt, as a record

A finished paper writes one object into `store.s.exams[<exam id>]`. It is the shape a
database can take as-is later; nothing leaves the browser today.

```json
{
  "exam": "telc-b1",
  "pct": 45, "right": 27, "max": 60,
  "parts": { "lesen": { "right": 7, "max": 20, "points": 26.5, "pointsMax": 75, "teile": 3 } },
  "points": 81.5, "pointsMax": 180, "passMark": 108, "passed": false,
  "at": "2027-01-01", "duration": 165,
  "timedOut": [], "spent": 5,
  "review": [
    { "part": "lesen", "teil": 1, "item": 2, "qid": "b1-l-2",
      "chosen": 1, "correct": 3,
      "chosenText": "…", "correctText": "…",
      "why": "kostenlos + keine Anmeldung = بدون مال وبدون تسجيل." }
  ]
}
```

`review` holds the wrong items only, one entry each: which part, which Teil, which item
(1-based within the part), the item id, the option index chosen (`null` when the learner
left it blank), the correct index, both option texts as they were shown, and the one-line
Darija reason. Right answers are not stored: they are recomputed from the paper, and a
record without `review` (written before this change) still renders by rebuilding the list
from the run's own answers.

The result screen puts that list first, under «فين غلطتي», before the per-part breakdown;
the full question-by-question review stays folded below it. `examHistory` keeps the scores
of earlier runs and deliberately carries no review, so history stays small.

## Where the right answer sits

A paper where the correct option is always first is not a paper: it measures the habit of
tapping the top button. All six papers were reordered so the correct answer is spread flat
across the options — for four-option items a quarter each, for three-option items a third
each — with the sequence shuffled so it carries no pattern either.

The items that keep a fixed option order are the ones where the order is the format:
`richtig / falsch` and `richtig / falsch / nicht im Text`. Their order is conventional and
a learner expects it, so the balance there comes from the statements, not the positions
(about half of them are false). A true/false item gives a coin-flipper 50% of itself, which
is why every paper's «tap the first option» score still sits near 40%: that is the format,
not a leftover bias.

**If a paper is ever reordered again, the stored attempts stop lining up.** An attempt kept
in a browser holds `chosen` as an option index per item; after a reorder the same index
means a different option, so an old review would show the wrong mistake. Nothing is
published, nobody has an account, and no attempt exists outside the browsers that made
them — so this was safe to do once. Do not reorder again once attempts are in the wild;
change the paper's id instead.
