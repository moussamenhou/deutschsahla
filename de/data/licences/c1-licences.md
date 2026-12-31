# Sources and licences — C1 pack

Everything in this pack was written for DeutschSahla: the 24 lessons, the 48 dialogues, the
192 vocabulary entries, the 144 exercises, the 72 quiz items, the C1 exam mock (74 objective
items, 2 writing tasks, 3 speaking tasks) and all Arabic and Darija explanations. Nothing is
copied from a textbook, a commercial course, a language school or from telc's own papers.
No telc text, item or audio is reused or redistributed.

| # | Used in | What | Source | Author | Licence |
|---|---------|------|--------|--------|---------|
| 1 | `data/exams.json`, exam `telc-c1`, all parts | Exam structure only: number of parts, item counts, timings, points (48/22/48/48/48, total 214) and the 60 % pass rule | https://www.telc.net/sprachpruefungen/zertifikatspruefung/deutsch/telc-deutsch-c1-hochschule/ and the Handbuch telc Deutsch C1 Hochschule (4. Auflage), §5 and §8 | telc gGmbH | Format reference only — no text, item or audio reused |
| 2 | `data/lessons/c1-m01.json` … `c1-m12.json` | Lessons, dialogues, grammar boxes, exercises, quiz items | Written for DeutschSahla | DeutschSahla | Original work |
| 3 | `data/exams.json`, exam `telc-c1` | Reading passages, cloze text, listening scripts, writing prompts and models, speaking tasks | Written for DeutschSahla | DeutschSahla | Original work |
| 4 | `assets/audio/v/*.mp3` | 422 speech clips, one per German line | Text synthesised for DeutschSahla | DeutschSahla | Speech synthesis with Microsoft neural voice `de-DE-KatjaNeural`, rate `-8%` (same voice and rate as the rest of the site) |

## Third-party text

None. No public-domain literary text is used in this level, and no sentence was taken from
Tatoeba, Wikipedia or any other source. Where a claim needed a reference, the lesson states the
reference in the text itself (for example the telc format numbers in `c1-m12-l2`) instead of
quoting a source.

## Audio

Voice: `de-DE-KatjaNeural` (Microsoft, de-DE), rate `-8%`, encoded to mono 24 kHz 32 kbit/s MP3,
file name `md5(normalise(text))[:12] + ".mp3"` where `normalise()` is the function in
`assets/js/core.js` (lowercase, strip `.,!?;:„“"'’()[]`, collapse spaces). This is the same voice,
rate, encoding and naming scheme the rest of the site uses, so `data/audio.json` resolves the new
clips without any code change.
