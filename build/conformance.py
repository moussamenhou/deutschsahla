#!/usr/bin/env python3
"""Print every paper's shape against the official telc structure, part by part.

The shapes below are read from the official Übungstests, not from memory:
  A1  telc Start Deutsch 1, Übungstest 1 (5070-B00-010106)
  A2  telc Deutsch A2, Übungstest 1 (5090-B00-010107)
  B1  Zertifikat Deutsch / telc Deutsch B1, Übungstest 1
  B2  telc Deutsch B2, Übungstest (5023-B00-010201)
  C1  telc Deutsch C1, Übungstest 3 (5029B00030101)

Each entry is (questions, options per question, task). 'options' is the number of
answers a candidate chooses between on one item: 2 for richtig/falsch, 3 for
a/b/c, and the size of the board for a Zuordnungsaufgabe (headlines, ads, pool).

  python3 build/conformance.py            # the table, with mismatches flagged
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)

# (questions, options, task) per level -> part -> teil
OFFICIAL = {
    'a1': {
        # verified: Lesen T1 r/f, T2 "a oder b", T3 r/f; Hören T1 and T3 "a, b oder c"
        'hoeren': {1: (5, 3, 'a/b/c'), 2: (5, 3, 'a/b/c'), 3: (5, 3, 'a/b/c')},
        'lesen':  {1: (5, 2, 'richtig/falsch'), 2: (5, 2, 'a oder b'), 3: (5, 2, 'richtig/falsch')},
    },
    'a2': {
        # verified: Lesen T1 a/b/c, T3 "Anzeigen a-h" with one x; Hören T3 is a
        # Zuordnung onto a board ("Ordnen Sie zu und notieren Sie den Buchstaben")
        'hoeren': {1: (5, 3, 'a/b/c'), 2: (5, 3, 'a/b/c'), 3: (5, None, 'Zuordnung onto a board')},
        'lesen':  {1: (5, 3, 'a/b/c'), 2: (5, 2, 'richtig/falsch'), 3: (5, 9, 'ads a-h + x')},
    },
    'b1': {
        'lesen':  {1: (5, 10, 'ten headlines a-j for five texts'), 2: (5, 3, 'a/b/c'),
                   3: (10, 13, 'ads a-l + x')},
        'sprachbausteine': {1: (10, 3, 'a/b/c'), 2: (10, 3, 'pool a-o')},
        'hoeren': {1: (5, 2, 'richtig/falsch'), 2: (10, 2, 'richtig/falsch'), 3: (5, 2, 'richtig/falsch')},
    },
    'b2': {
        'lesen':  {1: (5, 10, 'ten headlines a-j for five texts'), 2: (5, 3, 'a/b/c'),
                   3: (10, 13, 'ads a-l + x')},
        'sprachbausteine': {1: (10, 3, 'a/b/c'), 2: (10, 3, 'pool a-o')},
        'hoeren': {1: (5, 2, 'richtig/falsch'), 2: (10, 2, 'richtig/falsch'), 3: (5, 2, 'richtig/falsch')},
    },
    'c1': {
        'lesen':  {1: (6, 4, 'gaps a-e'), 2: (6, 5, 'sections a-e'), 3: (12, 3, '11 r/f/nit + 1 title')},
        'sprachbausteine': {1: (22, 4, 'a/b/c/d')},
        # verified from the C1 structure table: T1 Globalverstehen 8 Zuordnungsaufgaben,
        # T2 Detailverstehen 10 3er-Mehrfachwahl, T3 Informationstransfer 10 Informationen
        # ergänzen - T3 is a gap-fill, not a multiple choice
        'hoeren': {1: (8, None, 'Zuordnung onto a board'), 2: (10, 3, 'a/b/c'),
                   3: (10, None, 'Informationen ergänzen (gap-fill)')},
    },
}



# The rows we know differ, each with the reason and what it will take. The gate fails
# on any mismatch that is not on this list, so the list can only shrink: a paper that
# adds a new row has to come here and say so, in a diff somebody reads.
ALLOW = {
    # A1: Lesen Teil 2 is "a oder b" and Teil 3 is richtig/falsch, ours offer three
    # options in both; Hören Teil 3 is a/b/c and ours offers two. Mechanical: options
    # out, options in, keys re-derived.
    ('telc-a1', 'lesen', 2): 'official a oder b, ours 3 options',
    ('telc-a1', 'lesen', 3): 'official richtig/falsch, ours 3 options',
    ('telc-a1', 'hoeren', 3): 'official a/b/c, ours 2 options',
    ('telc-a1-2', 'lesen', 2): 'official a oder b, ours 3 options',
    ('telc-a1-2', 'lesen', 3): 'official richtig/falsch, ours 3 options',
    ('telc-a1-2', 'hoeren', 3): 'official a/b/c, ours 2 options',
    ('telc-a1-3', 'lesen', 2): 'official a oder b, ours 3 options',
    ('telc-a1-3', 'lesen', 3): 'official richtig/falsch, ours 3 options',
    ('telc-a1-3', 'hoeren', 3): 'official a/b/c, ours 2 options',

    # A2: Hören Teil 3 is a Zuordnung onto a board; ours is three options per item.
    ('telc-a2', 'hoeren', 3): 'official Zuordnung board, ours 3 options per item',
    ('telc-a2-2', 'hoeren', 3): 'official Zuordnung board, ours 3 options per item',
    ('telc-a2-3', 'hoeren', 3): 'official Zuordnung board, ours 3 options per item',

    # B1 and B2 Lesen Teil 1: ten headlines a-j for five texts; ours gives a few per item.
    ('telc-b1', 'lesen', 1): 'official ten-headline board, ours 4 per item',
    ('telc-b1-2', 'lesen', 1): 'official ten-headline board, ours 4 per item',
    ('telc-b1-3', 'lesen', 1): 'official ten-headline board, ours 4 per item',
    ('telc-b2', 'lesen', 1): 'official ten-headline board, ours 3 per item',
    ('telc-b2-2', 'lesen', 1): 'official ten-headline board, ours 3 per item',
    ('telc-b2-3', 'lesen', 1): 'official ten-headline board, ours 3 per item',

    # B1 Lesen Teil 2 is a/b/c; ours offers four. Teil 3 is ads a-l with x; ours
    # offers four advertisements inside each question.
    ('telc-b1', 'lesen', 2): 'official a/b/c, ours 4 options',
    ('telc-b1-2', 'lesen', 2): 'official a/b/c, ours 4 options',
    ('telc-b1-3', 'lesen', 2): 'official a/b/c, ours 4 options',
    ('telc-b1', 'lesen', 3): 'official ads a-l board + x, ours 4 ads per item',
    ('telc-b1-2', 'lesen', 3): 'official ads a-l board + x, ours 4-5 ads per item',
    ('telc-b1-3', 'lesen', 3): 'official ads a-l board + x, ours 4-5 ads per item',

    # C1: Hören Teil 1 is a board of eight and Teil 3 is a gap-fill, not a multiple
    # choice; and c1-3 Lesen Teil 1 mixes three and four options where the other two
    # C1 papers use four throughout.
    ('telc-c1', 'hoeren', 1): 'official Zuordnung board, ours 2 options per item',
    ('telc-c1-2', 'hoeren', 1): 'official Zuordnung board, ours 2 options per item',
    ('telc-c1-3', 'hoeren', 1): 'official Zuordnung board, ours 2 options per item',
    ('telc-c1', 'hoeren', 3): 'official Informationen ergaenzen (gap-fill), ours multiple choice',
    ('telc-c1-2', 'hoeren', 3): 'official Informationen ergaenzen (gap-fill), ours multiple choice',
    ('telc-c1-3', 'hoeren', 3): 'official Informationen ergaenzen (gap-fill), ours multiple choice',
    ('telc-c1-3', 'lesen', 1): 'mixed 3 and 4 options, c1 and c1-2 use 4 throughout',
}

def main():
    data = json.load(open(os.path.join(SITE, 'de', 'data', 'exams.json'), encoding='utf-8'))
    bad = 0
    for e in data['exams']:
        lvl = e['level']
        print('\n' + e['id'])
        for part in e['parts']:
            qs = part.get('questions') or []
            if not qs:
                continue
            byt = {}
            for q in qs:
                byt.setdefault(q.get('teil'), []).append(q)
            for t, items in sorted(byt.items()):
                opts = sorted({len(q['opts']) for q in items})
                off = OFFICIAL.get(lvl, {}).get(part['id'], {}).get(t)
                if not off:
                    print('  %-16s T%-3s ours %2d q, %s  official: no row' % (part['id'], t, len(items), opts))
                    continue
                oq, oo, task = off
                # a row the source does not settle cannot pass by default: it has to be
                # named in the allowlist like any other known difference
                ok = (oo is not None and len(items) == oq and opts == [oo])
                known = ALLOW.get((e['id'], part['id'], t))
                if not ok and known:
                    ok = True
                    task = 'KNOWN: ' + known
                elif not ok:
                    bad += 1
                print('  %-16s T%-3s ours %2d q, %-9s official %2d q, %-4s %-34s %s'
                      % (part['id'], t, len(items), str(opts), oq,
                         '-' if oo is None else oo, task, '' if ok else '<-- MISMATCH'))
    print('\n%d mismatched rows' % bad)
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
