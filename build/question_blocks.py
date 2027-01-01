#!/usr/bin/env python3
"""Split a question's German out of its Arabic prompt.

The defect this fixes: a question was one string, ««Wegen Renovierung bleibt die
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

Two shapes reach this, and they are split differently.

  A quote inside guillemets is sliced out between them: nothing is retyped. That is the
  a2 and b2 families.

  Everywhere else the German is not quoted at all. It is either the whole prompt, «Teil 3
  · Sie möchten am Wochenende mit Ihren Kindern schwimmen gehen», or it trails a German
  label that repeats the Teil header, «Teil 2 · Detailverstehen — Wie viele Beschäftigte
  möchten mindestens zwei Tage pro Woche zu Hause arbeiten?». There the German run is the
  prompt's remainder once the label goes, and the label is dropped only when it is exactly
  the header the renderer already draws above the question.

The guards: every German word that was in the string is still there, no Arabic is left
inside a German block, a label is dropped only when it matches the Teil it belongs to, and
a Teil whose questions carry quotes carries one on every question, so a learner never
meets two layouts in one Teil.

A short Latin token inside an Arabic sentence is not a quote and is not split: «كيف تذهب
Frau Krämer إلى العمل الآن؟» keeps its name in the sentence, which the renderer already
isolates as a Latin run.

  python3 build/question_blocks.py --check    # show what it would write
  python3 build/question_blocks.py            # write de/data/exams.json
"""
import json, re, sys
from intro_blocks import PATH, GERMAN, german_blocks

QUOTE = re.compile('«(.*?)»', re.S)
TEIL_PREFIX = re.compile(r'^Teil\s+(\d+)\s*·\s*')
LUECKE_PREFIX = re.compile(r'^Lücke\s+(\d+)\s*—\s*')
ARABIC = re.compile('[\u0600-\u06FF]')
# the separator a label leaves behind, and nothing else, may be trimmed off the remainder
TRIM = ' —–-·'


def german_quote(q):
    """The quoted span, but only when it is actually German.

    A guillemet is not proof: the a2-2 and a2-3 statements are Arabic inside Arabic
    quotation marks, and slicing those out would move a learner's own language onto
    the German sheet."""
    m = QUOTE.search(str(q or ''))
    if not m or not GERMAN.search(m.group(1)):
        return None
    return m


def strip_label(text, teil, teil_title, problems, where):
    """Drop the German label a prompt repeats from the header, and nothing else.

    «Teil 2 · Detailverstehen — Wie viele …» already sits under a tag reading
    «Teil 2 · Detailverstehen», so the prefix is the same words twice, and the Latin run
    is what reorders the Arabic beside it. A label that does not match the Teil it is in
    is a problem, not something to trim."""
    m = TEIL_PREFIX.match(text)
    if m:
        if teil is not None and str(teil) != m.group(1):
            problems.append(where + ' label says Teil %s, question is Teil %s' % (m.group(1), teil))
            return '', text
        label = m.group(0)
        rest = text[m.end():]
        if teil_title and rest.startswith(teil_title):
            rest = rest[len(teil_title):]
            label += teil_title
        cut = 0
        while cut < len(rest) and rest[cut] in TRIM:
            cut += 1
        if rest[:cut].strip(TRIM):
            problems.append(where + ' unexpected text between label and prompt')
            return '', text
        return label + rest[:cut], rest[cut:]
    m = LUECKE_PREFIX.match(text)
    if m:
        rest = text[m.end():]
        return m.group(0), rest
    return '', text


def german_words(s):
    return sorted(set(w.lower() for w in GERMAN.findall(str(s or ''))))


def split_question(q, part_id, qi, problems):
    m = german_quote(q)
    if not m:
        return None
    german = m.group(1).strip()
    rest = (q[:m.start()] + ' ' + q[m.end():])
    rest = re.sub(r'\s{2,}', ' ', rest).strip(' ،.:؛')
    # Teil 2 hands the learner a German statement to judge, with no Arabic prompt at
    # all: there the whole question is the quote, and an empty prompt is the truth.
    if ARABIC.search(german):
        problems.append((part_id, qi, 'Arabic inside the German quote: %s' % german[:60]))
        return None
    return rest, german_blocks(german, 'p'), ''


def split_prompt(q, part_id, qi, problems):
    """The unquoted shapes: the German is the whole remainder after the label."""
    raw = str(q.get('q') or '')
    label, rest = strip_label(raw, q.get('teil'), q.get('teilTitle'), problems,
                              '%s q%d' % (part_id, qi))
    if not rest:
        return None
    has_ar, has_lat = bool(ARABIC.search(rest)), bool(GERMAN.search(rest))
    if has_ar:
        # mixed: a German sentence with an Arabic prompt around it would need a boundary
        # this data does not mark. A short Latin token is a name, not a quote, so the
        # only change here is the label.
        return (rest, None, label) if label else None
    if not has_lat:
        return None
    # the German is the whole prompt: it moves to the sheet and the prompt is empty, so
    # the sentence is not drawn twice, once as the question and once as its own quote
    return '', german_blocks(rest, 'p'), label



CLAIM = re.compile(r'\n\s*\(\s*الجملة:\s*(.+?)\s*\)\s*$', re.S)


def split_text_field(q, part_id, qi, problems):
    """The a1 statement box carried an Arabic parenthetical holding the sentence to judge.

    It sat inside the German box, which is LTR, so the brackets mirrored and the German
    inside them was pulled apart: «(الجملة: Laura wohnt in Wien.)» read as a broken line.
    The sentence to judge belongs on the sheet under the prompt that asks about it, and
    the Arabic word for "sentence" already sits in that prompt."""
    text = q.get('text')
    if not isinstance(text, str) or isinstance(q.get('quote'), list):
        return None
    m = CLAIM.search(text)
    if not m:
        return None
    claim = m.group(1).strip()
    statement = text[:m.start()].rstrip()
    if ARABIC.search(claim) or not GERMAN.search(claim):
        problems.append((part_id, qi, 'claim is not German: %s' % claim[:60]))
        return None
    if ARABIC.search(statement):
        problems.append((part_id, qi, 'Arabic left in the statement box: %s' % statement[:60]))
        return None
    removed = len(ARABIC.findall(text)) - len(ARABIC.findall(statement + claim))
    if removed != len(ARABIC.findall(m.group(0))):
        problems.append((part_id, qi, 'arabic chars moved: %d vs %d'
                         % (removed, len(ARABIC.findall(m.group(0))))))
        return None
    q['text'] = statement
    q['quote'] = german_blocks(claim, 'p')
    return statement, claim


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
            for qi, q in enumerate(qs):
                if isinstance(q.get('quote'), list):
                    continue
                raw = str(q.get('q') or '')
                before = german_words(raw)
                ar_before = len(ARABIC.findall(raw))
                out = split_question(raw, part['id'], qi + 1, problems)
                if out is None:
                    out = split_prompt(q, part['id'], qi + 1, problems)
                if not out:
                    continue
                prompt, src, label = out
                lost = [w for w in german_words(label) if w not in before]
                if lost:
                    problems.append((ex['id'], part['id'], qi + 1,
                                     'label not in the prompt: %s' % lost))
                    continue
                after = german_words(prompt)
                if src:
                    after = sorted(set(after) | set(german_words(src[0].get('text') or '')))
                expect = german_words(raw[len(label):]) if raw.startswith(label) else before
                if expect != after:
                    problems.append((ex['id'], part['id'], qi + 1,
                                     'german lost: %s gained: %s'
                                     % (sorted(set(expect) - set(after)),
                                        sorted(set(after) - set(expect)))))
                    continue
                if ar_before != len(ARABIC.findall(prompt)):
                    problems.append((ex['id'], part['id'], qi + 1,
                                     'arabic chars %d -> %d'
                                     % (ar_before, len(ARABIC.findall(prompt)))))
                    continue
                if src and ARABIC.search(src[0].get('text') or ''):
                    problems.append((ex['id'], part['id'], qi + 1,
                                     'Arabic left inside the German block'))
                    continue
                q['q'] = prompt
                if src:
                    q['quote'] = src
                changed.append((ex['id'], part['id'], qi + 1, label, prompt,
                                src[0]['text'] if src else ''))
            for qi, q in enumerate(qs):
                out = split_text_field(q, part['id'], qi + 1, problems)
                if out:
                    changed.append((ex['id'], part['id'], qi + 1, 'text box parenthetical',
                                    out[0], out[1]))
            # after the pass, every question in a Teil shares one layout
            for teil, idx in groups.items():
                shapes = {bool(qs[i].get('quote')) for i in idx}
                if len(shapes) > 1:
                    problems.append((ex['id'], part['id'],
                                     'Teil %s mixes quoted and unquoted questions: %s'
                                     % (teil, [i + 1 for i in idx])))
    for ex, pid, qi, label, prompt, german in changed[:40]:
        print('%s / %s / q%d' % (ex, pid, qi))
        if label:
            print('   dropped ' + label)
        print('   AR ' + (prompt or '(none)'))
        if german:
            print('   DE ' + german)
    print('%d questions changed' % len(changed))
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
