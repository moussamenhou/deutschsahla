#!/usr/bin/env python3
"""DeutschSahla — build en/data/vocab.json (the English review deck) from content that exists.

Sources (read-only, never modified):
  en/data/dict.json            676 English dictionary entries  {de, ar, pl, theme, pos}
  en/data/lessons/*.json       36 lessons, vocabulary entries {de, ar, pl, ex, exAr}

Output: one card per unique English headword, plus the coverage buckets the
progress view reads. Nothing is invented: Arabic glosses, plurals and example
sentences all come from those files. When a word has no example of its own,
the script reuses a real sentence pair (English + Arabic) from a lesson
dialogue or grammar example that contains the word; if none does, the card
has no example.

Same shape as de/data/vocab.json (the German deck), so the cards page, the SRS
engine and the progress view read it without a branch.

Run:  python3 build/make_vocab_en.py
"""
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# keep this in step with en/data/course.json
LEVELS = [('en-a1', 'A1'), ('en-a2', 'A2'), ('en-b1', 'B1')]

THEME_LABELS = {
    'greet': 'تحيات',
    'people': 'أشخاص',
    'family': 'عائلة',
    'time': 'وقت',
    'food': 'طعام',
    'shop': 'تسوق',
    'clothes': 'ملابس',
    'home': 'سكن',
    'work': 'عمل',
    'travel': 'سفر',
    'health': 'صحة',
    'body': 'الجسم',
    'study': 'دراسة',
    'city': 'مدينة',
    'weather': 'طقس',
    'adj': 'صفات',
    'verb': 'أفعال',
    'q': 'سؤال',
    'conn': 'ربط',
    'prep': 'حروف',
    'dir': 'اتجاه',
    'culture': 'ثقافة وأدب',
    'exam': 'الامتحان',
    'science': 'علم',
    'society': 'إدارة ومجتمع',
    'argue': 'مناقشة',
    'economy': 'اقتصاد',
    'style': 'أسلوب',
    'numbers': 'أرقام',
    'other': 'بلا تصنيف',
}
THEME_ORDER = ['verb', 'adj', 'work', 'study', 'city', 'people', 'travel', 'shop',
               'home', 'time', 'food', 'health', 'family', 'culture', 'style',
               'conn', 'exam', 'science', 'society', 'argue', 'economy',
               'weather', 'prep', 'q', 'clothes', 'body', 'dir', 'greet',
               'numbers', 'other']

# French articles: le/la/les/un/une/des, and the elided l' (l'école)
ARTICLE = re.compile(r"^(l'|le |la |les |un |une |des )", re.I)
ART_WORD = re.compile(r"^(le|la|les|un|une|des)\s+", re.I)


def key(text):
    """Same normalisation as keyOf() in assets/js/srs.js."""
    t = str(text or '').lower()
    t = re.sub(r'[.,!?;:„“"\'’()\[\]]', '', t)
    return re.sub(r'\s+', ' ', t).strip()


def head(text):
    return ARTICLE.sub('', str(text or '')).strip()


def word_re(text):
    """Whole-word, case-insensitive, any Unicode letter as the boundary so
    'école' is found inside 'l'école' and 'ami' is not found inside 'amie'."""
    return re.compile(r'(?<![^\W\d_])' + re.escape(text) + r'(?![^\W\d_])', re.I | re.U)


def matchers(card):
    out = [word_re(head(card['de']))]
    if card.get('pl'):
        p = head(card['pl'])
        if p and p.lower() != head(card['de']).lower():
            out.append(word_re(p))
    return out


def load_lessons():
    out = []
    for path in sorted(glob.glob(os.path.join(ROOT, 'en/data/lessons/*.json'))):
        with open(path, encoding='utf-8') as fh:
            data = json.load(fh)
        level = data.get('level') or ('en-' + os.path.basename(path).split('-')[1])
        for lesson in data.get('lessons', []):
            out.append((level, lesson))
    return out


def main():
    with open(os.path.join(ROOT, 'en/data/dict.json'), encoding='utf-8') as fh:
        dictionary = json.load(fh)
    lessons = load_lessons()

    words = {}
    level_keys = {lid: [] for lid, _ in LEVELS}
    dict_keys = []
    theme_keys = {}

    def card_for(de, ar='', pl='', theme='', pos='', level=None, lesson_id=None):
        k = key(de)
        c = words.get(k)
        if c is None:
            c = words[k] = {'k': k, 'de': de, 'ar': ar, 'pl': pl, 'theme': theme,
                            'pos': pos, 'ex': '', 'exAr': '', 'lv': [], 'n': 0,
                            'src': []}
        else:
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
    #     the dictionary is the reference, so the card follows it. Only when
    #     exactly one dictionary entry shares the headword.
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
        if lk in theme_keys.get(from_theme, []):
            theme_keys[from_theme].remove(lk)
        theme_keys.setdefault(target['theme'] or 'other', []).append(same[0])
        del words[lk]
        merged += 1

    # 3. example sentences from real lesson material, for words that have none
    pool = []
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
        'built': 'make_vocab_en.py',
        'total': total_entries,
        'unique': len(out_words),
        'levels': levels,
        'themes': themes,
        'words': out_words,
    }
    path = os.path.join(ROOT, 'en/data/vocab.json')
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
