#!/usr/bin/env python3
"""Split the exam part intros into layers: Arabic instruction, German source, time.

The defect this fixes: `intro` was one string. The Arabic instruction and the German
source text lived in it together, so the whole paragraph took the Arabic direction,
centred every line, and the German had no left edge to read from. A gap marker sat
inside a word and the base text ran into the next sentence.

What it writes, per affected part:

  "intro": [
    {"ar": "…the instruction, German-free…"},
    {"src": [{"kind": "p", "text": "German, gaps as {{1}} …"}]},
    {"src": [{"kind": "sections", "items": [{"k": "A", "text": "…"}]}]},
    {"ar": "…the next Teil's instruction…"}
  ]

Nothing is retyped: every German span is sliced out of the original string between its
own delimiters, so the wording cannot drift, and a check proves the same German words
come out as went in.

  python3 build/intro_blocks.py --check     # show what it would write
  python3 build/intro_blocks.py             # write de/data/exams.json
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PATH = os.path.join(ROOT, 'de', 'data', 'exams.json')

GERMAN = re.compile(r"[A-Za-zÄÖÜäöüß]{4,}")
GAP_SQUARE = re.compile('\u25a2\\s*(\\d+)')          # ▢1 — the marker the data carried
GAP_COMMA = re.compile('،\\s*(\\d+)\\s*…')           # «، 1 …» — the b2 letter's shape

# per part: the literal that ends the Arabic run, the delimiters of the German span,
# and how the span is laid out. `drop` replaces text inside the German span.
SPEC = {
    ('telc-a2', 'lesen'): [
        dict(ar_keep='رخصة CC BY-SA 4.0:', open='«', close='»', kind='p', close_last=True),
    ],
    ('telc-a2-2', 'lesen'): [
        dict(ar_keep='النص:', open='«', close='»', kind='p'),
    ],
    ('telc-a2-3', 'lesen'): [
        dict(ar_keep='النص:', open='«', close='»', kind='p'),
    ],
    ('telc-b2', 'lesen'): [
        dict(ar_keep='من 6 حتى 10:', open='\u2066', close='\u2069', kind='p'),
    ],
    ('telc-b2', 'sprachbausteine'): [
        dict(ar_keep='الرسالة:', open='«', close='»', kind='p', gaps='comma'),
    ],
    ('telc-b2-2', 'lesen'): [
        dict(ar_keep='اختر الحرف المناسب.', open='«', close='»', kind='p'),
    ],
    ('telc-b2-3', 'lesen'): [
        dict(ar_keep='اختر الحرف.', open='«', close='»', kind='p'),
    ],
    ('telc-c1-2', 'lesen'): [
        dict(ar_keep='تدخل مكانها في النص.', open='«', close='»', kind='p'),
        dict(ar_keep='كل سؤال يشير إلى قسم من A حتى E.', open='«', close='»', kind='sections'),
        dict(ar_keep='richtig / falsch / nicht im Text.', open='«', close='»', kind='p'),
    ],
    ('telc-c1-3', 'lesen'): [
        dict(ar_keep='6 جمل تدخل مكانها.', open='«', close='»', kind='p'),
        dict(ar_keep='كل سؤال يشير إلى قسم من A حتى E.', open='«', close='»', kind='sections'),
        dict(ar_keep='richtig / falsch / nicht im Text.', open='«', close='»', kind='p'),
    ],
    ('telc-c1-2', 'sprachbausteine'): [
        dict(ar_keep='الرسالة:', open='«', close='»', kind='p'),
    ],
    ('telc-c1-3', 'sprachbausteine'): [
        dict(ar_keep='الرسالة:', open='«', close='»', kind='p',
             drop=[('الكتابة', 'Schreiben')]),
    ],
}


# a German term inside the Arabic instruction is one word to the reader, so it never
# breaks across lines: «Selektives / Verstehen» and a lone «nicht im Text.» under a
# clause that wrapped are the same defect the separator dot had.
TERMS = ['Selektives Verstehen', 'richtig / falsch / nicht im Text.', 'Mündlicher Ausdruck:']

# copy: a digit that follows a Latin task name reads as a bare figure at phone size,
# because the Latin run and the dash beside it are neutrals in the bidi run. The word
# cannot be misread as a part number.
AR_COPY = [('Textrekonstruktion — 6 جمل', 'Textrekonstruktion — ست جمل')]


def tighten(s):
    s = str(s)
    for t in TERMS:
        s = s.replace(t, t.replace(' ', '\u00a0'))
    for a, b in AR_COPY:
        s = s.replace(a, b)
    return s


def clean_ar(s):
    s = s.replace('\u2066', '').replace('\u2069', '')
    s = re.sub(r'\s*\n\s*', ' ', s)
    s = re.sub(r'[ \t]{2,}', ' ', s)
    return s.strip()


def german_blocks(text, kind, gaps=None, drop=None):
    """One German span, as the blocks the renderer draws."""
    t = text
    if drop:
        for a, b in drop:
            t = t.replace(a, b)
    if gaps == 'comma':
        t = GAP_COMMA.sub(lambda m: ' {{%s}} ' % m.group(1), t)
        t = re.sub(r'[ ]{2,}', ' ', t).strip()
    t = GAP_SQUARE.sub(lambda m: ' {{%s}} ' % m.group(1), t)
    # a German letter uses a German comma; the data carried the Arabic one as the
    # separator around its gaps, and it has no place inside the sheet
    t = t.replace('،', ',')
    t = re.sub(r'[ ]{2,}', ' ', t)
    t = re.sub(r'\s+([,.;:])', r'\1', t)
    t = t.strip()
    if kind == 'sections':
        items, pos = [], 0
        for m in re.finditer(r'(?:^|\s)([A-E])\)\s', t):
            if pos:
                items.append(dict(k=last, text=t[pos:m.start()].strip()))
            last, pos = m.group(1), m.end()
        if pos:
            items.append(dict(k=last, text=t[pos:].strip()))
        return [dict(kind='sections', items=items)]
    return [dict(kind='p', text=t)]


def split_part(intro, spec):
    """The intro string as segments: Arabic runs and German spans, in order."""
    segs, pos = [], 0
    for cut in spec:
        keep = intro.index(cut['ar_keep'], pos) + len(cut['ar_keep'])
        g0 = intro.index(cut['open'], keep)
        g1 = intro.rindex(cut['close']) if cut.get('close_last') else intro.index(cut['close'], g0)
        for para in intro[pos:keep].split('\n\n'):
            ar = clean_ar(para)
            if ar:
                segs.append({'ar': ar})
        segs.append({'src': german_blocks(intro[g0 + 1:g1], cut['kind'],
                                          cut.get('gaps'), cut.get('drop'))})
        pos = g1 + 1
    for para in intro[pos:].split('\n\n'):
        tail = clean_ar(para)
        if tail:
            segs.append({'ar': tail})
    return segs


def flat(segs):
    """Every character a learner would read, for the fidelity check."""
    out = []
    for s in segs:
        if 'ar' in s:
            out.append(s['ar'])
        else:
            for b in s['src']:
                if b['kind'] == 'sections':
                    out += [x['text'] for x in b['items']]
                else:
                    out.append(b['text'])
    return ' '.join(out)


def tighten_all(data):
    """Apply the non-breaking terms to every intro, split or not. Idempotent."""
    n = 0
    for ex in data['exams']:
        for part in ex['parts']:
            intro = part.get('intro')
            if isinstance(intro, str):
                new = tighten(intro)
                if new != intro:
                    part['intro'] = new
                    n += 1
            elif isinstance(intro, list):
                for seg in intro:
                    if seg.get('ar') and tighten(seg['ar']) != seg['ar']:
                        seg['ar'] = tighten(seg['ar'])
                        n += 1
    return n


def main(argv):
    check = '--check' in argv
    if '--tighten' in argv:
        data = json.load(open(PATH, encoding='utf-8'))
        n = tighten_all(data)
        open(PATH, 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, indent=1))
        print('%d intros tightened' % n)
        return 0
    data = json.load(open(PATH, encoding='utf-8'))
    changed, problems = [], []
    for ex in data['exams']:
        for part in ex['parts']:
            spec = SPEC.get((ex['id'], part['id']))
            if not spec:
                continue
            intro = part.get('intro')
            if isinstance(intro, list):
                print('already split: %s / %s' % (ex['id'], part['id']))
                continue
            segs = split_part(intro, spec)
            allowed = set()
            for cut in spec:
                for _, new in cut.get('drop') or []:
                    allowed |= set(w.lower() for w in GERMAN.findall(new))
            before = sorted(set(w.lower() for w in GERMAN.findall(intro)))
            after = sorted(set(w.lower() for w in GERMAN.findall(flat(segs))) - allowed)
            if before != after:
                problems.append((ex['id'], part['id'],
                                 'lost: %s' % (set(before) - set(after)),
                                 'gained: %s' % (set(after) - set(before))))
            # no Arabic left inside a German block
            for s in segs:
                for b in s.get('src', []):
                    for chunk in ([b['text']] if b['kind'] == 'p' else [x['text'] for x in b['items']]):
                        if re.search('[\u0600-\u06FF]', chunk):
                            problems.append((ex['id'], part['id'], 'Arabic inside German: %s' % chunk[:60]))
            part['intro'] = segs
            changed.append((ex['id'], part['id'], segs))
    # every part, not only the eleven with a German source: an intro that is pure
    # Arabic becomes one {ar:…} layer, so no consumer ever meets two shapes and a
    # reader of the data cannot flatten a layer list to a string by accident.
    wrapped = []
    for ex in data['exams']:
        for part in ex['parts']:
            intro = part.get('intro')
            if isinstance(intro, str) and intro.strip():
                part['intro'] = [{'ar': tighten(intro)}]
                wrapped.append((ex['id'], part['id']))
    if wrapped:
        print('wrapped as one Arabic layer: %s' % ', '.join('%s/%s' % w for w in wrapped))
    for ex, pid, segs in changed:
        print('=' * 70)
        print('%s / %s' % (ex, pid))
        for s in segs:
            if 'ar' in s:
                print('  AR  ' + s['ar'])
            else:
                for b in s['src']:
                    if b['kind'] == 'sections':
                        for x in b['items']:
                            print('  DE[%s] %s' % (x['k'], x['text'][:90]))
                    else:
                        print('  DE  ' + b['text'])
    print('=' * 70)
    print('%d parts split' % len(changed))
    for p in problems:
        print('PROBLEM', p)
    if problems:
        return 1
    if not check:
        open(PATH, 'w', encoding='utf-8').write(
            json.dumps(data, ensure_ascii=False, indent=1))
        print('wrote ' + PATH)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
