#!/usr/bin/env python3
"""DeutschSahla — build data/vocab.json (the review deck) from existing content.

Sources (read-only, never modified):
  data/dict.json           817 dictionary entries  {de, ar, pl, theme, pos}
  data/lessons/*.json      96 lessons, 768 vocab entries {de, ar, pl, ex, exAr}

Output: one card per unique German headword, plus the coverage buckets used by
the progress view. Nothing is invented: Arabic glosses, plurals and example
sentences all come from those files. When a word has no example of its own, the
script reuses a real sentence pair (German + Arabic) from a lesson dialogue or
grammar example that contains the word; if none does, the card has no example.

Run:  python3 build/make_vocab.py
"""
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# keep this in step with data/course.json: a new level here means its words join the deck
LEVELS = [('a1', 'A1'), ('a2', 'A2'), ('b1', 'B1'), ('b2', 'B2'), ('c1', 'C1')]

THEME_LABELS = {
    'greet': 'تحيات', 'people': 'ناس', 'family': 'عائلة', 'time': 'وقت',
    'food': 'ماكلة', 'shop': 'تسوق', 'clothes': 'لبسة', 'home': 'سكن',
    'work': 'خدمة', 'travel': 'سفر', 'health': 'صحة', 'body': 'الجسم',
    'study': 'دراسة', 'city': 'مدينة', 'weather': 'طقس', 'adj': 'صفات',
    'verb': 'أفعال', 'q': 'سؤال', 'conn': 'ربط', 'prep': 'حروف',
    'dir': 'اتجاه', 'culture': 'ثقافة وأدب', 'exam': 'الامتحان',
    'science': 'علم', 'society': 'إدارة ومجتمع', 'argue': 'مناقشة',
    'economy': 'اقتصاد', 'style': 'أسلوب', 'numbers': 'أرقام',
    'other': 'بلا تصنيف',
}
# display order for the theme bars: big, useful themes first
THEME_ORDER = ['verb', 'adj', 'work', 'study', 'city', 'people', 'travel', 'shop',
               'home', 'time', 'food', 'health', 'family', 'culture', 'style',
               'conn', 'exam', 'science', 'society', 'argue', 'economy',
               'weather', 'prep', 'q', 'clothes', 'body', 'dir', 'greet',
               'numbers', 'other']

ARTICLE = re.compile(r'^(der|die|das)\s+', re.I)


def key(text):
    """Same normalisation as keyOf() in assets/js/srs.js."""
    t = str(text or '').lower()
    t = re.sub(r'[.,!?;:„“"\'’()\[\]]', '', t)
    return re.sub(r'\s+', ' ', t).strip()


def head(text):
    return ARTICLE.sub('', str(text or '')).strip()


def word_re(text):
    """Whole-word, case-insensitive."""
    return re.compile(r'(?<![A-Za-zÄÖÜäöüß])' + re.escape(text) + r'(?![A-Za-zÄÖÜäöüß])', re.I)


def matchers(card):
    """Whole-word matches only: the headword, and its plural when we know it.
    No stem matching - 'heiß' must not match 'heißen', 'Ei' must not match 'ein'."""
    out = [word_re(head(card['de']))]
    if card.get('pl'):
        p = head(card['pl'])
        if p and p.lower() != head(card['de']).lower():
            out.append(word_re(p))
    return out


def load_lessons():
    out = []
    for path in sorted(glob.glob(os.path.join(ROOT, 'data/lessons/*.json'))):
        with open(path, encoding='utf-8') as fh:
            data = json.load(fh)
        level = os.path.basename(path)[:2]
        for lesson in data.get('lessons', []):
            out.append((level, lesson))
    return out


def main():
    with open(os.path.join(ROOT, 'data/dict.json'), encoding='utf-8') as fh:
        dictionary = json.load(fh)
    lessons = load_lessons()

    words = {}          # key -> card
    level_keys = {lid: [] for lid, _ in LEVELS}
    dict_keys = []      # dictionary entries, in dictionary order
    theme_keys = {}     # theme -> [keys], one item per entry

    def card_for(de, ar='', pl='', theme='', pos='', level=None, lesson_id=None):
        k = key(de)
        c = words.get(k)
        if c is None:
            c = words[k] = {'k': k, 'de': de, 'ar': ar, 'pl': pl, 'theme': theme,
                            'pos': pos, 'ex': '', 'exAr': '', 'lv': [], 'n': 0,
                            'src': []}
        else:
            # the dictionary wording wins for the headword, the rest is filled in
            if not c['ar'] and ar:
                c['ar'] = ar
            if not c['pl'] and pl:
                c['pl'] = pl
            if not c['theme'] and theme:
                c['theme'] = theme
            if not c['pos'] and pos:
                c['pos'] = pos
        if level and level not in c['lv']:
            c['lv'].append(level)
        if lesson_id and lesson_id not in c['src']:
            c['src'].append(lesson_id)
        return c

    # 1. dictionary
    for w in dictionary:
        de = w.get('de', '').strip()
        if not de:
            continue
        c = card_for(de, w.get('ar', ''), w.get('pl', ''), w.get('theme', ''), w.get('pos', ''))
        c['n'] += 1
        dict_keys.append(c['k'])
        theme_keys.setdefault(c['theme'] or 'other', []).append(c['k'])

    # 2. lesson vocabulary
    for level, lesson in lessons:
        lid = lesson.get('id', '')
        for v in lesson.get('vocab', []):
            de = v.get('de', '').strip()
            if not de:
                continue
            c = card_for(de, v.get('ar', ''), v.get('pl', ''), '', '', level, lid)
            c['n'] += 1
            level_keys[level].append(c['k'])
            theme_keys.setdefault(c['theme'] or 'other', []).append(c['k'])
            if v.get('ex') and not c['ex']:
                c['ex'] = v['ex'].strip()
                c['exAr'] = (v.get('exAr') or '').strip()

    # 2b. a lesson entry the dictionary already has under another article:
    #     the dictionary is the reference for gender, so the card follows it
    #     (the lesson file itself is never touched). Only when exactly one
    #     dictionary entry shares the headword, so 'der See' / 'die See' stay apart.
    dict_keys_set = set(dict_keys)
    heads = {}
    for dk in dict_keys:
        heads.setdefault(head(words[dk]['de']).lower(), []).append(dk)
    merged = 0
    for lk, lcard in list(words.items()):
        if lk in dict_keys_set:
            continue
        same = heads.get(head(lcard['de']).lower(), [])
        if len(same) != 1:
            continue
        target = words[same[0]]
        for f in ('ar', 'pl', 'ex', 'exAr', 'theme', 'pos'):
            if not target.get(f) and lcard.get(f):
                target[f] = lcard[f]
        for lv in lcard['lv']:
            if lv not in target['lv']:
                target['lv'].append(lv)
        for src in lcard['src']:
            if src not in target['src']:
                target['src'].append(src)
        target['n'] += lcard['n']
        for lid in level_keys:
            level_keys[lid] = [same[0] if x == lk else x for x in level_keys[lid]]
        from_theme = lcard['theme'] or 'other'
        theme_keys[from_theme].remove(lk)
        theme_keys.setdefault(target['theme'] or 'other', []).append(same[0])
        del words[lk]
        merged += 1

    # 3. example sentences from real lesson material, for words that have none
    pool = []           # (de, ar, level, lesson_id)
    for level, lesson in lessons:
        lid = lesson.get('id', '')
        for line in lesson.get('dialog', []):
            if line.get('de') and line.get('ar'):
                pool.append((line['de'].strip(), line['ar'].strip(), level, lid))
        g = lesson.get('grammar') or {}
        for ex in g.get('examples', []) or []:
            if ex.get('de') and ex.get('ar'):
                pool.append((ex['de'].strip(), ex['ar'].strip(), level, lid))

    borrowed = 0
    for c in words.values():
        if c['ex']:
            continue
        ms = matchers(c)
        best = None
        for de, ar, level, lid in pool:
            if len(de) > 110 or len(de.split()) < 3 or not any(m.search(de) for m in ms):
                continue
            # prefer a full sentence, the word not in the opening interjection,
            # close to six words long, then shortest
            at_start = 0 if not any(m.match(de) for m in ms) else 1
            score = (at_start, abs(len(de.split()) - 6), 0 if len(de) <= 90 else 1, len(de))
            if best is None or score < best[0]:
                best = (score, de, ar)
        if best:
            c['ex'], c['exAr'] = best[1], best[2]
            borrowed += 1

    # 4. shape for the app
    out_words = []
    for c in words.values():
        c['lv'].sort(key=lambda x: [l for l, _ in LEVELS].index(x) if x in [l for l, _ in LEVELS] else 9)
        c['n'] = c['n'] or 1
        if not c['theme']:
            c['theme'] = 'other'
        out_words.append(c)
    out_words.sort(key=lambda c: ([l for l, _ in LEVELS].index(c['lv'][0]) if c['lv'] else 9,
                                  c['theme'], c['de'].lower()))

    themes = []
    for t in THEME_ORDER:
        ks = theme_keys.get(t)
        if ks:
            themes.append({'id': t, 'name': THEME_LABELS.get(t, t), 'entries': len(ks), 'keys': ks})
    for t in sorted(theme_keys):
        if t not in THEME_ORDER:
            themes.append({'id': t, 'name': t, 'entries': len(theme_keys[t]), 'keys': theme_keys[t]})

    levels = []
    for lid, name in LEVELS:
        levels.append({'id': lid, 'name': name, 'entries': len(level_keys[lid]),
                       'keys': level_keys[lid]})
    levels.append({'id': 'dict', 'name': 'قاموس', 'entries': len(dict_keys),
                   'keys': dict_keys})

    total_entries = sum(l['entries'] for l in levels)
    data = {
        'built': 'make_vocab.py',
        'total': total_entries,
        'unique': len(out_words),
        'levels': levels,
        'themes': themes,
        'words': out_words,
    }
    path = os.path.join(ROOT, 'data/vocab.json')
    with open(path, 'w', encoding='utf-8') as fh:
        json.dump(data, fh, ensure_ascii=False, separators=(',', ':'))

    with_ex = sum(1 for c in out_words if c['ex'])
    print('words: %d unique / %d entries' % (len(out_words), total_entries))
    print('levels: ' + ', '.join('%s=%d' % (l['name'], l['entries']) for l in levels))
    print('themes: %d buckets' % len(themes))
    print('examples: %d of %d cards (%d borrowed from dialogues/grammar)'
          % (with_ex, len(out_words), borrowed))
    print('merged lesson entries into a dictionary headword: %d' % merged)
    print('no example: %d' % (len(out_words) - with_ex))
    print('written %s (%.0f KB)' % (path, os.path.getsize(path) / 1024))


if __name__ == '__main__':
    main()
