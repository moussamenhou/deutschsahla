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
- [ ] build/seo_pages.py — 75 text nodes (regenerates de/learn, de/exam, fr/learn)
- [ ] the Arabic in de/index.html, en/index.html, fr/index.html, index.html (chooser)

Done in this run, outside the pack: the three false claims about the language of
instruction (fr and en course descriptions, me.js French provenance line) and the
"من A1 +" fragment in learn.js.
