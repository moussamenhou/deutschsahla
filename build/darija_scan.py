#!/usr/bin/env python3
"""DeutschSahla — Darija census over the Arabic copy.

Reads every JSON data file and every JS module, extracts the Arabic strings, and reports
how many of them carry a *strong* Darija marker. Single-word glosses are counted separately
from prose, because a one-word gloss is rarely Darija while a sentence usually is.

  python3 build/darija_scan.py            # the whole tree, per pack
  python3 build/darija_scan.py --json     # machine readable
  python3 build/darija_scan.py --list data/lessons   # the offending strings themselves

The lexicon is deliberately narrow. Words that are also MSA are NOT markers: غير, باش, حتى,
كنت, دار, دير, خلي, برك. They are flagged in a second, weaker pass so a human can read them.
"""
import json, os, re, sys, collections

AR = re.compile(r'[\u0600-\u06FF]')

# tokens that are Darija and not MSA in any ordinary reading
STRONG = [
    'ديال', 'ديالي', 'ديالك', 'ديالنا', 'ديالو', 'ديالها', 'دابا', 'بزاف', 'شحال', 'كيفاش',
    'علاش', 'شنو', 'أشمن', 'اشمن', 'هاد', 'هادا', 'هادي', 'هادو', 'هادك', 'كاين', 'كاينة',
    'كاينين', 'ماشي', 'واخا', 'غادي', 'غان', 'صافي', 'ياك', 'دغيا', 'بحال', 'خدام', 'كيخدم',
    'كتخدم', 'نخدم', 'كندير', 'كيدير', 'كتدير', 'ندير', 'درت', 'دارت', 'مزيان', 'توحش',
    'راه', 'نتوما', 'نتا', 'نتي', 'فين', 'منين', 'وقتاش', 'شكون', 'واش', 'أجيل', 'دوز',
    'طوموبيل', 'كوزينة', 'سيمانة', 'بيسكليت', 'فرشيطة', 'شوفير', 'بلاتي', 'دابا', 'كنقرا',
    'كيقرا', 'كتقرا', 'نقرا', 'كنكتب', 'كيكتب', 'كتكتب', 'نكتب', 'كنسمع', 'كيسمع', 'كتسمع',
    'كنقول', 'كيڭول', 'كيگول', 'كتگول', 'كنشوف', 'كيشوف', 'كتشوف', 'باغي', 'باغية', 'كنبغي',
    'كتعرف', 'كنعرف', 'كيعرف', 'عرفتي', 'سمعتي', 'كتبتي', 'قلتي', 'جات', 'جاو', 'كيجي',
    'كتجي', 'نمشي', 'كيمشي', 'كت  ', 'غانمشي', 'خاصك', 'خاصني', 'خاصنا', 'باقي', 'مازال',
]
# tokens that exist in MSA too: reported separately, never auto-changed
WEAK = ['غير', 'باش', 'حتى', 'كنت', 'دار', 'دير', 'خلي', 'برك', 'من', 'ف', 'شي', 'كيف']

def norm(s):
    return re.sub(r'\s+', ' ', s)

def markers(s, table):
    hits = []
    for w in table:
        if w.strip() and w in s:
            hits.append(w.strip())
    return hits

def walk_json(obj, out):
    if isinstance(obj, str):
        if AR.search(obj): out.append(obj)
    elif isinstance(obj, dict):
        for v in obj.values(): walk_json(v, out)
    elif isinstance(obj, list):
        for v in obj: walk_json(v, out)

def data_strings(path):
    acc = []
    walk_json(json.load(open(path, encoding='utf-8')), acc)
    return acc

def js_strings(path):
    s = open(path, encoding='utf-8').read()
    out = []
    for m in re.finditer(r"'(?:[^'\\\n]|\\.)*'|\"(?:[^\"\\\n]|\\.)*\"|`(?:[^`\\]|\\.)*`", s, re.S):
        t = m.group(0)[1:-1]
        if AR.search(t): out.append(t)
    return out

PACKS = {
    'ui (assets/js)':        lambda: [p for dp, dn, fn in os.walk('assets/js') for p in [os.path.join(dp, f) for f in fn] if p.endswith('.js')],
    'lessons':               lambda: sorted('de/data/lessons/' + f for f in os.listdir('de/data/lessons') if f.endswith('.json')),
    'en':                    lambda: sorted(os.path.join(dp, f) for dp, dn, fn in os.walk('en/data') for f in fn if f.endswith('.json')),
    'fr':                    lambda: sorted(os.path.join(dp, f) for dp, dn, fn in os.walk('fr/data') for f in fn if f.endswith('.json')),
    'dict + vocab + listening': lambda: ['de/data/dict.json', 'de/data/vocab.json', 'de/data/listening.json'],
    'exams + trainer + stories': lambda: ['de/data/exams.json', 'de/data/trainer.json', 'de/data/trainer-new.json', 'de/data/stories.json', 'de/data/placement.json', 'de/data/sources.json', 'de/data/site.json'],
}

def scan():
    report = {}
    for pack, files in PACKS.items():
        strings = []
        for f in files():
            if not os.path.exists(f): continue
            try:
                strings += js_strings(f) if f.endswith('.js') else data_strings(f)
            except Exception as e:
                print('skip', f, e, file=sys.stderr)
        strings = [norm(s) for s in strings]
        distinct = sorted(set(strings))
        prose = [s for s in distinct if ' ' in s.strip()]
        words = [s for s in distinct if ' ' not in s.strip()]
        strong = [s for s in distinct if markers(s, STRONG)]
        weak_only = [s for s in distinct if s not in strong and markers(s, WEAK)]
        counts = collections.Counter()
        for s in strong:
            for w in markers(s, STRONG): counts[w] += 1
        report[pack] = {
            'strings': len(strings), 'distinct': len(distinct),
            'prose': len(prose), 'words': len(words),
            'strong': len(strong), 'strong_pct': round(100 * len(strong) / max(1, len(distinct)), 1),
            'strong_prose': len([s for s in strong if ' ' in s]),
            'weak_only': len(weak_only),
            'top_markers': counts.most_common(12),
        }
    return report

if __name__ == '__main__':
    if '--list' in sys.argv:
        pack = sys.argv[sys.argv.index('--list') + 1]
        for f in PACKS[pack]():
            if not os.path.exists(f): continue
            ss = js_strings(f) if f.endswith('.js') else data_strings(f)
            for s in ss:
                if markers(norm(s), STRONG): print(f, '|', norm(s)[:160])
        sys.exit(0)
    r = scan()
    if '--json' in sys.argv:
        print(json.dumps(r, ensure_ascii=False, indent=1)); sys.exit(0)
    tot = sum(v['distinct'] for v in r.values())
    tot_s = sum(v['strong'] for v in r.values())
    for k, v in r.items():
        print(f"{k:28} distinct {v['distinct']:6}  prose {v['prose']:6}  words {v['words']:5}  "
              f"Darija {v['strong']:6} ({v['strong_pct']:4}%)  weak-only {v['weak_only']:4}")
        print(f"{'':28} top: " + ', '.join(f'{w}×{n}' for w, n in v['top_markers'][:8]))
    print(f"{'TOTAL':28} distinct {tot:6}  Darija {tot_s:6} ({round(100*tot_s/max(1,tot),1)}%)")
