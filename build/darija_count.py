#!/usr/bin/env python3
"""Per-file Darija token count over the interface copy.

The marker list is a detector, not the definition: a file can read as dialect with none
of these words in it, and every file still gets read as sentences before it is called done.
This exists so the number can be watched falling, and so the same number can be reproduced
by anyone.

  python3 build/darija_count.py            # table, worst first
  python3 build/darija_count.py --total    # one line of totals
"""
import os, sys

TOKENS = ['ديال', 'كاين', 'ماشي', 'باش', 'دابا', 'شنو', 'غادي', 'شوف', 'دريل', 'كتصحح', 'كيخدم', 'واش']
# باش and ماشي are also fragments of ordinary MSA words (مباشرة, ماشية): count them only
# as whole words, never inside one
BOUNDED = {'باش', 'ماشي'}
# ف+ال contraction (فالألمانية) but not the preposition ف alone in a normal MSA word
import re
FAL = re.compile(r'(?<![\u0600-\u06FF])فال[\u0600-\u06FF]')

def scan():
    rows = []
    for dp, dn, fn in os.walk('assets/js'):
        for f in sorted(fn):
            if not f.endswith('.js'):
                continue
            p = os.path.join(dp, f)
            s = open(p, encoding='utf-8').read()
            counts = {}
            for t in TOKENS:
                if t in BOUNDED:
                    counts[t] = len(re.findall(r'(?<![\u0600-\u06FF])' + t + r'(?![\u0600-\u06FF])', s))
                else:
                    counts[t] = s.count(t)
            counts['فال…'] = len(FAL.findall(s))
            total = sum(counts.values())
            if total:
                rows.append((total, p, counts))
    rows.sort(reverse=True)
    return rows

def main():
    rows = scan()
    if '--total' in sys.argv:
        print(sum(r[0] for r in rows))
        return
    for total, p, c in rows:
        top = ' '.join(f'{k}{v}' for k, v in c.items() if v)
        print(f'{total:4d}  {p:36s} {top}')
    print(f'{sum(r[0] for r in rows):4d}  TOTAL over {len(rows)} files')

if __name__ == '__main__':
    main()
