#!/usr/bin/env python3
"""Give the floating dictionary words a lesson to belong to.

492 entries had no level and no module: they were reachable only from the
dictionary, never from the course. This maps the ones whose theme has a clear
home - a module that already teaches at least three words of that theme - into
that module's lessons, capped so a lesson does not turn into a list.

What it deliberately does not do: verbs, adjectives, prepositions, question words
and the 'other' bucket have no thematic home. Pushing 91 verbs into whichever
module happens to teach most verbs would put B2 verbs in an A1 lesson and invent
a level for each word. Those stay floating until they get a per-word decision.

  python3 build/dictmap.py de            # write
  python3 build/dictmap.py de --check    # report only
"""
import json, os, re, sys, collections

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
CAP_PER_LESSON = 6          # first real pass
NO_HOME = {'verb', 'adj', 'prep', 'q', 'other'}

def norm(t):
    t = str(t or '').lower()
    t = re.sub(r'[.,!?;:„“"\'’()\[\]]', '', t)
    return re.sub(r'\s+', ' ', t).strip()

def main():
    site = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('-') else 'de'
    check_only = '--check' in sys.argv
    root = os.path.join(SITE, site)
    dictp = os.path.join(root, 'data', 'dict.json')
    dic = json.load(open(dictp, encoding='utf-8'))
    course = json.load(open(os.path.join(root, 'data', 'course.json'), encoding='utf-8'))
    mods = [m for m in course.get('modules') or [] if m.get('status') == 'ready']

    theme_of = {norm(w['de']): w.get('theme') for w in dic if isinstance(w, dict)}
    lessons = {}
    for m in mods:
        lessons[m['id']] = json.load(open(os.path.join(root, 'data', 'lessons', m['id'] + '.json'), encoding='utf-8'))['lessons']

    # which module already teaches which theme, and how much room each lesson has
    aff = collections.defaultdict(collections.Counter)
    room = {}
    for mid, ls in lessons.items():
        for i, l in enumerate(ls):
            room[(mid, i)] = CAP_PER_LESSON
            for v in l.get('vocab') or []:
                th = theme_of.get(norm(v.get('de')))
                if th:
                    aff[th][mid] += 1

    floating = [w for w in dic if isinstance(w, dict) and not (w.get('level') or '').strip() and not (w.get('taughtIn') or '').strip()]
    mapped, left = [], []
    for w in floating:
        th = w.get('theme')
        best = aff.get(th)
        if th in NO_HOME or not best:
            left.append(w)
            continue
        mid, n = best.most_common(1)[0]
        if n < 3:
            left.append(w)
            continue
        # first lesson of that module with room, else the next
        slot = next((i for i in range(len(lessons[mid])) if room[(mid, i)] > 0), None)
        if slot is None:
            left.append(w)
            continue
        room[(mid, slot)] -= 1
        lessons[mid][slot]['vocab'].append({'de': w['de'], 'ar': w['ar'], 'pl': w.get('pl') or ''})
        w['level'] = [m for m in mods if m['id'] == mid][0]['level'].upper()
        w['taughtIn'] = [m for m in mods if m['id'] == mid][0]['title']
        mapped.append((mid, w['de']))

    by_theme = collections.Counter(w.get('theme') for w in left)
    print(f'{site}: {len(floating)} floating entries; {len(mapped)} mapped into a lesson; {len(left)} still floating')
    print('  still floating by theme:', dict(sorted(by_theme.items(), key=lambda x: -x[1])))
    print('  mapped by module:', dict(collections.Counter(m for m, _ in mapped).most_common(8)))
    if check_only:
        print('  (check only, nothing written)')
        return 0
    for mid, ls in lessons.items():
        with open(os.path.join(root, 'data', 'lessons', mid + '.json'), 'w', encoding='utf-8') as f:
            json.dump({'module': mid, 'lessons': ls}, f, ensure_ascii=False, indent=1)
            f.write('\n')
    with open(dictp, 'w', encoding='utf-8') as f:
        json.dump(dic, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('  written: lesson files and dict.json')
    return 0

if __name__ == '__main__':
    sys.exit(main())
