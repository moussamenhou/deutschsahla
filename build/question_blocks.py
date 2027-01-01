#!/usr/bin/env python3
"""Split a reading question's German quote out of its Arabic prompt.

The defect this fixes: a reading question was one string, ««Wegen Renovierung bleibt die
Bäckerei am Montag geschlossen.» متى المخبزة مغلقة؟». One paragraph, one direction, so the
Arabic prompt landed inside the German sentence and the closing guillemet fell wherever
the line broke. A learner has to read the German as a sentence to answer, so the quote
gets the same treatment the part intro's German got: its own sheet, LTR, left aligned,
fixed left edge, the same surface and edge as the intro sheet.

What it writes, per question that carries a quote:

  "q":     "متى المخبزة مغلقة؟",               # the prompt alone, German-free
  "quote": [{"kind": "p", "text": "Wegen Renovierung bleibt die Bäckerei am Montag geschlossen."}]

The field is `quote` and not `src`: a question already carries `src`, the string "exam"
or "trainer", which says which pool it came from. Overwriting it would have quietly
dropped that.

Nothing is retyped: the German is sliced out between the guillemets that already
delimited it. The guards: every German word that was in the string is still there, no
Arabic is left inside a German block, and a part whose questions carry quotes must
carry one on every question, so a learner never meets two layouts in one Teil.

  python3 build/question_blocks.py --check    # show what it would write
  python3 build/question_blocks.py            # write de/data/exams.json
"""
import json, os, re, sys
from intro_blocks import PATH, GERMAN, german_blocks

QUOTE = re.compile('«(.*?)»', re.S)


def german_quote(q):
    """The quoted span, but only when it is actually German.

    A guillemet is not proof: the a2-2 and a2-3 statements are Arabic inside Arabic
    quotation marks, and slicing those out would move a learner's own language onto
    the German sheet."""
    m = QUOTE.search(str(q or ''))
    if not m or not GERMAN.search(m.group(1)):
        return None
    return m


def arabic_words(s):
    return sorted(w for w in GERMAN.findall(s or '') if True)


def split_question(q, part_id, qi, problems):
    m = german_quote(q)
    if not m:
        return None
    german = m.group(1).strip()
    rest = (q[:m.start()] + ' ' + q[m.end():])
    rest = re.sub(r'\s{2,}', ' ', rest).strip(' ،.:؛')
    # Teil 2 hands the learner a German statement to judge, with no Arabic prompt at
    # all: there the whole question is the quote, and an empty prompt is the truth.
    if re.search('[\u0600-\u06FF]', german):
        problems.append((part_id, qi, 'Arabic inside the German quote: %s' % german[:60]))
        return None
    return rest, german_blocks(german, 'p')


def main(argv):
    check = '--check' in argv
    data = json.load(open(PATH, encoding='utf-8'))
    changed, problems = [], []
    for ex in data['exams']:
        for part in ex['parts']:
            qs = part.get('questions') or []
            # a part holds several Teile, and each Teil is its own layout: Teil 1 and 2
            # quote a notice, Teil 3 hands out situations with no German at all. The
            # guard is per Teil, so a learner never meets two layouts inside one Teil.
            groups = {}
            for i, q in enumerate(qs):
                groups.setdefault(q.get('teil'), []).append(i)
            for teil, idx in groups.items():
                has = [bool(german_quote(qs[i].get('q'))) for i in idx]
                if any(has) and not all(has):
                    bare = [i + 1 for i, h in zip(idx, has) if not h]
                    problems.append((ex['id'], part['id'],
                                     'Teil %s mixes quoted and unquoted questions, bare: %s'
                                     % (teil, bare)))
            if not any(german_quote(q.get('q')) for q in qs):
                continue
            for qi, q in enumerate(qs):
                if isinstance(q.get('quote'), list):
                    continue
                before = sorted(set(w.lower() for w in GERMAN.findall(str(q['q']))))
                ar_before = len(re.findall('[\u0600-\u06FF]', str(q['q'])))
                out = split_question(str(q['q']), part['id'], qi + 1, problems)
                if not out:
                    continue
                prompt, src = out
                after = sorted(set(w.lower() for w in GERMAN.findall(prompt))
                               | set(w.lower() for w in GERMAN.findall(src[0]['text'])))
                ar_after = len(re.findall('[\u0600-\u06FF]', prompt))
                if before != after or ar_before != ar_after:
                    problems.append((ex['id'], part['id'], qi + 1,
                                     'german lost: %s gained: %s | arabic chars %d -> %d'
                                     % (set(before) - set(after), set(after) - set(before),
                                        ar_before, ar_after)))
                    continue
                q['q'] = prompt
                q['quote'] = src
                changed.append((ex['id'], part['id'], qi + 1, prompt, src[0]['text']))
    for ex, pid, qi, prompt, german in changed[:60]:
        print('%s / %s / q%d' % (ex, pid, qi))
        print('   AR ' + prompt)
        print('   DE ' + german)
    print('%d questions split' % len(changed))
    for p in problems:
        print('PROBLEM', p)
    if problems:
        return 1
    if not check and changed:
        open(PATH, 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, indent=1))
        print('wrote ' + PATH)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
