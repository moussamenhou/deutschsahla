# DeutschSahla — A2 and B1 vocabulary example audio (patch)

Closes the last audio gap on the German side: the example sentences in the vocabulary rows of
A2 and B1. 369 example sentences had no clip (182 in A2, 187 in B1). Four of them appear in both
levels with identical text, so they share one file: this patch adds **365 new clips**, each keyed
by the site's own normaliser, and the remaining sentence instances resolve to the same files.

Nothing else is touched: no lesson JSON, no code, no exam, no router.

## Counts (measured, not estimated)

Read from the live lesson data `data/lessons/a2-m01.json` … `a2-m12.json` and
`b1-m01.json` … `b1-m12.json` (24 + 24 lessons, 192 + 192 vocabulary rows, no empty `ex` fields),
and tested with `norm()` taken verbatim from `assets/js/core.js` line 98 against the live
`data/audio.json`:

| Level | Example sentences | Already had a clip | Missing | Unique new clips |
|-------|-------------------|--------------------|---------|------------------|
| A2 | 192 | 10 | 182 | — |
| B1 | 192 | 5 | 187 | — |
| both | 384 | 15 | 369 | **365** |

The four shared sentences (identical text in A2 and B1, one clip each):
`ich habe den anschluss verpasst`, `wahrscheinlich bleibe ich in köln`,
`es gibt viele möglichkeiten`, `ich habe einen vorschlag`.

## Files

| Path | What |
|------|------|
| `data/audio.patch.json` | 365 new keys only (`norm(text)` → file name). Merge, do not replace. |
| `assets/audio/v/*.mp3` | 365 clips, no name collides with the site's existing clips or with either earlier C1 pack |
| `manifest.json` | sha256 and byte count for every file in this zip |

## Merge

```bash
python3 - <<'PY'
import json
audio = json.load(open('data/audio.json', encoding='utf-8'))
patch = json.load(open('data/audio.patch.json', encoding='utf-8'))
assert not (set(audio) & set(patch)), 'unexpected key collision'
audio.update(patch)
json.dump(audio, open('data/audio.json', 'w', encoding='utf-8'), ensure_ascii=False)
PY
```

Then copy `assets/audio/v/*.mp3` next to the other clips.

Voice, rate, encoding and naming are unchanged: Microsoft neural voice `de-DE-KatjaNeural`,
rate `-8%`, mono 24 kHz 32 kbit/s MP3, file name `md5(norm(text))[:12].mp3`.

After this patch every vocabulary example sentence in A1, A2, B1, B2 and C1 has a clip:
`data/audio.json` goes from 2160 entries on the live site to 3138 once this patch and the two C1
packs are merged.
