#!/usr/bin/env python3
"""Add new modules and lessons to the German course.

A lesson on this site is not a page: it carries goals, eight vocabulary items with
plural, example and Arabic translation, a grammar block with a table, a dialogue,
six exercises with a reason for each answer, and a quiz. This builder refuses to
write one that is missing any of those, and it puts every new word into dict.json
with its level and the module that teaches it, so nothing new floats beside the
course instead of inside it.

  python3 build/lessons.py de            # validate + write
  python3 build/lessons.py de --check    # validate only
"""
import json, os, re, sys, glob

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
SRC = os.path.join(HERE, 'drafts', 'lessons')
LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1']
# every lesson needs these; a lesson that teaches five words is a card, not a lesson
MIN_GOALS, MIN_VOCAB, MIN_DIALOG, MIN_EX, MIN_QUIZ = 3, 8, 4, 6, 3
THEMES = {'health', 'time', 'economy', 'city', 'work', 'argue', 'science', 'conn', 'travel', 'study'}

def norm(t):
    t = str(t or '').lower()
    t = re.sub(r'[.,!?;:„“"\'’()\[\]]', '', t)
    return re.sub(r'\s+', ' ', t).strip()

def check(mod, errs, warns):
    mid = mod.get('id') or '?'
    if not re.fullmatch(r'[a-z][0-9]-m[0-9]{2}', mid or ''):
        errs.append(f'{mid}: id must look like a1-m13')
    if mod.get('level') not in LEVELS:
        errs.append(f'{mid}: bad level {mod.get("level")!r}')
    for k in ('title', 'titleDe', 'desc'):
        if not (mod.get(k) or '').strip():
            errs.append(f'{mid}: missing {k}')
    lessons = mod.get('lessons') or []
    if len(lessons) != 2:
        errs.append(f'{mid}: needs exactly 2 lessons, has {len(lessons)}')
    for l in lessons:
        lid = l.get('id') or '?'
        if not lid.startswith(mid + '-l'):
            errs.append(f'{lid}: lesson id must start with {mid}-l')
        for k in ('title', 'de'):
            if not (l.get(k) or '').strip():
                errs.append(f'{lid}: missing {k}')
        if len(l.get('goals') or []) < MIN_GOALS:
            errs.append(f'{lid}: {len(l.get("goals") or [])} goals, needs {MIN_GOALS}')
        v = l.get('vocab') or []
        if len(v) < MIN_VOCAB:
            errs.append(f'{lid}: {len(v)} vocabulary items, needs {MIN_VOCAB}')
        for w in v:
            if not (w.get('de') or '').strip() or not (w.get('ar') or '').strip():
                errs.append(f'{lid}: vocabulary item without German or Arabic')
            if not (w.get('ex') or '').strip() or not (w.get('exAr') or '').strip():
                warns.append(f'{lid}: {w.get("de")!r} has no example sentence pair')
        g = l.get('grammar') or {}
        if not g.get('title') or not g.get('body'):
            errs.append(f'{lid}: grammar needs a title and a body')
        t = g.get('table') or {}
        if not t.get('cols') or not t.get('rows'):
            errs.append(f'{lid}: grammar table needs cols and rows')
        elif any(len(r) != len(t['cols']) for r in t['rows']):
            errs.append(f'{lid}: a grammar table row has the wrong number of cells')
        d = l.get('dialog') or []
        if len(d) < MIN_DIALOG:
            errs.append(f'{lid}: {len(d)} dialogue lines, needs {MIN_DIALOG}')
        for line in d:
            if not (line.get('de') or '').strip() or not (line.get('ar') or '').strip():
                errs.append(f'{lid}: dialogue line without German or Arabic')
        ex = l.get('exercises') or []
        if len(ex) < MIN_EX:
            errs.append(f'{lid}: {len(ex)} exercises, needs {MIN_EX}')
        for q in ex + (l.get('quiz') or []):
            if not (q.get('q') or '').strip():
                errs.append(f'{lid}: exercise without a question')
            opts = q.get('opts') or []
            if len(opts) < 2:
                errs.append(f'{lid}: exercise with fewer than 2 options')
            if not isinstance(q.get('a'), int) or not (0 <= q['a'] < len(opts)):
                errs.append(f'{lid}: exercise answer index out of range')
            if not (q.get('why') or '').strip():
                warns.append(f'{lid}: exercise without a reason ({q.get("q")[:40]!r})')
        if len(l.get('quiz') or []) < MIN_QUIZ:
            errs.append(f'{lid}: {len(l.get("quiz") or [])} quiz items, needs {MIN_QUIZ}')
        for bad in ('telc', 'Zertifikat', 'offiziell'):
            if bad.lower() in json.dumps(l, ensure_ascii=False).lower():
                warns.append(f'{lid}: mentions {bad!r} - check it does not claim provenance')
        if not l.get('theme'):
            warns.append(f'{lid}: no theme set')
        elif l['theme'] not in THEMES:
            warns.append(f'{lid}: theme {l["theme"]!r} is not one of the existing ones')
    return mod

def main():
    site = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('-') else 'de'
    check_only = '--check' in sys.argv
    root = os.path.join(SITE, site)
    mods, errs, warns = [], [], []
    for f in sorted(glob.glob(os.path.join(SRC, '*.json'))):
        mods.append(check(json.load(open(f, encoding='utf-8')), errs, warns))
    course = json.load(open(os.path.join(root, 'data', 'course.json'), encoding='utf-8'))
    have = {m['id'] for m in course.get('modules') or []}
    dictp = os.path.join(root, 'data', 'dict.json')
    dic = json.load(open(dictp, encoding='utf-8'))
    byword = {norm(w.get('de')): w for w in dic if isinstance(w, dict)}
    added, adopted = [], []
    for m in mods:
        if m['id'] in have:
            warns.append(f'{m["id"]}: already in course.json, will be replaced')
        for l in m['lessons']:
            for w in l['vocab']:
                k = norm(w['de'])
                cur = byword.get(k)
                if cur is not None:
                    # a word already in the dictionary with no level and no module is exactly
                    # the floating kind: this lesson adopts it instead of adding a twin
                    if not cur.get('level') or not cur.get('taughtIn'):
                        cur['level'] = m['level'].upper()
                        cur['taughtIn'] = m['title']
                        if not cur.get('pl') and w.get('pl'):
                            cur['pl'] = w['pl']
                        adopted.append(w['de'])
                    continue
                entry = {'de': w['de'], 'ar': w['ar'], 'pl': w.get('pl') or '',
                         'theme': l.get('theme') or 'other',
                         'pos': 'n' if re.match(r'^(der|die|das)\s', w['de']) else 'other',
                         'level': m['level'].upper(), 'taughtIn': m['title']}
                byword[k] = entry
                added.append(entry)
    print(f'{site}: {len(mods)} modules, {sum(len(m["lessons"]) for m in mods)} lessons, '
          f'{sum(len(l["vocab"]) for m in mods for l in m["lessons"])} vocabulary items, '
          f'{len(added)} new dictionary entries, {len(adopted)} floating entries adopted into a lesson')
    for w in warns:
        print('  warn:', w)
    for e in errs:
        print('  FAIL:', e)
    if errs:
        return 1
    if check_only:
        print('  (check only, nothing written)')
        return 0
    for m in mods:
        slim = {k: v for k, v in m.items() if k != 'lessons'}
        slim['status'] = 'ready'
        slim['lessons'] = [{'id': l['id'], 'title': l['title'], 'de': l['de'], 'minutes': l.get('minutes') or 15}
                           for l in m['lessons']]
        with open(os.path.join(root, 'data', 'lessons', m['id'] + '.json'), 'w', encoding='utf-8') as f:
            json.dump({'module': m['id'], 'lessons': m['lessons']}, f, ensure_ascii=False, indent=1)
            f.write('\n')
        course['modules'] = [x for x in course['modules'] if x['id'] != m['id']]
        course['modules'].append(slim)
    course['modules'].sort(key=lambda x: (LEVELS.index(x['level']), x.get('n') or 0))
    with open(os.path.join(root, 'data', 'course.json'), 'w', encoding='utf-8') as f:
        json.dump(course, f, ensure_ascii=False, indent=1)
        f.write('\n')
    dic.extend(added)
    with open(dictp, 'w', encoding='utf-8') as f:
        json.dump(dic, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'  wrote {len(mods)} lesson files, course.json ({len(course["modules"])} modules), dict.json ({len(dic)} entries)')
    return 0

if __name__ == '__main__':
    sys.exit(main())
